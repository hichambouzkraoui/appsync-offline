using Amazon.Lambda.Core;
using System.Text.Json;

[assembly: LambdaSerializer(typeof(Amazon.Lambda.Serialization.SystemTextJson.DefaultLambdaJsonSerializer))]

namespace GreetingLambda;

public class Function
{
    public GreetingResponse FunctionHandler(GreetingRequest request, ILambdaContext context)
    {
        // Log Lambda context information
        context.Logger.LogInformation("=== Greeting Lambda Invocation Started ===");
        context.Logger.LogInformation($"Request ID: {context.AwsRequestId}");
        context.Logger.LogInformation($"Function Name: {context.FunctionName}");
        context.Logger.LogInformation($"Function Version: {context.FunctionVersion}");
        context.Logger.LogInformation($"Memory Limit: {context.MemoryLimitInMB} MB");
        context.Logger.LogInformation($"Remaining Time: {context.RemainingTime.TotalSeconds:F2} seconds");
        
        // Log input
        var requestJson = JsonSerializer.Serialize(request, new JsonSerializerOptions 
        { 
            WriteIndented = true 
        });
        context.Logger.LogInformation($"Greeting Lambda invoked with request: {requestJson}");
        context.Logger.LogInformation($"Name parameter: {request?.Name ?? "null"}");
        
        // Get the name from request, default to "World" if not provided
        var name = string.IsNullOrWhiteSpace(request?.Name) ? "World" : request.Name;
        
        // Convert to uppercase
        var upperName = name.ToUpper();
        
        // Create response
        var response = new GreetingResponse
        {
            StatusCode = 200,
            Message = $"Welecome {upperName}!"
        };
        
        // Log response
        context.Logger.LogInformation($"Returning greeting: {response.Message}");
        context.Logger.LogInformation($"Name was converted from '{name}' to '{upperName}'");
        context.Logger.LogInformation("=== Greeting Lambda Invocation Completed ===");
        
        return response;
    }
}

public class GreetingRequest
{
    public string? Name { get; set; }
}

public class GreetingResponse
{
    public int StatusCode { get; set; }
    public string Message { get; set; } = string.Empty;
}
