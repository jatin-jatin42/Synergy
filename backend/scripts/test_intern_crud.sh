#!/bin/bash

BASE_URL="http://localhost:8000/api"
ADMIN_EMAIL="admin@synergy.com"
ADMIN_PASSWORD="123456" # Default from seeder
PASSWORD="password123"

TIMESTAMP=$(date +%s)
MANAGER_EMAIL="manager_test_${TIMESTAMP}@test.com"
INTERN_EMAIL="intern_test_${TIMESTAMP}@test.com"

echo "---------------------------------------------------"
echo "Starting INTERN Role Verification (Curl Test)"
echo "---------------------------------------------------"

# 1. Login Admin
echo "\n[1] Logging in as Admin..."
ADMIN_RES=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

ADMIN_TOKEN=$(echo $ADMIN_RES | jq -r '.token')

if [ "$ADMIN_TOKEN" == "null" ]; then
  echo "❌ Failed to login Admin. (Ensure DB is seeded). Response: $ADMIN_RES"
  exit 1
fi
echo "✅ Admin Logged In"

# 2. Register Test Users
echo "\n[2] Registering Test Users..."
curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test Manager\",\"email\":\"$MANAGER_EMAIL\",\"password\":\"$PASSWORD\"}" > /dev/null

curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test Intern\",\"email\":\"$INTERN_EMAIL\",\"password\":\"$PASSWORD\"}" > /dev/null

# 3. Get User IDs (Using Admin Token)
echo "\n[3] Fetching User IDs..."
USERS_RES=$(curl -s -X GET "$BASE_URL/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

MANAGER_ID=$(echo $USERS_RES | jq -r ".users[] | select(.email==\"$MANAGER_EMAIL\") | ._id")
INTERN_ID=$(echo $USERS_RES | jq -r ".users[] | select(.email==\"$INTERN_EMAIL\") | ._id")

if [ -z "$MANAGER_ID" ] || [ -z "$INTERN_ID" ]; then
  echo "❌ Failed to find registered users."
  exit 1
fi
echo "✅ IDs Found: Manager=$MANAGER_ID, Intern=$INTERN_ID"

# 4. Set Roles
echo "\n[4] Assigning Roles..."
# Promote Manager
curl -s -X PATCH "$BASE_URL/users/$MANAGER_ID/promote" \
  -H "Authorization: Bearer $ADMIN_TOKEN" > /dev/null

# Set Intern Role (Using Edit User as Admin)
curl -s -X PATCH "$BASE_URL/users/$INTERN_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"role\":\"INTERN\"}" > /dev/null
  
# Assign Intern to Manager (for Daily Update constraint)
curl -s -X PATCH "$BASE_URL/users/$INTERN_ID/assign-manager" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"managerId\":\"$MANAGER_ID\"}" > /dev/null

echo "✅ Roles Assigned & Manager Linked"

# 5. Login as Manager & Intern
echo "\n[5] Logging in as new users..."
MANAGER_TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$MANAGER_EMAIL\",\"password\":\"$PASSWORD\"}" | jq -r '.token')
INTERN_TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$INTERN_EMAIL\",\"password\":\"$PASSWORD\"}" | jq -r '.token')

if [ "$MANAGER_TOKEN" == "null" ] || [ "$INTERN_TOKEN" == "null" ]; then
  echo "❌ Login Failed."
  exit 1
fi
echo "✅ Logins Successful"

# 6. Create Project (as Manager - assuming allowed, else use Admin)
echo "\n[6] Creating Project (Manager)..."
# Try Manager first. If forbidden (403), fallback to Admin (assigning to manager)
PROJECT_RES=$(curl -s -X POST "$BASE_URL/projects" \
  -H "Authorization: Bearer $MANAGER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Intern Test Project\",\"key\":\"INT-$(date +%H%M)\",\"description\":\"Test\",\"startDate\":\"2024-01-01\",\"endDate\":\"2024-12-31\"}")

PROJECT_ID=$(echo $PROJECT_RES | jq -r '._id')

if [ "$PROJECT_ID" == "null" ]; then
    echo "⚠️  Manager failed to create project. Trying as Admin..."
    PROJECT_RES=$(curl -s -X POST "$BASE_URL/projects" \
      -H "Authorization: Bearer $ADMIN_TOKEN" \
      -H "Content-Type: application/json" \
      -d "{\"name\":\"Intern Test Project\",\"key\":\"INT-$(date +%H%M)\",\"description\":\"Test\",\"startDate\":\"2024-01-01\",\"endDate\":\"2024-12-31\",\"assignedManagerId\":\"$MANAGER_ID\"}")
    PROJECT_ID=$(echo $PROJECT_RES | jq -r '._id')
fi
echo "✅ Project Created: $PROJECT_ID"


# 7. Manager Creates Main Task
echo "\n[7] Creating Main Task (Manager)..."
MAIN_TASK_RES=$(curl -s -X POST "$BASE_URL/tasks" \
  -H "Authorization: Bearer $MANAGER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"projectId\":\"$PROJECT_ID\",\"title\":\"Main Task\",\"priority\":\"MEDIUM\",\"status\":\"TODO\",\"assigneeIds\":[\"$INTERN_ID\"]}")
MAIN_TASK_ID=$(echo $MAIN_TASK_RES | jq -r '._id')
echo "✅ Main Task: $MAIN_TASK_ID"

# 8. Intern Tries to Create Main Task (Should Fail)
echo "\n[8] Intern trying to Create Main Task..."
FAIL_RES=$(curl -s -X POST "$BASE_URL/tasks" \
  -H "Authorization: Bearer $INTERN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"projectId\":\"$PROJECT_ID\",\"title\":\"Intern Invalid Task\",\"priority\":\"LOW\",\"status\":\"TODO\"}")

FAIL_MSG=$(echo $FAIL_RES | jq -r '.msg')
if [[ "$FAIL_MSG" == *"cannot create new main tasks"* ]] || [[ "$FAIL_MSG" == *"Access denied"* ]]; then
   echo "✅ Blocked Successfully: $FAIL_MSG"
else
   echo "❌ FAILED TO BLOCK: $FAIL_MSG"
fi

# 9. Intern Creates Subtask (Should Succeed)
echo "\n[9] Intern Creating Subtask..."
SUBTASK_RES=$(curl -s -X POST "$BASE_URL/tasks" \
  -H "Authorization: Bearer $INTERN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"projectId\":\"$PROJECT_ID\",\"parentTaskId\":\"$MAIN_TASK_ID\",\"title\":\"Intern Subtask - Bug Fix\",\"priority\":\"LOW\",\"status\":\"TODO\",\"assigneeIds\":[\"$INTERN_ID\"]}")
SUBTASK_ID=$(echo $SUBTASK_RES | jq -r '._id')

if [ "$SUBTASK_ID" != "null" ]; then
  echo "✅ Subtask Created: $SUBTASK_ID"
else
  echo "❌ Failed to create subtask: $SUBTASK_RES"
fi

# 10. Intern Updates Subtask
echo "\n[10] Intern updating their Subtask..."
UPDATE_RES=$(curl -s -X PUT "$BASE_URL/tasks/$SUBTASK_ID" \
  -H "Authorization: Bearer $INTERN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"status\":\"DONE\"}")
STATUS=$(echo $UPDATE_RES | jq -r '.status')

if [ "$STATUS" == "DONE" ]; then
  echo "✅ Subtask Updated to DONE"
else
  echo "❌ Failed update. Status: $STATUS"
fi

# 11. Intern Creates Daily Update
echo "\n[11] Intern Creating Daily Update..."
DU_RES=$(curl -s -X POST "$BASE_URL/daily-updates" \
  -H "Authorization: Bearer $INTERN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"projectId\":\"$PROJECT_ID\",\"workDone\":\"Testing\",\"blockers\":\"None\",\"tomorrowPlan\":\"Sleep\"}")
DU_ID=$(echo $DU_RES | jq -r '._id')

if [ "$DU_ID" != "null" ]; then
  echo "✅ Daily Update Created: $DU_ID"
else
  echo "❌ Failed Daily Update: $DU_RES"
fi

echo "\n---------------------------------------------------"
echo "Test Complete"
echo "---------------------------------------------------"
