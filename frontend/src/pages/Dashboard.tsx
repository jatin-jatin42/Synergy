// src/pages/Dashboard.tsx

import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getAuthUser } from '@/services/auth.service';

import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { userService } from '@/services/user.service';
import type { Project } from '@/types/project.types';
import type { Task } from '@/types/task.types';
import type { User } from '@/types/user.types';

interface UserNameRole {
  name: string;
  role: string;
  id: string;
}

// interface ProjectStatus {
//   name: string;
//   status: 'On Track' | 'At Risk' | 'Overdue';
//   progress: number;
//   dueDate: string;
// }

// interface TeamMember {
//   name: string;
//   openTasks: number;
// }

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserNameRole | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalProjects: 0,
    openTasks: 0,
    teamTasks: 0,
    projectsOverdue: 0,
  });

  const authUser = getAuthUser();

  // ADD DATA FETCHING EFFECT:
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [allProjects, allTasks, allUsers] = await Promise.all([
          projectService.getProjects(),
          taskService.getTasks(),
          userService.getAll()
        ]);

        setProjects(allProjects);
        setTasks(allTasks);

        // Filter Team: Managers see direct reports, Employees see peers
        let myTeam: User[] = [];
        if (authUser?.role === 'MANAGER') {
          myTeam = allUsers.filter(u => u.managerId === authUser.id);
        } else if (authUser?.role === 'EMPLOYEE') {
          myTeam = allUsers.filter(u => u.managerId === authUser.managerId && u.id !== authUser.id);
        }
        setTeamMembers(myTeam);

        // Calculate Stats
        const now = new Date();
        const overdue = allProjects.filter(p => p.endDate && new Date(p.endDate) < now && p.status !== 'COMPLETED').length;
        
        // Fix: Check if authUser is in assigneeIds array
        const myOpenTasks = allTasks.filter(t => {
            const isAssignee = t.assigneeIds?.some(u => (u._id || (u as any).id) === authUser?.id);
            return isAssignee && t.status !== 'DONE';
        }).length;

        const teamTasks = allTasks.filter(t => {
            const reporterId = typeof t.reporterId === 'object' ? (t.reporterId as any)._id : t.reporterId;
            return reporterId === authUser?.id && t.status !== 'DONE';
        }).length;

        setStats({
          totalProjects: allProjects.length,
          openTasks: myOpenTasks,
          teamTasks: teamTasks,
          projectsOverdue: overdue,
        });

      } catch (error) {
        console.error("Failed to load dashboard data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [authUser?.id]);

  // Helper for progress bar
  const getProjectProgress = (projectId: string) => {
    const projectTasks = tasks.filter(t => {
        const pId = typeof t.projectId === 'object' ? (t.projectId as any)._id : t.projectId;
        return pId === projectId;
    });
    if (projectTasks.length === 0) return 0;
    const done = projectTasks.filter(t => t.status === 'DONE').length;
    return Math.round((done / projectTasks.length) * 100);
  };

  useEffect(() => {
    const authUser = getAuthUser();
    if (authUser) {
      setUser({
        name: authUser.name || 'Alex Chen',
        role: authUser.role || 'Manager',
        id: authUser.id,
      });
    }
  }, []);

  const navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Projects', path: '/projects' },
    { label: 'Team', path: '/team' },
    { label: 'Meetings', path: '/meetings' },
    { label: 'Tasks', path: '/tasks' },
    { label: 'Issue', path: '/issue' },
    { label: 'Resources', path: '/resources' },
    { label: 'Daily Updates', path: '/daily-updates' },
    { label: 'Weekly Reports', path: '/weekly-reports' },
  
  ];

  // const getStatusColor = (status: string) => {
  //   switch (status) {
  //     case 'On Track':
  //       return 'bg-green-100 text-green-700';
  //     case 'At Risk':
  //       return 'bg-yellow-100 text-yellow-800';
  //     case 'Overdue':
  //       return 'bg-red-100 text-red-700';
  //     default:
  //       return 'bg-gray-100 text-gray-700';
  //   }
  // };

  const handleNavClick = (path: string) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('synergy_token');
    localStorage.removeItem('synergy_user');
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar - Hidden on mobile, visible on md+ */}
      <aside className="hidden md:flex md:w-56 bg-white border-r border-gray-200 p-4 flex-col fixed md:relative h-screen md:h-auto">
        {/* Logo */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center text-white text-sm font-bold">
              ✦
            </div>
            <span className="text-lg font-bold text-gray-900">Synergy</span>
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-2 mb-6 bg-gray-50 p-3 rounded-lg">
            <div className="w-9 h-9 bg-linear-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 truncate">{user?.name || 'Alex Chen'}</div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">{user?.role || 'Manager'}</div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => handleNavClick(item.path)}
              className={`w-full flex items-center px-3 py-2.5 rounded-lg font-medium text-sm transition ${
                isActive(item.path)
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Bottom Menu */}
        <div className="border-t border-gray-200 pt-3 space-y-1">
          <button
            onClick={() => navigate('/settings')}
            className={`w-full flex items-center px-3 py-2.5 rounded-lg font-medium text-sm transition ${
              isActive('/settings')
                ? 'bg-blue-50 text-blue-600'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Settings
          </button>
          <button
            onClick={() => navigate('/help')}
            className={`w-full flex items-center px-3 py-2.5 rounded-lg font-medium text-sm transition ${
              isActive('/help')
                ? 'bg-blue-50 text-blue-600'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Help
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 font-medium text-sm transition"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-0 w-full">
        {/* Mobile Header - Visible only on mobile */}
        <header className="md:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center text-white text-xs font-bold">
                ✦
              </div>
              <span className="text-lg font-bold text-gray-900">Synergy</span>
            </div>
          </div>
          <div className="w-8 h-8 bg-linear-to-br from-orange-400 to-pink-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
            {user?.name?.charAt(0) || 'A'}
          </div>
        </header>

        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 md:hidden z-30"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Mobile Sidebar */}
        {sidebarOpen && (
          <aside className="fixed left-0 top-0 w-56 h-screen bg-white z-40 p-4 flex flex-col overflow-y-auto md:hidden">
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center text-white text-sm font-bold">
                  ✦
                </div>
                <span className="text-lg font-bold text-gray-900">Synergy</span>
              </div>
              <div className="flex items-center gap-2 mb-6 bg-gray-50 p-3 rounded-lg">
                <div className="w-9 h-9 bg-linear-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {user?.name?.charAt(0) || 'A'}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-gray-900 truncate">{user?.name || 'Alex Chen'}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide">{user?.role || 'Manager'}</div>
                </div>
              </div>
            </div>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNavClick(item.path)}
                  className={`w-full flex items-center px-3 py-2.5 rounded-lg font-medium text-sm transition ${
                    isActive(item.path)
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="border-t border-gray-200 pt-3 space-y-1">
              <button onClick={handleLogout} className="w-full flex items-center px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 font-medium text-sm transition">
                Logout
              </button>
            </div>
          </aside>
        )}

        {/* Top Bar - Responsive */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between sticky top-0 z-40 gap-4 sm:gap-0">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Dashboard</h1>

          <div className="flex items-center gap-3 sm:gap-6 justify-end">
            {/* Search Bar - Hidden on small, show on lg+ */}
            <div className="hidden lg:block relative w-72">
              <input
                type="text"
                placeholder="Search projects, tasks, or team..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none   focus:border-transparent bg-gray-50 text-sm"
              />
              <svg
                className="absolute right-3 top-3 w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Notification Icon */}
            <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            {/* Divider - Hidden on small */}
            <div className="hidden sm:block w-px h-6 bg-gray-200"></div>

            {/* Profile Section with Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-2 hover:bg-gray-100 rounded-lg transition"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-gray-900">{user?.name || 'User'}</p>
                  <p className="text-xs text-gray-500">{user?.role || 'Role'}</p>
                </div>
                <div className="w-9 h-9 bg-linear-to-br from-orange-400 to-pink-600 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {user?.name?.charAt(0) || 'A'}
                </div>
              </button>

              {/* Profile Menu */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  <div className="px-4 py-3 border-b border-gray-200">
                    <p className="text-sm font-semibold text-gray-900">{user?.name || 'User'}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{user?.role || 'Role'}</p>
                  </div>
                  <button onClick={() => navigate('/profile')} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100">
                    Profile
                  </button>
                  <button onClick={() => navigate('/settings')} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100">
                    Settings
                  </button>
                  <button onClick={() => navigate('/help')} className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100">
                    Help & Support
                  </button>
                  <hr className="my-1" />
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 font-medium">
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content - Responsive padding and grid */}
        <div className="p-4 sm:p-6 lg:p-8">
          {/* Stats Cards - Responsive grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
            {[
              { label: 'Total Projects', value: stats.totalProjects },
              { label: 'My Open Tasks', value: stats.openTasks },
              { label: 'Projects Overdue', value: stats.projectsOverdue, color: 'text-red-600' },
              { label: "Team Tasks", value: stats.teamTasks },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-lg p-4 sm:p-6 shadow-sm border border-gray-100">
                <p className="text-gray-600 text-xs sm:text-sm font-medium mb-2">{stat.label}</p>
                <p className={`text-2xl sm:text-3xl font-bold ${stat.color || 'text-gray-900'}`}>{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Projects & Team Grid - Responsive */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Projects Table */}
            <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-100 p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-0 mb-6">
                <h2 className="text-lg font-bold text-gray-900">Projects</h2>
                <button onClick={() => navigate('/projects')} className="text-blue-600 font-semibold text-sm hover:underline">
                  View all
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-semibold text-gray-700">PROJECT</th>
                      <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-semibold text-gray-700">STATUS</th>
                      <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-semibold text-gray-700">PROGRESS</th>
                      <th className="hidden sm:table-cell text-left py-2 sm:py-3 px-2 sm:px-4 font-semibold text-gray-700">DUE DATE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={4} className="py-4 text-center">Loading...</td></tr>
                    ) : projects.slice(0, 5).map((project) => (
                      <tr key={project._id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{project.name}</td>
                        <td className="py-3 px-4">
                          <span className="inline-block px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                            {project.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-gray-200 rounded-full">
                              <div 
                                  className="h-2 bg-blue-500 rounded-full" 
                                  style={{ width: `${getProjectProgress(project._id)}%` }}
                              ></div>
                            </div>
                            <span className="text-xs text-gray-500">{getProjectProgress(project._id)}%</span>
                          </div>
                        </td>
                        <td className="hidden sm:table-cell py-3 px-4 text-gray-600">
                          {project.endDate ? new Date(project.endDate).toLocaleDateString() : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* My Team */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-0 mb-6">
                <h2 className="text-lg font-bold text-gray-900">My Team</h2>
                <button onClick={() => navigate('/team')} className="text-blue-600 font-semibold text-sm hover:underline">
                  View all
                </button>
              </div>

              <div className="space-y-4">
                {loading ? (
                  <p className="text-center text-gray-500">Loading...</p>
                ) : teamMembers.slice(0, 5).map((member) => (
                  <div key={member._id} className="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                      {member.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-900">{member.name}</div>
                      <div className="text-xs text-gray-500">{member.email}</div>
                    </div>
                  </div>
                ))}
                {!loading && teamMembers.length === 0 && (
                  <p className="text-sm text-gray-500 text-center">No team members found.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
