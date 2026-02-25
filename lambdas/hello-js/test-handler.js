#!/usr/bin/env node

/**
 * Test harness for debugging JavaScript Lambda locally
 * Run with: node lambdas/hello-js/test-handler.js
 * Or debug in VS Code using "Debug JavaScript Lambda" configuration
 */

const handler = require('./index').handler;

// Sample test event
const testEvent = {
  arguments: {},
  args: {},
  info: {
    fieldName: 'helloJS',
    variables: {},
    parentTypeName: 'Query',
    selectionSetList: [],
    selectionSetGraphQL: ''
  },
  request: {
    headers: {
      'content-type': 'application/json',
      'x-api-key': 'test-key'
    }
  },
  identity: null,
  stash: {},
  source: null
};

console.log('Testing JavaScript Lambda Handler...\n');
console.log('Input Event:');
console.log(JSON.stringify(testEvent, null, 2));
console.log('\n---\n');

handler(testEvent)
  .then(result => {
    console.log('Lambda Response:');
    console.log(JSON.stringify(result, null, 2));
    console.log('\n✅ Test completed successfully');
  })
  .catch(error => {
    console.error('❌ Lambda Error:');
    console.error(error);
    process.exit(1);
  });
