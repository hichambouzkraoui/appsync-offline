using Amazon.Lambda.Core;
using System.Text.Json;
using System.Collections.Generic;

namespace GreetingLambda;

public class BulkGreetingRequest
{
    public List<string>? Names { get; set; }
}

public class BulkGreetingResponse
{
    public int StatusCode { get; set; }
    public List<string>? Greetings { get; set; }
}

public class BulkFunction
{
    /// <summary>
    /// Lambda function handler that greets multiple people
    /// </summary>
    public BulkGreetingResponse FunctionHandler(BulkGreetingRequest request, ILambdaContext context)
    {
        context.Logger.LogInformation("=== Bulk Greeting Lambda Invocation Started ===");
        context.Logger.LogInformation($"Request ID: {context.AwsRequestId}");
        context.Logger.LogInformation($"Function Name: {context.FunctionName}");
        context.Logger.LogInformation($"Function Version: {context.FunctionVersion}");
        context.Logger.LogInformation($"Memory Limit: {context.MemoryLimitInMB} MB");
        context.Logger.LogInformation($"Remaining Time: {context.RemainingTime.TotalSeconds:F2} seconds");

        context.Logger.LogInformation($"Bulk Greeting Lambda invoked with request: {JsonSerializer.Serialize(request)}");

        if (request.Names == null || request.Names.Count == 0)
        {
            context.Logger.LogWarning("No names provided");
            return new BulkGreetingResponse
            {
                StatusCode = 400,
                Greetings = new List<string>()
            };
        }

        var greetings = new List<string>();
        
        foreach (var name in request.Names)
        {
            if (!string.IsNullOrWhiteSpace(name))
            {
                var greeting = $"Hello {name.ToUpper()}";
                greetings.Add(greeting);
                context.Logger.LogInformation($"Generated greeting: {greeting}");
            }
        }

        var response = new BulkGreetingResponse
        {
            StatusCode = 200,
            Greetings = greetings
        };

        context.Logger.LogInformation($"Returning {greetings.Count} greetings");
        context.Logger.LogInformation("=== Bulk Greeting Lambda Invocation Completed ===");

        return response;
    }
}
