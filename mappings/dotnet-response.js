/**
 * .NET Lambda response mapping using @aws-appsync/utils
 * Extracts the Body field from .NET Lambda response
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
    payload: ctx
  };
}

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {string} The Body field value
 */
function response(ctx) {
  // Extract Body field from .NET Lambda response
  return ctx.result.Body;
}

module.exports = { request, response };
