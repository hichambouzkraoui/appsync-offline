/**
 * JavaScript Lambda response mapping
 * Extracts the body field from JavaScript Lambda response
 * 
 * @param {Object} result - Lambda function result
 * @returns {string} The body field value
 */
module.exports = function(result) {
  return result.body;
};
