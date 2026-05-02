# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Repository layout

This repo is a small full-stack app split into two independent Node-based projects:

- `backend`: Express + TypeScript API backed by MongoDB (via Mongoose). Handles auth (email/password + Google OAuth), role-based access control, and all domain data (projects, tasks, teams, daily/weekly updates, meetings, issues, settings, audit logs).
- `frontend`: React + TypeScript + Vite SPA that talks to the backend via a JSON/REST API. Uses React Router for navigation, Axios for HTTP, and Tailwind for styling.

The two projects are built and tested separately; there is no root-level package manager config.

## Backend (Node/Express API)

### High-level architecture

- Entry point: `src/server.ts` loads environment variables, connects to MongoDB via `connectDB` from `src/config/database.ts`, runs `seedDatabase` from `src/utils/seeder.ts` (to ensure an initial admin user), then starts the HTTP server.
- Express app: `src/app.ts` constructs the Express app, configures JSON/body parsing, CORS, Helmet, session management, and Passport for Google OAuth, then wires up route modules under the `/api/*` namespace and a `/api/health` endpoint.
- Configuration:
  - DB connection string: `process.env.MONGO_URI` (see `src/config/database.ts`).
  - CORS/frontend origin and sessions: `process.env.FRONTEND_URL`, `process.env.JWT_SECRET` (used for JWT signing and express-session), and optional `process.env.JWT_EXPIRES_IN` for token TTL.
  - Google OAuth: `src/config/googlelogin.ts` uses `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL`.
- Auth & RBAC:
  - `src/controllers/auth.controller.ts` handles registration and login, issuing JWTs with `{ id, role }` payload where `role` is one of `'ADMIN' | 'MANAGER' | 'EMPLOYEE'`.
  - `src/middleware/auth.middleware.ts` implements `protect` (JWT verification via `Authorization: Bearer <token>` header), `adminOnly`, and `managerOnly`. These are composed on routes to enforce role-based access.
  - `src/routes/auth.routes.ts` exposes email/password auth and `/google` + `/google/callback` flows; the callback exchanges the Google profile for a local `User` and redirects to the frontend with a signed JWT in the query string.
- Routing and controllers:
  - Route modules live under `src/routes/` (e.g. `project.routes.ts`, `task.routes.ts`, `weeklyUpdate.routes.ts`, etc.) and mount under `/api/<resource>` from `src/app.ts`.
  - Each route module delegates to a corresponding controller in `src/controllers/` that contains the business logic.
  - Controllers typically operate over Mongoose models and enforce domain-level rules (e.g. `project.controller.ts` restricts which projects a given role can see and ensures keys are unique).
- Data model:
  - Mongoose models live under `src/models/` (e.g. `User.model.ts`, `Team.model.ts`, `Project.model.ts`, `Task.model.ts`, `Meeting.model.ts`, `Issue.model.ts`, `DailyUpdate.model.ts`, `WeeklyUpdate.model.ts`, `Setting.model.ts`, `AuditLog.model.ts`).
  - Example: `Project.model.ts` defines projects with priority, status, date range, manager (`assignedManagerId`), creator (`createdBy`), and a per-project `customFieldDefinitions` array which configures custom task fields for that project.
- Cross-cutting utilities:
  - `src/config/multer.ts` and `src/routes/upload.routes.ts` (and the `/uploads` static route in `src/app.ts`) handle file uploads and serving uploaded files.
  - `src/utils/` contains helpers like `editorHelper.ts`, `helpers.ts`, `s3.ts` (stubbed), `seeder.ts`, and JWT/file helpers.
- Tests:
  - Jest is configured via `backend/jest.config.js` to use `ts-jest` with `testMatch: ['**/src/tests/**/*.test.ts']`.
  - Domain-focused tests live under `src/tests/` (e.g. daily updates, projects, tasks, weekly updates).

### Backend commands

From the repo root, always change into `backend` first:

```bash path=null start=null
cd backend
```

Install dependencies:

```bash path=null start=null
npm install
```

Run the dev API server (TypeScript via `ts-node`, with `nodemon` watching `src/**/*.ts`):

```bash path=null start=null
npm run dev
```

Build TypeScript and run in production mode:

```bash path=null start=null
# Compile TypeScript -> dist/
npx tsc

# Start compiled server from dist/server.js
npm start
```

Run the full Jest test suite:

```bash path=null start=null
npm test
```

Run a single backend test file (Jest):

```bash path=null start=null
# Example: only run the project tests
npm test -- src/tests/project.test.ts
```

Notes for backend development:

- Ensure a MongoDB instance is reachable at `MONGO_URI` before starting the server or running tests.
- JWT-related features and Google OAuth require `JWT_SECRET`, `FRONTEND_URL`, `JWT_EXPIRES_IN` (optional), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` to be set in `backend/.env`.
- The app statically serves uploaded files from `/uploads` mapped to `backend/public/uploads`.

## Frontend (React/Vite SPA)

### High-level architecture

- Entry point: `src/main.tsx` mounts `<App />` under `#root` and imports global styles from `src/index.css`.
- Routing:
  - `src/App.tsx` wraps the app in a `BrowserRouter` and uses `useRoutes` with the route configuration from `src/router.tsx`.
  - `src/router.tsx` defines `routes` plus `ProtectedRoute` and `PublicRoute` wrappers:
    - `ProtectedRoute` uses `getAuthUser` / `getAuthToken` from `src/services/auth.service.ts` and enforces role-based access (`requiredRole` or `allowedRoles` of `'ADMIN' | 'MANAGER' | 'EMPLOYEE'`).
    - Public routes (`/login`, `/register`) redirect authenticated users to `/dashboard`.
    - Main pages include `Dashboard`, `Projects`, `ProjectDetails`, `Tasks`, `Team`, `DailyUpdates`, and `WeeklyReports`, plus fallbacks redirecting unknown paths to `/dashboard`.
- Pages and layout:
  - `src/pages/` contains top-level route views (dashboards, auth, listing/detail pages, settings, etc.).
  - Shared shell components like header/sidebar, confirmation dialogs, etc. live under `src/components/common/`.
- Domain components and flows:
  - Domain-specific modules under `src/components/` (e.g. `projects`, `tasks`, `dailyUpdates`, `weeklyReports`, `users`) implement modal dialogs, detail views, and list views.
  - Rich text editing is centralized under `src/components/editor/` and `src/components/common/editor/`, powered by Tiptap and `tippy.js`.
- State management and hooks:
  - `src/context/AuthContext.tsx` provides an `AuthProvider` and a `useAuth` hook for global auth state (based on `User` and `AuthState` from `src/types/auth.types.ts`).
  - `src/hooks/` contains custom hooks (`useProjects`, `useTasks`, `useTeams`, `useUsers`, `useIssues`, etc.) that orchestrate API calls and local UI state.
- API layer:
  - `src/services/api.ts` defines a shared Axios instance with:
    - `baseURL` from `import.meta.env.VITE_API_URL` or `VITE_API_BASE`, falling back to `http://localhost:8000/api`.
    - A request interceptor that attaches `Authorization: Bearer <token>` using `localStorage.synergy_token`.
    - A response interceptor that clears auth and redirects to `/login` on `401`.
  - Resource-specific service modules in `src/services/` (e.g. `project.service.ts`, `task.service.ts`, `dailyUpdate.service.ts`, `weeklyReport.service.ts`, `user.service.ts`, `team.service.ts`) encapsulate REST calls to the backend.
  - `src/services/auth.service.ts` handles Google OAuth callback parsing and localStorage management for `synergy_token` and `synergy_user`.
- Types and utilities:
  - Shared domain types live under `src/types/` (auth, user, project, task, issue, daily/weekly updates, etc.), keeping frontend and backend role/status strings aligned.
  - `src/utils/` centralizes constants, validation helpers, and task-related utilities.
- Tests:
  - Vitest is configured in `vite.config.ts` with `environment: 'jsdom'` and a `src/tests/setup.ts` file that wires up Testing Library (see `@testing-library/*` dev deps).
  - Tests are organized under `src/tests/` by area: `components/`, `pages/`, `services/`.

### Frontend commands

From the repo root, change into `frontend`:

```bash path=null start=null
cd frontend
```

Install dependencies:

```bash path=null start=null
npm install
```

Run the Vite dev server (default port 5173 as configured in `vite.config.ts`):

```bash path=null start=null
npm run dev
```

Build the production bundle:

```bash path=null start=null
npm run build
```

Preview the production build locally:

```bash path=null start=null
npm run preview
```

Run ESLint over the frontend (flat config in `eslint.config.js` with TypeScript + React Hooks rules):

```bash path=null start=null
npm run lint
```

Run the full Vitest test suite:

```bash path=null start=null
npm test
# or
npm run test
```

Run a single frontend test file (Vitest):

```bash path=null start=null
# Example: only run the Projects page tests
npm test -- src/tests/pages/Projects.test.tsx
```

Notes for frontend development:

- The frontend expects `VITE_API_BASE` or `VITE_API_URL` in `frontend/.env` to point at the backend API root (e.g. `http://localhost:8000/api`). If unset, it falls back to `http://localhost:8000/api`.
- Auth flows rely on the backend redirecting Google OAuth callbacks to the frontend with a `token` query parameter, which `auth.service.ts` then saves into `localStorage`.
- The Vite config sets an alias `@` -> `/src`, so imports like `@/pages/Projects` and `@/services/project.service` refer to the frontend `src` directory.

## Running the full stack locally

A typical local development workflow is:

1. Start MongoDB (or point `MONGO_URI` at a running instance) and ensure `backend/.env` has the required secrets and URLs.
2. In one terminal, start the backend:

   ```bash path=null start=null
   cd backend
   npm install   # first time only
   npm run dev
   ```

3. In another terminal, start the frontend:

   ```bash path=null start=null
   cd frontend
   npm install   # first time only
   npm run dev
   ```

4. Access the app in a browser at the Vite dev URL (default `http://localhost:5173`), which will call the API at `http://localhost:8000/api` unless overridden by `VITE_API_BASE`.
