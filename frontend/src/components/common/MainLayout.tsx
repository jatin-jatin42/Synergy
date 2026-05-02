import type { ReactNode } from 'react';
import { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

interface MainLayoutProps {
  children: ReactNode;
  title?: string;
}

const MainLayout = ({ children, title }: MainLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <main className="flex-1 md:ml-0 w-full transition-all duration-300 ease-in-out">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} title={title} />
        {children}
      </main>
    </div>
  );
};

export default MainLayout;
