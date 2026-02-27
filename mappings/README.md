# Mapping Functions

This directory contains JavaScript interceptor functions that handle ALL business logic for GraphQL resolvers. 

## Architecture

The system uses a clean separation where VTL templates are simple pass-through defaults, and all logic is in JavaScript interceptors:

```
GraphQL Request
    ↓
VTL Request Template (default pass-through)
    ↓
JS Request Interceptor (ALL validation & transformation logic)
    ↓
Lambda Handler
    ↓
JS Response Interceptor (ALL extraction & formatting logic)
    ↓
VTL Response Template (default pass-through)
    ↓
GraphQL Response
```

### Why This Architecture?

**VTL Templates (Default):**
- Simple pass-through - no business logic
- Handled automatically by amplify-appsync-simulator
- No configuration needed

**JavaScript Interceptors (Your Code):**
- ALL validation logic
- ALL transformation logic
- Complex operations (loops, async, etc.)
- Easy to test and debug
- Full JavaScript/Node.js capabilities

### Configuration

```json
{
  "resolvers": [
    {
      "typeName": "Query",
      "fieldName": "myField",
      "dataSourceName": "MyLambda",
      "requestMapping": "./mappings/my-request.js",
      "responseMapping": "./mappings/my-response.js"
    }
  ]
}
```

No VTL configuration needed - it's handled automatically!

## JavaScript Interceptor Pattern

All interceptors export `request` and `response` functions:

```javascript
/**
 * Request interceptor - handles ALL request logic
 * - Validation
 * - Transformation
 * - Business rules
 */
function request(ctx) {
  // Validate input
  if (!ctx.arguments.name || ctx.arguments.name.trim().length === 0) {
    throw new Error('Name required');
  }
  
  // Transform for Lambda
  return {
    operation: 'Invoke',
    payload: {
      name: ctx.arguments.name.trim()
    }
  };
}

/**
 * Response interceptor - handles ALL response logic
 * - Extract data
 * - Transform format
 * - Error handling
 */
function response(ctx) {
  // Extract and transform
  return ctx.result.data;
}

module.exports = { request, response };
```

## Default VTL Templates

The system automatically uses these default VTL templates (you don't configure them):

**Request Template:**
```vtl
{
  "version": "2017-02-28",
  "operation": "Invoke",
  "payload": $util.toJson($context)
}
```

**Response Template:**
```vtl
$util.toJson($context.result)
```

These are simple pass-through templates. All logic goes in your JavaScript interceptors.

## Context Object

The `ctx` object contains:

- `ctx.arguments` - GraphQL field arguments
- `ctx.source` - Parent object (for nested resolvers)
- `ctx.identity` - Caller identity information
- `ctx.request` - HTTP request information
- `ctx.info` - GraphQL query information
- `ctx.stash` - Shared data between resolvers
- `ctx.result` - Lambda result (available in response function)

## Available Mappings

### default-request.js / default-response.js
Default mappings that pass the entire context to Lambda and return the result as-is.

### js-response.js
Response mapping for JavaScript Lambdas that extracts the `body` field from the Lambda response.

### dotnet-response.js
Response mapping for .NET Lambdas that extracts the `Body` field from the Lambda response.

### greeting-request.js
Request mapping with validation that checks if name is not empty and contains only alphabetic characters.

### greeting-response.js
Response mapping that extracts the `Message` field from the Lambda response.

### bulk-greeting-request.js
Request mapping with loop validation for multiple names. Demonstrates JavaScript's ability to validate arrays.

### bulk-greeting-response.js
Response mapping that extracts the `Greetings` array from the Lambda response.

## Creating Custom Mappings

### JavaScript Mapping

1. Create a new file (e.g., `my-mapping.js`)
2. Export `request` and `response` functions
3. Reference it in `lambdas-config.json`

Example:

```javascript
function request(ctx) {
  // Validation
  if (!ctx.arguments.id) {
    throw new Error('ID is required');
  }
  
  return {
    operation: 'Invoke',
    payload: { id: ctx.arguments.id }
  };
}

function response(ctx) {
  return ctx.result.data;
}

module.exports = { request, response };
```

## Validation Patterns

### Check for empty/null values
```javascript
if (!value || value.trim().length === 0) {
  throw new Error('Value cannot be empty');
}
```

### Pattern matching (regex)
```javascript
if (!/^[a-zA-Z]+$/.test(value)) {
  throw new Error('Value must contain only letters');
}
```

### Array validation with loops
```javascript
for (let i = 0; i < items.length; i++) {
  if (!items[i].name) {
    throw new Error(`Item ${i} has empty name`);
  }
}
```

## Request Mapping Examples

### Pass specific arguments
```javascript
function request(ctx) {
  return {
    operation: 'Invoke',
    payload: {
      userId: ctx.arguments.id,
      action: 'GET'
    }
  };
}
```

### Include parent data
```javascript
function request(ctx) {
  return {
    operation: 'Invoke',
    payload: {
      parentId: ctx.source.id,
      ...ctx.arguments
    }
  };
}
```

### Validate array with loop
```javascript
function request(ctx) {
  const items = ctx.arguments.items;
  
  for (let i = 0; i < items.length; i++) {
    if (!items[i].name || items[i].name.trim().length === 0) {
      throw new Error(`Item ${i} has empty name`);
    }
  }
  
  return {
    operation: 'Invoke',
    payload: { items }
  };
}
```

## Response Mapping Examples

### Extract nested field
```javascript
function response(ctx) {
  return ctx.result.data.items;
}
```

### Handle errors
```javascript
function response(ctx) {
  if (ctx.result.errorMessage) {
    throw new Error(ctx.result.errorMessage);
  }
  return ctx.result.body;
}
```

### Transform response
```javascript
function response(ctx) {
  return {
    id: ctx.result.Id,
    name: ctx.result.Name,
    createdAt: ctx.result.CreatedTimestamp
  };
}
```

## References

- [AWS AppSync JavaScript Resolver Reference](https://docs.aws.amazon.com/appsync/latest/devguide/resolver-reference-js-version.html)
- [AWS AppSync VTL Reference](https://docs.aws.amazon.com/appsync/latest/devguide/resolver-mapping-template-reference.html)
- [AWS AppSync Resolver Util Reference](https://docs.aws.amazon.com/appsync/latest/devguide/resolver-util-reference.html)
- [@aws-appsync/utils Documentation](https://www.npmjs.com/package/@aws-appsync/utils)
