# Debug Quick Start

Quick reference for debugging the AppSync simulator and Lambda functions.

## Quick Commands

```bash
# Start with debug logging
DEBUG=true npm start

# Test JavaScript Lambda standalone
npm run test:js-lambda

# Test .NET Lambda with Test Tool UI
npm run test:dotnet-lambda

# Start with Node.js debugger (wait for attach)
npm run start:inspect-brk

# Build .NET Lambda
npm run build:dotnet
```

## VS Code Debugging (F5)

1. **Debug AppSync Simulator** - Debug the main server
2. **Debug JavaScript Lambda** - Debug JS Lambda standalone
3. **Debug .NET Lambda with Test Tool** - Debug .NET Lambda with proper runtime

## Debug Output Examples

### JavaScript Lambda Debug Output
```
[JS Lambda DEBUG] 2026-02-25T00:05:18.097Z Handler invoked
[JS Lambda DEBUG] 2026-02-25T00:05:18.097Z Event: {...}
[JS Lambda DEBUG] 2026-02-25T00:05:18.097Z Returning response: {...}
```

### .NET Lambda Debug Output
```
Level = Information, Message = === Lambda Invocation Started ===
Level = Information, Message = Request ID: 09cd3b71-9977-4fa3-893a-5d345ba5d901
Level = Information, Message = Function Name: HelloDotNet::HelloDotNet.Function::FunctionHandler
Level = Information, Message = .NET Lambda invoked with input: {...}
Level = Information, Message = Returning response: {...}
Level = Information, Message = === Lambda Invocation Completed ===
```

### Simulator Debug Output
```
[DEBUG] 2026-02-24T23:55:31.150Z Starting AppSync Simulator...
[DEBUG] 2026-02-24T23:55:31.153Z Loaded GraphQL schema
[DEBUG] 2026-02-24T23:55:31.160Z Initializing simulator with config...
[DEBUG] 2026-02-24T23:55:31.184Z Starting simulator server...
[DEBUG] 2026-02-24T23:55:31.190Z Simulator ready and listening
```

## Breakpoint Locations

### JavaScript Lambda
- `lambdas/hello-js/index.js` - Line 10 (handler function)

### .NET Lambda
- `lambdas/hello-dotnet/Function.cs` - Line 12 (FunctionHandler method)

### Simulator
- `index.js` - Line 70 (dotnetLambdaHandler)
- `index.js` - Line 130 (startSimulator)

## Common Debug Scenarios

### Debug a failing Lambda
1. Test standalone first: `npm run test:js-lambda` or `npm run test:dotnet-lambda`
2. If it works standalone, enable debug mode: `DEBUG=true npm start`
3. Make a request and review logs
4. Set breakpoints and debug with F5

### Debug resolver mapping
1. Enable debug mode: `DEBUG=true npm start`
2. Check the event payload in logs
3. Verify the response structure matches the mapping template

### Debug .NET Lambda context
1. Start Lambda Test Tool: `npm run test:dotnet-lambda`
2. Review context information in logs (Request ID, Memory, etc.)
3. Set breakpoints in Function.cs
4. Use "Debug .NET Lambda with Test Tool" in VS Code

## See Also

- [DEBUGGING.md](DEBUGGING.md) - Full debugging guide
- [README.md](README.md) - Project documentation
