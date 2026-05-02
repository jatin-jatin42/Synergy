import { useState, useEffect } from 'react';
import { weeklyReportService } from '../../services/weeklyReport.service';
import { projectService } from '../../services/project.service';
import type { Project } from '../../types/project.types';
import type { CreateWeeklyReportPayload, WeeklyReport, WeeklyReportStatus } from '../../types/weeklyReport.types';

interface CreateWeeklyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: WeeklyReport | null;
  mode?: 'create' | 'edit';
}

const CreateWeeklyReportModal = ({ isOpen, onClose, onSuccess, initialData = null, mode = 'create' }: CreateWeeklyReportModalProps) => {
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Calculate default week range (current week)
  const getWeekDates = () => {
    const today = new Date();
    const first = today.getDate() - today.getDay() + 1; // Monday
    const last = first + 6; // Sunday
    
    const start = new Date(today.setDate(first)).toISOString().split('T')[0];
    const end = new Date(today.setDate(last)).toISOString().split('T')[0];
    return { start, end };
  };

  const [formData, setFormData] = useState<CreateWeeklyReportPayload>({
    projectId: '',
    weekStart: getWeekDates().start,
    weekEnd: getWeekDates().end,
    summary: '',
    progressPercentage: 0,
    teamPerformance: '',
    issuesFaced: '',
    nextWeekPlan: '',
    status: 'DRAFT'
  });

  function formatDateInput(value: string) {
    return value ? new Date(value).toISOString().split('T')[0] : '';
  }

  function resetForm() {
    const dates = getWeekDates();
    setFormData({
      projectId: '',
      weekStart: dates.start,
      weekEnd: dates.end,
      summary: '',
      progressPercentage: 0,
      teamPerformance: '',
      issuesFaced: '',
      nextWeekPlan: '',
      status: 'DRAFT'
    });
  }

  // Fetch Projects when modal opens and prefill for edit
  useEffect(() => {
    if (!isOpen) return;

    projectService.getProjects()
      .then(data => setProjects(data))
      .catch(err => console.error("Failed to load projects", err));

    if (initialData) {
      setFormData({
        projectId: initialData.projectId._id,
        weekStart: formatDateInput(initialData.weekStart),
        weekEnd: formatDateInput(initialData.weekEnd),
        summary: initialData.summary,
        progressPercentage: initialData.progressPercentage,
        teamPerformance: initialData.teamPerformance || '',
        issuesFaced: initialData.issuesFaced || '',
        nextWeekPlan: initialData.nextWeekPlan || '',
        status: initialData.status
      });
    } else {
      resetForm();
    }
  }, [isOpen, initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const parsedValue = type === 'number' ? Number(value) : value;
    setFormData(prev => ({ ...prev, [name]: parsedValue }));
  };

  const handleSubmit = async (e: React.FormEvent, status: WeeklyReportStatus) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (mode === 'edit' && initialData?._id) {
        await weeklyReportService.update(initialData._id, { ...formData, status });
      } else {
        await weeklyReportService.create({ ...formData, status });
      }
      onSuccess();
      handleClose();
    } catch (error: any) {
      setErrorMsg(error.response?.data?.msg || (mode === 'edit' ? "Failed to update report" : "Failed to create report"));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
    // Reset form after close to avoid flicker
    setTimeout(() => {
      resetForm();
      setErrorMsg('');
    }, 200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">{mode === 'edit' ? 'Edit Weekly Report' : 'New Weekly Report'}</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-6 py-2 text-sm border-b border-red-100">
            {errorMsg}
          </div>
        )}

        <form className="p-6 space-y-4 overflow-y-auto">
          
          {/* Project & Progress Row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project *</label>
              <select
                name="projectId"
                required
                value={formData.projectId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
              >
                <option value="">Select Project</option>
                {projects.map(p => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Overall Progress (%) *</label>
              <input
                type="number"
                name="progressPercentage"
                required
                min="0"
                max="100"
                value={formData.progressPercentage}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
              />
            </div>
          </div>

          {/* Dates Row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Week Start</label>
              <input
                type="date"
                name="weekStart"
                value={formData.weekStart}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Week End</label>
              <input
                type="date"
                name="weekEnd"
                value={formData.weekEnd}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
              />
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Weekly Summary *</label>
            <textarea
              name="summary"
              required
              rows={3}
              value={formData.summary}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none"
              placeholder="High-level overview of this week..."
            />
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team Performance</label>
              <textarea
                name="teamPerformance"
                rows={2}
                value={formData.teamPerformance}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none"
                placeholder="Wins, velocity, morale..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issues & Risks</label>
              <textarea
                name="issuesFaced"
                rows={2}
                value={formData.issuesFaced}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none"
                placeholder="Blockers, delays..."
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none"
              placeholder="Key goals..."
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={(e) => handleSubmit(e, 'DRAFT')}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={(e) => handleSubmit(e, 'SUBMITTED')}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
            >
              Submit Report
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default CreateWeeklyReportModal;