import React, { useState } from 'react';
import { Menu, X, Bell, LogOut, Search, BookOpen, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAuthUser, clearAuthTokens } from '@/services/auth.service';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  title?: string;
}

const Header = ({ sidebarOpen, setSidebarOpen, title }: HeaderProps) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showResourcesMenu, setShowResourcesMenu] = useState(false);
  const navigate = useNavigate();
  const authUser = getAuthUser();

  const handleLogout = () => {
    clearAuthTokens();
    navigate('/login');
  };

  const closeProfileMenu = () => {
    setShowProfileMenu(false);
  };

  const closeResourcesMenu = () => {
    setShowResourcesMenu(false);
  };

  const navigateToResources = (path: string) => {
    navigate(path);
    closeResourcesMenu();
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Sidebar Toggle Button - visible only on mobile/tablet */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Toggle sidebar"
          >
            {sidebarOpen ? (
              <X className="w-6 h-6 text-gray-600" />
            ) : (
              <Menu className="w-6 h-6 text-gray-600" />
            )}
          </button>

          {/* Spacer for mobile */}
          <div className="flex-1 md:flex-none" />

          {/* Right Section - Resources, Search, Notifications, Profile */}
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
            
            {/* Resources Dropdown Menu - Hidden on mobile */}
            <div className="hidden lg:block relative">
              <button
                onClick={() => setShowResourcesMenu(!showResourcesMenu)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="Learning Resources and Tools"
              >
                <BookOpen className="w-4 h-4" />
                Resources
              </button>

              {/* Resources Dropdown Content */}
              {showResourcesMenu && (
                <>
                  {/* Backdrop to close menu when clicking outside */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={closeResourcesMenu}
                  />

                  {/* Dropdown Menu */}
                  <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    
                    {/* Learning Resources Section */}
                    <div className="px-2 py-1">
                      <p className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Learning Resources
                      </p>
                      <button
                        onClick={() => navigateToResources('/resources/learning')}
                        className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded transition-colors flex items-center gap-2"
                      >
                        <BookOpen className="w-4 h-4 text-blue-500" />
                        Browse Resources
                      </button>
                      <button
                        onClick={() => navigateToResources('/resources/learning/create')}
                        className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded transition-colors flex items-center gap-2"
                      >
                        <span className="text-green-500">+</span>
                        Create Resource
                      </button>
                    </div>

                    <hr className="my-2" />

                    {/* Tools & Tech Section */}
                    <div className="px-2 py-1">
                      <p className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Tools & Tech
                      </p>
                      <button
                        onClick={() => navigateToResources('/resources/tools')}
                        className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded transition-colors flex items-center gap-2"
                      >
                        <Wrench className="w-4 h-4 text-orange-500" />
                        Browse Tools
                      </button>
                      <button
                        onClick={() => navigateToResources('/resources/tools/create')}
                        className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded transition-colors flex items-center gap-2"
                      >
                        <span className="text-green-500">+</span>
                        Create Tool
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Search Bar - Hidden on mobile */}
            <div className="hidden lg:flex items-center bg-gray-50 rounded-lg px-4 py-2.5 border border-gray-200 w-64">
              <Search className="w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search resources..."
                className="bg-transparent ml-2 outline-none text-sm text-gray-900 placeholder-gray-500 w-full"
              />
            </div>

            {/* Notification Bell - Click to navigate */}
            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {/* Badge indicator */}
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            {/* Divider */}
            <div className="hidden sm:block h-6 w-px bg-gray-200"></div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 px-2 sm:px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                {/* User Info - Hidden on mobile */}
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {authUser?.name || 'User'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {authUser?.role || 'Employee'}
                  </p>
                </div>

                {/* Avatar */}
                <div className="w-9 h-9 bg-linear-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {authUser?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
              </button>

              {/* Profile Dropdown Menu */}
              {showProfileMenu && (
                <>
                  {/* Backdrop to close menu when clicking outside */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={closeProfileMenu}
                  />

                  {/* Dropdown Content */}
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    
                    {/* User Info Header */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-semibold text-gray-900">
                        {authUser?.name || 'User'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {authUser?.role || 'Employee'}
                      </p>
                    </div>

                    {/* Profile Link */}
                    <button
                      onClick={() => {
                        navigate('/profile');
                        closeProfileMenu();
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      👤 Profile
                    </button>

                    {/* Settings Link */}
                    <button
                      onClick={() => {
                        navigate('/settings');
                        closeProfileMenu();
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      ⚙️ Settings
                    </button>

                    {/* Help & Support Link */}
                    <button
                      onClick={() => {
                        navigate('/help');
                        closeProfileMenu();
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      ❓ Help & Support
                    </button>

                    {/* Divider */}
                    <hr className="my-2" />

                    {/* Logout Button */}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 font-medium transition-colors flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
