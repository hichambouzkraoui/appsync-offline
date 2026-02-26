/**
 * Greeting Lambda response mapping
 * Extracts the Message field from Lambda response
 * 
 * @param {Object} result - Lambda function result
 * @returns {string} The Message field value
 */
module.exports = function(result) {
  return result.Message;
};
