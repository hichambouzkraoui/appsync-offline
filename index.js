const { ApolloServer } = require('@apollo/server');
const { startStandaloneServer } = require('@apollo/server/standalone');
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

// Track running .NET Hot Chocolate servers
const dotnetServers = new Map();

/**
 * Create JavaScript resolver from Lambda handler
 */
function createJavaScriptResolver(config) {
  const handlerModule = require(join(__dirname, config.handler));
  const handlerFunction = handlerModule[config.handlerFunction];
  
  return async (parent, args, context, info) => {
    debug(`Invoking JavaScript Lambda: ${config.name}`);
    debug('Args:', JSON.stringify(args, null, 2));
    
    // Create Lambda-like event from GraphQL context
    const event = {
      arguments: args,
      info: {
        fieldName: info.fieldName,
        parentTypeName: info.parentType.name
      }
    };
    
    const result = await handlerFunction(event);
    
    debug(`JavaScript Lambda ${config.name} result:`, result);
    
    // Extract body from Lambda response
    return result.body || result.Body || result;
  };
}

/**
 * Create resolver that proxies to Hot Chocolate server
 */
function createDotNetProxyResolver(config) {
  return async (parent, args, context, info) => {
    debug(`Proxying to .NET Hot Chocolate server: ${config.name}`);
    debug('Args:', JSON.stringify(args, null, 2));
    
    const port = config.port;
    const fieldName = info.fieldName;
    
    // Build GraphQL query
    const hasArgs = Object.keys(args).length > 0;
    const argsString = hasArgs 
      ? `(${Object.entries(args).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join(', ')})`
      : '';
    
    const query = `{ ${fieldName}${argsString} }`;
    
    debug(`Sending query to http://localhost:${port}/graphql:`, query);
    
    try {
      const response = await fetch(`http://localhost:${port}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query })
      });
      
      const result = await response.json();
      
      debug(`Response from ${config.name}:`, result);
      
      if (result.errors) {
        throw new Error(result.errors[0].message);
      }
      
      return result.data[fieldName];
    } catch (error) {
      console.error(`Error proxying to ${config.name}:`, error);
      throw error;
    }
  };
}

/**
 * Start a Hot Chocolate .NET server
 */
async function startDotNetServer(config) {
  return new Promise((resolve, reject) => {
    debug(`Starting .NET Hot Chocolate server: ${config.name}`);
    
    const projectPath = join(__dirname, config.projectPath);
    const port = config.port || 5000;
    
    debug('Project path:', projectPath);
    debug('Port:', port);
    
    // Start the Hot Chocolate server
    const dotnetProcess = spawn('dotnet', ['run', '--no-build'], {
      cwd: projectPath,
      env: {
        ...process.env,
        ASPNETCORE_URLS: `http://localhost:${port}`,
        DEBUG: DEBUG ? 'true' : 'false'
      }
    });
    
    let started = false;
    
    dotnetProcess.stdout.on('data', (data) => {
      const output = data.toString();
      if (DEBUG) {
        process.stdout.write(`[${config.name}] ${output}`);
      }
      
      // Check if server has started
      if (!started && (output.includes('Now listening on') || output.includes('Application started'))) {
        started = true;
        dotnetServers.set(config.name, { process: dotnetProcess, port });
        debug(`${config.name} started on port ${port}`);
        resolve({ name: config.name, url: `http://localhost:${port}/graphql`, port });
      }
    });
    
    dotnetProcess.stderr.on('data', (data) => {
      const output = data.toString();
      if (DEBUG) {
        process.stderr.write(`[${config.name} ERROR] ${output}`);
      }
    });
    
    dotnetProcess.on('close', (code) => {
      debug(`${config.name} process exited with code:`, code);
      dotnetServers.delete(config.name);
      
      if (!started) {
        reject(new Error(`${config.name} failed to start (exit code: ${code})`));
      }
    });
    
    // Timeout after 10 seconds
    setTimeout(() => {
      if (!started) {
        dotnetProcess.kill();
        reject(new Error(`${config.name} startup timeout`));
      }
    }, 10000);
  });
}

/**
 * Stop all .NET servers
 */
function stopDotNetServers() {
  for (const [name, server] of dotnetServers.entries()) {
    debug(`Stopping .NET server: ${name}`);
    server.process.kill();
  }
  dotnetServers.clear();
}

/**
 * Build resolvers for all Lambdas
 */
function buildResolvers() {
  const resolvers = {
    Query: {}
  };
  
  for (const resolver of lambdaConfig.resolvers) {
    const lambda = lambdaConfig.lambdas.find(l => l.name === resolver.dataSourceName);
    
    if (!lambda) {
      console.warn(`Lambda not found for resolver: ${resolver.dataSourceName}`);
      continue;
    }
    
    if (lambda.type === 'javascript') {
      resolvers.Query[resolver.fieldName] = createJavaScriptResolver(lambda);
    } else if (lambda.type === 'dotnet') {
      resolvers.Query[resolver.fieldName] = createDotNetProxyResolver(lambda);
    }
  }
  
  return resolvers;
}

async function startServer() {
  debug('Starting Apollo Server with Hot Chocolate backends...');
  
  try {
    // Start .NET Hot Chocolate servers first
    const dotnetLambdas = lambdaConfig.lambdas.filter(l => l.type === 'dotnet');
    
    if (dotnetLambdas.length > 0) {
      console.log('\n🔨 Starting .NET Hot Chocolate servers (invoking Lambda handlers)...');
      
      const dotnetServersStarted = await Promise.all(
        dotnetLambdas.map(lambda => startDotNetServer(lambda))
      );
      
      console.log(`✅ Started ${dotnetServersStarted.length} .NET server(s):`);
      dotnetServersStarted.forEach(sg => {
        console.log(`   - ${sg.name}: ${sg.url}`);
      });
    }
    
    // Load schema
    const schema = readFileSync(join(__dirname, 'schema.graphql'), 'utf8');
    debug('Loaded GraphQL schema');
    
    // Build resolvers
    const resolvers = buildResolvers();
    debug('Built resolvers:', Object.keys(resolvers.Query));
    
    // Create Apollo Server
    const server = new ApolloServer({
      typeDefs: schema,
      resolvers,
      introspection: true
    });
    
    const port = 20002;
    const { url } = await startStandaloneServer(server, {
      listen: { port }
    });
    
    console.log(`\n✅ Apollo Server started successfully!`);
    console.log(`🚀 GraphQL endpoint: ${url}`);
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
    console.log(`  curl -X POST ${url} \\`);
    console.log(`    -H "Content-Type: application/json" \\`);
    console.log(`    -d '{"query":"{ helloJS }"}'`);
    console.log('\nPress Ctrl+C to stop the server\n');
    
    debug('Apollo Server ready and listening');
    
  } catch (error) {
    console.error('Failed to start server:', error);
    stopDotNetServers();
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down servers...');
  stopDotNetServers();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Shutting down servers...');
  stopDotNetServers();
  process.exit(0);
});

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  stopDotNetServers();
  process.exit(1);
});
