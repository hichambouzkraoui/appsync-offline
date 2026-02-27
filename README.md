# AppSync Simulator with Lambda Datasources

This project demonstrates using [amplify-appsync-simulator](https://github.com/aws-amplify/amplify-cli/tree/dev/packages/amplify-appsync-simulator) with multiple Lambda datasources using a configuration-driven approach.

**Features:**
- Configuration-driven Lambda management
- Support for JavaScript and .NET Lambdas
- Easy to add new Lambda functions
- Automatic resolver generation
- Debug support for all Lambdas

## 🚀 Quick Start

**TL;DR:**
```bash
npm install
npm run build:all  # ⚠️ IMPORTANT: Build .NET Lambdas first!
npm start
```

Then test with:
```bash
curl -X POST http://localhost:20002/graphql \
  -H "Content-Type: application/json" \
  -H "x-api-key: da2-fakeApiId123456" \
  -d '{"query":"{ helloJS helloDotNet greetPerson(name: \"World\") }"}'
```

## Prerequisites

- Node.js 18+
- .NET 8.0 SDK
- AWS Lambda Test Tool for .NET

### Install AWS Lambda Test Tool

```bash
dotnet tool install -g Amazon.Lambda.TestTool-8.0
```

If already installed, update it:

```bash
dotnet tool update -g Amazon.Lambda.TestTool-8.0
```

## Project Structure

```
.
├── schema.graphql              # GraphQL schema
├── lambdas-config.json         # Lambda and resolver configuration
├── index.js                    # AppSync simulator setup
├── package.json                # Node.js dependencies
├── lambdas/
│   ├── hello-js/
│   │   └── index.js           # JavaScript Lambda function
│   ├── hello-dotnet/
│   │   ├── Function.cs         # .NET Lambda function
│   │   ├── HelloDotNet.csproj  # .NET project file
│   │   └── aws-lambda-tools-defaults.json
│   └── greeting-dotnet/
│       ├── Function.cs         # .NET Greeting Lambda function
│       ├── FunctionBulk.cs     # .NET Bulk Greeting Lambda function
│       ├── GreetingLambda.csproj  # .NET project file
│       └── aws-lambda-tools-defaults.json
├── mappings/
│   ├── *.js                   # JavaScript request/response interceptors
│   └── README.md              # Mapping architecture documentation
├── .vscode/
│   ├── launch.json            # VS Code debug configurations
│   └── tasks.json             # VS Code build tasks
├── README.md
├── CONFIGURATION.md           # Configuration guide
├── ENVIRONMENT-VARIABLES.md   # Environment variables guide
├── DEFAULT-MAPPINGS.md        # Default mappings guide
└── DEBUGGING.md               # Comprehensive debugging guide
```

## Setup

### 1. Install Node.js dependencies

```bash
npm install
```

### 2. Build .NET Lambdas

**IMPORTANT:** Build all .NET Lambdas before starting the simulator:

```bash
# Build all .NET Lambdas
npm run build:all

# Or build individually
npm run build:dotnet
npm run build:greeting
```

This compiles the .NET Lambdas into executables that will be invoked by the simulator.

**Note:** If you get errors about missing DLLs or paths, make sure you've built the .NET Lambdas first.

### 3. Test Lambdas Standalone (Optional)

You can test the .NET Lambdas independently before running the simulator:

```bash
# Test hello-dotnet Lambda
npm run test:dotnet-lambda

# Test greeting-dotnet Lambda
npm run test:greeting-lambda
```

## Run the Simulator

```bash
npm start
```

This will:
1. Initialize the AppSync simulator
2. Register both Lambda datasources (JavaScript and compiled .NET)
3. Start a GraphQL server on http://localhost:20002/graphql
4. Keep the server running (press Ctrl+C to stop)

The .NET Lambda is actually invoked as a separate process using `dotnet` runtime, not simulated.

## Test the API

The simulator will display the GraphQL endpoint URL when it starts (e.g., `http://localhost:20002/graphql` or your local IP).

### Using curl

```bash
# Test JavaScript Lambda
curl -X POST http://localhost:20002/graphql \
  -H "Content-Type: application/json" \
  -H "x-api-key: da2-fakeApiId123456" \
  -d '{"query":"{ helloJS }"}'

# Test .NET Lambda
curl -X POST http://localhost:20002/graphql \
  -H "Content-Type: application/json" \
  -H "x-api-key: da2-fakeApiId123456" \
  -d '{"query":"{ helloDotNet }"}'

# Test both
curl -X POST http://localhost:20002/graphql \
  -H "Content-Type: application/json" \
  -H "x-api-key: da2-fakeApiId123456" \
  -d '{"query":"{ helloJS helloDotNet }"}'
```

### Using the test scripts

```bash
# Test .NET Lambdas with Lambda Test Tool
npm run test:dotnet-lambda
npm run test:greeting-lambda
```

### Using GraphQL Playground or Postman

- URL: Check the console output for the exact URL (typically `http://localhost:20002/graphql`)
- Add header: `x-api-key: da2-fakeApiId123456`

## How It Works

### JavaScript Lambda
The JavaScript Lambda (`lambdas/hello-js/index.js`) is invoked directly by the simulator as a Node.js function.

### .NET Lambda
The .NET Lambda is invoked using the AWS Lambda Test Tool, which provides a proper Lambda runtime environment:
1. The simulator spawns the `dotnet-lambda-test-tool-8.0` process
2. The event payload is passed as a JSON string via command-line arguments
3. The Lambda Test Tool loads the compiled Lambda, creates a proper Lambda context, and invokes the handler
4. The response is captured from the test tool's output and parsed
5. Lambda logs are captured via the ILambdaContext.Logger

This approach provides a realistic Lambda execution environment with proper context, logging, and error handling - much closer to how Lambda runs in AWS than a simple console app.

### Benefits of Using Lambda Test Tool

- Proper Lambda context with request ID, function name, memory limits, etc.
- Realistic logging through ILambdaContext.Logger
- Environment variable support (AWS_PROFILE, AWS_REGION)
- Proper error handling and exception reporting
- Same serialization behavior as AWS Lambda
- Can test with different payload types and configurations

## GraphQL Schema

The schema defines three queries:
- `helloJS`: Invokes the JavaScript Lambda
- `helloDotNet`: Invokes the .NET Lambda
- `greetPerson(name: String!)`: Invokes the .NET Greeting Lambda with a name parameter and returns "Hello <NAME>" in uppercase

## Testing Queries

You can test the queries programmatically as shown in `index.js`, or integrate with a GraphQL client.

Example queries:

```graphql
query {
  helloJS
}
```

```graphql
query {
  helloDotNet
}
```

```graphql
query {
  greetPerson(name: "John")
}
```

```graphql
query {
  helloJS
  helloDotNet
  greetPerson(name: "Alice")
}
```

## Adding New Lambdas

To add a new Lambda function, simply update `lambdas-config.json`:

1. Add your Lambda configuration to the `lambdas` array
2. Add resolver configuration to the `resolvers` array
3. Update the GraphQL schema
4. Restart the simulator

See [CONFIGURATION.md](CONFIGURATION.md) for detailed instructions.

## References

- [Configuration Guide](CONFIGURATION.md) - How to add and configure Lambda functions
- [Environment Variables Guide](ENVIRONMENT-VARIABLES.md) - Global and per-lambda environment configuration
- [Default Mappings Guide](DEFAULT-MAPPINGS.md) - Global default request/response mappings
- [Debugging Guide](DEBUGGING.md) - Comprehensive guide for debugging the simulator and Lambda functions
- [Mapping Architecture](mappings/README.md) - JavaScript interceptor pipeline documentation
- [amplify-appsync-simulator on GitHub](https://github.com/aws-amplify/amplify-cli/tree/dev/packages/amplify-appsync-simulator)
- [AWS AppSync Documentation](https://docs.aws.amazon.com/appsync/)
- [AWS Lambda Test Tool](https://github.com/aws/aws-lambda-dotnet/tree/master/Tools/LambdaTestTool)

## Debugging

See [DEBUGGING.md](DEBUGGING.md) for a comprehensive guide on debugging the simulator and Lambda functions, including:
- VS Code debug configurations
- Debug logging
- Standalone Lambda testing
- Troubleshooting tips

## Troubleshooting

### .NET Lambda returns null or errors

**Problem:** GraphQL query returns `{"data": {"helloDotNet": null}, "errors": [{}]}`

**Solution:** The .NET Lambdas need to be compiled before running. Build them with:
```bash
npm run build:all
```

The Lambda Test Tool requires the compiled DLL files in `lambdas/*/bin/Debug/net8.0/` to execute the Lambda functions.

### Port already in use

**Problem:** Error `EADDRINUSE: address already in use :::20002`

**Solution:** Kill the existing process:
```bash
lsof -i :20002 | grep LISTEN | awk '{print $2}' | xargs kill -9
```

### Lambda Test Tool not found

**Problem:** Error about `dotnet-lambda-test-tool-8.0` not found

**Solution:** Install the AWS Lambda Test Tool:
```bash
dotnet tool install -g Amazon.Lambda.TestTool-8.0
```
