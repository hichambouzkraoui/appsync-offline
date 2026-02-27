# Configuration Guide

The AppSync simulator uses a configuration-driven approach to manage Lambda functions and resolvers. This makes it easy to add, remove, or modify Lambda datasources without changing the core code.

## Configuration File

The main configuration file is `lambdas-config.json` in the project root.

## Structure

```json
{
  "lambdas": [...],
  "resolvers": [...]
}
```

## Lambda Configuration

### JavaScript Lambda

```json
{
  "name": "HelloJSLambda",
  "type": "javascript",
  "handler": "./lambdas/hello-js/index.js",
  "handlerFunction": "handler",
  "description": "Simple JavaScript Lambda that returns a hello message"
}
```

**Fields:**
- `name` (required): Unique identifier for the Lambda datasource
- `type` (required): Must be `"javascript"`
- `handler` (required): Path to the JavaScript file (relative to project root)
- `handlerFunction` (required): Name of the exported function to invoke
- `description` (optional): Human-readable description

### .NET Lambda

```json
{
  "name": "HelloDotNetLambda",
  "type": "dotnet",
  "projectPath": "./lambdas/hello-dotnet",
  "description": ".NET Lambda that returns a hello message"
}
```

**Fields:**
- `name` (required): Unique identifier for the Lambda datasource
- `type` (required): Must be `"dotnet"`
- `projectPath` (required): Path to the .NET project folder (relative to project root)
- `description` (optional): Human-readable description

**Note:** The .NET Lambda must have an `aws-lambda-tools-defaults.json` file in the project folder that specifies the handler.

## Resolver Configuration

Resolvers connect GraphQL fields to Lambda datasources.

### Basic Resolver (Context Payload)

```json
{
  "typeName": "Query",
  "fieldName": "helloJS",
  "dataSourceName": "HelloJSLambda",
  "requestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "context"
  },
  "responseMapping": {
    "path": "result.body"
  }
}
```

**Fields:**
- `typeName` (required): GraphQL type (e.g., "Query", "Mutation")
- `fieldName` (required): GraphQL field name
- `dataSourceName` (required): Name of the Lambda datasource (must match a Lambda name)
- `requestMapping` (required): Request mapping configuration
- `responseMapping` (required): Response mapping configuration

### Request Mapping

#### Context Payload Type

Sends the entire AppSync context to the Lambda:

```json
"requestMapping": {
  "version": "2017-02-28",
  "operation": "Invoke",
  "payloadType": "context"
}
```

The Lambda receives:
```json
{
  "arguments": {...},
  "info": {...},
  "request": {...},
  "identity": {...},
  "source": {...},
  "stash": {...}
}
```

#### Custom Payload Type

Sends a custom payload with specific fields:

```json
"requestMapping": {
  "version": "2017-02-28",
  "operation": "Invoke",
  "payloadType": "custom",
  "payload": {
    "Name": "$context.arguments.name",
    "UserId": "$context.identity.sub"
  }
}
```

The Lambda receives:
```json
{
  "Name": "John",
  "UserId": "user-123"
}
```

**Payload Field Values:**
- Start with `$` for VTL expressions (e.g., `"$context.arguments.name"`)
- Plain strings for static values (e.g., `"default-value"`)

### Response Mapping

#### Path-based Mapping

Extract a specific field from the Lambda response:

```json
"responseMapping": {
  "path": "result.Body"
}
```

If Lambda returns:
```json
{
  "StatusCode": 200,
  "Body": "Hello World"
}
```

GraphQL returns: `"Hello World"`

#### Full Response Mapping

Return the entire Lambda response:

```json
"responseMapping": {}
```

## Adding a New Lambda

### 1. Create the Lambda Function

**JavaScript:**
```bash
mkdir -p lambdas/my-new-lambda
# Create index.js with your handler
```

**. NET:**
```bash
mkdir -p lambdas/my-new-lambda
# Create .csproj and Function.cs
# Add aws-lambda-tools-defaults.json
```

### 2. Add to Configuration

Edit `lambdas-config.json`:

```json
{
  "lambdas": [
    // ... existing lambdas
    {
      "name": "MyNewLambda",
      "type": "javascript",  // or "dotnet"
      "handler": "./lambdas/my-new-lambda/index.js",
      "handlerFunction": "handler",
      "description": "My new Lambda function"
    }
  ],
  "resolvers": [
    // ... existing resolvers
    {
      "typeName": "Query",
      "fieldName": "myNewQuery",
      "dataSourceName": "MyNewLambda",
      "requestMapping": {
        "version": "2017-02-28",
        "operation": "Invoke",
        "payloadType": "context"
      },
      "responseMapping": {
        "path": "result.data"
      }
    }
  ]
}
```

### 3. Update GraphQL Schema

Edit `schema.graphql`:

```graphql
type Query {
  # ... existing queries
  myNewQuery: String
}
```

### 4. Build (if .NET)

```bash
dotnet build lambdas/my-new-lambda/MyLambda.csproj
```

### 5. Restart Simulator

```bash
npm start
```

## Examples

### Example 1: Simple Query

**Lambda Config:**
```json
{
  "name": "GetUserLambda",
  "type": "javascript",
  "handler": "./lambdas/get-user/index.js",
  "handlerFunction": "handler"
}
```

**Resolver Config:**
```json
{
  "typeName": "Query",
  "fieldName": "getUser",
  "dataSourceName": "GetUserLambda",
  "requestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "custom",
    "payload": {
      "userId": "$context.arguments.id"
    }
  },
  "responseMapping": {
    "path": "result.user"
  }
}
```

**GraphQL Schema:**
```graphql
type Query {
  getUser(id: ID!): User
}

type User {
  id: ID!
  name: String!
}
```

### Example 2: Mutation

**Lambda Config:**
```json
{
  "name": "CreateUserLambda",
  "type": "dotnet",
  "projectPath": "./lambdas/create-user"
}
```

**Resolver Config:**
```json
{
  "typeName": "Mutation",
  "fieldName": "createUser",
  "dataSourceName": "CreateUserLambda",
  "requestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "custom",
    "payload": {
      "Name": "$context.arguments.input.name",
      "Email": "$context.arguments.input.email"
    }
  },
  "responseMapping": {
    "path": "result.User"
  }
}
```

**GraphQL Schema:**
```graphql
type Mutation {
  createUser(input: CreateUserInput!): User
}

input CreateUserInput {
  name: String!
  email: String!
}
```

## Validation

The simulator validates the configuration on startup:

- All Lambda names must be unique
- All resolver dataSourceNames must reference existing Lambdas
- JavaScript handlers must exist and export the specified function
- .NET project paths must exist and contain aws-lambda-tools-defaults.json

## Troubleshooting

### Lambda not found

**Error:** `Unknown Lambda type: xyz for MyLambda`

**Solution:** Check that `type` is either `"javascript"` or `"dotnet"`

### Handler not found

**Error:** `Cannot find module './lambdas/my-lambda/index.js'`

**Solution:** Verify the `handler` path is correct and relative to project root

### Resolver error

**Error:** `Could not find datasource: MyLambda`

**Solution:** Ensure `dataSourceName` in resolver matches a Lambda `name` exactly

### Response mapping error

**Error:** `Cannot read property 'Body' of undefined`

**Solution:** Check that the `path` in `responseMapping` matches your Lambda's response structure

## Best Practices

1. **Use descriptive names**: Lambda names should clearly indicate their purpose
2. **Document payloads**: Add comments in the config file explaining custom payloads
3. **Keep it organized**: Group related Lambdas and resolvers together
4. **Version control**: Commit `lambdas-config.json` to track changes
5. **Test incrementally**: Add one Lambda at a time and test before adding more
6. **Use consistent naming**: Follow a naming convention (e.g., PascalCase for Lambda names)

## See Also

- [README.md](README.md) - Project overview
- [ENVIRONMENT-VARIABLES.md](ENVIRONMENT-VARIABLES.md) - Environment variables guide
- [DEFAULT-MAPPINGS.md](DEFAULT-MAPPINGS.md) - Default mappings guide
- [DEBUGGING.md](DEBUGGING.md) - Debugging guide
