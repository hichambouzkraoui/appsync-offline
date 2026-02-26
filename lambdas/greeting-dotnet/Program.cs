using GreetingLambda;
using Amazon.Lambda.TestUtilities;

var builder = WebApplication.CreateBuilder(args);

// Register Lambda function as singleton
builder.Services.AddSingleton<Function>();

// Add Hot Chocolate GraphQL server with Query type
builder.Services
    .AddGraphQLServer()
    .AddQueryType<Query>();

var app = builder.Build();

app.MapGraphQL();

Console.WriteLine("GreetingLambda Hot Chocolate server starting...");
Console.WriteLine("This server wraps the Lambda handler for local development");

app.Run();

// Query type that wraps the Lambda handler
public class Query
{
    public string GreetPerson(string name, [Service] Function function)
    {
        Console.WriteLine($"[{DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}] GreetPerson query invoked with name: {name}");
        
        // Create a test Lambda context
        var context = new TestLambdaContext
        {
            FunctionName = "GreetingLambda",
            FunctionVersion = "1",
            MemoryLimitInMB = 256,
            Logger = new TestLambdaLogger()
        };
        
        // Create Lambda request
        var request = new GreetingRequest { Name = name };
        
        // Invoke the Lambda handler
        var response = function.FunctionHandler(request, context);
        
        Console.WriteLine($"[{DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}] Lambda returned: {response.Message}");
        
        return response.Message;
    }
}
