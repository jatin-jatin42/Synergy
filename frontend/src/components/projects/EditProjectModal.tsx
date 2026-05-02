import { useState, useEffect } from 'react';
import { projectService } from '../../services/project.service';
import { userService } from '../../services/user.service';
import { teamService } from '../../services/team.service'; // Import team service
import type { User } from '../../types/user.types';
import type { Project, UpdateProjectPayload} from '../../types/project.types';
import { getAuthUser } from '../../services/auth.service';

interface EditProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  onSuccess: () => void;
}

const EditProjectModal = ({ isOpen, onClose, project, onSuccess }: EditProjectModalProps) => {
  const [loading, setLoading] = useState(false);
  const [managers, setManagers] = useState<User[]>([]);
  const [teams, setTeams] = useState<any[]>([]); // State for teams
  const [errorMsg, setErrorMsg] = useState('');
  const authUser = getAuthUser();

  const [formData, setFormData] = useState<UpdateProjectPayload>({
    name: '',
    description: '',
    priority: 'MEDIUM',
    status: 'PLANNING',
    startDate: '',
    endDate: '',
    assignedManagerId: '',
    team: '' // Team ID
  });

  // Fetch Managers and Teams
  useEffect(() => {
    if (isOpen) {
      // Fetch Managers (Admin only needs this generally, but we keep logic consistent)
      if (authUser?.role === 'ADMIN') {
        userService.getAll()
          .then(users => setManagers(users.filter(u => u.role === 'MANAGER' && u.active)))
          .catch(err => console.error("Failed to load managers", err));
      }
      // Fetch Teams (Available to Admin/Manager)
      teamService.getTeams()
        .then(setTeams)
        .catch(err => console.error("Failed to load teams", err));
    }
  }, [isOpen, authUser]);

  useEffect(() => {
    if (project) {
      // Handle project.team which might be populated object or string ID
      const teamId = project.team 
        ? (typeof project.team === 'string' ? project.team : project.team._id) 
        : '';

      setFormData({
        name: project.name,
        description: project.description || '',
        priority: project.priority,
        status: project.status,
        startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : '',
        endDate: project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : '',
        assignedManagerId: (project.assignedManagerId as any)?._id || (project.assignedManagerId as any) || '',
        team: teamId
      });
    }
  }, [project]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    
    setLoading(true);
    setErrorMsg('');

    try {
      await projectService.updateProject(project._id, formData);
      onSuccess();
      onClose();
    } catch (error: any) {
      setErrorMsg(error.response?.data?.msg || "Failed to update project");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !project) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">Edit Project: {project.key}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 px-6 py-2 text-sm border-b border-red-100">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {/* Name */}
          <div>
            <label htmlFor="editProjectName" className="block text-sm font-medium text-gray-700 mb-1">Project Name</label>
            <input
              id="editProjectName"
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
             {/* Manager (Admin Only) */}
            {authUser?.role === 'ADMIN' && (
              <div>
                <label htmlFor="editAssignedManagerId" className="block text-sm font-medium text-gray-700 mb-1">Assigned Manager</label>
                <select
                  id="editAssignedManagerId"
                  name="assignedManagerId"
                  required
                  value={formData.assignedManagerId}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
                >
                  <option value="">Select Manager</option>
                  {managers.map(m => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Team Selection */}
            <div className={authUser?.role !== 'ADMIN' ? 'col-span-2' : ''}>
              <label htmlFor="editTeam" className="block text-sm font-medium text-gray-700 mb-1">Assigned Team</label>
              <select
                id="editTeam"
                name="team"
                required
                value={formData.team}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
              >
                <option value="">Select Team</option>
                {teams.map(t => (
                  <option key={t._id} value={t._id}>{t.name}</option>
                ))}
              </select>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg  outline-none resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProjectModal;