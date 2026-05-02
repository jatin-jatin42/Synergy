import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import { weeklyReportService } from '@/services/weeklyReport.service';
import { getAuthUser } from '@/services/auth.service';
import type { WeeklyReport } from '@/types/weeklyReport.types';
import CreateWeeklyReportModal from '@/components/weeklyReports/CreateWeeklyReportModal';

const WeeklyReportDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Edit logic
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Review logic
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewAction, setReviewAction] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [adminComment, setAdminComment] = useState('');

  const authUser = getAuthUser();
  const isManager = authUser?.role === 'MANAGER';
  const isAdmin = authUser?.role === 'ADMIN';
  const isOwnerManager = report && (report.managerId._id === authUser?.id || report.managerId._id === authUser?._id);
  const canEdit = (isManager && isOwnerManager && report?.status === 'DRAFT') || (isManager && isOwnerManager && report?.status === 'REJECTED');
  const canSubmit = (isManager && isOwnerManager && (report?.status === 'DRAFT' || report?.status === 'REJECTED'));
  const canDelete = (isManager && isOwnerManager && (report?.status === 'DRAFT' || report?.status === 'REJECTED')) || isAdmin;
  const canReview = isAdmin && report?.status === 'SUBMITTED';

  useEffect(() => {
    if (id) fetchReport(id);
  }, [id]);

  const fetchReport = async (reportId: string) => {
    setLoading(true);
    try {
      const data = await weeklyReportService.getById(reportId);
      setReport(data);
    } catch (error) {
      console.error("Failed to fetch report details", error);
      navigate('/weekly-reports');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      DRAFT: 'bg-gray-100 text-gray-700 border-gray-200',
      SUBMITTED: 'bg-blue-50 text-blue-700 border-blue-200',
      APPROVED: 'bg-green-50 text-green-700 border-green-200',
      REJECTED: 'bg-red-50 text-red-700 border-red-200',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${styles[status as keyof typeof styles] || styles.DRAFT}`}>
        {status}
      </span>
    );
  };

  const handleSubmitReport = async () => {
    if (!report) return;
    setActionLoading(true);
    try {
      await weeklyReportService.update(report._id, { status: 'SUBMITTED' });
      fetchReport(report._id);
    } catch (error) {
      console.error('Failed to submit report', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteReport = async () => {
    if (!report) return;
    const confirmed = window.confirm('Delete this weekly report?');
    if (!confirmed) return;
    setActionLoading(true);
    try {
      await weeklyReportService.delete(report._id);
      navigate('/weekly-reports');
    } catch (error) {
      console.error('Failed to delete report', error);
    } finally {
      setActionLoading(false);
    }
  };

  const openReviewModal = (action: 'APPROVED' | 'REJECTED') => {
    setReviewAction(action);
    setAdminComment('');
    setIsReviewModalOpen(true);
  };

  const handleReviewReport = async () => {
    if (!report) return;
    if (reviewAction === 'REJECTED' && !adminComment.trim()) {
      alert('Please provide a comment when rejecting a report.');
      return;
    }
    setActionLoading(true);
    try {
      await weeklyReportService.review(report._id, { 
        status: reviewAction, 
        adminComment: adminComment.trim() || undefined 
      });
      setIsReviewModalOpen(false);
      fetchReport(report._id);
    } catch (error) {
      console.error('Failed to review report', error);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!report) return <div className="flex h-screen items-center justify-center">Report not found</div>;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-4xl mx-auto space-y-4">
                {/* Back + context bar */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                    <button 
                        onClick={() => navigate('/weekly-reports')}
                        className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-900 transition-colors"
                    >
                        <span className="material-symbols-outlined text-base">arrow_back</span>
                        <span>Back to reports</span>
                    </button>
                    <span>
                        Week of {new Date(report.weekStart).toLocaleDateString()} - {new Date(report.weekEnd).toLocaleDateString()}
                    </span>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Header Section */}
                    <div className="px-4 py-4 sm:px-5 sm:py-4 border-b border-gray-100 bg-gray-50/60">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div>
                                <div className="flex items-center flex-wrap gap-2 mb-1.5">
                                    <h1 className="text-xl font-semibold text-gray-900 leading-snug">{report.projectId.name}</h1>
                                    {getStatusBadge(report.status)}
                                </div>
                                <p className="text-xs text-gray-500">
                                    Managed by {report.managerId.name} ({report.managerId.email})
                                </p>
                            </div>
                            <div className="text-right space-y-1">
                                <div className="text-xs text-gray-500">Overall progress</div>
                                <div className="flex items-center justify-end gap-2">
                                    <div className="w-28 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-blue-600" 
                                            style={{ width: `${report.progressPercentage}%` }}
                                        />
                                    </div>
                                    <span className="text-sm font-semibold text-gray-900">{report.progressPercentage}%</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Content Section */}
                    <div className="px-4 py-4 sm:px-5 sm:py-5 space-y-6">
                        {/* Summary */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-gray-800">
                                <span className="material-symbols-outlined text-blue-600 text-base">summarize</span>
                                <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600">Weekly summary</h3>
                            </div>
                            <div className="p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-100">
                                <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{report.summary}</p>
                            </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
                            {/* Team Performance */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-gray-800">
                                    <span className="material-symbols-outlined text-emerald-600 text-base">group</span>
                                    <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600">Team performance</h3>
                                </div>
                                <div className="p-3 sm:p-4 bg-white rounded-lg border border-gray-200 h-full">
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{report.teamPerformance || 'No specific updates.'}</p>
                                </div>
                            </div>

                            {/* Next Week Plan */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-gray-800">
                                    <span className="material-symbols-outlined text-indigo-600 text-base">next_plan</span>
                                    <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600">Plan for next week</h3>
                                </div>
                                <div className="p-3 sm:p-4 bg-white rounded-lg border border-gray-200 h-full">
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{report.nextWeekPlan || 'No specific plan.'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Issues Faced */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-gray-800 ">
                                <span className="material-symbols-outlined text-red-600 text-base mt-5">warning</span>
                                <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600 mt-5">Issues & risks</h3>
                            </div>
                            <div className={`p-3 sm:p-4 rounded-lg border ${report.issuesFaced ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
                                <p className={`text-sm whitespace-pre-wrap leading-relaxed ${report.issuesFaced ? 'text-red-800' : 'text-gray-500 italic'}`}>
                                    {report.issuesFaced || "No major issues reported."}
                                </p>
                            </div>
                        </div>

                        {/* Admin Comment (if reviewed) */}
                        {report.adminComment && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-gray-800">
                                    <span className="material-symbols-outlined text-purple-600 text-base">admin_panel_settings</span>
                                    <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600">Admin Review</h3>
                                </div>
                                <div className={`p-3 sm:p-4 rounded-lg border ${
                                    report.status === 'APPROVED' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                                }`}>
                                    <p className={`text-sm whitespace-pre-wrap leading-relaxed ${
                                        report.status === 'APPROVED' ? 'text-green-800' : 'text-red-800'
                                    }`}>
                                        {report.adminComment}
                                    </p>
                                    {report.reviewedBy && report.reviewedAt && (
                                        <p className="text-xs text-gray-500 mt-2">
                                            Reviewed by {report.reviewedBy.name} on {new Date(report.reviewedAt).toLocaleString()}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Meta Info */}
                        <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-gray-500">
                            <span>Created on {new Date(report.createdAt).toLocaleString()}</span>
                            <span>Report ID: {report._id}</span>
                        </div>
                    </div>

                    {/* Footer / Actions */}
                    {(canEdit || canSubmit || canDelete || canReview) && (
                        <div className="px-4 py-3 sm:px-5 sm:py-4 bg-gray-50 border-t border-gray-200 flex flex-wrap justify-end gap-3">
                            {canEdit && (
                              <button 
                                  onClick={() => setIsEditModalOpen(true)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm"
                              >
                                  <span className="material-symbols-outlined text-sm">edit</span>
                                  <span>Edit</span>
                              </button>
                            )}
                            {canSubmit && (report.status === 'DRAFT' || report.status === 'REJECTED') && (
                              <button
                                onClick={handleSubmitReport}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium transition-colors shadow-sm disabled:opacity-60"
                              >
                                <span className="material-symbols-outlined text-sm">task_alt</span>
                                <span>{actionLoading ? 'Submitting...' : 'Submit'}</span>
                              </button>
                            )}
                            {canReview && (
                              <>
                                <button
                                  onClick={() => openReviewModal('APPROVED')}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors shadow-sm disabled:opacity-60"
                                >
                                  <span className="material-symbols-outlined text-sm">check_circle</span>
                                  <span>Approve</span>
                                </button>
                                <button
                                  onClick={() => openReviewModal('REJECTED')}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-medium transition-colors shadow-sm disabled:opacity-60"
                                >
                                  <span className="material-symbols-outlined text-sm">cancel</span>
                                  <span>Reject</span>
                                </button>
                              </>
                            )}
                            {canDelete && (
                              <button
                                onClick={handleDeleteReport}
                                disabled={actionLoading}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm bg-red-50 text-red-700 rounded-lg hover:bg-red-100 font-medium transition-colors border border-red-200 disabled:opacity-60"
                              >
                                <span className="material-symbols-outlined text-sm">delete</span>
                                <span>{actionLoading ? 'Deleting...' : 'Delete'}</span>
                              </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </main>
        
        {/* We reuse the Create Modal for editing if it supports initialData, 
            otherwise this button might just open the modal blank. 
            Ideally, CreateWeeklyReportModal should accept `initialData`. 
            For now, simply opening it. Detailed implementation of Edit in Modal is a separate task. */}
        {/* Note: In a real scenario, you'd pass 'report' as a prop to pre-fill the modal. */}
        {canEdit && (
            <CreateWeeklyReportModal 
                isOpen={isEditModalOpen} 
                onClose={() => setIsEditModalOpen(false)} 
                mode="edit"
                initialData={report}
                onSuccess={() => {
                    fetchReport(report._id); // Refresh data
                }}
            />
        )}

        {/* Review Modal */}
        {isReviewModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h2 className="text-lg font-bold text-gray-900">
                  {reviewAction === 'APPROVED' ? 'Approve Report' : 'Reject Report'}
                </h2>
                <button onClick={() => setIsReviewModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Comment {reviewAction === 'REJECTED' && <span className="text-red-600">*</span>}
                  </label>
                  <textarea
                    value={adminComment}
                    onChange={(e) => setAdminComment(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none resize-none"
                    placeholder={reviewAction === 'APPROVED' ? 'Optional feedback...' : 'Explain why this report is being rejected...'}
                  />
                </div>
                
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    onClick={() => setIsReviewModalOpen(false)}
                    className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReviewReport}
                    disabled={actionLoading}
                    className={`px-4 py-2 text-sm text-white rounded-lg font-medium ${
                      reviewAction === 'APPROVED' 
                        ? 'bg-green-600 hover:bg-green-700' 
                        : 'bg-orange-600 hover:bg-orange-700'
                    } disabled:opacity-60`}
                  >
                    {actionLoading ? 'Processing...' : (reviewAction === 'APPROVED' ? 'Approve' : 'Reject')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeeklyReportDetail;