import { useEffect, useMemo } from 'react';
import type { Task } from '@/types/task.types';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/context/AuthContext';
import { useTeams } from '@/hooks/useTeams';
import { Calendar, User as UserIcon, Flag, Clock, X } from 'lucide-react';

interface Props {
  task: Task;
  onUpdate: (updates: Partial<Task>) => void;
}

const TaskProperties = ({ task, onUpdate }: Props) => {
  const { users, fetchUsers } = useUsers();
  const { user: currentUser } = useAuth();
  const { teams, fetchTeams } = useTeams();

  useEffect(() => {
    fetchUsers();
    if (currentUser?.role === 'MANAGER') fetchTeams();
  }, [fetchUsers, fetchTeams, currentUser]);

  // --- FILTER ASSIGNEES LOGIC (ROBUST FIX) ---
  const validAssignableUsers = useMemo(() => {
    if (!currentUser) return [];
    
    // FIX: Check both id and _id
    const currentIdStr = String((currentUser as any)._id || currentUser.id || '');

    return users.filter(u => {
      const uIdStr = String(u._id);

      if (currentUser.role === 'ADMIN') return u.role === 'MANAGER';
      
      if (currentUser.role === 'MANAGER') {
        if (uIdStr === currentIdStr) return true;
        if (u.role !== 'EMPLOYEE') return false;

        const uManagerId = u.managerId 
            ? String((u.managerId as any)._id || u.managerId) 
            : '';
        if (uManagerId === currentIdStr) return true;

        const myTeams = teams.filter(t => {
             const tManagerId = t.managerId 
                ? String((t.managerId as any)._id || t.managerId) 
                : '';
             return tManagerId === currentIdStr;
        });

        return myTeams.some(t => 
            t.members.some(m => String((m as any)._id || m) === uIdStr)
        );
      }
      
      if (currentUser.role === 'EMPLOYEE') return uIdStr === currentIdStr;
      
      return false;
    });
  }, [users, teams, currentUser]);

  const handleRemoveAssignee = (userId: string) => {
      const newAssignees = task.assigneeIds.filter(u => String(u._id) !== userId);
      onUpdate({ assigneeIds: newAssignees });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-1">
      <div className="space-y-1">
        {/* ASSIGNEES */}
        <div className="flex items-start h-auto min-h-[32px] group relative py-1">
            <div className="w-32 flex items-center gap-2 text-gray-500 text-sm h-6">
                <UserIcon size={14} />
                <span>Assignees</span>
            </div>
            <div className="flex-1 flex flex-wrap items-center gap-2">
                {task.assigneeIds.length > 0 ? (
                    task.assigneeIds.map(u => (
                        <div key={u._id} className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-xs box-border border border-blue-100">
                            <span>{u.name}</span>
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveAssignee(String(u._id));
                                }}
                                className="hover:text-blue-900 rounded-full p-0.5"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ))
                ) : <span className="text-sm text-gray-400">Empty</span>}
                
                <div className="relative">
                    <button className="text-xs text-blue-600 hover:underline flex items-center gap-0.5">
                        + Add
                    </button>
                    <select 
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        value="" 
                        onChange={(e) => {
                            const userId = e.target.value;
                            if (!userId) return;
                            // Check if already assigned
                            if (task.assigneeIds.some(u => String(u._id) === String(userId))) return;
                            
                            const user = users.find(u => String(u._id) === String(userId));
                            if (user) {
                                // Add full user object to local state immediately/optimistically
                                onUpdate({ assigneeIds: [...task.assigneeIds, user as any] }); 
                            }
                        }}
                    >
                        <option value="">Add...</option>
                        {validAssignableUsers.map(u => (
                            <option key={u._id} value={u._id} disabled={task.assigneeIds.some(a => String(a._id) === String(u._id))}>
                                {u.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>

        {/* DUE DATE */}
        <div className="flex items-center h-8 group relative">
            <div className="w-32 flex items-center gap-2 text-gray-500 text-sm">
                <Calendar size={14} />
                <span>Due Date</span>
            </div>
            {/* Use a visible date input instead of an invisible overlay so the field is clearly editable */}
            <div className="flex-1 -ml-2">
                <input 
                    type="date" 
                    className="w-full text-sm text-gray-700 border-none rounded px-2 py-1 focus:outline-none focus:ring-0 bg-transparent"
                    value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''}
                    onChange={(e) => onUpdate({ dueDate: e.target.value })}
                />
            </div>
        </div>
      </div>

      <div className="space-y-1">
        {/* PRIORITY */}
        <div className="flex items-center h-8 group relative">
            <div className="w-32 flex items-center gap-2 text-gray-500 text-sm">
                <Flag size={14} />
                <span>Priority</span>
            </div>
            <div className={`flex-1 text-sm font-medium hover:bg-gray-100 -ml-2 px-2 py-1 rounded relative cursor-pointer ${
                task.priority === 'HIGH' ? 'text-orange-600' : 
                task.priority === 'CRITICAL' ? 'text-red-600' : 'text-gray-500'
            }`}>
                {task.priority || 'Empty'}
                <select 
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    value={task.priority}
                    onChange={(e) => onUpdate({ priority: e.target.value as any })}
                >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                </select>
            </div>
        </div>

        {/* TIME ESTIMATE */}
        <div className="flex items-center h-8 group relative">
            <div className="w-32 flex items-center gap-2 text-gray-500 text-sm">
                <Clock size={14} />
                <span>Time Estimate</span>
            </div>
            <div className="flex-1 text-sm text-gray-700 hover:bg-gray-100 -ml-2 px-2 py-1 rounded relative flex items-center gap-2">
                 <input 
                    type="number"
                    min="0"
                    placeholder="0"
                    className="bg-transparent border-none p-0 focus:ring-0 outline-none focus:outline-none w-16 text-sm text-gray-700 placeholder-gray-400"
                    value={task.estimatedHours || ''}
                    onChange={(e) => onUpdate({ estimatedHours: e.target.value ? Number(e.target.value) : undefined })}
                 />
                 <span className="text-gray-400 text-xs">hours</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default TaskProperties;