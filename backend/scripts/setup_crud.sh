#!/bin/bash

# Configuration
API_URL="http://localhost:8000/api"
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5MjZiYmFmYWU2NmQwOWM3ZWE4NWI2YSIsInJvbGUiOiJNQU5BR0VSIiwiaWF0IjoxNzY1MjEzNzczLCJleHAiOjE3NjUzMDAxNzN9.SpVwFhAUmyxjBgqxzO6jFzadT1cRsufRMvQ_ngyHiBc"
MANAGER_ID="6926bbafae66d09c7ea85b6a"
EMPLOYEE_ID="6926bbafae66d09c7ea85b6e"

echo "🔹 1. Creating Project via Curl..."
# Unique Key (Max 10 chars)
KEY="K$(date +%s | tail -c 6)"

# Note: Using Manager Token
PROJECT_RESP=$(curl -s -X POST "$API_URL/projects" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Curl Mobile App '"$KEY"'",
    "key": "'"$KEY"'",
    "description": "Project created via automated curl script",
    "assignedManagerId": "'"$MANAGER_ID"'",
    "startDate": "2025-02-01",
    "endDate": "2025-08-31"
  }')

echo "Response: $PROJECT_RESP"
# Extract Project ID 
PROJECT_ID=$(echo $PROJECT_RESP | grep -o '"_id":"[^"]*' | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  echo "❌ Failed to create project"
  exit 1
fi
echo "✅ Project Created: $PROJECT_ID"


echo -e "\n🔹 2. Creating Team linked to Project and including Employee..."
TEAM_RESP=$(curl -s -X POST "$API_URL/teams" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Curl Mobile Team",
    "description": "Team created via automated curl script",
    "managerId": "'"$MANAGER_ID"'",
    "projectId": "'"$PROJECT_ID"'",
    "members": ["'"$EMPLOYEE_ID"'"]
  }')

echo "Response: $TEAM_RESP"
# Extract Team ID (Taking the last one which is usually the root _id)
TEAM_ID=$(echo $TEAM_RESP | grep -o '"_id":"[^"]*' | cut -d'"' -f4 | tail -n 1)

if [ -z "$TEAM_ID" ]; then
  echo "❌ Failed to create team"
  exit 1
fi
echo "✅ Team Created: $TEAM_ID"


echo -e "\n🔹 3. Linking Project back to Team..."
UPDATE_RESP=$(curl -s -X PUT "$API_URL/projects/$PROJECT_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "team": "'"$TEAM_ID"'"
  }')

echo "Response: $UPDATE_RESP"
echo "✅ Project Updated with Team Linkage."


echo -e "\n🔹 4. Verifying Data..."
echo "Fetching Team Details..."
curl -s -X GET "$API_URL/teams/$TEAM_ID" -H "Authorization: Bearer $TOKEN" | grep -o '"_id":"[^"]*"' | head -1
echo ""

echo -e "\n🎉 CRUD Operations Complete!"
