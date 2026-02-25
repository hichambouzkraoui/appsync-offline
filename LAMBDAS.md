# Lambda Functions

This project includes three Lambda functions as datasources for the AppSync simulator.

## Lambda Functions Overview

### 1. JavaScript Lambda (`lambdas/hello-js/`)

**Handler**: `index.handler`  
**Language**: Node.js  
**GraphQL Query**: `helloJS`

Simple Lambda that returns a hello message.

**Response**:
```json
{
  "statusCode": 200,
  "body": "Hello from JavaScript Lambda!"
}
```

**Test**:
```bash
npm run test:js-lambda
```

---

### 2. Hello .NET Lambda (`lambdas/hello-dotnet/`)

**Handler**: `HelloDotNet::HelloDotNet.Function::FunctionHandler`  
**Language**: C# (.NET 8.0)  
**GraphQL Query**: `helloDotNet`

Simple .NET Lambda that returns a hello message.

**Response**:
```json
{
  "StatusCode": 200,
  "Body": "Hello from .NET Lambda!"
}
```

**Build**:
```bash
npm run build:dotnet
```

**Test**:
```bash
npm run test:dotnet-lambda
```

---

### 3. Greeting .NET Lambda (`lambdas/greeting-dotnet/`)

**Handler**: `GreetingLambda::GreetingLambda.Function::FunctionHandler`  
**Language**: C# (.NET 8.0)  
**GraphQL Query**: `greetPerson(name: String!)`

Takes a name parameter and returns a personalized greeting in uppercase.

**Request**:
```json
{
  "Name": "John"
}
```

**Response**:
```json
{
  "StatusCode": 200,
  "Message": "Hello JOHN"
}
```

**Examples**:
- Input: `"John"` → Output: `"Hello JOHN"`
- Input: `"alice"` → Output: `"Hello ALICE"`
- Input: `"World"` → Output: `"Hello WORLD"`

**Build**:
```bash
npm run build:greeting
```

**Test**:
```bash
npm run test:greeting-lambda
```

---

## Building All Lambdas

Build all .NET Lambdas at once:

```bash
npm run build:all
```

## GraphQL Queries

### Query Individual Lambdas

```graphql
# JavaScript Lambda
query {
  helloJS
}

# .NET Hello Lambda
query {
  helloDotNet
}

# .NET Greeting Lambda
query {
  greetPerson(name: "John")
}
```

### Query All Together

```graphql
query {
  helloJS
  helloDotNet
  greetPerson(name: "Alice")
}
```

## Testing with curl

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

## Debugging

Each Lambda can be debugged individually:

### JavaScript Lambda
- Set breakpoints in `lambdas/hello-js/index.js`
- Use "Debug JavaScript Lambda" configuration in VS Code

### .NET Hello Lambda
- Set breakpoints in `lambdas/hello-dotnet/Function.cs`
- Use "Debug .NET Lambda with Test Tool" configuration in VS Code

### .NET Greeting Lambda
- Set breakpoints in `lambdas/greeting-dotnet/Function.cs`
- Use "Debug Greeting Lambda with Test Tool" configuration in VS Code

See [DEBUGGING.md](DEBUGGING.md) for more details.

## Adding New Lambdas

To add a new Lambda function:

1. Create a new folder in `lambdas/`
2. Implement the Lambda handler
3. Add a datasource in `index.js`
4. Add a resolver in `index.js`
5. Update the GraphQL schema in `schema.graphql`
6. Add build/test scripts to `package.json`
7. Update VS Code configurations if needed

## Lambda Invocation Flow

```
GraphQL Request
    ↓
AppSync Simulator
    ↓
Resolver (Request Mapping Template)
    ↓
Lambda Datasource Handler
    ↓
AWS Lambda Test Tool (for .NET) or Direct Invocation (for JS)
    ↓
Lambda Function
    ↓
Response
    ↓
Resolver (Response Mapping Template)
    ↓
GraphQL Response
```
