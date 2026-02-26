/**
 * .NET Lambda response mapping
 * Extracts the Body field from .NET Lambda response
 * 
 * @param {Object} result - Lambda function result
 * @returns {string} The Body field value
 */
module.exports = function(result) {
  return result.Body;
};
