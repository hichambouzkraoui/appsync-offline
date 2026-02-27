/**
 * Default response mapping using @aws-appsync/utils
 * Transforms Lambda result into GraphQL response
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
 * @returns {*} GraphQL field value
 */
function response(ctx) {
  // Return the Lambda result as-is
  return ctx.result;
}

module.exports = { request, response };
