# Default Request and Response Mappings

## Overview

You can define default request and response mappings at the global level that will be used for all resolvers unless overridden at the resolver level.

## Configuration Structure

```json
{
  "defaultRequestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "context"
  },
  "defaultResponseMapping": {
    "path": "result"
  },
  "resolvers": [
    {
      "fieldName": "myQuery",
      "dataSourceName": "MyLambda"
      // Uses default mappings
    },
    {
      "fieldName": "customQuery",
      "dataSourceName": "MyLambda",
      "requestMapping": {
        "payloadType": "custom",
        "payload": { "id": "$context.arguments.id" }
      }
      // Overrides request mapping, uses default response mapping
    }
  ]
}
```

## Default Request Mapping

Defines how GraphQL context is transformed into Lambda event payload.

### Standard Context Payload (Default)

```json
{
  "defaultRequestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "context"
  }
}
```

This passes the entire GraphQL context to the Lambda:
- `arguments` - GraphQL query arguments
- `info` - Field metadata
- `source` - Parent object (for nested resolvers)

### Custom Payload

```json
{
  "defaultRequestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "custom",
    "payload": {
      "userId": "$context.identity.sub",
      "timestamp": "$context.request.time"
    }
  }
}
```

## Default Response Mapping

Defines how Lambda response is transformed into GraphQL response.

### Simple Path (Default)

```json
{
  "defaultResponseMapping": {
    "path": "result"
  }
}
```

Extracts `result` from Lambda response.

### Nested Path

```json
{
  "defaultResponseMapping": {
    "path": "result.data.items"
  }
}
```

Extracts `result.data.items` from Lambda response.

### No Path (Return Entire Response)

```json
{
  "defaultResponseMapping": {}
}
```

Returns the entire Lambda response as-is.

## Resolver-Level Override

Resolvers can override default mappings:

```json
{
  "defaultRequestMapping": {
    "payloadType": "context"
  },
  "defaultResponseMapping": {
    "path": "result"
  },
  "resolvers": [
    {
      "fieldName": "standardQuery",
      "dataSourceName": "MyLambda"
      // Uses defaults
    },
    {
      "fieldName": "customQuery",
      "dataSourceName": "MyLambda",
      "requestMapping": {
        "payloadType": "custom",
        "payload": {
          "id": "$context.arguments.id"
        }
      },
      "responseMapping": {
        "path": "result.data"
      }
      // Overrides both mappings
    },
    {
      "fieldName": "partialOverride",
      "dataSourceName": "MyLambda",
      "responseMapping": {
        "path": "result.body"
      }
      // Overrides only response mapping
    }
  ]
}
```

## Merge Behavior

When a resolver specifies a mapping, it completely replaces the default for that mapping type:

**Example:**

```json
{
  "defaultRequestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "context"
  },
  "resolvers": [
    {
      "fieldName": "myQuery",
      "requestMapping": {
        "payloadType": "custom",
        "payload": { "id": "$context.arguments.id" }
      }
    }
  ]
}
```

**Result:** The resolver uses:
```json
{
  "version": "2017-02-28",
  "operation": "Invoke",
  "payloadType": "custom",
  "payload": { "id": "$context.arguments.id" }
}
```

The `version` and `operation` from defaults are merged with the custom `payloadType` and `payload`.

## Common Patterns

### Pattern 1: Standard Context for All

```json
{
  "defaultRequestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "context"
  },
  "defaultResponseMapping": {
    "path": "result"
  }
}
```

All resolvers pass full context and extract `result`.

### Pattern 2: Custom Payloads with Standard Response

```json
{
  "defaultRequestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "custom",
    "payload": {
      "userId": "$context.identity.sub"
    }
  },
  "defaultResponseMapping": {
    "path": "result.data"
  }
}
```

All resolvers include userId, extract `result.data`.

### Pattern 3: Different Response Paths per Lambda Type

```json
{
  "defaultResponseMapping": {
    "path": "result"
  },
  "resolvers": [
    {
      "fieldName": "jsQuery",
      "dataSourceName": "JSLambda",
      "responseMapping": {
        "path": "result.body"
      }
    },
    {
      "fieldName": "dotnetQuery",
      "dataSourceName": "DotNetLambda",
      "responseMapping": {
        "path": "result.Body"
      }
    }
  ]
}
```

JavaScript Lambdas use lowercase `body`, .NET uses uppercase `Body`.

## Example Configuration

```json
{
  "environment": {
    "AWS_REGION": "us-east-1"
  },
  "defaultRequestMapping": {
    "version": "2017-02-28",
    "operation": "Invoke",
    "payloadType": "context"
  },
  "defaultResponseMapping": {
    "path": "result"
  },
  "lambdas": [
    {
      "name": "UserLambda",
      "type": "dotnet",
      "projectPath": "./lambdas/user"
    },
    {
      "name": "OrderLambda",
      "type": "dotnet",
      "projectPath": "./lambdas/order"
    }
  ],
  "resolvers": [
    {
      "typeName": "Query",
      "fieldName": "getUser",
      "dataSourceName": "UserLambda",
      "responseMapping": {
        "path": "result.User"
      }
    },
    {
      "typeName": "Query",
      "fieldName": "getOrder",
      "dataSourceName": "OrderLambda",
      "requestMapping": {
        "payloadType": "custom",
        "payload": {
          "orderId": "$context.arguments.id",
          "userId": "$context.identity.sub"
        }
      },
      "responseMapping": {
        "path": "result.Order"
      }
    },
    {
      "typeName": "Query",
      "fieldName": "listOrders",
      "dataSourceName": "OrderLambda"
      // Uses all defaults
    }
  ]
}
```

## Console Output

When starting with default mappings:

```
⚙️  Default Mappings:
   Request: context (Invoke)
   Response: result

🔨 Starting .NET Lambda Test Tool servers...
```

## Debug Mode

Enable debug mode to see mapping resolution:

```bash
DEBUG=true npm start
```

Output:
```
[DEBUG] Resolver getUser:
[DEBUG]   Request mapping: { version: '2017-02-28', operation: 'Invoke', payloadType: 'context' }
[DEBUG]   Response mapping: { path: 'result.User' }
```

## Benefits

### 1. Reduce Configuration Duplication

**Without defaults:**
```json
{
  "resolvers": [
    {
      "fieldName": "query1",
      "requestMapping": { "version": "2017-02-28", "operation": "Invoke", "payloadType": "context" },
      "responseMapping": { "path": "result" }
    },
    {
      "fieldName": "query2",
      "requestMapping": { "version": "2017-02-28", "operation": "Invoke", "payloadType": "context" },
      "responseMapping": { "path": "result" }
    }
  ]
}
```

**With defaults:**
```json
{
  "defaultRequestMapping": { "version": "2017-02-28", "operation": "Invoke", "payloadType": "context" },
  "defaultResponseMapping": { "path": "result" },
  "resolvers": [
    { "fieldName": "query1", "dataSourceName": "Lambda1" },
    { "fieldName": "query2", "dataSourceName": "Lambda2" }
  ]
}
```

### 2. Easier Maintenance

Change default behavior in one place:

```json
{
  "defaultResponseMapping": {
    "path": "result.data"  // All resolvers now use result.data
  }
}
```

### 3. Consistent Behavior

All resolvers follow the same pattern unless explicitly overridden.

## Best Practices

### 1. Use Defaults for Common Patterns

```json
{
  "defaultRequestMapping": {
    "payloadType": "context"
  },
  "defaultResponseMapping": {
    "path": "result"
  }
}
```

### 2. Override Only When Necessary

```json
{
  "resolvers": [
    {
      "fieldName": "standardQuery",
      "dataSourceName": "Lambda"
      // Uses defaults
    },
    {
      "fieldName": "specialQuery",
      "dataSourceName": "Lambda",
      "requestMapping": {
        "payloadType": "custom",
        "payload": { "special": "value" }
      }
      // Override only when needed
    }
  ]
}
```

### 3. Document Your Defaults

Add comments in a README:

```markdown
## Default Mappings

- Request: Passes full GraphQL context
- Response: Extracts `result` field from Lambda response
```

### 4. Keep Defaults Simple

Use the most common pattern as default, override for special cases.
