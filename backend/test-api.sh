#!/bin/bash

# API Testing Script for Synergy Backend
# Usage: ./test-api.sh [BASE_URL]
# Default BASE_URL: http://localhost:8000

BASE_URL="${1:-http://localhost:8000}"
API_URL="$BASE_URL/api"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print section headers
print_section() {
    echo -e "\n${YELLOW}========================================${NC}"
    echo -e "${YELLOW}$1${NC}"
    echo -e "${YELLOW}========================================${NC}\n"
}

# Function to print test results
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ $2${NC}"
    else
        echo -e "${RED}✗ $2${NC}"
    fi
}

# Variables to store tokens and IDs
TOKEN=""
USER_ID=""
PROJECT_ID=""
TASK_ID=""
DAILY_UPDATE_ID=""
WEEKLY_UPDATE_ID=""
MEETING_ID=""
ISSUE_ID=""
LEARNING_RESOURCE_ID=""
TOOL_RESOURCE_ID=""
TEAM_ID=""
MESSAGE_ID=""

# =============================================================================
# HEALTH CHECK
# =============================================================================
print_section "HEALTH CHECK"

echo "Testing health endpoint..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/health")
http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "200" ]; then
    print_result 0 "Health check passed"
    echo "$body"
else
    print_result 1 "Health check failed (HTTP $http_code)"
fi

# =============================================================================
# AUTHENTICATION
# =============================================================================
print_section "AUTHENTICATION"

# Register a test user
echo "1. Registering a new test user..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Admin",
    "email": "testadmin@example.com",
    "password": "Test123456"
  }')

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "201" ] || [ "$http_code" = "400" ]; then
    print_result 0 "Register endpoint working (HTTP $http_code)"
else
    print_result 1 "Register failed (HTTP $http_code)"
fi

# Login
echo "2. Logging in..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testadmin@example.com",
    "password": "Test123456"
  }')

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "200" ]; then
    TOKEN=$(echo "$body" | jq -r '.token')
    USER_ID=$(echo "$body" | jq -r '.user._id')
    print_result 0 "Login successful"
    echo "Token: ${TOKEN:0:20}..."
    echo "User ID: $USER_ID"
else
    print_result 1 "Login failed (HTTP $http_code)"
    echo "Exiting - authentication required for further tests"
    exit 1
fi

# Get current user profile
echo "3. Getting current user profile..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/auth/me" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get current user profile"
else
    print_result 1 "Get profile failed (HTTP $http_code)"
fi

# =============================================================================
# USER MANAGEMENT
# =============================================================================
print_section "USER MANAGEMENT"

# Get all users
echo "1. Getting all users..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/users" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "200" ]; then
    print_result 0 "Get all users"
    count=$(echo "$body" | jq 'length')
    echo "Found $count users"
else
    print_result 1 "Get users failed (HTTP $http_code)"
fi

# Get specific user
echo "2. Getting specific user..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/users/$USER_ID" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get specific user"
else
    print_result 1 "Get user failed (HTTP $http_code)"
fi

# Update user
echo "3. Updating user..."
response=$(curl -s -w "\n%{http_code}" -X PUT "$API_URL/users/$USER_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Admin Updated"
  }')

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Update user"
else
    print_result 1 "Update user failed (HTTP $http_code)"
fi

# =============================================================================
# TEAMS
# =============================================================================
print_section "TEAMS"

# Get all teams
echo "1. Getting all teams..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/users/teams" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "200" ]; then
    print_result 0 "Get all teams"
    count=$(echo "$body" | jq 'length')
    echo "Found $count teams"
else
    print_result 1 "Get teams failed (HTTP $http_code)"
fi

# Create team
echo "2. Creating a new team..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/users/teams" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"Test Team\",
    \"managerId\": \"$USER_ID\",
    \"members\": [\"$USER_ID\"]
  }")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    TEAM_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create team"
    echo "Team ID: $TEAM_ID"
else
    print_result 1 "Create team failed (HTTP $http_code)"
fi

# =============================================================================
# PROJECTS
# =============================================================================
print_section "PROJECTS"

# Get all projects
echo "1. Getting all projects..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/projects" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all projects"
else
    print_result 1 "Get projects failed (HTTP $http_code)"
fi

# Create project
echo "2. Creating a new project..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/projects" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Project",
    "description": "A test project for API testing",
    "startDate": "2024-01-01",
    "endDate": "2024-12-31",
    "status": "IN_PROGRESS"
  }')

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    PROJECT_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create project"
    echo "Project ID: $PROJECT_ID"
else
    print_result 1 "Create project failed (HTTP $http_code)"
fi

# Get specific project
if [ -n "$PROJECT_ID" ]; then
    echo "3. Getting specific project..."
    response=$(curl -s -w "\n%{http_code}" "$API_URL/projects/$PROJECT_ID" \
      -H "Authorization: Bearer $TOKEN")
    
    http_code=$(echo "$response" | tail -n1)
    if [ "$http_code" = "200" ]; then
        print_result 0 "Get specific project"
    else
        print_result 1 "Get project failed (HTTP $http_code)"
    fi
    
    # Update project
    echo "4. Updating project..."
    response=$(curl -s -w "\n%{http_code}" -X PUT "$API_URL/projects/$PROJECT_ID" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d '{
        "status": "COMPLETED"
      }')
    
    http_code=$(echo "$response" | tail -n1)
    if [ "$http_code" = "200" ]; then
        print_result 0 "Update project"
    else
        print_result 1 "Update project failed (HTTP $http_code)"
    fi
fi

# =============================================================================
# TASKS
# =============================================================================
print_section "TASKS"

# Get all tasks
echo "1. Getting all tasks..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/tasks" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all tasks"
else
    print_result 1 "Get tasks failed (HTTP $http_code)"
fi

# Create task
if [ -n "$PROJECT_ID" ]; then
    echo "2. Creating a new task..."
    response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/tasks" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{
        \"title\": \"Test Task\",
        \"description\": \"A test task\",
        \"projectId\": \"$PROJECT_ID\",
        \"assignedTo\": \"$USER_ID\",
        \"priority\": \"HIGH\",
        \"status\": \"TODO\",
        \"dueDate\": \"2024-12-31\"
      }")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" = "201" ]; then
        TASK_ID=$(echo "$body" | jq -r '._id')
        print_result 0 "Create task"
        echo "Task ID: $TASK_ID"
    else
        print_result 1 "Create task failed (HTTP $http_code)"
    fi
fi

# Get specific task
if [ -n "$TASK_ID" ]; then
    echo "3. Getting specific task..."
    response=$(curl -s -w "\n%{http_code}" "$API_URL/tasks/$TASK_ID" \
      -H "Authorization: Bearer $TOKEN")
    
    http_code=$(echo "$response" | tail -n1)
    if [ "$http_code" = "200" ]; then
        print_result 0 "Get specific task"
    else
        print_result 1 "Get task failed (HTTP $http_code)"
    fi
fi

# =============================================================================
# DAILY UPDATES
# =============================================================================
print_section "DAILY UPDATES"

# Get all daily updates
echo "1. Getting all daily updates..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/daily-updates" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all daily updates"
else
    print_result 1 "Get daily updates failed (HTTP $http_code)"
fi

# Create daily update
echo "2. Creating a new daily update..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/daily-updates" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-01-15",
    "tasksCompleted": ["Completed task 1", "Completed task 2"],
    "tasksInProgress": ["Working on task 3"],
    "blockers": "No blockers",
    "planForTomorrow": "Continue with task 3"
  }')

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    DAILY_UPDATE_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create daily update"
    echo "Daily Update ID: $DAILY_UPDATE_ID"
else
    print_result 1 "Create daily update failed (HTTP $http_code)"
fi

# =============================================================================
# WEEKLY REPORTS
# =============================================================================
print_section "WEEKLY REPORTS"

# Get all weekly reports
echo "1. Getting all weekly reports..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/weekly-reports" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all weekly reports"
else
    print_result 1 "Get weekly reports failed (HTTP $http_code)"
fi

# Create weekly report
echo "2. Creating a new weekly report..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/weekly-reports" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "weekStartDate": "2024-01-08",
    "weekEndDate": "2024-01-14",
    "accomplishments": ["Achievement 1", "Achievement 2"],
    "challenges": "Some challenges faced",
    "goalsForNextWeek": ["Goal 1", "Goal 2"],
    "overallProgress": "Good progress"
  }')

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    WEEKLY_UPDATE_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create weekly report"
    echo "Weekly Report ID: $WEEKLY_UPDATE_ID"
else
    print_result 1 "Create weekly report failed (HTTP $http_code)"
fi

# =============================================================================
# MEETINGS
# =============================================================================
print_section "MEETINGS"

# Get all meetings
echo "1. Getting all meetings..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/meetings" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all meetings"
else
    print_result 1 "Get meetings failed (HTTP $http_code)"
fi

# Create meeting
echo "2. Creating a new meeting..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/meetings" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"Test Meeting\",
    \"description\": \"A test meeting\",
    \"date\": \"2024-12-31T10:00:00.000Z\",
    \"duration\": 60,
    \"organizerId\": \"$USER_ID\",
    \"attendees\": [\"$USER_ID\"]
  }")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    MEETING_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create meeting"
    echo "Meeting ID: $MEETING_ID"
else
    print_result 1 "Create meeting failed (HTTP $http_code)"
fi

# =============================================================================
# ISSUES
# =============================================================================
print_section "ISSUES"

# Get all issues
echo "1. Getting all issues..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/issues" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all issues"
else
    print_result 1 "Get issues failed (HTTP $http_code)"
fi

# Create issue
echo "2. Creating a new issue..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/issues" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Issue",
    "description": "A test issue",
    "priority": "HIGH",
    "status": "OPEN"
  }')

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    ISSUE_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create issue"
    echo "Issue ID: $ISSUE_ID"
else
    print_result 1 "Create issue failed (HTTP $http_code)"
fi

# =============================================================================
# MESSAGES
# =============================================================================
print_section "MESSAGES"

# Get recent chats
echo "1. Getting recent chats..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/messages/recent-chats" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get recent chats"
else
    print_result 1 "Get recent chats failed (HTTP $http_code)"
fi

# Send message
echo "2. Sending a message..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/messages" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"recipientId\": \"$USER_ID\",
    \"content\": \"Test message\"
  }")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    MESSAGE_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Send message"
    echo "Message ID: $MESSAGE_ID"
else
    print_result 1 "Send message failed (HTTP $http_code)"
fi

# =============================================================================
# NOTIFICATIONS
# =============================================================================
print_section "NOTIFICATIONS"

# Get notifications
echo "1. Getting notifications..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/notifications" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get notifications"
else
    print_result 1 "Get notifications failed (HTTP $http_code)"
fi

# Get unread count
echo "2. Getting unread notification count..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/notifications/unread-count" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get unread count"
else
    print_result 1 "Get unread count failed (HTTP $http_code)"
fi

# Mark all as read
echo "3. Marking all notifications as read..."
response=$(curl -s -w "\n%{http_code}" -X PATCH "$API_URL/notifications/read-all" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Mark all as read"
else
    print_result 1 "Mark all as read failed (HTTP $http_code)"
fi

# =============================================================================
# LEARNING RESOURCES
# =============================================================================
print_section "LEARNING RESOURCES"

# Get all learning resources
echo "1. Getting all learning resources..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/learning-resources" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all learning resources"
else
    print_result 1 "Get learning resources failed (HTTP $http_code)"
fi

# Create learning resource
echo "2. Creating a new learning resource..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/learning-resources" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Learning Resource",
    "description": "A test learning resource",
    "type": "ARTICLE",
    "url": "https://example.com/resource",
    "tags": ["test", "learning"]
  }')

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    LEARNING_RESOURCE_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create learning resource"
    echo "Learning Resource ID: $LEARNING_RESOURCE_ID"
else
    print_result 1 "Create learning resource failed (HTTP $http_code)"
fi

# =============================================================================
# TOOL RESOURCES
# =============================================================================
print_section "TOOL RESOURCES"

# Get all tool resources
echo "1. Getting all tool resources..."
response=$(curl -s -w "\n%{http_code}" "$API_URL/tool-resources" \
  -H "Authorization: Bearer $TOKEN")

http_code=$(echo "$response" | tail -n1)
if [ "$http_code" = "200" ]; then
    print_result 0 "Get all tool resources"
else
    print_result 1 "Get tool resources failed (HTTP $http_code)"
fi

# Create tool resource
echo "2. Creating a new tool resource..."
response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/tool-resources" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Tool",
    "description": "A test tool resource",
    "category": "DEVELOPMENT",
    "url": "https://example.com/tool",
    "tags": ["test", "tool"]
  }')

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

if [ "$http_code" = "201" ]; then
    TOOL_RESOURCE_ID=$(echo "$body" | jq -r '._id')
    print_result 0 "Create tool resource"
    echo "Tool Resource ID: $TOOL_RESOURCE_ID"
else
    print_result 1 "Create tool resource failed (HTTP $http_code)"
fi

# =============================================================================
# SUMMARY
# =============================================================================
print_section "TEST SUMMARY"

echo -e "${GREEN}API testing completed!${NC}"
echo ""
echo "Note: Some tests may fail if resources already exist or due to validation errors."
echo "Review the output above for detailed results."
echo ""
echo "Generated IDs for manual testing:"
echo "  User ID: $USER_ID"
echo "  Token: ${TOKEN:0:30}..."
[ -n "$PROJECT_ID" ] && echo "  Project ID: $PROJECT_ID"
[ -n "$TASK_ID" ] && echo "  Task ID: $TASK_ID"
[ -n "$MEETING_ID" ] && echo "  Meeting ID: $MEETING_ID"
[ -n "$ISSUE_ID" ] && echo "  Issue ID: $ISSUE_ID"
[ -n "$TEAM_ID" ] && echo "  Team ID: $TEAM_ID"
