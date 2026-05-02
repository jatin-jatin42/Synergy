import { useState, useEffect } from 'react';
import { projectService } from '../../services/project.service';
import { userService } from '../../services/user.service';
import { teamService } from '../../services/team.service'; 
import type { User } from '../../types/user.types';
// import type { Team } from '../../types/user.types';
import type { CreateProjectPayload } from '../../types/project.types';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreateProjectModal = ({ isOpen, onClose, onSuccess }: CreateProjectModalProps) => {
  const [loading, setLoading] = useState(false);
  const [managers, setManagers] = useState<User[]>([]);
  const [teams, setTeams] = useState<any[]>([]); // State for teams
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState<CreateProjectPayload>({
    name: '',
    key: '',
    description: '',
    priority: 'MEDIUM',
    status: 'PLANNING',
    startDate: '',
    endDate: '',
    assignedManagerId: '',
    team: '' // Init team
  });

  // Fetch Managers and Teams when modal opens
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          // 1. Fetch Users (Managers)
          const allUsers = await userService.getAll();
          const managerList = allUsers.filter(u => u.role === 'MANAGER');
          setManagers(managerList);

          // 2. Fetch Teams
          const allTeams = await teamService.getTeams();
          setTeams(allTeams);

        } catch (error) {
          console.error("Failed to load data", error);
        }
      };
      fetchData();
    }
  }, [isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      await projectService.createProject(formData);
      onSuccess();
      handleClose();
    } catch (error: any) {
      setErrorMsg(error.response?.data?.msg || "Failed to create project");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
    // Reset form
    setTimeout(() => {
      setFormData({
        name: '',
        key: '',
        description: '',
        priority: 'MEDIUM',
        status: 'PLANNING',
        startDate: '',
        endDate: '',
        assignedManagerId: '',
        team: ''
      });
      setErrorMsg('');
    }, 200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">Create New Project</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-6 py-2 text-sm border-b border-red-100">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {/* Name & Key */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 mb-1">Project Name *</label>
              <input
                id="projectName"
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg focus:border-gray-400 outline-none p-1"
                placeholder="Marketing Website"
              />
            </div>
            <div>
              <label htmlFor="projectKey" className="block text-sm font-medium text-gray-700 mb-1">Key *</label>
              <input
                id="projectKey"
                type="text"
                name="key"
                required
                maxLength={10}
                value={formData.key}
                onChange={(e) => setFormData(prev => ({ ...prev, key: e.target.value.toUpperCase() }))}
                className="w-full border border-gray-300 rounded-lg  outline-none uppercase  p-1"
                placeholder="WEB"
              />
              <p className="text-[10px] text-gray-500 mt-1">Unique ID (e.g. WEB)</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Manager */}
            <div>
              <label htmlFor="assignedManagerId" className="block text-sm font-medium text-gray-700 mb-1">Assigned Manager *</label>
              <select
                id="assignedManagerId"
                name="assignedManagerId"
                required
                value={formData.assignedManagerId}
                onChange={handleChange}
                className="w-full border-gray-300 rounded-lg  outline-none border p-1"
              >
                <option value="">Select Manager</option>
                {managers.map(m => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
            </div>

            {/* Team - NEW FIELD */}
            <div>
              <label htmlFor="team" className="block text-sm font-medium text-gray-700 mb-1">Assigned Team *</label>
              <select
                id="team"
                name="team"
                required
                value={formData.team}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg  outline-none p-1"
              >
                <option value="">Select Team</option>
                {teams.map(t => (
                  <option key={t._id} value={t._id}>{t.name}</option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Required for task assignment</p>
            </div>
          </div>

          {/* Status & Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg  outline-none p-1"
              >
                <option value="PLANNING">Planning</option>
                <option value="ONGOING">Ongoing</option>
                <option value="ON HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg  outline-none p-1"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg  outline-none p-1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg  outline-none p-1"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg  outline-none resize-none p-1"
              placeholder="Project goals and scope..."
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={handleClose} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 flex items-center gap-2">
              {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProjectModal;