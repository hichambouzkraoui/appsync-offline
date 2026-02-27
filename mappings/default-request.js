/**
 * Default request mapping using @aws-appsync/utils
 * Transforms GraphQL context into Lambda event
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
 * @returns {*} Response to pass to Lambda
 */
function response(ctx) {
  return ctx.result;
}

module.exports = { request, response };
