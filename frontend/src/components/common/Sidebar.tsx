import { useNavigate, useLocation } from 'react-router-dom';
import { getAuthUser, clearAuthTokens } from '@/services/auth.service';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const Sidebar = ({ sidebarOpen, setSidebarOpen }: SidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const authUser = getAuthUser();

  const handleLogout = () => {
    clearAuthTokens();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname.startsWith(path);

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

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-56 bg-white border-r border-gray-200 p-4 flex-col fixed md:relative h-screen overflow-y-auto">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center text-white text-sm font-bold">
              ✦
            </div>
            <span className="text-lg font-bold text-gray-900">Synergy</span>
          </div>

          <div className="flex items-center gap-2 mb-6 bg-gray-50 p-3 rounded-lg">
            <div className="w-9 h-9 bg-linear-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
              {authUser?.name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-gray-900 truncate">
                {authUser?.name || 'User'}
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">
                {authUser?.role}
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm transition ${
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
          <button
            onClick={() => navigate('/settings')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition"
          >
            Settings
          </button>
          <button
            onClick={() => navigate('/help')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition"
          >
            Help
          </button>
          <button
            onClick={handleLogout}
            className="w-full text-left px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 font-medium text-sm transition"
          >
            Logout
          </button>
        </div>
      </aside>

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
          </div>

          <nav className="flex-1 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg font-medium text-sm transition ${
                  isActive(item.path)
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>
      )}
    </>
  );
};

export default Sidebar;
