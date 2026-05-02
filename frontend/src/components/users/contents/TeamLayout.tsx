import type { ReactNode } from 'react';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';

interface TeamLayoutProps {
  children: ReactNode;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const TeamLayout = ({ children, sidebarOpen, setSidebarOpen }: TeamLayoutProps) => {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <main className="flex-1 md:ml-0 w-full">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        {children}
      </main>
    </div>
  );
};

export default TeamLayout;
