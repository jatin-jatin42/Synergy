import { useState, useEffect } from 'react';
import { userService } from '../../../services/user.service';
import type { User, Team } from '../../../types/user.types';

interface ManageTeamMembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: Team | null;
  onSuccess: (teamId: string, memberIds: string[]) => void;
}

const ManageTeamMembersModal = ({ isOpen, onClose, team, onSuccess }: ManageTeamMembersModalProps) => {
  const [loading, setLoading] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch all users to populate the list
  useEffect(() => {
    if (isOpen) {
      userService.getAll()
        .then(users => setAllUsers(users))
        .catch(err => console.error("Failed to load users", err));
    }
  }, [isOpen]);

  // Sync state with the selected team
  useEffect(() => {
    if (team) {
      // Ensure we are working with an array of strings
      setSelectedMemberIds(
        (team.members || []).map(m => (typeof m === 'string' ? m : m.id || m._id))
      );
    }
  }, [team]);

  const handleToggleUser = (userId: string) => {
    setSelectedMemberIds(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId); // Remove
      } else {
        return [...prev, userId]; // Add
      }
    });
  };

  const handleSubmit = async () => {
    if (!team) return;
    setLoading(true);
    await onSuccess(team.id || team._id, selectedMemberIds);
    setLoading(false);
    onClose();
  };

  if (!isOpen || !team) return null;

  // Filter users: Only Active Employees (or the Manager themselves? Usually just employees)
  // Also exclude the Team Manager from being added as a "member" to avoid redundancy, 
  // though some systems allow it. Let's allow Employees and Managers (who aren't the team lead).
  const availableUsers = allUsers.filter(u => 
    u.active && 
    (u.role === 'EMPLOYEE' || u.role === 'MANAGER' || u.role === 'INTERN') &&
    u._id !== team.managerId // Exclude the team manager themselves
  );

  const filteredUsers = availableUsers.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Manage Team Members</h2>
            <p className="text-sm text-gray-500">{team.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-100">
          <input
            type="text"
            placeholder="Search employees..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none  "
          />
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredUsers.length === 0 ? (
            <p className="text-center text-gray-500 py-4">No matching employees found.</p>
          ) : (
            filteredUsers.map(user => {
              const isSelected = selectedMemberIds.includes(user._id);
              return (
                <div 
                  key={user._id}
                  onClick={() => handleToggleUser(user._id)}
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition ${
                    isSelected 
                      ? 'bg-blue-50 border-blue-200' 
                      : 'border-gray-100 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${isSelected ? 'bg-blue-500' : 'bg-gray-400'}`}>
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  
                  <div className={`w-5 h-5 rounded border flex items-center justify-center ${isSelected ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                    {isSelected && <span className="material-symbols-outlined text-white text-[16px]">check</span>}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
          <p className="text-sm text-gray-600">
            <span className="font-bold text-gray-900">{selectedMemberIds.length}</span> members selected
          </p>
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-lg transition"
            >
              Cancel
            </button>
            <button 
              onClick={handleSubmit}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ManageTeamMembersModal;