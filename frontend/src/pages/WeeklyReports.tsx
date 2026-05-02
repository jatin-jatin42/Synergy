import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import CreateWeeklyReportModal from '@/components/weeklyReports/CreateWeeklyReportModal';
import { weeklyReportService } from '@/services/weeklyReport.service';
import { projectService } from '@/services/project.service';
import { getAuthUser } from '@/services/auth.service';
import type { WeeklyReport, WeeklyReportStatus } from '@/types/weeklyReport.types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const WeeklyReports = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Data State
  const [reports, setReports] = useState<WeeklyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<any[]>([]);

  // Pagination State
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filters
  const [filters, setFilters] = useState({
    projectId: '',
    status: '' as WeeklyReportStatus | '',
    startDate: '',
    endDate: ''
  });

  const authUser = getAuthUser();
  const isManager = authUser?.role === 'MANAGER';

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    fetchReports();
  }, [page, filters]);

  const fetchProjects = async () => {
    try {
        const data = await projectService.getProjects();
        setProjects(data);
    } catch (err) {
        console.error("Failed to load projects", err);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await weeklyReportService.getAll({
        page,
        limit,
        projectId: filters.projectId,
        status: filters.status,
        startDate: filters.startDate,
        endDate: filters.endDate
      });
      
      setReports(response.data);
      setTotal(response.pagination.total);
      setTotalPages(response.pagination.pages);
    } catch (error) {
      console.error("Failed to fetch reports", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (id: string) => {
    navigate(`/weekly-reports/${id}`);
  };

  const clearFilters = () => {
    setFilters({ projectId: '', status: '', startDate: '', endDate: '' });
    setPage(1);
  };

  return (
    <div className="flex h-screen bg-white overflow-hidden font-sans">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        
        <main className="flex-1 flex flex-col min-w-0 bg-white">
          {/* --- Header & Controls --- */}
          <div className="px-6 py-5 border-b border-gray-200">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Weekly Reports</h1>
                <p className="text-sm text-gray-500 mt-1">Review project progress, issues, and weekly summaries.</p>
              </div>
              {isManager && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition shadow-sm"
                >
                  <span className="material-symbols-outlined text-xl">post_add</span>
                  Create Report
                </button>
              )}
            </div>

            {/* Controls Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
               {/* Filters */}
               <div className="flex flex-wrap items-center gap-3">
                  <select
                    className="text-sm border-gray-300 rounded-lg focus:border-gray-400 focus:outline-none focus:ring-0 py-1.5"
                    value={filters.projectId}
                    onChange={(e) => setFilters(prev => ({ ...prev, projectId: e.target.value }))}
                  >
                    <option value="">All Projects</option>
                    {projects.map(p => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                    ))}
                  </select>

                  <select
                    className="text-sm border-gray-300 rounded-lg focus:border-gray-400 focus:outline-none focus:ring-0 py-1.5"
                    value={filters.status}
                    onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    <option value="">All Statuses</option>
                    <option value="DRAFT">Draft</option>
                    <option value="SUBMITTED">Submitted</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>

                  <div className="flex items-center gap-2 bg-gray-50 border border-gray-300 rounded-lg px-2 py-1">
                      <span className="text-xs text-gray-500">Week Start:</span>
                      <input 
                        type="date" 
                        className="text-sm border-none bg-transparent p-0  text-gray-700"
                        value={filters.startDate}
                        onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                      />
                      <span className="text-gray-400">-</span>
                      <input 
                        type="date" 
                        className="text-sm border-none bg-transparent p-0  text-gray-700"
                        value={filters.endDate}
                        onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                      />
                  </div>

                  {(filters.projectId || filters.status || filters.startDate || filters.endDate) && (
                    <button onClick={clearFilters} className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center gap-1">
                        <span className="material-symbols-outlined text-base">close</span> Clear
                    </button>
                  )}
               </div>

               {/* Pagination Controls */}
               {total > 0 && (
                 <div className="flex items-center gap-4 text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-lg border border-gray-200">
                    <span className="font-medium">{(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}</span>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 transition-colors"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 transition-colors"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                 </div>
               )}
            </div>
          </div>

          {/* --- Table List --- */}
          <div className="flex-1 overflow-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">Project / Manager</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Week</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[35%]">Summary</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Progress</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">Status</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {loading ? (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">Loading reports...</td></tr>
                    ) : reports.length === 0 ? (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">No reports found matching your criteria.</td></tr>
                    ) : (
                        reports.map((report) => (
                            <tr 
                                key={report._id} 
                                onClick={() => handleRowClick(report._id)}
                                className="hover:bg-gray-50 cursor-pointer transition-colors group"
                            >
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-semibold text-gray-900">{report.projectId?.name}</span>
                                        <span className="text-xs text-gray-500">{report.managerId?.name}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <div className="flex flex-col">
                                        <span>{new Date(report.weekStart).toLocaleDateString()}</span>
                                        <span className="text-xs text-gray-400">to {new Date(report.weekEnd).toLocaleDateString()}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm text-gray-900 line-clamp-1">{report.summary}</div>
                                    {report.issuesFaced && (
                                        <div className="text-xs text-red-600 font-medium mt-0.5 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[14px]">warning</span>
                                            Issues reported
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-blue-500" 
                                                style={{ width: `${report.progressPercentage}%` }}
                                            />
                                        </div>
                                        <span className="text-xs font-medium text-gray-600">{report.progressPercentage}%</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                                        ${
                                          report.status === 'DRAFT' ? 'bg-gray-100 text-gray-800' :
                                          report.status === 'SUBMITTED' ? 'bg-blue-100 text-blue-800' :
                                          report.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                          'bg-red-100 text-red-800'
                                        }`}>
                                        {report.status}
                                    </span>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
          </div>
        </main>

        <CreateWeeklyReportModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onSuccess={() => {
              setPage(1);
              fetchReports();
          }} 
        />
      </div>
    </div>
  );
};

export default WeeklyReports;