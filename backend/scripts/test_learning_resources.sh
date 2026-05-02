#!/bin/bash

BASE_URL="http://localhost:8000/api"
ADMIN_EMAIL="admin@synergy.com"
ADMIN_PASSWORD="123456" # Default from seeder
PASSWORD="password123"

TIMESTAMP=$(date +%s)
MANAGER_EMAIL="manager_lr_${TIMESTAMP}@test.com"
INTERN_EMAIL="intern_lr_${TIMESTAMP}@test.com"
EMPLOYEE_EMAIL="employee_lr_${TIMESTAMP}@test.com"

echo "---------------------------------------------------"
echo "Starting Learning Resources Module Verification"
echo "---------------------------------------------------"

# 1. Login Admin
echo "\n[1] Logging in as Admin..."
ADMIN_RES=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

ADMIN_TOKEN=$(echo $ADMIN_RES | jq -r '.token')

if [ "$ADMIN_TOKEN" == "null" ] || [ -z "$ADMIN_TOKEN" ]; then
  echo "❌ Failed to login Admin. (Ensure DB is seeded). Response: $ADMIN_RES"
  exit 1
fi
echo "✅ Admin Logged In"

# 2. Register Test Users
echo "\n[2] Registering Test Users..."
curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"LR Manager\",\"email\":\"$MANAGER_EMAIL\",\"password\":\"$PASSWORD\"}" > /dev/null

curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"LR Intern\",\"email\":\"$INTERN_EMAIL\",\"password\":\"$PASSWORD\"}" > /dev/null

curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"LR Employee\",\"email\":\"$EMPLOYEE_EMAIL\",\"password\":\"$PASSWORD\"}" > /dev/null

# 3. Get User IDs & Assign Roles
echo "\n[3] Fetching User IDs and Assigning Roles..."
USERS_RES=$(curl -s -X GET "$BASE_URL/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

MANAGER_ID=$(echo $USERS_RES | jq -r ".users[] | select(.email==\"$MANAGER_EMAIL\") | ._id")
INTERN_ID=$(echo $USERS_RES | jq -r ".users[] | select(.email==\"$INTERN_EMAIL\") | ._id")
EMPLOYEE_ID=$(echo $USERS_RES | jq -r ".users[] | select(.email==\"$EMPLOYEE_EMAIL\") | ._id")

if [ -z "$MANAGER_ID" ] || [ -z "$INTERN_ID" ]; then
  echo "❌ Failed to find registered users."
  exit 1
fi

# Set Manager Role
curl -s -X PATCH "$BASE_URL/users/$MANAGER_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"role\":\"MANAGER\"}" > /dev/null

# Set Intern Role
curl -s -X PATCH "$BASE_URL/users/$INTERN_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"role\":\"INTERN\"}" > /dev/null

# Set Employee Role (Just to be safe, though default is likely EMPLOYEE)
curl -s -X PATCH "$BASE_URL/users/$EMPLOYEE_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"role\":\"EMPLOYEE\"}" > /dev/null

echo "✅ Roles Assigned"

# 4. Login as Users
echo "\n[4] Logging in as new users..."
MANAGER_TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$MANAGER_EMAIL\",\"password\":\"$PASSWORD\"}" | jq -r '.token')
INTERN_TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$INTERN_EMAIL\",\"password\":\"$PASSWORD\"}" | jq -r '.token')
EMPLOYEE_TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$EMPLOYEE_EMAIL\",\"password\":\"$PASSWORD\"}" | jq -r '.token')

if [ "$MANAGER_TOKEN" == "null" ] || [ "$INTERN_TOKEN" == "null" ]; then
  echo "❌ Login Failed."
  exit 1
fi
echo "✅ Logins Successful"

RESOURCE_ENDPOINT="$BASE_URL/resources/learning"

# 5. [TEST] Admin Creates Resource (Authorized)
echo "\n[5] Admin Creating Resource..."
ADMIN_CREATE_RES=$(curl -s -X POST "$RESOURCE_ENDPOINT" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Admin React Tutorial\",\"category\":\"Tutorial\",\"url\":\"https://react.dev\",\"difficulty\":\"Beginner\",\"tags\":[\"frontend\",\"react\"]}")

RESOURCE_ID_1=$(echo $ADMIN_CREATE_RES | jq -r '._id')

if [ "$RESOURCE_ID_1" != "null" ] && [ -n "$RESOURCE_ID_1" ]; then
  echo "✅ Admin Created Resource: $RESOURCE_ID_1"
else
  echo "❌ Admin Failed to Create Resource: $ADMIN_CREATE_RES"
fi

# 6. [TEST] Manager Creates Resource (Authorized)
echo "\n[6] Manager Creating Resource..."
MANAGER_CREATE_RES=$(curl -s -X POST "$RESOURCE_ENDPOINT" \
  -H "Authorization: Bearer $MANAGER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Manager DevOps Course\",\"category\":\"Course\",\"url\":\"https://devops.com\",\"difficulty\":\"Advanced\",\"tags\":[\"devops\",\"ci/cd\"]}")

RESOURCE_ID_2=$(echo $MANAGER_CREATE_RES | jq -r '._id')

if [ "$RESOURCE_ID_2" != "null" ] && [ -n "$RESOURCE_ID_2" ]; then
  echo "✅ Manager Created Resource: $RESOURCE_ID_2"
else
  echo "❌ Manager Failed to Create Resource: $MANAGER_CREATE_RES"
fi

# 7. [TEST] Employee Creates Resource (Unauthorized - 403)
echo "\n[7] Employee Creating Resource (Should Fail)..."
EMP_CREATE_RES=$(curl -s -X POST "$RESOURCE_ENDPOINT" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Employee Illegal Resource\",\"category\":\"Article\",\"url\":\"https://hacker.com\"}")

MSG=$(echo $EMP_CREATE_RES | jq -r '.msg')
if [[ "$MSG" == *"Access denied"* ]] || [[ "$MSG" == *"Not authorized"* ]]; then
  echo "✅ Employee Blocked Successfully: $MSG"
else
  echo "❌ FAILED. Employee should be blocked. Response: $EMP_CREATE_RES"
fi

# 8. [TEST] Intern Creates Resource (Unauthorized - 403)
echo "\n[8] Intern Creating Resource (Should Fail)..."
INT_CREATE_RES=$(curl -s -X POST "$RESOURCE_ENDPOINT" \
  -H "Authorization: Bearer $INTERN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Intern Illegal Resource\",\"category\":\"Article\",\"url\":\"https://hacker.com\"}")

MSG=$(echo $INT_CREATE_RES | jq -r '.msg')
if [[ "$MSG" == *"Access denied"* ]] || [[ "$MSG" == *"Not authorized"* ]]; then
  echo "✅ Intern Blocked Successfully: $MSG"
else
  echo "❌ FAILED. Intern should be blocked. Response: $INT_CREATE_RES"
fi

# 9. [TEST] Get All Resources (Authorized for All)
echo "\n[9] Fetching Resources (As Intern)..."
LIST_RES=$(curl -s -X GET "$RESOURCE_ENDPOINT" -H "Authorization: Bearer $INTERN_TOKEN")
COUNT=$(echo $LIST_RES | jq '. | length')

if [ "$COUNT" -ge 2 ]; then
  echo "✅ List Fetched Successfully. Count: $COUNT"
else
  echo "❌ Failed to fetch list (or count incorrect). Response: $LIST_RES"
fi

# 10. [TEST] Search/Filter (Verified by query param)
echo "\n[10] Filtering Resources (Category=Tutorial)..."
FILTER_RES=$(curl -s -X GET "$RESOURCE_ENDPOINT?category=Tutorial" -H "Authorization: Bearer $EMPLOYEE_TOKEN")
FILTER_COUNT=$(echo $FILTER_RES | jq '. | length')
TITLE=$(echo $FILTER_RES | jq -r '.[0].title')

if [[ "$TITLE" == *"Admin React Tutorial"* ]]; then
  echo "✅ Filter Working. Found: $TITLE"
else
  echo "❌ Filter Failed. Found: $TITLE"
fi

# 11. [TEST] Like Resource (As Employee)
echo "\n[11] Employee Liking Resource $RESOURCE_ID_1..."
LIKE_RES=$(curl -s -X POST "$RESOURCE_ENDPOINT/$RESOURCE_ID_1/like" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN")
LIKES=$(echo $LIKE_RES | jq -r '.likes')

if [ "$LIKES" -eq 1 ]; then
  echo "✅ Like Successful. Count: $LIKES"
else
  echo "❌ Like Failed. Response: $LIKE_RES"
fi

# 12. [TEST] Like Resource (Toggle Off - As Employee)
echo "\n[12] Employee Unlike Resource $RESOURCE_ID_1..."
UNLIKE_RES=$(curl -s -X POST "$RESOURCE_ENDPOINT/$RESOURCE_ID_1/like" \
  -H "Authorization: Bearer $EMPLOYEE_TOKEN")
LIKES=$(echo $UNLIKE_RES | jq -r '.likes')

if [ "$LIKES" -eq 0 ]; then
  echo "✅ Unlike Successful. Count: $LIKES"
else
  echo "❌ Unlike Failed. Response: $UNLIKE_RES"
fi

# 13. [TEST] Delete Resource (As Intern - Should Fail)
echo "\n[13] Intern Deleting Resource $RESOURCE_ID_2 (Should Fail)..."
DEL_FAIL_RES=$(curl -s -X DELETE "$RESOURCE_ENDPOINT/$RESOURCE_ID_2" \
  -H "Authorization: Bearer $INTERN_TOKEN")
MSG=$(echo $DEL_FAIL_RES | jq -r '.msg')

if [[ "$MSG" == *"Access denied"* ]] || [[ "$MSG" == *"Not authorized"* ]]; then
  echo "✅ Intern Delete Blocked Successfully: $MSG"
else
  echo "❌ FAILED. Intern should not create. Response: $DEL_FAIL_RES"
fi

# 14. [TEST] Delete Resource (As Admin - Should Succeed)
echo "\n[14] Admin Deleting Resource $RESOURCE_ID_2..."
DEL_RES=$(curl -s -X DELETE "$RESOURCE_ENDPOINT/$RESOURCE_ID_2" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
MSG=$(echo $DEL_RES | jq -r '.msg')

if [ "$MSG" == "Resource removed" ]; then
  echo "✅ Resource Deleted Successfully"
else
  echo "❌ Delete Failed. Response: $DEL_RES"
fi

echo "\n---------------------------------------------------"
echo "Learning Resources Verification Complete"
echo "---------------------------------------------------"
