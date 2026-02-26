#!/bin/bash

# Test script for Apollo + Hot Chocolate GraphQL queries

echo "🧪 Testing Apollo GraphQL + Hot Chocolate Queries"
echo "=================================================="
echo ""

ENDPOINT="http://localhost:20002/graphql"

# Check if server is running
echo "📡 Checking if server is running..."
if ! curl -s -o /dev/null -w "%{http_code}" "$ENDPOINT" | grep -q "400\|200"; then
    echo "❌ Server is not running on port 20002"
    echo "   Start the server with: npm start"
    exit 1
fi
echo "✅ Server is running"
echo ""

# Test 1: JavaScript Lambda
echo "Test 1: JavaScript Lambda (helloJS)"
echo "------------------------------------"
RESPONSE=$(curl -s -X POST "$ENDPOINT" \
  -H "Content-Type: application/json" \
  -d '{"query":"{ helloJS }"}')

echo "Response: $RESPONSE"

if echo "$RESPONSE" | grep -q "Hello from JavaScript Lambda"; then
    echo "✅ Test 1 PASSED"
else
    echo "❌ Test 1 FAILED"
fi
echo ""

# Test 2: .NET Hot Chocolate Lambda
echo "Test 2: .NET Hot Chocolate Lambda (helloDotNet)"
echo "------------------------------------------------"
RESPONSE=$(curl -s -X POST "$ENDPOINT" \
  -H "Content-Type: application/json" \
  -d '{"query":"{ helloDotNet }"}')

echo "Response: $RESPONSE"

if echo "$RESPONSE" | grep -q "Hello from .NET Lambda"; then
    echo "✅ Test 2 PASSED"
else
    echo "❌ Test 2 FAILED"
fi
echo ""

# Test 3: .NET Hot Chocolate Lambda with Parameter
echo "Test 3: .NET Hot Chocolate Lambda with Parameter (greetPerson)"
echo "---------------------------------------------------------------"
RESPONSE=$(curl -s -X POST "$ENDPOINT" \
  -H "Content-Type: application/json" \
  -d '{"query":"{ greetPerson(name: \"Alice\") }"}')

echo "Response: $RESPONSE"

if echo "$RESPONSE" | grep -q "ALICE"; then
    echo "✅ Test 3 PASSED"
else
    echo "❌ Test 3 FAILED"
fi
echo ""

# Test 4: Multiple queries in one request
echo "Test 4: Multiple Queries"
echo "------------------------"
RESPONSE=$(curl -s -X POST "$ENDPOINT" \
  -H "Content-Type: application/json" \
  -d '{"query":"{ helloJS helloDotNet greetPerson(name: \"Bob\") }"}')

echo "Response: $RESPONSE"

if echo "$RESPONSE" | grep -q "Hello from JavaScript" && \
   echo "$RESPONSE" | grep -q "Hello from .NET" && \
   echo "$RESPONSE" | grep -q "BOB"; then
    echo "✅ Test 4 PASSED"
else
    echo "❌ Test 4 FAILED"
fi
echo ""

echo "=================================================="
echo "🎉 All tests completed!"
echo ""
echo "To test individual Hot Chocolate servers:"
echo "  curl -X POST http://localhost:5000/graphql -H 'Content-Type: application/json' -d '{\"query\":\"{ helloDotNet }\"}'"
echo "  curl -X POST http://localhost:5001/graphql -H 'Content-Type: application/json' -d '{\"query\":\"{ greetPerson(name: \\\"Test\\\") }\"}'"
