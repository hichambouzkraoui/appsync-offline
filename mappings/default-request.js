/**
 * Default request mapping
 * Transforms GraphQL context into Lambda event
 * 
 * @param {Object} context - GraphQL context containing arguments, info, source, etc.
 * @returns {Object} Lambda event payload
 */
module.exports = function(context) {
  // Pass the entire context to the Lambda
  return context;
};
