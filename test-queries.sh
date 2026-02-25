#!/bin/bash

# Get the simulator URL dynamically or use localhost
ENDPOINT="http://localhost:20002/graphql"
API_KEY="da2-fakeApiId123456"

echo "Testing JavaScript Lambda..."
curl -X POST $ENDPOINT \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"query":"{ helloJS }"}' 

echo -e "\n\nTesting .NET Lambda..."
curl -X POST $ENDPOINT \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"query":"{ helloDotNet }"}'

echo -e "\n\nTesting Greeting Lambda with name 'John'..."
curl -X POST $ENDPOINT \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"query":"{ greetPerson(name: \"John\") }"}'

echo -e "\n\nTesting Greeting Lambda with name 'alice'..."
curl -X POST $ENDPOINT \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"query":"{ greetPerson(name: \"alice\") }"}'

echo -e "\n\nTesting all queries together..."
curl -X POST $ENDPOINT \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"query":"{ helloJS helloDotNet greetPerson(name: \"World\") }"}'

echo -e "\n"
