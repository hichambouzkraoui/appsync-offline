using Amazon.Lambda.Core;
using System.Text.Json;

[assembly: LambdaSerializer(typeof(Amazon.Lambda.Serialization.SystemTextJson.DefaultLambdaJsonSerializer))]

namespace HelloDotNet;

public class Function
{
    public Response FunctionHandler(object input, ILambdaContext context)
    {
        // Log Lambda context information
        context.Logger.LogInformation("=== Lambda Invocation Started ===");
        context.Logger.LogInformation($"Request ID: {context.AwsRequestId}");
        context.Logger.LogInformation($"Function Name: {context.FunctionName}");
        context.Logger.LogInformation($"Function Version: {context.FunctionVersion}");
        context.Logger.LogInformation($"Memory Limit: {context.MemoryLimitInMB} MB");
        context.Logger.LogInformation($"Remaining Time: {context.RemainingTime.TotalSeconds:F2} seconds");
        
        // Log input
        var inputJson = JsonSerializer.Serialize(input, new JsonSerializerOptions 
        { 
            WriteIndented = true 
        });
        context.Logger.LogInformation($".NET Lambda invoked with input: {inputJson}");
        
        // Create response
        var response = new Response
        {
            StatusCode = 200,
            Body = "Hello from .NET Lambda!"
        };
        
        // Log response
        context.Logger.LogInformation($"Returning response: {JsonSerializer.Serialize(response)}");
        context.Logger.LogInformation("=== Lambda Invocation Completed ===");
        
        return response;
    }
}

public class Response
{
    public int StatusCode { get; set; }
    public string Body { get; set; } = string.Empty;
}
