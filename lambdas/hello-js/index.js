const DEBUG = process.env.DEBUG === 'true';

function debug(...args) {
  if (DEBUG) {
    console.log('[JS Lambda DEBUG]', new Date().toISOString(), ...args);
  }
}

exports.handler = async (event) => {
  debug('Handler invoked');
  debug('Event:', JSON.stringify(event, null, 2));
  
  console.log('JavaScript Lambda invoked with event:', JSON.stringify(event, null, 2));
  
  const response = {
    statusCode: 200,
    body: 'Hello from JavaScript Lambda!'
  };
  
  debug('Returning response:', response);
  
  return response;
};
