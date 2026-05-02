import { useState, useEffect } from 'react';
import { weeklyReportService } from '../../services/weeklyReport.service';
import type { WeeklyReport, UpdateWeeklyReportPayload, WeeklyReportStatus } from '../../types/weeklyReport.types';
import { getAuthUser } from '../../services/auth.service';

interface ViewWeeklyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: WeeklyReport | null;
  onSuccess: () => void;
}

const ViewWeeklyReportModal = ({ isOpen, onClose, report, onSuccess }: ViewWeeklyReportModalProps) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const authUser = getAuthUser();

  const [formData, setFormData] = useState<UpdateWeeklyReportPayload>({
    summary: '',
    progressPercentage: 0,
    teamPerformance: '',
    issuesFaced: '',
    nextWeekPlan: '',
  });

  // Initialize form data when report opens
  useEffect(() => {
    if (report) {
      setFormData({
        summary: report.summary,
        progressPercentage: report.progressPercentage,
        teamPerformance: report.teamPerformance || '',
        issuesFaced: report.issuesFaced || '',
        nextWeekPlan: report.nextWeekPlan || '',
      });
      // Enable editing by default if it's a draft and the user owns it

    }
  }, [report, authUser]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUpdate = async (status: WeeklyReportStatus) => {
    if (!report) return;
    setLoading(true);
    setErrorMsg('');

    try {
      await weeklyReportService.update(report._id, { ...formData, status });
      onSuccess();
      onClose();
    } catch (error: any) {
      setErrorMsg(error.response?.data?.msg || "Failed to update report");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!report || !window.confirm("Are you sure you want to delete this report?")) return;
    setLoading(true);
    try {
      await weeklyReportService.delete(report._id);
      onSuccess();
      onClose();
    } catch (error: any) {
      setErrorMsg(error.response?.data?.msg || "Failed to delete report");
      setLoading(false);
    }
  };

  if (!isOpen || !report) return null;

  const isDraft = report.status === 'DRAFT';
  const isOwner = report.managerId._id === authUser?.id;
  const isAdmin = authUser?.role === 'ADMIN';
  const canEdit = isDraft && isOwner; 
  // Fields are disabled if it's NOT a draft, OR if the user doesn't own it
  const isDisabled = !isDraft || !isOwner; 

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
                {isDraft ? 'Edit Draft Report' : 'Weekly Report Details'}
            </h2>
            <p className="text-xs text-gray-500">
                {report.projectId.name} • {new Date(report.weekStart).toLocaleDateString()} - {new Date(report.weekEnd).toLocaleDateString()}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-6 py-2 text-sm border-b border-red-100">
            {errorMsg}
          </div>
        )}

        <div className="p-6 space-y-4 overflow-y-auto">
          
          {/* Status Badge */}
          <div className="flex justify-between items-center">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                isDraft ? 'bg-gray-100 text-gray-800' : 'bg-green-100 text-green-800'
            }`}>
                {report.status}
            </span>
            {!isOwner && (
                <span className="text-xs text-gray-500">
                    Created by {report.managerId.name}
                </span>
            )}
          </div>

          {/* Progress */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Overall Progress (%)</label>
            <input
              type="number"
              name="progressPercentage"
              min="0"
              max="100"
              value={formData.progressPercentage}
              onChange={handleChange}
              disabled={isDisabled}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none disabled:bg-gray-100 disabled:text-gray-600"
            />
          </div>

          {/* Summary */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Weekly Summary</label>
            <textarea
              name="summary"
              rows={3}
              value={formData.summary}
              onChange={handleChange}
              disabled={isDisabled}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none disabled:bg-gray-100 disabled:text-gray-600"
            />
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team Performance</label>
              <textarea
                name="teamPerformance"
                rows={3}
                value={formData.teamPerformance}
                onChange={handleChange}
                disabled={isDisabled}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none disabled:bg-gray-100 disabled:text-gray-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issues & Risks</label>
              <textarea
                name="issuesFaced"
                rows={3}
                value={formData.issuesFaced}
                onChange={handleChange}
                disabled={isDisabled}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none disabled:bg-gray-100 disabled:text-gray-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plan for Next Week</label>
            <textarea
              name="nextWeekPlan"
              rows={2}
              value={formData.nextWeekPlan}
              onChange={handleChange}
              disabled={isDisabled}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none disabled:bg-gray-100 disabled:text-gray-600"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t border-gray-100">
            {/* Left: Delete (Admin can delete any, Manager can delete Drafts) */}
            {(isAdmin || (isOwner && isDraft)) ? (
                <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading}
                    className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition"
                >
                    Delete Report
                </button>
            ) : <div></div>}

            {/* Right: Save/Submit/Close */}
            <div className="flex gap-3">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
                >
                    Close
                </button>
                
                {canEdit && (
                    <>
                        <button
                            type="button"
                            onClick={() => handleUpdate('DRAFT')}
                            disabled={loading}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg"
                        >
                            Save Changes
                        </button>
                        <button
                            type="button"
                            onClick={() => handleUpdate('SUBMITTED')}
                            disabled={loading}
                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                        >
                            Submit Final
                        </button>
                    </>
                )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ViewWeeklyReportModal;