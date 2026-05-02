// src/router.tsx

import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { getAuthUser, getAuthToken } from '@/services/auth.service';

// Pages
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Dashboard from '@/pages/Dashboard';
import Team from '@/pages/Team';
import Tasks from '@/pages/Tasks';
import TaskDetail from '@/pages/TaskDetail';
import Projects from '@/pages/Projects';
import DailyUpdates from '@/pages/DailyUpdates';
import ProjectDetails from '@/pages/ProjectDetails';
import WeeklyReports from '@/pages/WeeklyReports';
import DailyUpdateDetail from '@/pages/DailyUpdateDetail';
import WeeklyReportDetail from '@/pages/WeeklyReportDetail';
import ResourcesDashboard from '@/pages/Resources/ResourcesDashboard';
import LearningResources from '@/pages/Resources/LearningResources'; 
import ToolResources from '@/pages/Resources/ToolResources';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  allowedRoles?: ('ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN')[];
}

// ✅ Protected Route Component
export const ProtectedRoute = ({
  children,
  requiredRole,
  allowedRoles,
}: ProtectedRouteProps) => {
  const authUser = getAuthUser();
  const token = getAuthToken();

  // No token or no auth user - redirect to login
  if (!token || !authUser) {
    return <Navigate to="/login" replace />;
  }

  // Check if user is deactivated (cannot login)
  if (authUser.active === false) {
    // Clear tokens and redirect to login
    localStorage.removeItem('synergy_token');
    localStorage.removeItem('synergy_user');
    return <Navigate to="/login" replace />;
  }

  // Check required role
  if (requiredRole && authUser.role !== requiredRole) {
    return <Navigate to="/dashboard" replace />;
  }

  // Check allowed roles
  if (allowedRoles && !allowedRoles.includes(authUser.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// ✅ Public Route Component (redirects to dashboard if already logged in)
export const PublicRoute = ({ children }: { children: ReactNode }) => {
  const authUser = getAuthUser();
  const token = getAuthToken();

  // ✅ Only redirect if BOTH token exists AND user is active
  if (token && authUser && authUser.active !== false) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// ✅ Route Configuration
export const routes = [
  // ==================== PUBLIC ROUTES ====================
  {
    path: '/login',
    element: (
      <PublicRoute>
        <Login />
      </PublicRoute>
    ),
  },
  {
    path: '/register',
    element: (
      <PublicRoute>
        <Register />
      </PublicRoute>
    ),
  },

  // ==================== PROTECTED ROUTES ====================
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <Dashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/projects',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <Projects />
      </ProtectedRoute>
    ),
  },
 {
    path: '/projects/:id',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <ProjectDetails />
      </ProtectedRoute>
    ),
  },
  {
    path: '/team',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <Team />
      </ProtectedRoute>
    ),
  },
  {
  path: '/tasks',
  element: (
    <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
      <Tasks />
    </ProtectedRoute>
  ),
  
},
{
    path: '/tasks/:id',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <TaskDetail />
      </ProtectedRoute>
    ),
  },
{
  path: '/daily-updates',
  element: (
    <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
      <DailyUpdates />
    </ProtectedRoute>
  ),
},
{
  path: '/daily-updates/:id',
  element: (
    <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
      <DailyUpdateDetail />
    </ProtectedRoute>
  ),
},
{
    path: '/weekly-reports',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}> {/* Note: Employees don't access this */}
        <WeeklyReports />
      </ProtectedRoute>
    ),
  },
  {
    path: '/weekly-reports/:id', 
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}> 
        <WeeklyReportDetail />
      </ProtectedRoute>
    ),
  },
  {
    path: '/resources',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <ResourcesDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/resources/learning',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <LearningResources />
      </ProtectedRoute>
    ),
  },
  {
    path: '/resources/tools-tech',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'EMPLOYEE', 'INTERN']}>
        <ToolResources />
      </ProtectedRoute>
    ),
  },


  // ✅ CATCH-ALL - Redirect to dashboard
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
];

export default routes;
