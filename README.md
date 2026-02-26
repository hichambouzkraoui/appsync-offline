# Apollo + Hot Chocolate + Lambda Handlers

A hybrid GraphQL development environment combining Apollo Server, Hot Chocolate, and AWS Lambda handlers for optimal performance and AWS compatibility.

## Quick Start

```bash
# Install dependencies
npm install

# Build .NET projects
npm run build:all

# Start the server
npm start
```

GraphQL endpoint: `http://localhost:20002/`

## Architecture

```
Apollo Server (Port 20002)
    ↓
Hot Chocolate Servers (Ports 5000+) ← Persistent .NET servers
    ↓
Lambda Handlers (Function.cs) ← AWS-compatible, unchanged
```

**Key Features:**
- ✅ **10-50x faster** than spawning processes per request
- ✅ **AWS Compatible** - Lambda handlers deploy to AWS as-is
- ✅ **Hot Reload** - Watch mode auto-rebuilds and restarts
- ✅ **Multiple Testing Options** - GraphQL, Hot Chocolate, or standalone

## Project Structure

```
.
├── index.js                    # Apollo Server + Hot Chocolate proxy
├── watch.js                    # Development watch mode
├── lambdas-config.json         # Lambda configuration
├── schema.graphql              # GraphQL schema
├── package.json                # Dependencies and scripts
│
├── lambdas/
│   ├── hello-js/
│   │   └── index.js            # JavaScript Lambda handler
│   │
│   ├── hello-dotnet/
│   │   ├── Function.cs         # AWS Lambda handler (unchanged!)
│   │   └── Program.cs          # Hot Chocolate server + Query wrapper
│   │
│   └── greeting-dotnet/
│       ├── Function.cs         # AWS Lambda handler (unchanged!)
│       └── Program.cs          # Hot Chocolate server + Query wrapper
```

## Available Queries

```graphql
query {
  helloJS
  helloDotNet
  greetPerson(name: "John")
}
```

## Development

### Watch Mode (Recommended)

Automatically rebuilds and restarts on file changes:

```bash
npm run dev
```

### Debug Mode

Enable detailed logging:

```bash
npm run dev:debug
```

## Testing

### Test via Apollo Gateway

```bash
curl -X POST http://localhost:20002/ \
  -H "Content-Type: application/json" \
  -d '{"query":"{ helloJS }"}'
```

### Test Hot Chocolate Server Directly

```bash
curl -X POST http://localhost:5000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ helloDotNet }"}'
```

### Run All Tests

```bash
npm run test:queries
```

## How It Works

### .NET Lambda Flow

1. GraphQL query → Apollo Server (port 20002)
2. Apollo proxies to Hot Chocolate server (port 5000/5001)
3. Hot Chocolate Query method invokes Lambda handler
4. Lambda handler executes (standard AWS Lambda code)
5. Response flows back through the chain

**Benefits:**
- Hot Chocolate servers stay running (no process spawn)
- Lambda handlers work on AWS without changes
- Fast iteration (5-20ms vs 100-500ms)

### JavaScript Lambda Flow

1. GraphQL query → Apollo Server
2. Apollo invokes Lambda handler directly (in-process)
3. Response returned immediately

**Benefits:**
- < 1ms execution time
- No process spawning

## Configuration

### lambdas-config.json

Defines all Lambdas and their GraphQL mappings:

```json
{
  "lambdas": [
    {
      "name": "HelloJSLambda",
      "type": "javascript",
      "handler": "./lambdas/hello-js/index.js",
      "handlerFunction": "handler"
    },
    {
      "name": "HelloDotNetLambda",
      "type": "dotnet",
      "projectPath": "./lambdas/hello-dotnet",
      "port": 5000
    }
  ],
  "resolvers": [
    {
      "typeName": "Query",
      "fieldName": "helloJS",
      "dataSourceName": "HelloJSLambda"
    }
  ]
}
```

## Adding New Lambda

### JavaScript Lambda

1. Create handler:
```javascript
// lambdas/my-lambda/index.js
exports.handler = async (event) => {
  return { body: 'My response' };
};
```

2. Update `lambdas-config.json`:
```json
{
  "name": "MyLambda",
  "type": "javascript",
  "handler": "./lambdas/my-lambda/index.js",
  "handlerFunction": "handler"
}
```

3. Add resolver and update `schema.graphql`

### .NET Lambda

1. Create Lambda handler:
```csharp
// Function.cs
public class Function
{
    public Response FunctionHandler(Request request, ILambdaContext context)
    {
        return new Response { Message = "Hello!" };
    }
}
```

2. Create Hot Chocolate server:
```csharp
// Program.cs
using MyLambda;
using Amazon.Lambda.TestUtilities;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Function>();
builder.Services.AddGraphQLServer().AddQueryType<Query>();
var app = builder.Build();
app.MapGraphQL();
app.Run();

public class Query
{
    public string MyQuery(string input, [Service] Function function)
    {
        var context = new TestLambdaContext { ... };
        var response = function.FunctionHandler(new Request { Input = input }, context);
        return response.Message;
    }
}
```

3. Create `.csproj`:
```xml
<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Amazon.Lambda.Core" Version="2.2.0" />
    <PackageReference Include="Amazon.Lambda.Serialization.SystemTextJson" Version="2.4.0" />
    <PackageReference Include="Amazon.Lambda.TestUtilities" Version="2.0.0" />
    <PackageReference Include="HotChocolate.AspNetCore" Version="13.9.0" />
  </ItemGroup>
</Project>
```

4. Update `lambdas-config.json`:
```json
{
  "name": "MyLambda",
  "type": "dotnet",
  "projectPath": "./lambdas/my-lambda",
  "port": 5002
}
```

5. Build and run:
```bash
npm run build:all
npm start
```

## AWS Deployment

Lambda handlers are 100% AWS-compatible:

```bash
cd lambdas/hello-dotnet
dotnet lambda package
# Deploy to AWS Lambda
```

**Note:** Only `Function.cs` is deployed. `Program.cs` is for local development only.

## Scripts

- `npm start` - Start Apollo Server + Hot Chocolate servers
- `npm run dev` - Start with watch mode
- `npm run start:debug` - Start with debug logging
- `npm run dev:debug` - Watch mode with debug logging
- `npm run build:all` - Build all .NET projects
- `npm run build:dotnet` - Build hello-dotnet
- `npm run build:greeting` - Build greeting-dotnet
- `npm run test:js-lambda` - Test JavaScript Lambda standalone
- `npm run test:queries` - Run all GraphQL query tests

## Debugging

### Debug .NET Lambda

1. Start server: `npm start`
2. Attach debugger to Hot Chocolate process
3. Set breakpoint in `Function.cs`
4. Send GraphQL query
5. Breakpoint hits in Lambda handler

### Debug JavaScript Lambda

1. Start with inspect: `npm run start:inspect`
2. Open Chrome DevTools: `chrome://inspect`
3. Set breakpoint in handler
4. Send GraphQL query

### Debug Apollo Server

1. Set breakpoint in `index.js`
2. Start with inspect: `npm run start:inspect`
3. Attach debugger

## Performance

| Component | Request Time | Notes |
|-----------|-------------|-------|
| JavaScript Lambda | < 1ms | In-process |
| .NET Lambda | 5-20ms | Persistent Hot Chocolate server |
| vs Lambda Test Tool | 100-500ms | Process spawn per request |

**Result: 10-50x faster for .NET Lambdas!**

## Requirements

- Node.js 18+
- .NET 8.0 SDK
- npm or yarn

## Troubleshooting

### Port Already in Use

```bash
# Find process
lsof -i :20002

# Kill process
kill -9 <PID>
```

### .NET Build Errors

```bash
# Clean and rebuild
dotnet clean lambdas/hello-dotnet
dotnet build lambdas/hello-dotnet
```

### Hot Chocolate Server Won't Start

1. Check build: `npm run build:all`
2. Check ports: `lsof -i :5000 -i :5001`
3. Check logs: `npm run start:debug`

## License

MIT
