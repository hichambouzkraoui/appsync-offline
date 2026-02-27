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
 * Load a JavaScript mapping module from a file path
 */
function loadJavaScriptMapping(mappingPath) {
  if (!mappingPath) {
    return null;
  }
  
  try {
    const fullPath = join(__dirname, mappingPath);
    const mappingModule = require(fullPath);
    
    // Check if it's the request/response pattern
    if (mappingModule.request && mappingModule.response) {
      debug(`Loaded JS mapping from ${mappingPath}`);
      return mappingModule;
    }
    
    throw new Error(`JS mapping file ${mappingPath} must export { request, response }`);
  } catch (error) {
    console.error(`Error loading JS mapping from ${mappingPath}:`, error);
    throw error;
  }
}

/**
 * Execute JavaScript request interceptor
 */
function executeJSRequestInterceptor(mappingModule, payload) {
  try {
    if (!mappingModule) {
      return payload;
    }
    
    const ctx = { ...payload, result: null };
    const lambdaRequest = mappingModule.request(ctx);
    return lambdaRequest.payload || lambdaRequest;
  } catch (error) {
    console.error('Error executing JS request interceptor:', error);
    console.error('Payload:', payload);
    throw error;
  }
}

/**
 * Execute JavaScript response interceptor
 */
function executeJSResponseInterceptor(mappingModule, result, originalPayload) {
  try {
    if (!mappingModule) {
      return result;
    }
    
    const ctx = { ...originalPayload, result };
    return mappingModule.response(ctx);
  } catch (error) {
    console.error('Error executing JS response interceptor:', error);
    console.error('Result:', result);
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
      
      // Add function handler if specified
      if (config.functionHandler) {
        args.push('--function-handler', config.functionHandler);
      }
      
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
            
            // Kill the process immediately after getting the response
            // to avoid the "Press any key to exit" prompt error
            lambdaTest.kill();
            
            resolve(result);
          } catch (e) {
            debug(`Failed to parse response: ${responseMatch[1]}`);
            lambdaTest.kill();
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
          // Try to extract result from stdout
          const responseMatch = stdout.match(/Response:\s*(\{[\s\S]*\})/);
          if (responseMatch) {
            try {
              const result = JSON.parse(responseMatch[1]);
              resolve(result);
            } catch (e) {
              reject(new Error(`Failed to parse Lambda response: ${responseMatch[1]}`));
            }
          } else if (code === 0) {
            reject(new Error(`No response found in Lambda output. Exit code: ${code}`));
          } else {
            // Exit code 254 is expected when Lambda Test Tool can't read console input
            // This happens after successful execution with --no-ui
            reject(new Error(`Lambda execution failed with exit code ${code}. stderr: ${stderr}`));
          }
        }
        // If result was already found and resolved, ignore the exit code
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
 * JavaScript interceptors run AFTER VTL request template and BEFORE VTL response template
 */
function createDataSources(handlers) {
  // Load default JavaScript interceptors
  const defaultRequestInterceptor = lambdaConfig.defaultRequestMapping 
    ? loadJavaScriptMapping(lambdaConfig.defaultRequestMapping) 
    : null;
  const defaultResponseInterceptor = lambdaConfig.defaultResponseMapping 
    ? loadJavaScriptMapping(lambdaConfig.defaultResponseMapping) 
    : null;
  
  return lambdaConfig.lambdas.map(lambda => {
    const originalHandler = handlers[lambda.name];
    
    // Find resolver for this lambda to get JS interceptors
    const resolver = lambdaConfig.resolvers.find(r => r.dataSourceName === lambda.name);
    
    if (!resolver) {
      return {
        type: 'AWS_LAMBDA',
        name: lambda.name,
        invoke: originalHandler
      };
    }
    
    // Load JavaScript interceptors (use resolver-specific or defaults)
    // Note: VTL templates are handled by the simulator in the resolver layer
    const requestInterceptor = resolver.requestMapping 
      ? loadJavaScriptMapping(resolver.requestMapping) 
      : defaultRequestInterceptor;
    const responseInterceptor = resolver.responseMapping 
      ? loadJavaScriptMapping(resolver.responseMapping) 
      : defaultResponseInterceptor;
    
    debug(`JS Interceptors for ${lambda.name}:`);
    debug(`  Request: ${resolver.requestMapping || lambdaConfig.defaultRequestMapping || 'none'}`);
    debug(`  Response: ${resolver.responseMapping || lambdaConfig.defaultResponseMapping || 'none'}`);
    
    // Wrap handler with JavaScript interceptors
    // Flow: VTL Request (simulator) → JS Request → Lambda → JS Response → VTL Response (simulator)
    const wrappedHandler = async (payload) => {
      debug(`Executing JS request interceptor for ${lambda.name}`);
      debug(`Payload from VTL:`, payload);
      
      // Apply JavaScript request interceptor
      const interceptedPayload = executeJSRequestInterceptor(requestInterceptor, payload);
      debug(`After JS request interceptor:`, interceptedPayload);
      
      // Invoke original handler
      const result = await originalHandler(interceptedPayload);
      debug(`Lambda result:`, result);
      
      // Apply JavaScript response interceptor
      const interceptedResult = executeJSResponseInterceptor(responseInterceptor, result, payload);
      debug(`After JS response interceptor:`, interceptedResult);
      
      return interceptedResult;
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
 * Uses default VTL templates that pass data through
 * All logic is handled by JavaScript interceptors
 */
function createResolvers() {
  return lambdaConfig.resolvers.map(resolver => {
    debug(`Creating resolver for ${resolver.fieldName}`);
    
    // Default VTL request template - simple pass-through
    // Passes the entire context to the datasource
    const requestTemplate = `{
      "version": "2017-02-28",
      "operation": "Invoke",
      "payload": $util.toJson($context)
    }`;
    
    // Default VTL response template - simple pass-through
    // Returns the result from the datasource
    const responseTemplate = `$util.toJson($context.result)`;
    
    debug(`  Using default VTL templates (pass-through)`);
    debug(`  Logic handled by JS interceptors`);
    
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
