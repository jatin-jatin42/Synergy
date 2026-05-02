#!/bin/bash

BASE_URL="http://localhost:8000/api"
ADMIN_EMAIL="admin@synergy.com"
ADMIN_PASSWORD="123456" # Default from seeder
PASSWORD="password123"

TIMESTAMP=$(date +%s)
MANAGER_EMAIL="manager_tr_${TIMESTAMP}@test.com"
INTERN_EMAIL="intern_tr_${TIMESTAMP}@test.com"

echo "---------------------------------------------------"
echo "Starting Tool Resources Module Verification"
echo "---------------------------------------------------"

# 1. Login Admin
echo "\n[1] Logging in as Admin..."
ADMIN_RES=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

ADMIN_TOKEN=$(echo $ADMIN_RES | jq -r '.token')

if [ "$ADMIN_TOKEN" == "null" ] || [ -z "$ADMIN_TOKEN" ]; then
  echo "❌ Failed to login Admin. (Ensure DB is seeded)."
  exit 1
fi
echo "✅ Admin Logged In"

# 2. Register Test Users
echo "\n[2] Registering Test Users..."
curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"TR Manager\",\"email\":\"$MANAGER_EMAIL\",\"password\":\"$PASSWORD\"}" > /dev/null

curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"TR Intern\",\"email\":\"$INTERN_EMAIL\",\"password\":\"$PASSWORD\"}" > /dev/null

# 3. Get User IDs & Assign Roles
echo "\n[3] Fetching User IDs and Assigning Roles..."
USERS_RES=$(curl -s -X GET "$BASE_URL/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

MANAGER_ID=$(echo $USERS_RES | jq -r ".users[] | select(.email==\"$MANAGER_EMAIL\") | ._id")
INTERN_ID=$(echo $USERS_RES | jq -r ".users[] | select(.email==\"$INTERN_EMAIL\") | ._id")

if [ -z "$MANAGER_ID" ] || [ -z "$INTERN_ID" ]; then
  echo "❌ Failed to find registered users."
  exit 1
fi

# Set Roles
curl -s -X PATCH "$BASE_URL/users/$MANAGER_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"role\":\"MANAGER\"}" > /dev/null

curl -s -X PATCH "$BASE_URL/users/$INTERN_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"role\":\"INTERN\"}" > /dev/null

echo "✅ Roles Assigned"

# 4. Login as Users
echo "\n[4] Logging in as new users..."
MANAGER_TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$MANAGER_EMAIL\",\"password\":\"$PASSWORD\"}" | jq -r '.token')
INTERN_TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$INTERN_EMAIL\",\"password\":\"$PASSWORD\"}" | jq -r '.token')

if [ "$MANAGER_TOKEN" == "null" ] || [ "$INTERN_TOKEN" == "null" ]; then
  echo "❌ Login Failed."
  exit 1
fi
echo "✅ Logins Successful"

TOOL_ENDPOINT="$BASE_URL/resources/tools-tech"

# 5. [TEST] Admin Creates Tool (Authorized)
echo "\n[5] Admin Creating Tool..."
ADMIN_CREATE_RES=$(curl -s -X POST "$TOOL_ENDPOINT" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"toolName\":\"Admin Docker\",\"category\":\"DevOps\",\"officialUrl\":\"https://docker.com\",\"pricing\":\"Freemium\",\"tags\":[\"container\",\"devops\"]}")

TOOL_ID_1=$(echo $ADMIN_CREATE_RES | jq -r '._id')

if [ "$TOOL_ID_1" != "null" ] && [ -n "$TOOL_ID_1" ]; then
  echo "✅ Admin Created Tool: $TOOL_ID_1"
else
  echo "❌ Admin Failed to Create Tool: $ADMIN_CREATE_RES"
fi

# 6. [TEST] Manager Creates Tool (Authorized)
echo "\n[6] Manager Creating Tool..."
MANAGER_CREATE_RES=$(curl -s -X POST "$TOOL_ENDPOINT" \
  -H "Authorization: Bearer $MANAGER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"toolName\":\"Manager React\",\"category\":\"Frontend\",\"officialUrl\":\"https://react.dev\",\"pricing\":\"Open Source\",\"tags\":[\"frontend\",\"ui\"]}")

TOOL_ID_2=$(echo $MANAGER_CREATE_RES | jq -r '._id')

if [ "$TOOL_ID_2" != "null" ] && [ -n "$TOOL_ID_2" ]; then
  echo "✅ Manager Created Tool: $TOOL_ID_2"
else
  echo "❌ Manager Failed to Create Tool: $MANAGER_CREATE_RES"
fi

# 7. [TEST] Intern Creates Tool (Unauthorized - 403)
echo "\n[7] Intern Creating Tool (Should Fail)..."
INT_CREATE_RES=$(curl -s -X POST "$TOOL_ENDPOINT" \
  -H "Authorization: Bearer $INTERN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"toolName\":\"Intern Illegal Tool\",\"category\":\"DevOps\",\"officialUrl\":\"https://hacker.com\"}")

MSG=$(echo $INT_CREATE_RES | jq -r '.msg')
if [[ "$MSG" == *"Access denied"* ]] || [[ "$MSG" == *"Not authorized"* ]]; then
  echo "✅ Intern Blocked Successfully: $MSG"
else
  echo "❌ FAILED. Intern should be blocked. Response: $INT_CREATE_RES"
fi

# 8. [TEST] Get All Tools (Authorized for All)
echo "\n[8] Fetching Tools (As Intern)..."
LIST_RES=$(curl -s -X GET "$TOOL_ENDPOINT" -H "Authorization: Bearer $INTERN_TOKEN")
COUNT=$(echo $LIST_RES | jq '. | length')

if [ "$COUNT" -ge 2 ]; then
  echo "✅ List Fetched Successfully. Count: $COUNT"
else
  echo "❌ Failed to fetch list. Response: $LIST_RES"
fi

# 9. [TEST] Filter Tools (Category=DevOps)
echo "\n[9] Filtering Tools (Category=DevOps)..."
FILTER_RES=$(curl -s -X GET "$TOOL_ENDPOINT?category=DevOps" -H "Authorization: Bearer $MANAGER_TOKEN")
TITLE=$(echo $FILTER_RES | jq -r '.[0].toolName')

if [[ "$TITLE" == *"Admin Docker"* ]]; then
  echo "✅ Filter Working. Found: $TITLE"
else
  echo "❌ Filter Failed. Found: $TITLE"
fi

# 10. [TEST] Delete Tool (As Intern - Should Fail)
echo "\n[10] Intern Deleting Tool $TOOL_ID_2 (Should Fail)..."
DEL_FAIL_RES=$(curl -s -X DELETE "$TOOL_ENDPOINT/$TOOL_ID_2" \
  -H "Authorization: Bearer $INTERN_TOKEN")
MSG=$(echo $DEL_FAIL_RES | jq -r '.msg')

if [[ "$MSG" == *"Access denied"* ]] || [[ "$MSG" == *"Not authorized"* ]]; then
  echo "✅ Intern Delete Blocked Successfully: $MSG"
else
  echo "❌ FAILED. Intern should not create. Response: $DEL_FAIL_RES"
fi

# 11. [TEST] Delete Tool (As Admin - Should Succeed)
echo "\n[11] Admin Deleting Tool $TOOL_ID_2..."
DEL_RES=$(curl -s -X DELETE "$TOOL_ENDPOINT/$TOOL_ID_2" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
MSG=$(echo $DEL_RES | jq -r '.msg')

if [ "$MSG" == "Tool removed" ]; then
  echo "✅ Tool Deleted Successfully"
else
  echo "❌ Delete Failed. Response: $DEL_RES"
fi

echo "\n---------------------------------------------------"
echo "Tool Resources Verification Complete"
echo "---------------------------------------------------"
