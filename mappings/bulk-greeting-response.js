/**
 * Bulk Greeting Lambda response mapping
 * Extracts the Greetings array from Lambda response
 */

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {import('@aws-appsync/utils').LambdaRequest} Lambda request
 */
function request(ctx) {
  const names = ctx.arguments.names;
  const cleanedNames = names.map(name => name.trim());
  
  return {
    operation: 'Invoke',
    payload: {
      Names: cleanedNames
    }
  };
}

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {Array<string>} Array of greetings
 */
function response(ctx) {
  // Extract Greetings array from Lambda response
  return ctx.result.Greetings;
}

module.exports = { request, response };
