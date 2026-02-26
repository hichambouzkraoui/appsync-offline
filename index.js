const { AmplifyAppSyncSimulator } = require('amplify-appsync-simulator');
const { readFileSync } = require('fs');
const { join } = require('path');
const { spawn } = require('child_process');

// Enable debug mode via environment variable
const DEBUG = process.env.DEBUG === 'true';

function debug(...args) {
  if (DEBUG) {
    console.log('[DEBUG]', new Date().toISOString(), ...args);
  }
}

// Load Lambda configuration
const lambdaConfig = JSON.parse(readFileSync(join(__dirname, 'lambdas-config.json'), 'utf8'));

/**
 * Load a mapping function from a file path
 */
function loadMappingFunction(mappingPath) {
  if (!mappingPath) {
    return null;
  }
  
  try {
    const fullPath = join(__dirname, mappingPath);
    const mappingFunction = require(fullPath);
    
    if (typeof mappingFunction !== 'function') {
      throw new Error(`Mapping file ${mappingPath} must export a function`);
    }
    
    debug(`Loaded mapping function from ${mappingPath}`);
    return mappingFunction;
  } catch (error) {
    console.error(`Error loading mapping function from ${mappingPath}:`, error);
    throw error;
  }
}

/**
 * Execute a JavaScript mapping function
 */
function executeMapping(mappingFunction, input) {
  try {
    if (!mappingFunction) {
      return input;
    }
    
    return mappingFunction(input);
  } catch (error) {
    console.error('Error executing mapping function:', error);
    console.error('Input:', input);
    throw error;
  }
}

/**
 * Merge global and lambda-specific environment variables
 */
function mergeEnvironmentVariables(config) {
  const globalEnv = lambdaConfig.environment || {};
  const lambdaEnv = config.environment || {};
  
  // Lambda-specific variables override global ones
  return {
    ...process.env,
    ...globalEnv,
    ...lambdaEnv
  };
}

/**
 * Create a JavaScript Lambda handler
 */
function createJavaScriptHandler(config) {
  const handlerModule = require(join(__dirname, config.handler));
  const handlerFunction = handlerModule[config.handlerFunction];
  
  return async (event) => {
    debug(`Invoking JavaScript Lambda: ${config.name}`);
    debug('Event:', JSON.stringify(event, null, 2));
    
    // Set environment variables for this Lambda
    const originalEnv = { ...process.env };
    const mergedEnv = mergeEnvironmentVariables(config);
    Object.assign(process.env, mergedEnv);
    
    try {
      const result = await handlerFunction(event);
      debug(`JavaScript Lambda ${config.name} result:`, result);
      return result;
    } finally {
      // Restore original environment
      process.env = originalEnv;
    }
  };
}

/**
 * Create a .NET Lambda handler that spawns dotnet-lambda-test-tool-8.0 for each invocation
 */
function createDotNetHandler(config) {
  return async (event) => {
    return new Promise((resolve, reject) => {
      debug(`Invoking .NET Lambda: ${config.name}`);
      debug('Event:', JSON.stringify(event, null, 2));
      
      const projectPath = join(__dirname, config.projectPath);
      const payload = JSON.stringify(event);
      
      // Merge global and lambda-specific environment variables
      const mergedEnv = mergeEnvironmentVariables(config);
      
      // Invoke Lambda Test Tool with --no-ui and --payload for one-time execution
      const args = [
        '--no-ui',
        '--payload', payload
      ];
      
      debug(`Executing: dotnet-lambda-test-tool-8.0 ${args.join(' ')}`);
      
      const lambdaTest = spawn('dotnet-lambda-test-tool-8.0', args, {
        cwd: projectPath,
        env: mergedEnv,
        stdio: ['pipe', 'pipe', 'pipe']
      });
      
      let stdout = '';
      let stderr = '';
      let resultFound = false;
      
      lambdaTest.stdout.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        
        if (DEBUG) {
          process.stdout.write(`[${config.name}] ${output}`);
        }
        
        // Look for the response in the output
        // Lambda Test Tool outputs: Response:\n{json}
        const responseMatch = output.match(/Response:\s*(\{[\s\S]*\})/);
        if (responseMatch && !resultFound) {
          resultFound = true;
          try {
            const result = JSON.parse(responseMatch[1]);
            debug(`${config.name} result:`, result);
            resolve(result);
          } catch (e) {
            debug(`Failed to parse response: ${responseMatch[1]}`);
            resolve(responseMatch[1]);
          }
        }
      });
      
      lambdaTest.stderr.on('data', (data) => {
        stderr += data.toString();
        if (DEBUG) {
          process.stderr.write(`[${config.name} ERROR] ${data.toString()}`);
        }
      });
      
      lambdaTest.on('close', (code) => {
        debug(`${config.name} Lambda Test Tool process exited with code: ${code}`);
        
        if (!resultFound) {
          if (code === 0) {
            // Try to extract result from stdout
            const responseMatch = stdout.match(/Response:\s*(\{[\s\S]*\})/);
            if (responseMatch) {
              try {
                const result = JSON.parse(responseMatch[1]);
                resolve(result);
              } catch (e) {
                reject(new Error(`Failed to parse Lambda response: ${responseMatch[1]}`));
              }
            } else {
              reject(new Error(`No response found in Lambda output. Exit code: ${code}`));
            }
          } else {
            reject(new Error(`Lambda execution failed with exit code ${code}. stderr: ${stderr}`));
          }
        }
      });
      
      lambdaTest.on('error', (error) => {
        reject(new Error(`Failed to spawn Lambda Test Tool: ${error.message}`));
      });
    });
  };
}

/**
 * Create Lambda handlers based on configuration
 */
async function createLambdaHandlers() {
  const handlers = {};
  
  // Create handlers for all Lambdas
  for (const lambda of lambdaConfig.lambdas) {
    debug(`Creating handler for ${lambda.name} (${lambda.type})`);
    
    if (lambda.type === 'javascript') {
      handlers[lambda.name] = createJavaScriptHandler(lambda);
    } else if (lambda.type === 'dotnet') {
      handlers[lambda.name] = createDotNetHandler(lambda);
    } else {
      console.warn(`Unknown Lambda type: ${lambda.type} for ${lambda.name}`);
    }
  }
  
  return handlers;
}

/**
 * Create AppSync datasources from Lambda handlers
 */
function createDataSources(handlers) {
  // Load default mapping functions
  const defaultRequestFn = lambdaConfig.defaultRequestMapping 
    ? loadMappingFunction(lambdaConfig.defaultRequestMapping) 
    : null;
  const defaultResponseFn = lambdaConfig.defaultResponseMapping 
    ? loadMappingFunction(lambdaConfig.defaultResponseMapping) 
    : null;
  
  return lambdaConfig.lambdas.map(lambda => {
    const originalHandler = handlers[lambda.name];
    
    // Find resolver for this lambda to get mappings
    const resolver = lambdaConfig.resolvers.find(r => r.dataSourceName === lambda.name);
    
    if (!resolver) {
      return {
        type: 'AWS_LAMBDA',
        name: lambda.name,
        invoke: originalHandler
      };
    }
    
    // Load mapping functions (use resolver-specific or defaults)
    const requestFn = resolver.requestMapping 
      ? loadMappingFunction(resolver.requestMapping) 
      : defaultRequestFn;
    const responseFn = resolver.responseMapping 
      ? loadMappingFunction(resolver.responseMapping) 
      : defaultResponseFn;
    
    debug(`Mappings for ${lambda.name}:`);
    debug(`  Request: ${resolver.requestMapping || lambdaConfig.defaultRequestMapping || 'none'}`);
    debug(`  Response: ${resolver.responseMapping || lambdaConfig.defaultResponseMapping || 'none'}`);
    
    // Wrap handler with mapping functions
    const wrappedHandler = async (event) => {
      debug(`Executing request mapping for ${lambda.name}`);
      
      // Apply request mapping
      const mappedEvent = requestFn ? executeMapping(requestFn, event) : event;
      
      debug(`Mapped event:`, mappedEvent);
      
      // Invoke original handler
      const result = await originalHandler(mappedEvent);
      
      debug(`Lambda result:`, result);
      
      // Apply response mapping
      const mappedResult = responseFn ? executeMapping(responseFn, result) : result;
      
      debug(`Mapped result:`, mappedResult);
      
      return mappedResult;
    };
    
    return {
      type: 'AWS_LAMBDA',
      name: lambda.name,
      invoke: wrappedHandler
    };
  });
}

/**
 * Create AppSync resolvers from configuration
 */
function createResolvers() {
  return lambdaConfig.resolvers.map(resolver => {
    debug(`Creating resolver for ${resolver.fieldName}`);
    
    // Simple pass-through template since mappings are handled in datasource
    const requestTemplate = `{
      "version": "2017-02-28",
      "operation": "Invoke",
      "payload": $util.toJson($context)
    }`;
    
    const responseTemplate = `$util.toJson($context.result)`;
    
    return {
      kind: 'UNIT',
      typeName: resolver.typeName,
      fieldName: resolver.fieldName,
      dataSourceName: resolver.dataSourceName,
      requestMappingTemplate: requestTemplate,
      responseMappingTemplate: responseTemplate
    };
  });
}

async function startSimulator() {
  debug('Starting AppSync Simulator...');
  
  // Log global environment variables
  if (lambdaConfig.environment && Object.keys(lambdaConfig.environment).length > 0) {
    console.log('\n🌍 Global Environment Variables:');
    Object.entries(lambdaConfig.environment).forEach(([key, value]) => {
      console.log(`   ${key}=${value}`);
    });
  }
  
  // Log default mappings
  if (lambdaConfig.defaultRequestMapping || lambdaConfig.defaultResponseMapping) {
    console.log('\n⚙️  Default Mappings:');
    if (lambdaConfig.defaultRequestMapping) {
      console.log(`   Request: ${lambdaConfig.defaultRequestMapping}`);
    }
    if (lambdaConfig.defaultResponseMapping) {
      console.log(`   Response: ${lambdaConfig.defaultResponseMapping}`);
    }
  }
  
  const schema = readFileSync(join(__dirname, 'schema.graphql'), 'utf8');
  debug('Loaded GraphQL schema');
  
  // Create Lambda handlers (starts .NET servers)
  debug('Creating Lambda handlers from configuration...');
  const handlers = await createLambdaHandlers();
  debug(`Created ${Object.keys(handlers).length} Lambda handlers`);
  
  // Create datasources and resolvers
  const dataSources = createDataSources(handlers);
  const resolvers = createResolvers();
  
  debug(`Configured ${dataSources.length} datasources`);
  debug(`Configured ${resolvers.length} resolvers`);
  
  const port = 20002;
  const simulator = new AmplifyAppSyncSimulator({ port });
  
  debug('Initializing simulator with config...');
  
  simulator.init({
    schema: {
      content: schema
    },
    dataSources,
    resolvers,
    appSync: {
      name: 'AppSyncSimulator',
      defaultAuthenticationType: {
        authenticationType: 'API_KEY'
      },
      apiKey: 'da2-fakeApiId123456',
      additionalAuthenticationProviders: []
    }
  });

  debug('Starting simulator server...');
  await simulator.start();
  
  console.log(`\n✅ AppSync Simulator started successfully!`);
  console.log(`🚀 GraphQL endpoint: ${simulator.url}/graphql`);
  console.log(`🔑 API Key: da2-fakeApiId123456`);
  if (DEBUG) {
    console.log(`🐛 Debug mode: ENABLED`);
  }
  console.log(`\n📦 Loaded Lambdas:`);
  lambdaConfig.lambdas.forEach(lambda => {
    console.log(`   - ${lambda.name} (${lambda.type}): ${lambda.description}`);
  });
  console.log(`\n🔗 Available Queries:`);
  lambdaConfig.resolvers.forEach(resolver => {
    console.log(`   - ${resolver.fieldName} → ${resolver.dataSourceName}`);
  });
  console.log(`\nTest with curl:`);
  console.log(`  curl -X POST ${simulator.url}/graphql \\`);
  console.log(`    -H "Content-Type: application/json" \\`);
  console.log(`    -H "x-api-key: da2-fakeApiId123456" \\`);
  console.log(`    -d '{"query":"{ helloJS }"}'`);
  console.log('\nPress Ctrl+C to stop the server\n');
  
  debug('Simulator ready and listening');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Shutting down server...');
  process.exit(0);
});

startSimulator().catch((error) => {
  console.error('Failed to start simulator:', error);
  process.exit(1);
});
