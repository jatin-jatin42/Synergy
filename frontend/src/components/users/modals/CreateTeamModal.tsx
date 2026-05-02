import { useState, useEffect } from 'react';
import type { User, Team } from '../../../types/user.types';
import type { Project } from '../../../types/project.types';
import { projectService } from '../../../services/project.service';
import { getAuthUser } from '../../../services/auth.service';

interface CreateTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  onSuccess: (teamData: Partial<Team>) => void;
}

const CreateTeamModal = ({ isOpen, onClose, users, onSuccess }: CreateTeamModalProps) => {
  const [name, setName] = useState('');
  const [managerId, setManagerId] = useState('');
  const [projectId, setProjectId] = useState(''); // Added
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  
  const authUser = getAuthUser();
  const managers = users.filter(u => u.role === 'MANAGER' && u.active);

  // Fetch Projects when modal opens
  useEffect(() => {
    if (isOpen) {
      projectService.getProjects()
        .then(data => setProjects(data))
        .catch(err => console.error("Failed to load projects", err));
        
      // Auto-select manager if logged in as Manager
      if (authUser?.role === 'MANAGER') {
        setManagerId(authUser.id);
      }
    }
  }, [isOpen, authUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await onSuccess({ 
      name, 
      managerId,
      projectId: projectId || undefined 
    });
    setLoading(false);
    setName('');
    setManagerId('');
    setProjectId('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h2 className="text-xl font-bold mb-4">Create New Team</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Team Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg  outline-none"
            />
          </div>

          {/* Manager Select (Disabled if logged in as Manager) */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Manager</label>
            <select
              required
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              disabled={authUser?.role === 'MANAGER'}
              className="mt-1 w-full px-3 py-2 border rounded-lg  outline-none disabled:bg-gray-100"
            >
              <option value="">Select Manager</option>
              {managers.map((m) => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
          </div>

          {/* Project Select (New) */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Assign Project (Optional)</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg  outline-none"
            >
              <option value="">No Project</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.name} ({p.key})</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">Linking a project allows members to view it.</p>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTeamModal;