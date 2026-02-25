# Quick Start Guide

Get the AppSync simulator running in 3 steps:

## 1. Install Dependencies

```bash
npm install
```

## 2. Build .NET Lambdas

**⚠️ IMPORTANT:** You must build all .NET Lambdas before starting the simulator!

```bash
npm run build:all
```

This will build:
- `lambdas/hello-dotnet/` → HelloDotNet Lambda
- `lambdas/greeting-dotnet/` → Greeting Lambda

## 3. Start the Simulator

### Option A: Development Mode (Recommended)

```bash
npm run dev
```

This will:
- Build all .NET Lambdas automatically
- Start the simulator
- Watch for changes and auto-reload

### Option B: Production Mode

```bash
npm start
```

This starts the simulator without watching for changes.

You should see:

```
✅ AppSync Simulator started successfully!
🚀 GraphQL endpoint: http://localhost:20002/graphql
🔑 API Key: da2-fakeApiId123456

📦 Loaded Lambdas:
   - HelloJSLambda (javascript): Simple JavaScript Lambda that returns a hello message
   - HelloDotNetLambda (dotnet): .NET Lambda that returns a hello message
   - GreetingDotNetLambda (dotnet): .NET Lambda that greets a person by name in uppercase

🔗 Available Queries:
   - helloJS → HelloJSLambda
   - helloDotNet → HelloDotNetLambda
   - greetPerson → GreetingDotNetLambda
```

## 4. Test Queries

```bash
# Test JavaScript Lambda
curl -X POST http://localhost:20002/graphql \
  -H "Content-Type: application/json" \
  -H "x-api-key: da2-fakeApiId123456" \
  -d '{"query":"{ helloJS }"}'

# Test .NET Hello Lambda
curl -X POST http://localhost:20002/graphql \
  -H "Content-Type: application/json" \
  -H "x-api-key: da2-fakeApiId123456" \
  -d '{"query":"{ helloDotNet }"}'

# Test Greeting Lambda
curl -X POST http://localhost:20002/graphql \
  -H "Content-Type: application/json" \
  -H "x-api-key: da2-fakeApiId123456" \
  -d '{"query":"{ greetPerson(name: \"John\") }"}'
```

Or use the test script:

```bash
./test-queries.sh
```

## Troubleshooting

### Error: "Could not find a part of the path"

This means a .NET Lambda hasn't been built. Run:

```bash
npm run build:all
```

### Error: "address already in use"

Port 20002 is already in use. Kill the existing process:

```bash
lsof -ti:20002 | xargs kill -9
```

Then restart the simulator.

### Error: "dotnet-lambda-test-tool-8.0: command not found"

Install the AWS Lambda Test Tool:

```bash
dotnet tool install -g Amazon.Lambda.TestTool-8.0
```

## Next Steps

- [CONFIGURATION.md](CONFIGURATION.md) - Learn how to add new Lambda functions
- [DEBUGGING.md](DEBUGGING.md) - Debug your Lambda functions
- [LAMBDAS.md](LAMBDAS.md) - Detailed Lambda documentation
