
import type { UserStats } from '@/types/user.types';

interface TeamStatsProps {
  stats: UserStats;
  isEmployeeViewingOwnAccount: boolean;
}

const TeamStats = ({ stats, isEmployeeViewingOwnAccount }: TeamStatsProps) => {
  if (isEmployeeViewingOwnAccount) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
      <div className="bg-white rounded-lg p-4 sm:p-6 shadow-sm border border-gray-100">
        <p className="text-gray-600 text-xs sm:text-sm font-medium mb-2">Total Users</p>
        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
        <p className="text-xs sm:text-sm text-green-600 mt-2">+5.2%</p>
      </div>
      <div className="bg-white rounded-lg p-4 sm:p-6 shadow-sm border border-gray-100">
        <p className="text-gray-600 text-xs sm:text-sm font-medium mb-2">Active Projects</p>
        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stats.activeProjects}</p>
        <p className="text-xs sm:text-sm text-red-600 mt-2">-1.5%</p>
      </div>
      <div className="bg-white rounded-lg p-4 sm:p-6 shadow-sm border border-gray-100">
        <p className="text-gray-600 text-xs sm:text-sm font-medium mb-2">Number of Teams</p>
        <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stats.numberOfTeams}</p>
        <p className="text-xs sm:text-sm text-green-600 mt-2">+10%</p>
      </div>
    </div>
  );
};

export default TeamStats;
