# Debugging Guide

This guide explains how to debug the AppSync simulator and Lambda functions.

## Table of Contents

- [Debugging the AppSync Simulator](#debugging-the-appsync-simulator)
- [Debugging JavaScript Lambda](#debugging-javascript-lambda)
- [Debugging .NET Lambda](#debugging-net-lambda)
- [Debug Scripts](#debug-scripts)
- [VS Code Debug Configurations](#vs-code-debug-configurations)

## Debugging the AppSync Simulator

### Enable Debug Logging

Run the simulator with debug logging enabled:

```bash
npm run start:debug
```

This will show detailed logs including:
- Simulator initialization steps
- Lambda invocation details
- Event payloads
- Response data

### Debug with VS Code

1. Open the project in VS Code
2. Set breakpoints in `index.js`
3. Press F5 or select "Debug AppSync Simulator" from the debug panel
4. The simulator will start with the debugger attached

### Debug with Node Inspector

Start the simulator with Node.js inspector:

```bash
# Start and wait for debugger to attach
npm run start:inspect-brk

# Or start without waiting
npm run start:inspect
```

Then open Chrome and navigate to `chrome://inspect` to attach the debugger.

### Attach to Running Process

1. Start the simulator normally: `npm start`
2. In VS Code, select "Attach to AppSync Simulator" from the debug panel
3. The debugger will attach to the running process on port 9229

## Debugging JavaScript Lambda

### Standalone Testing

Test the JavaScript Lambda without the simulator:

```bash
npm run test:js-lambda
```

This runs the Lambda with a sample event and shows the response.

### Debug with VS Code

1. Open `lambdas/hello-js/index.js`
2. Set breakpoints in the handler function
3. Select "Debug JavaScript Lambda" from the debug panel
4. Press F5 to start debugging

### Debug During Simulator Execution

1. Start the simulator in debug mode: `npm run start:debug`
2. Set breakpoints in `lambdas/hello-js/index.js`
3. Make a GraphQL request to trigger the Lambda
4. The debugger will pause at your breakpoints

### Enable Lambda Debug Logging

The JavaScript Lambda respects the `DEBUG` environment variable:

```bash
DEBUG=true npm start
```

## Debugging .NET Lambda

### Using AWS Lambda Test Tool (Recommended)

The Lambda Test Tool provides a web UI for testing and debugging:

```bash
npm run test:dotnet-lambda
```

This will:
1. Open a web browser with the Lambda Test Tool UI
2. Allow you to select the function handler
3. Provide a JSON editor for the event payload
4. Show execution results and logs

### Debug with VS Code

#### Option 1: Debug with Lambda Test Tool

1. Open `lambdas/hello-dotnet/Function.cs`
2. Set breakpoints in the `FunctionHandler` method
3. Select "Debug .NET Lambda with Test Tool" from the debug panel
4. Press F5 to start debugging
5. The Lambda Test Tool will start with the debugger attached

#### Option 2: Debug Standalone

1. Open `lambdas/hello-dotnet/Function.cs`
2. Set breakpoints in the `FunctionHandler` method
3. Select "Debug .NET Lambda" from the debug panel
4. Press F5 to start debugging

### View Lambda Logs

The .NET Lambda logs detailed information through `ILambdaContext.Logger`:

- Request ID
- Function name and version
- Memory limits
- Remaining execution time
- Input payload
- Response data

These logs are visible in:
- Lambda Test Tool output
- Simulator console (when running with `DEBUG=true`)
- CloudWatch Logs (when deployed to AWS)

### Debugging Tips for .NET

1. **Use ILambdaContext.Logger**: Always log through the context logger for proper log capture
2. **Check Lambda Test Tool output**: The tool shows detailed execution information
3. **Verify serialization**: Ensure your input/output types serialize correctly with System.Text.Json
4. **Test locally first**: Use the Lambda Test Tool before testing with the simulator

## Debug Scripts

### Available npm Scripts

```bash
# Start simulator normally
npm start

# Start with debug logging
npm run start:debug

# Start with Node.js inspector (wait for debugger)
npm run start:inspect-brk

# Start with Node.js inspector (don't wait)
npm run start:inspect

# Build .NET Lambda
npm run build:dotnet

# Test JavaScript Lambda standalone
npm run test:js-lambda

# Test .NET Lambda with Test Tool
npm run test:dotnet-lambda
```

## VS Code Debug Configurations

The project includes several debug configurations in `.vscode/launch.json`:

### 1. Debug AppSync Simulator
Starts the simulator with the debugger attached. Use this to debug the main server code.

### 2. Debug JavaScript Lambda
Runs the JavaScript Lambda test harness with the debugger. Use this to debug the Lambda handler in isolation.

### 3. Debug .NET Lambda
Runs the .NET Lambda directly with the debugger. Use this for basic .NET debugging.

### 4. Debug .NET Lambda with Test Tool
Runs the Lambda Test Tool with the debugger attached. Use this to debug the Lambda in a realistic runtime environment.

### 5. Attach to AppSync Simulator
Attaches to an already running simulator process. Use this to debug a running server without restarting.

### 6. Debug Full Stack (Compound)
Starts the AppSync Simulator with debugging enabled. Use this as the main debug configuration.

## Debugging Workflow

### Typical Debugging Session

1. **Start with debug logging**:
   ```bash
   npm run start:debug
   ```

2. **Make a test request**:
   ```bash
   ./test-queries.sh
   ```

3. **Review logs** to identify issues

4. **Set breakpoints** in the relevant code

5. **Restart with debugger** using VS Code (F5)

6. **Step through code** to find the issue

### Debugging Lambda Issues

1. **Test Lambda standalone** first:
   ```bash
   npm run test:js-lambda
   npm run test:dotnet-lambda
   ```

2. **If Lambda works standalone**, debug the simulator integration

3. **If Lambda fails standalone**, debug the Lambda handler directly

### Common Issues

#### JavaScript Lambda not responding
- Check if the handler is exported correctly
- Verify the event structure matches expectations
- Enable debug logging to see the event payload

#### .NET Lambda not responding
- Ensure the Lambda is built: `npm run build:dotnet`
- Check the handler path in `aws-lambda-tools-defaults.json`
- Verify the Lambda Test Tool is installed
- Review Lambda Test Tool output for errors

#### Simulator not starting
- Check if port 20002 is already in use
- Verify the GraphQL schema is valid
- Review resolver configurations
- Check data source configurations

## Additional Resources

- [AWS Lambda Test Tool Documentation](https://github.com/aws/aws-lambda-dotnet/tree/master/Tools/LambdaTestTool)
- [Node.js Debugging Guide](https://nodejs.org/en/docs/guides/debugging-getting-started/)
- [VS Code Debugging](https://code.visualstudio.com/docs/editor/debugging)
- [AppSync Resolver Mapping Templates](https://docs.aws.amazon.com/appsync/latest/devguide/resolver-mapping-template-reference.html)
