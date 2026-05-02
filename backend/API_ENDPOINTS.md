# Synergy App API Endpoints Documentation

Complete list of all API endpoints with authentication requirements and role restrictions.

## Table of Contents
- [Authentication Routes](#authentication-routes)
- [User Management Routes](#user-management-routes)
- [Team Routes](#team-routes)
- [Project Routes](#project-routes)
- [Task Routes](#task-routes)
- [Daily Update Routes](#daily-update-routes)
- [Weekly Report Routes](#weekly-report-routes)
- [Meeting Routes](#meeting-routes)
- [Issue Routes](#issue-routes)
- [Message Routes](#message-routes)
- [Notification Routes](#notification-routes)
- [Learning Resource Routes](#learning-resource-routes)
- [Tool Resource Routes](#tool-resource-routes)
- [Upload Routes](#upload-routes)
- [Health Check](#health-check)

---

## Authentication Routes
**Base Path:** `/api/auth`  
**File:** `auth.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| POST | `/login` | `/api/auth/login` | ❌ No | Public | User login with credentials |
| POST | `/register` | `/api/auth/register` | ❌ No | Public | User registration |
| GET | `/google` | `/api/auth/google` | ❌ No | Public | Initiate Google OAuth |
| GET | `/google/callback` | `/api/auth/google/callback` | ❌ No | Public | Google OAuth callback |
| GET | `/manager/dashboard` | `/api/auth/manager/dashboard` | ✅ Yes | MANAGER only | Manager dashboard access |

---

## User Management Routes
**Base Path:** `/api/users`  
**File:** `user.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/users` | ✅ Yes | All authenticated | Get all users |
| GET | `/stats` | `/api/users/stats` | ✅ Yes | All authenticated | Get user statistics |
| PATCH | `/:id` | `/api/users/:id` | ✅ Yes | All authenticated | Edit user details |
| PATCH | `/:id/promote` | `/api/users/:id/promote` | ✅ Yes | ADMIN only | Promote user to manager |
| PATCH | `/:id/assign-manager` | `/api/users/:id/assign-manager` | ✅ Yes | ADMIN only | Assign manager to user |
| PATCH | `/:id/deactivate` | `/api/users/:id/deactivate` | ✅ Yes | ADMIN only | Deactivate user account |
| PATCH | `/:id/activate` | `/api/users/:id/activate` | ✅ Yes | ADMIN only | Activate user account |

**Team Management Sub-routes:**

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| POST | `/teams/create` | `/api/users/teams/create` | ✅ Yes | ADMIN only | Create new team |
| GET | `/teams` | `/api/users/teams` | ✅ Yes | All authenticated | Get all teams |
| GET | `/teams/:id` | `/api/users/teams/:id` | ✅ Yes | All authenticated | Get team by ID |
| PATCH | `/teams/:id` | `/api/users/teams/:id` | ✅ Yes | ADMIN/MANAGER (own team) | Update team details |
| DELETE | `/teams/:id` | `/api/users/teams/:id` | ✅ Yes | ADMIN only | Delete team |

---

## Team Routes
**Base Path:** `/api/teams`  
**File:** `team.routes.ts`  
**Note:** These routes are NOT registered in app.ts (may be deprecated in favor of `/api/users/teams/*`)

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/teams` | ✅ Yes | All authenticated | Get all teams |
| POST | `/` | `/api/teams` | ✅ Yes | ADMIN/MANAGER | Create new team |
| PATCH | `/:id` | `/api/teams/:id` | ✅ Yes | ADMIN/MANAGER | Update team |
| DELETE | `/:id` | `/api/teams/:id` | ✅ Yes | ADMIN only | Delete team |

---

## Project Routes
**Base Path:** `/api/projects`  
**File:** `project.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/projects` | ✅ Yes | All authenticated | Get all projects (filtered by role) |
| POST | `/` | `/api/projects` | ✅ Yes | ADMIN only | Create new project |
| GET | `/:id` | `/api/projects/:id` | ✅ Yes | All authenticated | Get project by ID |
| PUT | `/:id` | `/api/projects/:id` | ✅ Yes | ADMIN/MANAGER (own) | Update project |
| DELETE | `/:id` | `/api/projects/:id` | ✅ Yes | ADMIN only | Delete project |

---

## Task Routes
**Base Path:** `/api/tasks`  
**File:** `task.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/tasks` | ✅ Yes | All authenticated | Get all tasks (filtered by role) |
| POST | `/` | `/api/tasks` | ✅ Yes | All authenticated* | Create task (*restrictions in controller) |
| GET | `/:id` | `/api/tasks/:id` | ✅ Yes | All authenticated | Get task by ID |
| PUT | `/:id` | `/api/tasks/:id` | ✅ Yes | All authenticated* | Update task (*restrictions in controller) |
| DELETE | `/:id` | `/api/tasks/:id` | ✅ Yes | All authenticated* | Delete task (*own subtasks only for employees) |

**Note:** Controller handles granular restrictions - Employees can only create/delete subtasks, not main tasks.

---

## Daily Update Routes
**Base Path:** `/api/daily-updates`  
**File:** `dailyupdate.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/daily-updates` | ✅ Yes | All authenticated | Get daily updates (filtered by role) |
| POST | `/` | `/api/daily-updates` | ✅ Yes | EMPLOYEE/INTERN | Create daily update |
| GET | `/:id` | `/api/daily-updates/:id` | ✅ Yes | All authenticated | Get daily update by ID |
| PUT | `/:id` | `/api/daily-updates/:id` | ✅ Yes | EMPLOYEE/INTERN/MANAGER | Update daily update |
| PATCH | `/:id/review` | `/api/daily-updates/:id/review` | ✅ Yes | MANAGER only | Review daily update |

---

## Weekly Report Routes
**Base Path:** `/api/weekly-reports`  
**File:** `weeklyUpdate.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/weekly-reports` | ✅ Yes | MANAGER/ADMIN | Get weekly reports |
| POST | `/` | `/api/weekly-reports` | ✅ Yes | MANAGER only | Create weekly report |
| GET | `/:id` | `/api/weekly-reports/:id` | ✅ Yes | MANAGER/ADMIN | Get weekly report by ID |
| PUT | `/:id` | `/api/weekly-reports/:id` | ✅ Yes | MANAGER only | Update weekly report (own drafts) |
| DELETE | `/:id` | `/api/weekly-reports/:id` | ✅ Yes | MANAGER/ADMIN | Delete weekly report |

---

## Meeting Routes
**Base Path:** `/api/meetings`  
**File:** `meetings.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| POST | `/` | `/api/meetings` | ✅ Yes | All authenticated | Create new meeting |
| GET | `/` | `/api/meetings` | ✅ Yes | All authenticated | Get all meetings with filters |
| GET | `/upcoming` | `/api/meetings/upcoming` | ✅ Yes | All authenticated | Get upcoming meetings |
| GET | `/calendar/monthly` | `/api/meetings/calendar/monthly` | ✅ Yes | All authenticated | Get monthly calendar meetings |
| GET | `/:id` | `/api/meetings/:id` | ✅ Yes | All authenticated | Get meeting by ID |
| PATCH | `/:id` | `/api/meetings/:id` | ✅ Yes | Organizer only* | Update meeting |
| DELETE | `/:id` | `/api/meetings/:id` | ✅ Yes | Organizer only* | Delete meeting |

**Note:** Only meeting organizer can update/delete (enforced in controller).

---

## Issue Routes
**Base Path:** `/api/issues`  
**File:** `issues.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| POST | `/` | `/api/issues` | ✅ Yes | All authenticated | Create issue (with file attachments) |
| GET | `/` | `/api/issues` | ✅ Yes | All authenticated | Get all issues |
| GET | `/:id` | `/api/issues/:id` | ✅ Yes | All authenticated | Get issue by ID |
| PATCH | `/:id` | `/api/issues/:id` | ✅ Yes | All authenticated | Update issue |
| DELETE | `/:id` | `/api/issues/:id` | ✅ Yes | All authenticated | Delete issue |
| POST | `/:id/comments` | `/api/issues/:id/comments` | ✅ Yes | All authenticated | Add comment to issue |
| DELETE | `/:issueId/comments/:commentId` | `/api/issues/:issueId/comments/:commentId` | ✅ Yes | All authenticated | Delete comment |
| DELETE | `/:issueId/attachments/:attachmentId` | `/api/issues/:issueId/attachments/:attachmentId` | ✅ Yes | All authenticated | Delete attachment |

**Note:** Supports file uploads up to 50MB, max 10 files per issue.

---

## Message Routes
**Base Path:** `/api/messages`  
**File:** `message.routes.ts`

### Individual Messages (1:1)

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| POST | `/send/:recipientId` | `/api/messages/send/:recipientId` | ✅ Yes | All authenticated | Send individual message |
| GET | `/:userId` | `/api/messages/:userId` | ✅ Yes | All authenticated | Get messages with specific user |
| GET | `/conversations/individual/list` | `/api/messages/conversations/individual/list` | ✅ Yes | All authenticated | Get all individual conversations |

### Team Messages

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/conversations/team/list` | `/api/messages/conversations/team/list` | ✅ Yes | All authenticated | Get all team conversations |
| POST | `/team/:teamId/send` | `/api/messages/team/:teamId/send` | ✅ Yes | All authenticated | Send team message |
| GET | `/team/:teamId` | `/api/messages/team/:teamId` | ✅ Yes | All authenticated | Get team messages |

### Universal

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| POST | `/clear` | `/api/messages/clear` | ✅ Yes | All authenticated | Clear conversation (individual/team) |

---

## Notification Routes
**Base Path:** `/api/notifications`  
**File:** `notification.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/notifications` | ✅ Yes | All authenticated | Get all notifications (limit, skip params) |
| GET | `/stats` | `/api/notifications/stats` | ✅ Yes | All authenticated | Get notification statistics |
| PUT | `/:notificationId/read` | `/api/notifications/:notificationId/read` | ✅ Yes | All authenticated | Mark notification as read |
| PUT | `/mark-all/read` | `/api/notifications/mark-all/read` | ✅ Yes | All authenticated | Mark all notifications as read |
| DELETE | `/:notificationId` | `/api/notifications/:notificationId` | ✅ Yes | All authenticated | Delete single notification |
| DELETE | `/` | `/api/notifications` | ✅ Yes | All authenticated | Clear all notifications |

---

## Learning Resource Routes
**Base Path:** `/api/resources/learning`  
**File:** `learningResource.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/resources/learning` | ✅ Yes | All authenticated | Get all learning resources |
| GET | `/:id` | `/api/resources/learning/:id` | ✅ Yes | All authenticated | Get resource by ID |
| POST | `/` | `/api/resources/learning` | ✅ Yes | ADMIN/MANAGER | Create learning resource |
| PUT | `/:id` | `/api/resources/learning/:id` | ✅ Yes | ADMIN/MANAGER | Update learning resource |
| DELETE | `/:id` | `/api/resources/learning/:id` | ✅ Yes | ADMIN/MANAGER | Delete learning resource |
| POST | `/:id/like` | `/api/resources/learning/:id/like` | ✅ Yes | All authenticated | Like/unlike resource |
| PATCH | `/:id/view` | `/api/resources/learning/:id/view` | ✅ Yes | All authenticated | Track resource view |

---

## Tool Resource Routes
**Base Path:** `/api/resources/tools-tech`  
**File:** `toolResource.routes.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/` | `/api/resources/tools-tech` | ✅ Yes | All authenticated | Get all tool resources |
| GET | `/:id` | `/api/resources/tools-tech/:id` | ✅ Yes | All authenticated | Get tool by ID |
| POST | `/` | `/api/resources/tools-tech` | ✅ Yes | ADMIN/MANAGER | Create tool resource |
| PUT | `/:id` | `/api/resources/tools-tech/:id` | ✅ Yes | ADMIN/MANAGER | Update tool resource |
| DELETE | `/:id` | `/api/resources/tools-tech/:id` | ✅ Yes | ADMIN/MANAGER | Delete tool resource |

---

## Upload Routes
**Base Path:** `/api/uploads`  
**File:** `upload.routes.ts`  
**Note:** This route is NOT registered in app.ts

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| POST | `/` | `/api/uploads` | ✅ Yes | All authenticated | Upload single file |

---

## Health Check
**Defined in:** `app.ts`

| Method | Endpoint | Full Path | Auth Required | Role Restrictions | Description |
|--------|----------|-----------|---------------|-------------------|-------------|
| GET | `/health` | `/api/health` | ❌ No | Public | API health check |

---

## Summary Statistics

### Total Endpoints: 90+

### By Authentication:
- **Public (No Auth):** 5 endpoints
- **Protected (Auth Required):** 85+ endpoints

### By Role Restrictions:
- **Public:** 5 endpoints
- **All Authenticated Users:** 45+ endpoints
- **ADMIN Only:** 9 endpoints
- **MANAGER Only:** 3 endpoints
- **ADMIN/MANAGER:** 10 endpoints
- **EMPLOYEE/INTERN:** 2 endpoints
- **MANAGER/ADMIN:** 4 endpoints
- **Controller-Enforced:** 8+ endpoints

### Middleware Types:
- `protect` - Basic authentication check
- `adminOnly` - ADMIN role required
- `managerOnly` - MANAGER role required
- `authorize(...roles)` - Specific roles required

### File Upload Endpoints:
- Issues: Supports multiple file attachments (max 10 files, 50MB each)
- Upload route: Single file upload

---

## Testing Notes

### Authentication Headers
For all protected routes, include JWT token:
```bash
Authorization: Bearer <jwt_token>
```

### Common Query Parameters
- **Pagination:** `limit`, `skip`, `page`
- **Filters:** `status`, `priority`, `assignedTo`, `createdBy`, etc.
- **Date ranges:** `startDate`, `endDate`, `month`, `year`

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

---

## Notes on Deprecated/Unused Routes

1. **team.routes.ts** - NOT registered in app.ts. Team management is handled via `/api/users/teams/*`
2. **test.routes.ts** - NOT registered in app.ts. Contains test notification endpoint
3. **upload.routes.ts** - NOT registered in app.ts. File uploads handled in issue creation
4. **daliyupdate.routes.ts** - Typo in filename, likely duplicate of dailyupdate.routes.ts

---

## Recommended cURL Test Commands

### Public Endpoints
```bash
# Health Check
curl -X GET http://localhost:5000/api/health

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

### Protected Endpoints (with auth)
```bash
# Get all users
curl -X GET http://localhost:5000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Create project (ADMIN only)
curl -X POST http://localhost:5000/api/projects \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Project Name","description":"Description"}'

# Create daily update (EMPLOYEE/INTERN)
curl -X POST http://localhost:5000/api/daily-updates \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Daily update content"}'
```

---

*Generated on: 2025-12-13*
