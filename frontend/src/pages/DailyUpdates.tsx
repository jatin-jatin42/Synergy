import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import CreateDailyUpdateModal from '@/components/dailyUpdates/CreateDailyUpdateModal';
import { dailyUpdateService } from '@/services/dailyUpdate.service';
import { getAuthUser } from '@/services/auth.service';
import { projectService } from '@/services/project.service';
import { useUsers } from '@/hooks/useUsers';
import type { DailyUpdate, DailyUpdateStatus } from '@/types/dailyUpdate.types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DailyUpdates = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [updates, setUpdates] = useState<DailyUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<any[]>([]);
  const { users, fetchUsers } = useUsers();

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [filters, setFilters] = useState({
    projectId: '',
    employeeId: '',
    status: '' as DailyUpdateStatus | '',
    startDate: '',
    endDate: ''
  });

  const authUser = getAuthUser();
  const isEmployee = authUser?.role === 'EMPLOYEE';

  useEffect(() => {
    fetchProjects();
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchUpdates();
  }, [page, filters]);

  const fetchProjects = async () => {
    try {
        const data = await projectService.getProjects();
        setProjects(data);
    } catch (err) {
        console.error("Failed to load projects", err);
    }
  };

  const fetchUpdates = async () => {
    setLoading(true);
    try {
      const response = await dailyUpdateService.getUpdates({
        page,
        limit,
        projectId: filters.projectId,
        employeeId: filters.employeeId,
        status: filters.status,
        startDate: filters.startDate,
        endDate: filters.endDate
      });
      
      setUpdates(response.data);
      setTotal(response.pagination.total);
      setTotalPages(response.pagination.pages);
    } catch (error) {
      console.error("Failed to fetch updates", error);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({ projectId: '', employeeId: '', status: '', startDate: '', endDate: '' });
    setPage(1);
  };

  const getStatusBadge = (status: DailyUpdateStatus) => {
    const styles = {
      DRAFT: 'bg-gray-100 text-gray-600',
      PENDING: 'bg-amber-50 text-amber-700',
      REVIEWED: 'bg-emerald-50 text-emerald-700',
      FLAGGED: 'bg-red-50 text-red-700',
      REJECTED: 'bg-red-100 text-red-800',
    };
    return (
      <span className={`px-2.5 py-0.5 inline-flex text-xs font-semibold rounded-full ${styles[status] || styles.DRAFT}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="flex h-screen bg-white overflow-hidden font-sans">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        
        <main className="flex-1 flex flex-col min-w-0 bg-white">
          {/* Controls */}
          <div className="px-6 py-5 border-b border-gray-200">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Daily Updates</h1>
                <p className="text-sm text-gray-500 mt-1">Track team progress, blockers, and plans.</p>
              </div>
              {isEmployee && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition shadow-sm"
                >
                  <span className="material-symbols-outlined text-xl">add</span>
                  Log Update
                </button>
              )}
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
               {/* Filter Inputs */}
               <div className="flex flex-wrap items-center gap-3">
                  <select
                    className="text-sm border-gray-300 rounded-lg py-1.5 focus:ring-0 focus:border-gray-400"
                    value={filters.projectId}
                    onChange={(e) => setFilters(prev => ({ ...prev, projectId: e.target.value }))}
                  >
                    <option value="">All Projects</option>
                    {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>

                  {authUser?.role !== 'EMPLOYEE' && (
                    <select
                      className="text-sm border-gray-300 rounded-lg py-1.5 focus:ring-0 focus:border-gray-400"
                      value={filters.employeeId}
                      onChange={(e) => setFilters(prev => ({ ...prev, employeeId: e.target.value }))}
                    >
                      <option value="">All Employees</option>
                      {users.filter((u) => u.role === 'EMPLOYEE').map((u) => (
                          <option key={u._id} value={u._id}>{u.name}</option>
                        ))}
                    </select>
                  )}

                  <select
                    className="text-sm border-gray-300 rounded-lg py-1.5 focus:ring-0 focus:border-gray-400"
                    value={filters.status}
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    <option value="">All Statuses</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PENDING">Pending</option>
                    <option value="REVIEWED">Reviewed</option>
                    <option value="FLAGGED">Flagged</option>
                    <option value="REJECTED">Rejected</option>
                  </select>

                  {(filters.projectId || filters.employeeId || filters.status) && (
                    <button onClick={clearFilters} className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center gap-1">
                        <span className="material-symbols-outlined text-base">close</span> Clear
                    </button>
                  )}
               </div>

               {/* Pagination */}
               {total > 0 && (
                 <div className="flex items-center gap-4 text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-lg border border-gray-200">
                    <span className="font-medium">{(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}</span>
                    <div className="flex items-center gap-1">
                        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"><ChevronLeft size={18} /></button>
                        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"><ChevronRight size={18} /></button>
                    </div>
                 </div>
               )}
            </div>
          </div>

          {/* Table */}
          <div className="flex-1 overflow-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">Employee</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Project</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[35%]">Summary</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Hours</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">Status</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {loading ? (
                        <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">Loading updates...</td></tr>
                    ) : updates.length === 0 ? (
                        <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">No updates found.</td></tr>
                    ) : (
                        updates.map((update) => (
                            <tr 
                                key={update._id} 
                                onClick={() => navigate(`/daily-updates/${update._id}`)}
                                className="hover:bg-gray-50 cursor-pointer transition-colors"
                            >
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                        <div className="shrink-0 h-8 w-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs">
                                            {update.employeeId?.name?.charAt(0) || '?'}
                                        </div>
                                        <div className="ml-3">
                                            <div className="text-sm font-medium text-gray-900">
                                                {update.employeeId?.name || 'Unknown'}
                                            </div>
                                            <div className="text-sm text-gray-500">
                                                {update.employeeId?.email || ''}
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-50 text-blue-700">
                                        {update.projectId.name}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {new Date(update.date).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm text-gray-900 line-clamp-1">{update.workDone}</div>
                                    {update.blockers && (
                                        <div className="text-xs text-red-600 font-medium mt-0.5 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[14px]">block</span>
                                            Blocker reported
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">
                                    {update.hours}h
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    {getStatusBadge(update.status)}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
          </div>
        </main>

        <CreateDailyUpdateModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onSuccess={() => { setPage(1); fetchUpdates(); }} 
        />
      </div>
    </div>
  );
};

export default DailyUpdates;