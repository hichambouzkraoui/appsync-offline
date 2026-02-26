/**
 * Default response mapping
 * Transforms Lambda result into GraphQL response
 * 
 * @param {Object} result - Lambda function result
 * @returns {*} GraphQL field value
 */
module.exports = function(result) {
  // Return the result as-is
  return result;
};
