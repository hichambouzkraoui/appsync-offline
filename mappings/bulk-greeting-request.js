/**
 * Bulk Greeting Lambda request mapping with loop validation
 * Demonstrates JavaScript loops for validating multiple items
 * Uses AppSync-compatible error handling
 */
const util = require('@aws-appsync/utils');
/**
 * AppSync-compatible error helper
 * Throws an error that will be properly formatted in GraphQL response
 */
function error(message, errorType = 'Error') {
  const err = new Error(message);
  err.errorType = errorType;
  throw err;
}

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {import('@aws-appsync/utils').LambdaRequest} Lambda request
 */
function request(ctx) {
  const names = ctx.arguments.names;
  
  // Validate names array is not empty
  if (!names || names.length === 0) {
    util.error('Names array cannot be empty', 'validation');
  }
  
  // Validate each name in the array using a loop
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    
    // Check if name is null, empty, or blank
    if (!name || name.trim().length === 0) {
      util.error(`Name at index ${i} cannot be empty`, 'validation');
    }
    
    // Check if name contains only alphabetic characters and spaces
    if (!/^[a-zA-Z\s]+$/.test(name)) {
      util.error(
        `Name at index ${i} ("${name}") must contain only alphabetic characters`,
        'validation'
      );
    }
    
    // Additional validation: check length
    if (name.trim().length < 2) {
      util.error(
        `Name at index ${i} ("${name}") must be at least 2 characters long`,
        'validation'
      );
    }
    
    if (name.trim().length > 50) {
      util.error(
        `Name at index ${i} ("${name}") must be at most 50 characters long`,
        'validation'
      );
    }
  }
  
  // Clean up names: trim whitespace
  const cleanedNames = names.map(name => name.trim());
  
  return {
    operation: 'Invoke',
    payload: {
      Names: cleanedNames
    }
  };
}

/**
 * @param {import('@aws-appsync/utils').Context} ctx - The context object
 * @returns {*} Response to pass to next resolver
 */
function response(ctx) {
  return ctx.result;
}

module.exports = { request, response };
