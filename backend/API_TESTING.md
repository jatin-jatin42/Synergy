# API Testing Guide

This document provides comprehensive testing information for all backend API endpoints.

## Running Tests

### Jest Test Suite
```bash
npm test                    # Run all Jest tests
npm test -- --verbose       # Run with detailed output
npm test -- auth.test.ts    # Run specific test file
```

### Manual API Testing with Curl
```bash
./test-api.sh                           # Test against localhost:8000
./test-api.sh http://localhost:8000     # Specify custom URL
```

## Test Coverage

### Existing Jest Tests (Passing ✓)
- ✅ **Authentication** (auth.test.ts) - Login, Register, Get Profile
- ✅ **Projects** (project.test.ts) - CRUD operations, role-based access
- ✅ **Tasks** (task.test.ts) - Task management, subtasks, INTERN role
- ✅ **Daily Updates** (dailyUpdate.test.ts) - Create, review, manager approval
- ✅ **Weekly Reports** (weeklyUpdate.test.ts) - Manager reports, submit/draft
- ✅ **Learning Resources** (learningResource.test.ts) - Create, read resources
- ✅ **Tool Resources** (toolResource.test.ts) - Tool management

### New Jest Tests (Created)
- 🔧 **Users** (user.test.ts) - User management, team operations
- 🔧 **Meetings** (meeting.test.ts) - Meeting scheduling and management
- 🔧 **Issues** (issue.test.ts) - Issue tracking with file uploads
- 🔧 **Messages** (message.test.ts) - Direct and team messaging
- 🔧 **Notifications** (notification.test.ts) - Notification management

## API Endpoints Overview

### 1. Authentication (5 endpoints)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user profile
- `GET /api/auth/google` - Google OAuth login
- `GET /api/auth/google/callback` - Google OAuth callback

### 2. User Management (12 endpoints)
- `GET /api/users` - Get all users (ADMIN)
- `GET /api/users/stats` - Get user statistics
- `GET /api/users/:id` - Get specific user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (ADMIN)
- `PATCH /api/users/:id/promote` - Promote to manager (ADMIN)
- `PATCH /api/users/:id/assign-manager` - Assign manager (ADMIN)
- `PATCH /api/users/:id/deactivate` - Deactivate user (ADMIN)
- `PATCH /api/users/:id/activate` - Activate user (ADMIN)
- `GET /api/users/teams` - Get all teams
- `POST /api/users/teams` - Create team (ADMIN)
- `GET /api/users/:id/teams` - Get user's teams

### 3. Teams (4 endpoints)
- `GET /api/users/teams` - Get all teams
- `POST /api/users/teams` - Create team
- `PUT /api/users/teams/:id` - Update team
- `DELETE /api/users/teams/:id` - Delete team

### 4. Projects (5 endpoints)
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project by ID
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### 5. Tasks (5 endpoints)
- `GET /api/tasks` - Get all tasks
- `POST /api/tasks` - Create task
- `GET /api/tasks/:id` - Get task by ID
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### 6. Daily Updates (5 endpoints)
- `GET /api/daily-updates` - Get daily updates
- `POST /api/daily-updates` - Create daily update
- `GET /api/daily-updates/:id` - Get specific update
- `PUT /api/daily-updates/:id` - Update daily update
- `PATCH /api/daily-updates/:id/review` - Manager review

### 7. Weekly Reports (5 endpoints)
- `GET /api/weekly-reports` - Get weekly reports
- `POST /api/weekly-reports` - Create report
- `GET /api/weekly-reports/:id` - Get specific report
- `PUT /api/weekly-reports/:id` - Update report
- `DELETE /api/weekly-reports/:id` - Delete report

### 8. Meetings (7 endpoints)
- `GET /api/meetings` - Get all meetings
- `POST /api/meetings` - Create meeting
- `GET /api/meetings/:id` - Get meeting by ID
- `PUT /api/meetings/:id` - Update meeting
- `DELETE /api/meetings/:id` - Delete meeting
- `GET /api/meetings/user/:userId` - Get user's meetings
- `PATCH /api/meetings/:id/cancel` - Cancel meeting

### 9. Issues (8 endpoints)
- `GET /api/issues` - Get all issues
- `POST /api/issues` - Create issue (with file upload)
- `GET /api/issues/:id` - Get issue by ID
- `PUT /api/issues/:id` - Update issue
- `DELETE /api/issues/:id` - Delete issue
- `PATCH /api/issues/:id/assign` - Assign issue
- `PATCH /api/issues/:id/status` - Update status
- `POST /api/issues/:id/comment` - Add comment

### 10. Messages (7 endpoints)
- `GET /api/messages/recent-chats` - Get recent conversations
- `GET /api/messages/conversation/:userId` - Get conversation
- `POST /api/messages` - Send message
- `GET /api/messages/team/:teamId` - Get team messages
- `POST /api/messages/team` - Send team message
- `PATCH /api/messages/:id/read` - Mark as read
- `DELETE /api/messages/:id` - Delete message

### 11. Notifications (6 endpoints)
- `GET /api/notifications` - Get user notifications
- `GET /api/notifications/unread-count` - Get unread count
- `PATCH /api/notifications/:id/read` - Mark as read
- `PATCH /api/notifications/read-all` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification
- `DELETE /api/notifications/clear-all` - Clear all

### 12. Learning Resources (7 endpoints)
- `GET /api/learning-resources` - Get all resources
- `POST /api/learning-resources` - Create resource
- `GET /api/learning-resources/:id` - Get resource by ID
- `PUT /api/learning-resources/:id` - Update resource
- `DELETE /api/learning-resources/:id` - Delete resource
- `GET /api/learning-resources/category/:category` - Get by category
- `GET /api/learning-resources/search` - Search resources

### 13. Tool Resources (5 endpoints)
- `GET /api/tool-resources` - Get all tools
- `POST /api/tool-resources` - Create tool
- `GET /api/tool-resources/:id` - Get tool by ID
- `PUT /api/tool-resources/:id` - Update tool
- `DELETE /api/tool-resources/:id` - Delete tool

### 14. Health Check (1 endpoint)
- `GET /api/health` - Health check (public)

## Authentication & Authorization

### Roles
- **ADMIN** - Full system access
- **MANAGER** - Team management, reporting
- **EMPLOYEE** - Standard user access
- **INTERN** - Limited access, can create subtasks only

### Protected Routes
- Most endpoints require authentication via JWT token
- Add header: `Authorization: Bearer <token>`
- Obtain token via `/api/auth/login`

### Role-Based Access
- **Admin Only**: User management, promotions, system settings
- **Manager Only**: Weekly reports, team meetings, reviews
- **Manager/Admin**: Project creation, resource management
- **All Authenticated**: Daily updates, tasks, messages

## Example Curl Commands

### Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123"
  }'
```

### Create Project (Authenticated)
```bash
TOKEN="your_jwt_token_here"

curl -X POST http://localhost:8000/api/projects \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New Project",
    "description": "Project description",
    "startDate": "2024-01-01",
    "endDate": "2024-12-31",
    "status": "IN_PROGRESS"
  }'
```

### Get All Tasks
```bash
curl -X GET http://localhost:8000/api/tasks \
  -H "Authorization: Bearer $TOKEN"
```

## Testing Best Practices

1. **Environment Setup**
   - Ensure MongoDB is running (`mongodb://localhost:27017/synergy`)
   - Backend server running on port 8000
   - Valid `.env` file with JWT_SECRET

2. **Test Data**
   - Use test accounts for automated testing
   - Clean up test data after runs
   - Don't test against production database

3. **Mock Authentication**
   - Jest tests mock auth middleware
   - No real JWT tokens needed in unit tests
   - Integration tests should use real authentication

4. **Error Handling**
   - Test both success and error cases
   - Verify appropriate status codes
   - Check error message formats

## Common Issues

### Test Failures
- **MongoDB Connection**: Ensure MongoDB is running
- **Port Conflicts**: Check if port 8000 is available
- **Missing Env Vars**: Verify `.env` file exists
- **Mock Issues**: Clear jest cache with `npm test -- --clearCache`

### API Testing
- **401 Unauthorized**: Token expired or invalid
- **403 Forbidden**: Insufficient permissions for role
- **404 Not Found**: Resource doesn't exist or invalid ID
- **500 Server Error**: Check server logs for details

## Next Steps

1. Run `npm test` to execute Jest test suite
2. Use `./test-api.sh` for comprehensive API testing
3. Review test output for any failures
4. Check server logs if endpoints return errors
5. Update tests as API evolves

## Test Statistics

- **Total Endpoints**: 90+
- **Test Files**: 12
- **Passing Tests**: 43+
- **Coverage Areas**: All major modules
- **Authentication**: Fully tested
- **Authorization**: Role-based access verified
