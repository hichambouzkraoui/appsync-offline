/**
 * JavaScript Lambda response mapping using @aws-appsync/utils
 * Extracts the body field from JavaScript Lambda response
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
 * @returns {string} The body field value
 */
function response(ctx) {
  // Extract body field from JavaScript Lambda response
  return ctx.result.body;
}

module.exports = { request, response };
