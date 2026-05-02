import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import { dailyUpdateService } from '@/services/dailyUpdate.service';
import { getAuthUser } from '@/services/auth.service';
import { projectService } from '@/services/project.service';
import type { DailyUpdate, DailyUpdateStatus } from '@/types/dailyUpdate.types';

const DailyUpdateDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [update, setUpdate] = useState<DailyUpdate | null>(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<any[]>([]);
  
  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    projectId: '',
    hours: 0,
    workDone: '',
    blockers: '',
    tomorrowPlan: ''
  });

  // Rejection Modal State
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectComment, setRejectComment] = useState('');

  const authUser = getAuthUser();
  const isManager = authUser?.role === 'MANAGER';
  const isOwner = authUser?._id === update?.employeeId._id;
  
  // Editable if Owner and (Draft or Rejected)
  const canEdit = isOwner && (update?.status === 'DRAFT' || update?.status === 'REJECTED');

  useEffect(() => {
    if (id) fetchUpdate(id);
    projectService.getProjects().then(setProjects).catch(() => {});
  }, [id]);

  const fetchUpdate = async (updateId: string) => {
    setLoading(true);
    try {
      const data = await dailyUpdateService.getUpdateById(updateId);
      setUpdate(data);
      console.log('Daily Update Details:', data); // Debug log
      // Initialize edit form
      setEditForm({
        projectId: data.projectId._id,
        hours: data.hours || 0,
        workDone: data.workDone,
        blockers: data.blockers || '',
        tomorrowPlan: data.tomorrowPlan || ''
      });
    } catch (error) {
      console.error("Failed to fetch update details", error);
      navigate('/daily-updates');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (status: DailyUpdateStatus, comment?: string) => {
    if (!update) return;
    try {
      const updated = await dailyUpdateService.reviewUpdate(update._id, { 
        status,
        managerComment: comment 
      });
      setUpdate(updated);
      setShowRejectModal(false);
    } catch (error) {
      console.error("Review failed", error);
    }
  };

  const handleSaveOrSubmit = async (action: 'SAVE' | 'SUBMIT') => {
    if (!update) return;
    try {
        const payload: any = { ...editForm };
        if (action === 'SUBMIT') {
            payload.status = 'PENDING';
        }
        const updated = await dailyUpdateService.updateUpdate(update._id, payload);
        setUpdate(updated);
        setIsEditing(false);
    } catch (error) {
        console.error("Update failed", error);
        alert("Failed to update daily update.");
    }
  };

  const handleDelete = async () => {
    if (!update) return;
    if (window.confirm("Are you sure you want to delete this draft? This action cannot be undone.")) {
        try {
            await dailyUpdateService.deleteUpdate(update._id);
            navigate('/daily-updates');
        } catch (error) {
            console.error("Delete failed", error);
            alert("Failed to delete daily update.");
        }
    }
  };

  const getStatusBadge = (status: DailyUpdateStatus) => {
    const styles = {
      DRAFT: 'bg-gray-100 text-gray-600',
      PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
      REVIEWED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      FLAGGED: 'bg-red-50 text-red-700 border-red-200',
      REJECTED: 'bg-red-100 text-red-800 border-red-200',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${styles[status]}`}>
        {status}
      </span>
    );
  };

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!update) return <div className="flex h-screen items-center justify-center">Update not found</div>;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-4xl mx-auto space-y-4">
                {/* Back Link */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                    <button 
                        onClick={() => navigate('/daily-updates')}
                        className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-900 transition-colors"
                    >
                        <span className="material-symbols-outlined text-base">arrow_back</span>
                        <span>Back to updates</span>
                    </button>
                    <span>ID: {update._id.slice(-6)}</span>
                </div>

                {/* Manager Rejection Comment Banner */}
                {update.status === 'REJECTED' && update.managerComment && (
                    <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex gap-3">
                         <span className="material-symbols-outlined text-red-600">error</span>
                         <div>
                             <h4 className="text-sm font-bold text-red-800">Update Rejected</h4>
                             <p className="text-sm text-red-700 mt-1">{update.managerComment}</p>
                         </div>
                    </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Header */}
                    <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex flex-col sm:flex-row justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold">
                                {update.employeeId?.name?.charAt(0) || '?'}
                            </div>
                            <div>
                                <h1 className="text-lg font-semibold text-gray-900">{update.employeeId?.name || 'Unknown User'}</h1>
                                <p className="text-xs text-gray-500">{new Date(update.date).toDateString()}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                             {getStatusBadge(update.status)}
                             {canEdit && !isEditing && (
                                 <div className="flex items-center gap-2">
                                     <button onClick={() => setIsEditing(true)} className="ml-2 text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline flex items-center gap-1">
                                         <span className="material-symbols-outlined text-base">edit</span> Edit
                                     </button>
                                     <button onClick={handleDelete} className="ml-2 text-sm text-red-600 hover:text-red-700 font-medium hover:underline flex items-center gap-1">
                                         <span className="material-symbols-outlined text-base">delete</span> Delete
                                     </button>
                                 </div>
                             )}
                        </div>
                    </div>

                    {/* Content / Edit Form */}
                    <div className="p-5 space-y-6">
                        {isEditing ? (
                            // --- Edit Mode ---
                            <div className="space-y-5 bg-white p-1 rounded-lg">
                                <div className="grid grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Project <span className="text-red-500">*</span></label>
                                        <select 
                                            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                                            value={editForm.projectId}
                                            onChange={e => setEditForm({...editForm, projectId: e.target.value})}
                                        >
                                            <option value="">Select Project</option>
                                            {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Hours Worked <span className="text-red-500">*</span></label>
                                        <input 
                                            type="number" 
                                            min="0"
                                            max="24"
                                            step="0.5"
                                            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                                            value={editForm.hours}
                                            onChange={e => setEditForm({...editForm, hours: parseFloat(e.target.value)})}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Work Done Today <span className="text-red-500">*</span></label>
                                    <textarea 
                                        rows={4} 
                                        className="w-full p-3 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all resize-y"
                                        placeholder="What did you achieve today?"
                                        value={editForm.workDone}
                                        onChange={e => setEditForm({...editForm, workDone: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Blockers</label>
                                    <textarea 
                                        rows={2} 
                                        className="w-full p-3 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all resize-y"
                                        placeholder="Any issues hindering progress?"
                                        value={editForm.blockers}
                                        onChange={e => setEditForm({...editForm, blockers: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Plan for Tomorrow</label>
                                    <textarea 
                                        rows={2} 
                                        className="w-full p-3 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all resize-y"
                                        placeholder="What are your next steps?"
                                        value={editForm.tomorrowPlan}
                                        onChange={e => setEditForm({...editForm, tomorrowPlan: e.target.value})}
                                    />
                                </div>
                                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                                    <button 
                                        onClick={() => setIsEditing(false)} 
                                        className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={() => handleSaveOrSubmit('SAVE')} 
                                        className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors"
                                    >
                                        Save Draft
                                    </button>
                                    <button 
                                        onClick={() => handleSaveOrSubmit('SUBMIT')} 
                                        disabled={!editForm.projectId || !editForm.workDone || !editForm.hours}
                                        className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 font-medium shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Submit Update
                                    </button>
                                </div>
                            </div>
                        ) : (
                            // --- View Mode ---
                            <>
                                <div className="flex justify-between border-b border-gray-100 pb-4">
                                    <div>
                                        <h3 className="text-xs font-semibold text-gray-500 uppercase">Project</h3>
                                        <p className="text-sm font-medium text-gray-900 mt-1">{update.projectId.name}</p>
                                    </div>
                                    <div className="text-right">
                                        <h3 className="text-xs font-semibold text-gray-500 uppercase">Hours Worked</h3>
                                        <p className="text-sm font-medium text-gray-900 mt-1">{update.hours} Hours</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                                            <span className="material-symbols-outlined text-green-600 text-lg">check_circle</span>
                                            Work Completed
                                        </h3>
                                        <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm text-gray-700 whitespace-pre-wrap">
                                            {update.workDone}
                                        </div>
                                    </div>

                                    {update.blockers && (
                                        <div>
                                            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                                                <span className="material-symbols-outlined text-red-600 text-lg">block</span>
                                                Blockers
                                            </h3>
                                            <div className="mt-2 p-3 bg-red-50 text-red-800 rounded-lg text-sm whitespace-pre-wrap">
                                                {update.blockers}
                                            </div>
                                        </div>
                                    )}

                                    {update.tomorrowPlan && (
                                        <div>
                                            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                                                <span className="material-symbols-outlined text-blue-600 text-lg">next_plan</span>
                                                Plan for Tomorrow
                                            </h3>
                                            <div className="mt-2 p-3 bg-blue-50 text-blue-800 rounded-lg text-sm whitespace-pre-wrap">
                                                {update.tomorrowPlan}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Submit Action for Drafts (when not editing) */}
                                {canEdit && (
                                    <div className="pt-4 border-t border-gray-100 flex justify-end">
                                        <button 
                                            onClick={() => handleSaveOrSubmit('SUBMIT')}
                                            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                                        >
                                            Submit for Review
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Manager Actions */}
                    {isManager && update.status === 'PENDING' && !isEditing && (
                        <div className="bg-gray-50 px-5 py-4 border-t border-gray-200 flex justify-end gap-3">
                            <button 
                                onClick={() => setShowRejectModal(true)}
                                className="px-4 py-2 bg-white border border-red-200 text-red-700 text-sm font-medium rounded-lg hover:bg-red-50"
                            >
                                Reject
                            </button>
                            <button 
                                onClick={() => handleReview('FLAGGED')}
                                className="px-4 py-2 bg-white border border-orange-200 text-orange-700 text-sm font-medium rounded-lg hover:bg-orange-50"
                            >
                                Flag
                            </button>
                            <button 
                                onClick={() => handleReview('REVIEWED')}
                                className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700"
                            >
                                Approve
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </main>

        {/* Rejection Modal */}
        {showRejectModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Reject Update</h3>
                    <p className="text-sm text-gray-500 mb-4">Please provide a reason for rejecting this update.</p>
                    <textarea 
                        className="w-full border-gray-300 rounded-lg text-sm mb-4"
                        rows={3}
                        placeholder="Reason for rejection..."
                        value={rejectComment}
                        onChange={e => setRejectComment(e.target.value)}
                    />
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setShowRejectModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                        <button 
                            onClick={() => handleReview('REJECTED', rejectComment)}
                            disabled={!rejectComment.trim()}
                            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
                        >
                            Reject Update
                        </button>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default DailyUpdateDetail;