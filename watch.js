#!/usr/bin/env node

/**
 * Watch script for Lambda development
 * - Watches for changes in Lambda files
 * - Rebuilds .NET Lambdas automatically
 * - Restarts the AppSync simulator
 */

const { spawn } = require('child_process');
const { watch } = require('fs');
const { join } = require('path');
const { readFileSync } = require('fs');

// Load Lambda configuration
const lambdaConfig = JSON.parse(readFileSync(join(__dirname, 'lambdas-config.json'), 'utf8'));

let simulatorProcess = null;
let buildQueue = new Set();
let buildTimeout = null;
let isBuilding = false;

const DEBOUNCE_DELAY = 1000; // Wait 1 second after last change before rebuilding

console.log('🔍 Starting Lambda watch mode...\n');

/**
 * Start the AppSync simulator
 */
function startSimulator() {
  if (simulatorProcess) {
    console.log('🔄 Restarting simulator...');
    simulatorProcess.kill();
  }

  console.log('🚀 Starting AppSync simulator...');
  simulatorProcess = spawn('node', ['index.js'], {
    stdio: 'inherit',
    env: { ...process.env, DEBUG: process.env.DEBUG || 'false' }
  });

  simulatorProcess.on('error', (error) => {
    console.error('❌ Failed to start simulator:', error);
  });

  simulatorProcess.on('exit', (code) => {
    if (code !== null && code !== 0 && code !== 143) { // 143 is SIGTERM
      console.error(`❌ Simulator exited with code ${code}`);
    }
  });
}

/**
 * Build a .NET Lambda project
 */
function buildDotNetLambda(projectPath) {
  return new Promise((resolve, reject) => {
    console.log(`🔨 Building ${projectPath}...`);
    
    const build = spawn('dotnet', ['build', projectPath, '--nologo', '-v', 'q'], {
      stdio: 'pipe'
    });

    let output = '';
    let errorOutput = '';

    build.stdout.on('data', (data) => {
      output += data.toString();
    });

    build.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    build.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ Built ${projectPath}`);
        resolve();
      } else {
        console.error(`❌ Failed to build ${projectPath}`);
        if (errorOutput) console.error(errorOutput);
        if (output) console.error(output);
        reject(new Error(`Build failed with code ${code}`));
      }
    });
  });
}

/**
 * Build all queued .NET Lambdas
 */
async function processBuildQueue() {
  if (isBuilding || buildQueue.size === 0) {
    return;
  }

  isBuilding = true;
  const projects = Array.from(buildQueue);
  buildQueue.clear();

  console.log(`\n📦 Building ${projects.length} .NET Lambda(s)...`);

  try {
    for (const projectPath of projects) {
      await buildDotNetLambda(projectPath);
    }
    console.log('✅ All builds completed\n');
    startSimulator();
  } catch (error) {
    console.error('❌ Build failed:', error.message);
    console.log('⏸️  Simulator not restarted due to build errors\n');
  } finally {
    isBuilding = false;
  }
}

/**
 * Queue a .NET Lambda for rebuild
 */
function queueBuild(projectPath) {
  console.log(`📋 Queued for build: ${projectPath}`);
  buildQueue.add(projectPath);
  
  // Debounce: wait for more changes before building
  if (buildTimeout) {
    clearTimeout(buildTimeout);
    console.log(`⏱️  Debouncing... (waiting ${DEBOUNCE_DELAY}ms for more changes)`);
  }
  
  buildTimeout = setTimeout(() => {
    buildTimeout = null;
    processBuildQueue();
  }, DEBOUNCE_DELAY);
}

/**
 * Handle file change
 */
function handleFileChange(filename, lambdaConfig, watchPath, lambda) {
  console.log(`📝 Changed: ${filename}`);

  // Check if it's a .NET Lambda file
  if (filename.endsWith('.cs') || filename.endsWith('.csproj')) {
    // If we have the lambda context from the watcher, use it directly
    if (lambda && lambda.type === 'dotnet') {
      const fs = require('fs');
      const projectDir = join(__dirname, lambda.projectPath);

      try {
        const files = fs.readdirSync(projectDir);
        const csprojFile = files.find(f => f.endsWith('.csproj'));

        if (csprojFile) {
          const fullPath = join(projectDir, csprojFile);
          console.log(`🎯 Detected change in ${lambda.name}`);
          queueBuild(fullPath);
        } else {
          console.warn(`⚠️  No .csproj file found in ${projectDir}`);
        }
      } catch (error) {
        console.error(`❌ Error reading project directory ${projectDir}:`, error.message);
      }
    }
  }
  // Check if it's a JavaScript Lambda file
  else if (filename.endsWith('.js') && (lambda?.type === 'javascript' || filename.includes('lambdas/'))) {
    console.log('🔄 JavaScript Lambda changed, restarting simulator...');
    // Clear any pending builds
    if (buildTimeout) {
      clearTimeout(buildTimeout);
      buildTimeout = null;
    }
    buildQueue.clear();
    startSimulator();
  }
  // Check if it's the configuration file
  else if (filename.includes('lambdas-config.json') || filename.includes('schema.graphql')) {
    console.log('🔄 Configuration changed, restarting simulator...');
    // Clear any pending builds
    if (buildTimeout) {
      clearTimeout(buildTimeout);
      buildTimeout = null;
    }
    buildQueue.clear();
    startSimulator();
  }
}

/**
 * Watch Lambda directories
 */
function watchLambdas() {
  const watchedDirs = new Set();
  
  // Watch each Lambda directory
  for (const lambda of lambdaConfig.lambdas) {
    let watchPath;
    
    if (lambda.type === 'javascript') {
      // Watch the directory containing the handler
      const handlerPath = join(__dirname, lambda.handler);
      const handlerDir = require('path').dirname(handlerPath);
      watchPath = handlerDir;
    } else if (lambda.type === 'dotnet') {
      watchPath = join(__dirname, lambda.projectPath);
    }
    
    if (watchPath && !watchedDirs.has(watchPath)) {
      watchedDirs.add(watchPath);
      
      console.log(`👀 Watching: ${watchPath.replace(__dirname + '/', '')}`);
      
      try {
        watch(watchPath, { recursive: true }, (eventType, filename) => {
          if (filename) {
            // Ignore build output and temp files
            if (filename.includes('bin/') || 
                filename.includes('obj/') || 
                filename.includes('node_modules/') ||
                filename.startsWith('.') ||
                filename.includes('.swp') ||
                filename.includes('~')) {
              return;
            }
            
            // Pass the full context: watchPath and filename
            handleFileChange(filename, lambdaConfig, watchPath, lambda);
          }
        });
      } catch (error) {
        console.error(`❌ Failed to watch ${watchPath}:`, error.message);
      }
    }
  }
  
  // Watch configuration files
  console.log('👀 Watching: lambdas-config.json');
  try {
    watch(join(__dirname, 'lambdas-config.json'), (eventType, filename) => {
      if (filename) {
        handleFileChange(filename, lambdaConfig, __dirname, null);
      }
    });
  } catch (error) {
    console.error('❌ Failed to watch lambdas-config.json:', error.message);
  }
  
  console.log('👀 Watching: schema.graphql');
  try {
    watch(join(__dirname, 'schema.graphql'), (eventType, filename) => {
      if (filename) {
        handleFileChange(filename, lambdaConfig, __dirname, null);
      }
    });
  } catch (error) {
    console.error('❌ Failed to watch schema.graphql:', error.message);
  }
}

/**
 * Build all .NET Lambdas on startup
 */
async function initialBuild() {
  const dotnetLambdas = lambdaConfig.lambdas.filter(l => l.type === 'dotnet');
  
  if (dotnetLambdas.length === 0) {
    console.log('ℹ️  No .NET Lambdas to build\n');
    return;
  }
  
  console.log(`📦 Building ${dotnetLambdas.length} .NET Lambda(s) on startup...\n`);
  
  for (const lambda of dotnetLambdas) {
    const fs = require('fs');
    const path = require('path');
    const projectDir = join(__dirname, lambda.projectPath);
    
    try {
      const files = fs.readdirSync(projectDir);
      const csprojFile = files.find(f => f.endsWith('.csproj'));
      
      if (csprojFile) {
        await buildDotNetLambda(join(projectDir, csprojFile));
      }
    } catch (error) {
      console.error(`❌ Failed to build ${lambda.name}:`, error.message);
    }
  }
  
  console.log('✅ Initial build completed\n');
}

/**
 * Main function
 */
async function main() {
  // Build all .NET Lambdas first
  await initialBuild();
  
  // Start the simulator
  startSimulator();
  
  // Start watching for changes
  console.log('');
  watchLambdas();
  
  console.log('\n✅ Watch mode active!');
  console.log('💡 Edit Lambda files to trigger rebuild and reload');
  console.log('🛑 Press Ctrl+C to stop\n');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Stopping watch mode...');
  if (simulatorProcess) {
    simulatorProcess.kill();
  }
  process.exit(0);
});

process.on('SIGTERM', () => {
  if (simulatorProcess) {
    simulatorProcess.kill();
  }
  process.exit(0);
});

// Start
main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
