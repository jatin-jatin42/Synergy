import { useState, useEffect } from 'react';
import { projectService } from '../../services/project.service';
import { dailyUpdateService } from '../../services/dailyUpdate.service';
import type { Project } from '../../types/project.types';
import type { CreateDailyUpdatePayload } from '../../types/dailyUpdate.types';

interface CreateDailyUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreateDailyUpdateModal = ({ isOpen, onClose, onSuccess }: CreateDailyUpdateModalProps) => {
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState<CreateDailyUpdatePayload>({
    projectId: '',
    hours: 0,
    workDone: '',
    blockers: '',
    tomorrowPlan: ''
  });

  useEffect(() => {
    if (isOpen) {
      projectService.getProjects()
        .then(data => setProjects(data))
        .catch(err => console.error("Failed to load projects", err));
    }
  }, [isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ 
        ...prev, 
        [name]: name === 'hours' ? parseFloat(value) || 0 : value 
    }));
  };

  const handleSubmit = async (action: 'DRAFT' | 'SUBMIT') => {
    setLoading(true);
    setErrorMsg('');

    try {
      // 1. Create the Draft
      const created = await dailyUpdateService.createUpdate(formData);

      // 2. If user clicked "Submit", immediately update status to PENDING
      if (action === 'SUBMIT') {
        await dailyUpdateService.updateUpdate(created._id, { status: 'PENDING' });
      }

      onSuccess();
      handleClose();
    } catch (error: any) {
      setErrorMsg(error.response?.data?.msg || "Failed to process request");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setFormData({ projectId: '', hours: 0, workDone: '', blockers: '', tomorrowPlan: '' });
      setErrorMsg('');
    }, 200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">New Daily Update</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-6 py-2 text-sm border-b border-red-100">
            {errorMsg}
          </div>
        )}

        <div className="p-6 space-y-4 overflow-y-auto">
          
          <div className="grid grid-cols-2 gap-4">
            {/* Project Select */}
            <div className="col-span-2 sm:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">Project *</label>
                <select
                name="projectId"
                required
                value={formData.projectId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:outline-none focus:ring-0 focus:border-gray-400"
                >
                <option value="">Select Project</option>
                {projects.map(p => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                ))}
                </select>
            </div>

            {/* Hours Input */}
            <div className="col-span-2 sm:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">Hours Worked *</label>
                <input
                type="number"
                name="hours"
                min="0"
                max="24"
                step="0.5"
                required
                value={formData.hours}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:outline-none focus:ring-0 focus:border-gray-400"
                />
            </div>
          </div>

          {/* Work Done */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Work Done Today *</label>
            <textarea
              name="workDone"
              required
              rows={3}
              value={formData.workDone}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none resize-none focus:outline-none focus:ring-0 focus:border-gray-400"
              placeholder="What did you achieve?"
            />
          </div>

          {/* Blockers */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Blockers</label>
            <textarea
              name="blockers"
              rows={2}
              value={formData.blockers}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none resize-none focus:outline-none focus:ring-0 focus:border-gray-400"
              placeholder="Any issues hindering progress?"
            />
          </div>

          {/* Tomorrow Plan */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plan for Tomorrow</label>
            <textarea
              name="tomorrowPlan"
              rows={2}
              value={formData.tomorrowPlan}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none resize-none focus:outline-none focus:ring-0 focus:border-gray-400"
              placeholder="Next steps..."
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-100">
            <button 
                onClick={handleClose} 
                className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
                Cancel
            </button>
            <button 
                onClick={() => handleSubmit('DRAFT')}
                disabled={loading || !formData.projectId || !formData.workDone || !formData.hours || formData.hours > 24} 
                className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2"
            >
                Save as Draft
            </button>
            <button 
                onClick={() => handleSubmit('SUBMIT')}
                disabled={loading || !formData.projectId || !formData.workDone || !formData.hours || formData.hours > 24} 
                className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
            >
              {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
              Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateDailyUpdateModal;