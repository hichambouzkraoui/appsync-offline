# Environment Variables Configuration

## Overview

The configuration supports both global and per-lambda environment variables. Lambda-specific variables override global ones.

## Configuration Structure

```json
{
  "environment": {
    "GLOBAL_VAR": "global_value"
  },
  "lambdas": [
    {
      "name": "MyLambda",
      "environment": {
        "LAMBDA_VAR": "lambda_value"
      }
    }
  ]
}
```

## Global Environment Variables

Defined at the root level and applied to all Lambdas:

```json
{
  "environment": {
    "AWS_REGION": "us-east-1",
    "ENVIRONMENT": "development",
    "LOG_LEVEL": "info"
  }
}
```

**Use cases:**
- AWS region configuration
- Environment name (dev/staging/prod)
- Logging levels
- Common API endpoints
- Shared secrets or keys

## Lambda-Specific Environment Variables

Defined per Lambda and override global variables:

```json
{
  "name": "HelloDotNetLambda",
  "environment": {
    "LAMBDA_NAME": "HelloDotNetLambda",
    "CUSTOM_SETTING": "value1"
  }
}
```

**Use cases:**
- Lambda-specific configuration
- Database connection strings
- Service endpoints
- Feature flags
- Lambda identification

## Variable Precedence

Variables are merged in this order (later overrides earlier):

1. System environment variables (`process.env`)
2. Global environment variables (`environment` at root)
3. Lambda-specific environment variables (`environment` in lambda config)

**Example:**

```json
{
  "environment": {
    "LOG_LEVEL": "info",
    "AWS_REGION": "us-east-1"
  },
  "lambdas": [
    {
      "name": "MyLambda",
      "environment": {
        "LOG_LEVEL": "debug"  // Overrides global LOG_LEVEL
      }
    }
  ]
}
```

Result for `MyLambda`:
- `LOG_LEVEL` = `"debug"` (lambda-specific)
- `AWS_REGION` = `"us-east-1"` (global)

## Accessing Environment Variables

### JavaScript Lambda

```javascript
exports.handler = async (event) => {
  const region = process.env.AWS_REGION;
  const logLevel = process.env.LOG_LEVEL;
  const lambdaName = process.env.LAMBDA_NAME;
  
  console.log(`Running in ${region} with log level ${logLevel}`);
  
  return {
    statusCode: 200,
    body: `Hello from ${lambdaName}`
  };
};
```

### .NET Lambda

```csharp
public class Function
{
    public Response FunctionHandler(Request request, ILambdaContext context)
    {
        var region = Environment.GetEnvironmentVariable("AWS_REGION");
        var logLevel = Environment.GetEnvironmentVariable("LOG_LEVEL");
        var lambdaName = Environment.GetEnvironmentVariable("LAMBDA_NAME");
        
        context.Logger.LogInformation($"Running in {region} with log level {logLevel}");
        
        return new Response
        {
            Message = $"Hello from {lambdaName}"
        };
    }
}
```

## Example Configuration

```json
{
  "environment": {
    "AWS_REGION": "us-east-1",
    "ENVIRONMENT": "development",
    "LOG_LEVEL": "info",
    "API_BASE_URL": "https://api.example.com"
  },
  "lambdas": [
    {
      "name": "HelloJSLambda",
      "type": "javascript",
      "handler": "./lambdas/hello-js/index.js",
      "handlerFunction": "handler",
      "environment": {
        "LAMBDA_NAME": "HelloJSLambda",
        "FEATURE_FLAG_X": "true"
      }
    },
    {
      "name": "HelloDotNetLambda",
      "type": "dotnet",
      "projectPath": "./lambdas/hello-dotnet",
      "port": 5000,
      "environment": {
        "LAMBDA_NAME": "HelloDotNetLambda",
        "DATABASE_CONNECTION": "Server=localhost;Database=mydb",
        "LOG_LEVEL": "debug"
      }
    }
  ]
}
```

## Debug Mode

When running with `DEBUG=true`, environment variables are logged:

```bash
npm run start:debug
```

Output:
```
🌍 Global Environment Variables:
   AWS_REGION=us-east-1
   ENVIRONMENT=development
   LOG_LEVEL=info

🔨 Starting .NET Lambda Test Tool servers...
[DEBUG] Environment variables: AWS_REGION, ENVIRONMENT, LOG_LEVEL, LAMBDA_NAME, CUSTOM_SETTING
```

## Best Practices

### 1. Use Global Variables for Common Settings

```json
{
  "environment": {
    "AWS_REGION": "us-east-1",
    "ENVIRONMENT": "development"
  }
}
```

### 2. Use Lambda Variables for Specific Configuration

```json
{
  "name": "UserServiceLambda",
  "environment": {
    "DATABASE_TABLE": "users",
    "CACHE_TTL": "3600"
  }
}
```

### 3. Don't Store Secrets in Config

❌ **Bad:**
```json
{
  "environment": {
    "API_KEY": "secret-key-12345"
  }
}
```

✅ **Good:**
```json
{
  "environment": {
    "API_KEY_PARAM": "/myapp/api-key"
  }
}
```

Then fetch from AWS Systems Manager Parameter Store in your Lambda.

### 4. Use Descriptive Names

```json
{
  "environment": {
    "USER_SERVICE_URL": "https://users.example.com",
    "ORDER_SERVICE_URL": "https://orders.example.com",
    "PAYMENT_SERVICE_URL": "https://payments.example.com"
  }
}
```

### 5. Document Your Variables

Add comments in a separate file or README:

```markdown
## Environment Variables

- `AWS_REGION`: AWS region for services
- `LOG_LEVEL`: Logging level (debug, info, warn, error)
- `LAMBDA_NAME`: Identifier for the Lambda function
- `DATABASE_CONNECTION`: Database connection string
```

## Troubleshooting

### Variables Not Available

**Problem:** Environment variables not accessible in Lambda

**Solution:** Check variable names and ensure they're defined in config:

```bash
# Enable debug mode to see variables
DEBUG=true npm start
```

### Variables Not Overriding

**Problem:** Lambda-specific variables not overriding global ones

**Solution:** Ensure lambda-specific variables are in the correct location:

```json
{
  "lambdas": [
    {
      "name": "MyLambda",
      "environment": {  // ← Must be here, not at root
        "MY_VAR": "value"
      }
    }
  ]
}
```

### .NET Lambda Not Seeing Variables

**Problem:** .NET Lambda can't access environment variables

**Solution:** Lambda Test Tool passes environment variables to the Lambda process. Verify with:

```csharp
var allVars = Environment.GetEnvironmentVariables();
foreach (DictionaryEntry var in allVars)
{
    context.Logger.LogInformation($"{var.Key}={var.Value}");
}
```

## Testing

### Test with Different Environments

Create multiple config files:

```bash
# Development
lambdas-config.dev.json

# Staging
lambdas-config.staging.json

# Production
lambdas-config.prod.json
```

Load based on environment:

```javascript
const env = process.env.NODE_ENV || 'dev';
const config = require(`./lambdas-config.${env}.json`);
```
