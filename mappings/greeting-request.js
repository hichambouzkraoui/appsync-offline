/**
 * Greeting Lambda request mapping
 * Transforms GraphQL arguments into Lambda event
 * 
 * @param {Object} context - GraphQL context
 * @returns {Object} Lambda event with Name field
 */
module.exports = function(context) {
  return {
    Name: context.arguments.name
  };
};
