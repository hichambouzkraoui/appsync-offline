/**
 * Greeting Lambda response mapping using @aws-appsync/utils
 * Extracts the Message field from Lambda response
 * 
 * This follows the AWS AppSync JavaScript resolver pattern
 * https://docs.aws.amazon.com/appsync/latest/devguide/resolver-reference-js-version.html
 */
const { util } = require('@aws-appsync/utils');

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {import('@aws-appsync/utils').LambdaRequest} Lambda request
 */
function request(ctx) {
  return {
    operation: 'Invoke',
    payload: {
      Name: ctx.arguments.name
    }
  };
}

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {string} The Message field value
 */
function response(ctx) {
  // Extract Message field from Lambda response
  return ctx.result.Message;
}

module.exports = { request, response };
