# Mapping Functions

This directory contains JavaScript mapping functions that transform data between GraphQL and Lambda functions.

## Overview

Mapping functions allow you to:
- Transform GraphQL context into Lambda event payload (request mapping)
- Transform Lambda result into GraphQL response (response mapping)

## File Structure

```
mappings/
├── default-request.js      # Default request mapping (passes context as-is)
├── default-response.js     # Default response mapping (returns result as-is)
├── js-response.js          # JavaScript Lambda response (extracts body)
├── dotnet-response.js      # .NET Lambda response (extracts Body)
├── greeting-request.js     # Greeting Lambda request (maps name argument)
└── greeting-response.js    # Greeting Lambda response (extracts Message)
```

## Request Mapping

Transforms GraphQL context into Lambda event.

**Function Signature:**
```javascript
/**
 * @param {Object} context - GraphQL context
 * @param {Object} context.arguments - GraphQL query arguments
 * @param {Object} context.source - Parent object (for nested resolvers)
 * @param {Object} context.info - Field metadata
 * @param {Object} context.identity - User identity information
 * @returns {Object} Lambda event payload
 */
module.exports = function(context) {
  // Transform context into Lambda event
  return { /* Lambda event */ };
};
```

**Example - Pass full context:**
```javascript
// default-request.js
module.exports = function(context) {
  return context;
};
```

**Example - Extract specific arguments:**
```javascript
// greeting-request.js
module.exports = function(context) {
  return {
    Name: context.arguments.name
  };
};
```

**Example - Add metadata:**
```javascript
// user-request.js
module.exports = function(context) {
  return {
    userId: context.arguments.id,
    requestedBy: context.identity.sub,
    timestamp: new Date().toISOString()
  };
};
```

## Response Mapping

Transforms Lambda result into GraphQL response.

**Function Signature:**
```javascript
/**
 * @param {*} result - Lambda function result
 * @returns {*} GraphQL field value
 */
module.exports = function(result) {
  // Transform Lambda result into GraphQL response
  return result;
};
```

**Example - Extract field:**
```javascript
// js-response.js
module.exports = function(result) {
  return result.body;
};
```

**Example - Transform data:**
```javascript
// user-response.js
module.exports = function(result) {
  return {
    id: result.UserId,
    name: result.UserName,
    email: result.Email.toLowerCase()
  };
};
```

**Example - Handle errors:**
```javascript
// safe-response.js
module.exports = function(result) {
  if (result.error) {
    throw new Error(result.error);
  }
  return result.data;
};
```

## Configuration

### Global Defaults

Set default mappings in `lambdas-config.json`:

```json
{
  "defaultRequestMapping": "./mappings/default-request.js",
  "defaultResponseMapping": "./mappings/default-response.js"
}
```

### Resolver-Specific

Override defaults per resolver:

```json
{
  "resolvers": [
    {
      "fieldName": "greetPerson",
      "dataSourceName": "GreetingLambda",
      "requestMapping": "./mappings/greeting-request.js",
      "responseMapping": "./mappings/greeting-response.js"
    }
  ]
}
```

## Best Practices

### 1. Keep Mappings Simple

```javascript
// Good - Simple and clear
module.exports = function(result) {
  return result.body;
};

// Avoid - Complex logic
module.exports = function(result) {
  // Don't put business logic here
  const processed = complexProcessing(result);
  return processed;
};
```

### 2. Document Your Mappings

```javascript
/**
 * User response mapping
 * Transforms Lambda user object into GraphQL User type
 * 
 * @param {Object} result - Lambda result
 * @param {string} result.UserId - User ID
 * @param {string} result.UserName - User name
 * @returns {Object} GraphQL User object
 */
module.exports = function(result) {
  return {
    id: result.UserId,
    name: result.UserName
  };
};
```

### 3. Handle Null/Undefined

```javascript
module.exports = function(result) {
  if (!result) {
    return null;
  }
  return result.body;
};
```

### 4. Use Descriptive Names

```
✅ user-request.js
✅ order-response.js
✅ payment-transform.js

❌ mapping1.js
❌ transform.js
❌ handler.js
```

## Examples

### Example 1: Simple Pass-Through

```javascript
// default-request.js
module.exports = function(context) {
  return context;
};

// default-response.js
module.exports = function(result) {
  return result;
};
```

### Example 2: Extract Nested Field

```javascript
// nested-response.js
module.exports = function(result) {
  return result.data.items;
};
```

### Example 3: Map Multiple Arguments

```javascript
// search-request.js
module.exports = function(context) {
  return {
    query: context.arguments.query,
    limit: context.arguments.limit || 10,
    offset: context.arguments.offset || 0
  };
};
```

### Example 4: Transform Response Structure

```javascript
// user-list-response.js
module.exports = function(result) {
  return {
    users: result.Items.map(item => ({
      id: item.UserId,
      name: item.UserName,
      email: item.Email
    })),
    total: result.Count,
    hasMore: result.LastEvaluatedKey !== undefined
  };
};
```

### Example 5: Add Context to Request

```javascript
// authenticated-request.js
module.exports = function(context) {
  return {
    ...context.arguments,
    userId: context.identity.sub,
    roles: context.identity.claims.roles
  };
};
```

## Debugging

Enable debug mode to see mapping execution:

```bash
DEBUG=true npm start
```

Output:
```
[DEBUG] Executing request mapping for GreetingLambda
[DEBUG] Mapped event: { Name: 'John' }
[DEBUG] Lambda result: { StatusCode: 200, Message: 'Welcome JOHN!' }
[DEBUG] Mapped result: Welcome JOHN!
```

## Testing

Test mapping functions independently:

```javascript
// test-mapping.js
const greetingRequest = require('./mappings/greeting-request');

const context = {
  arguments: { name: 'Alice' }
};

const result = greetingRequest(context);
console.log(result); // { Name: 'Alice' }
```

## Common Patterns

### Pattern 1: Identity Injection

```javascript
module.exports = function(context) {
  return {
    ...context.arguments,
    requestedBy: context.identity.sub
  };
};
```

### Pattern 2: Field Renaming

```javascript
module.exports = function(result) {
  return {
    id: result.ID,
    name: result.Name,
    createdAt: result.CreatedDate
  };
};
```

### Pattern 3: Error Handling

```javascript
module.exports = function(result) {
  if (result.StatusCode !== 200) {
    throw new Error(result.ErrorMessage);
  }
  return result.Data;
};
```

### Pattern 4: Default Values

```javascript
module.exports = function(context) {
  return {
    query: context.arguments.query,
    limit: context.arguments.limit || 10,
    sortBy: context.arguments.sortBy || 'createdAt'
  };
};
```
