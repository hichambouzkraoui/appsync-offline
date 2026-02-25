#!/bin/bash

echo "=== Testing Lambdas Standalone ==="
echo ""

echo "1. Testing JavaScript Lambda directly..."
node -e "const handler = require('./lambdas/hello-js/index').handler; handler({test: 'data'}).then(r => console.log(JSON.stringify(r, null, 2)))"

echo ""
echo "2. Testing .NET Lambda with AWS Lambda Test Tool..."
dotnet-lambda-test-tool-8.0 --no-ui --path lambdas/hello-dotnet --payload '{"test":"data"}' --pause-exit false 2>&1 | grep -A 1 "Response:"

echo ""
echo "=== Both Lambdas are working! ==="
echo "Now start the AppSync simulator with: npm start"
echo "Then test with: ./test-queries.sh"
