import { useState, useEffect } from 'react';
import type { EditTeamModalProps } from '../types';
import type { User } from '../../../types/user.types';
import type { Project } from '../../../types/project.types'; // Import Project Type
import { projectService } from '../../../services/project.service'; // Import Service

const EditTeamModal = ({ isOpen, onClose, team, users, onSuccess }: EditTeamModalProps) => {
  const [formData, setFormData] = useState<{
    name: string;
    managerId: string;
    projectId: string; // Added projectId
  }>({
    name: '',
    managerId: '',
    projectId: '',
  });

  const [projects, setProjects] = useState<Project[]>([]); // State for projects

  // Fetch Projects when modal opens
  useEffect(() => {
    if (isOpen) {
      projectService.getProjects()
        .then(data => setProjects(data))
        .catch(err => console.error("Failed to load projects", err));
    }
  }, [isOpen]);

  // Populate form data when team changes
  useEffect(() => {
    if (team) {
      setFormData({
        name: team.name,
        managerId: typeof team.managerId === 'string' ? team.managerId : (team.managerId as any)._id || (team.managerId as any).id,
        projectId: team.projectId || '', // Handle missing project
      });
    }
  }, [team]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Send updated data, including project (or undefined if empty to avoid sending empty string if backend expects null)
    onSuccess({
        ...formData,
        projectId: formData.projectId || undefined 
    });
    onClose();
  };

  if (!isOpen || !team) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Edit Team</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Team Name */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Team Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
            />
          </div>

          {/* Manager Select */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Manager
            </label>
            <select
              required
              value={formData.managerId}
              onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
            >
              <option value="">Select a manager...</option>
              {users
                .filter((u: User) => u.role === 'MANAGER' && u.active)
                .map((manager: User) => (
                  <option key={manager.id || manager._id} value={manager.id || manager._id}>
                    {manager.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Project Select (New Field) */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Assigned Project
            </label>
            <select
              value={formData.projectId}
              onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none   text-sm"
            >
              <option value="">No Project Assigned</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.key})
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Changing this updates which project these team members can access.
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
              }}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition"
            >
              Update Team
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTeamModal;