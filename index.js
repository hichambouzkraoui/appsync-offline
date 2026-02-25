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
 * Create a JavaScript Lambda handler
 */
function createJavaScriptHandler(config) {
  const handlerModule = require(join(__dirname, config.handler));
  const handlerFunction = handlerModule[config.handlerFunction];
  
  return async (event) => {
    debug(`Invoking JavaScript Lambda: ${config.name}`);
    debug('Event:', JSON.stringify(event, null, 2));
    
    const result = await handlerFunction(event);
    
    debug(`JavaScript Lambda ${config.name} result:`, result);
    return result;
  };
}

/**
 * Create a .NET Lambda handler using AWS Lambda Test Tool
 */
function createDotNetHandler(config) {
  return async (event) => {
    debug(`Invoking .NET Lambda: ${config.name}`);
    debug('Event:', JSON.stringify(event, null, 2));
    
    return new Promise((resolve, reject) => {
      const projectPath = join(__dirname, config.projectPath);
      const eventJson = JSON.stringify(event);
      
      debug('Project path:', projectPath);
      debug('Event JSON:', eventJson);
      
      // Invoke using AWS Lambda Test Tool
      const lambdaTest = spawn('dotnet-lambda-test-tool-8.0', [
        '--no-ui',
        '--path', projectPath,
        '--payload', eventJson,
        '--pause-exit', 'false'
      ]);
      
      let stdout = '';
      let stderr = '';
      
      lambdaTest.stdout.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        if (DEBUG) {
          process.stderr.write(`[${config.name} stdout] ${output}`);
        }
      });
      
      lambdaTest.stderr.on('data', (data) => {
        const output = data.toString();
        stderr += output;
        if (DEBUG) {
          process.stderr.write(`[${config.name} stderr] ${output}`);
        }
      });
      
      lambdaTest.on('close', (code) => {
        debug(`${config.name} Test Tool exited with code:`, code);
        
        if (code !== 0) {
          // Check for common errors
          if (stdout.includes('Could not find a part of the path') || stdout.includes('bin/Debug/net8.0')) {
            console.error(`\n❌ ${config.name} has not been built!`);
            console.error(`   Run: npm run build:all`);
            console.error(`   Or: dotnet build ${config.projectPath}\n`);
          } else {
            console.error(`${config.name} Test Tool stderr:`, stderr);
          }
          reject(new Error(`Lambda Test Tool exited with code ${code}`));
          return;
        }
        
        try {
          // Extract the response from the Lambda Test Tool output
          const responseMatch = stdout.match(/Response:\s*(\{.*\})/s);
          if (responseMatch) {
            const result = JSON.parse(responseMatch[1]);
            debug(`${config.name} result:`, result);
            resolve(result);
          } else {
            console.error('Could not find Response in output:', stdout);
            reject(new Error('Failed to parse Lambda Test Tool output'));
          }
        } catch (error) {
          console.error(`${config.name} Test Tool stdout:`, stdout);
          console.error(`${config.name} Test Tool stderr:`, stderr);
          reject(error);
        }
      });
    });
  };
}

/**
 * Create Lambda handlers based on configuration
 */
function createLambdaHandlers() {
  const handlers = {};
  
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
  return lambdaConfig.lambdas.map(lambda => ({
    type: 'AWS_LAMBDA',
    name: lambda.name,
    invoke: handlers[lambda.name]
  }));
}

/**
 * Generate VTL mapping template for request
 */
function generateRequestMappingTemplate(mapping) {
  if (mapping.payloadType === 'context') {
    return `{
      "version": "${mapping.version}",
      "operation": "${mapping.operation}",
      "payload": $util.toJson($context)
    }`;
  } else if (mapping.payloadType === 'custom') {
    // Build custom payload
    const payloadEntries = Object.entries(mapping.payload).map(([key, value]) => {
      // Check if value is a VTL expression (starts with $)
      if (value.startsWith('$')) {
        return `"${key}": $util.toJson(${value})`;
      } else {
        return `"${key}": "${value}"`;
      }
    });
    
    return `{
      "version": "${mapping.version}",
      "operation": "${mapping.operation}",
      "payload": {
        ${payloadEntries.join(',\n        ')}
      }
    }`;
  }
  
  return `{
    "version": "${mapping.version}",
    "operation": "${mapping.operation}"
  }`;
}

/**
 * Generate VTL mapping template for response
 */
function generateResponseMappingTemplate(mapping) {
  if (mapping.path) {
    // Navigate the path (e.g., "result.Body" becomes "$context.result.Body")
    const fullPath = `$context.${mapping.path}`;
    return `$util.toJson(${fullPath})`;
  }
  
  return `$util.toJson($context.result)`;
}

/**
 * Create AppSync resolvers from configuration
 */
function createResolvers() {
  return lambdaConfig.resolvers.map(resolver => ({
    kind: 'UNIT',
    typeName: resolver.typeName,
    fieldName: resolver.fieldName,
    dataSourceName: resolver.dataSourceName,
    requestMappingTemplate: generateRequestMappingTemplate(resolver.requestMapping),
    responseMappingTemplate: generateResponseMappingTemplate(resolver.responseMapping)
  }));
}

async function startSimulator() {
  debug('Starting AppSync Simulator...');
  
  const schema = readFileSync(join(__dirname, 'schema.graphql'), 'utf8');
  debug('Loaded GraphQL schema');
  
  // Create Lambda handlers
  debug('Creating Lambda handlers from configuration...');
  const handlers = createLambdaHandlers();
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

startSimulator().catch((error) => {
  console.error('Failed to start simulator:', error);
  process.exit(1);
});
