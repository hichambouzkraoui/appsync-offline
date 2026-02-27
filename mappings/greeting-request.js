/**
 * Greeting Lambda request mapping with validation
 * Transforms GraphQL arguments into Lambda event
 */

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {import('@aws-appsync/utils').LambdaRequest} Lambda request
 */
function request(ctx) {
  const name = ctx.arguments.name;
  
  // Validate name is not empty
  if (!name || name.trim().length === 0) {
    throw new Error('Name cannot be empty');
  }
  
  // Validate name contains only alphabetic characters (and spaces)
  if (!/^[a-zA-Z\s]+$/.test(name)) {
    throw new Error('Name must contain only alphabetic characters');
  }
  
  return {
    operation: 'Invoke',
    payload: {
      Name: name.trim()
    }
  };
}

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {*} Response to pass to next resolver
 */
function response(ctx) {
  return ctx.result;
}

module.exports = { request, response };
