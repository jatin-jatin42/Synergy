import { useState, useMemo, useEffect } from 'react';
import type { Task, TaskUser } from '@/types/task.types';
import { useAuth } from '@/context/AuthContext';
import { useTeams } from '@/hooks/useTeams';

interface Props {
  task: Task;
  users: TaskUser[];
  onUpdate: (updates: Partial<Task>) => void;
}

const TaskSidebar = ({ task, users, onUpdate }: Props) => {
  const [depKey, setDepKey] = useState('');
  const { user: currentUser } = useAuth();
  const { teams, fetchTeams } = useTeams();

  useEffect(() => {
    if (currentUser?.role === 'MANAGER') {
      fetchTeams();
    }
  }, [currentUser, fetchTeams]);

  // --- FILTER ASSIGNEES LOGIC (ROBUST FIX) ---
  const validAssignableUsers = useMemo(() => {
    if (!currentUser) return [];
    
    // FIX: Check both id and _id
    const currentIdStr = String((currentUser as any)._id || currentUser.id || '');

    return users.filter(u => {
      const uIdStr = String(u._id);

      if (currentUser.role === 'ADMIN') {
        return true;
      }

      if (currentUser.role === 'MANAGER') {
        if (uIdStr === currentIdStr) return true;
        if ((u as any).role !== 'EMPLOYEE') return false;

        const uManagerId = (u as any).managerId 
            ? String((u as any).managerId._id || (u as any).managerId) 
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

      if (currentUser.role === 'EMPLOYEE') {
        return uIdStr === currentIdStr;
      }

      return false;
    });
  }, [users, teams, currentUser]);

  const handleAssigneeToggle = (userId: string) => {
    const isAssigned = task.assigneeIds.some(u => String(u._id) === String(userId));
    let newAssignees: TaskUser[];

    if (isAssigned) {
      newAssignees = task.assigneeIds.filter(u => String(u._id) !== String(userId));
    } else {
      // Robust lookup
      const userToAdd = users.find(u => String(u._id) === String(userId) || String((u as any).id) === String(userId));
      if (!userToAdd) return; 
      newAssignees = [...task.assigneeIds, userToAdd];
    }
    onUpdate({ assigneeIds: newAssignees as any });
  };

  const addDependency = () => {
    if (!depKey) return;
    alert(`To link task "${depKey}", we need to implement a 'Search by Key' API endpoint first.`);
    setDepKey('');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <label className="text-xs font-semibold text-gray-500 uppercase">Status</label>
        <select
          value={task.status}
          onChange={(e) => onUpdate({ status: e.target.value as any })}
          className="w-full text-sm font-medium border-gray-300 rounded-lg "
        >
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="DONE">Done</option>
        </select>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-gray-500 uppercase">Priority</label>
        <div className="flex gap-2">
          {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((p) => (
            <button
              key={p}
              onClick={() => onUpdate({ priority: p as any })}
              className={`flex-1 py-1 text-[10px] font-bold rounded border ${
                task.priority === p 
                  ? 'bg-blue-50 border-blue-500 text-blue-700' 
                  : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >
              {p.charAt(0)}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-gray-500 uppercase">Assignees</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {task.assigneeIds.map(u => (
            <span key={u._id} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 border border-blue-200">
              {u.name}
              <button 
                onClick={() => handleAssigneeToggle(u._id)} 
                className="ml-1 text-blue-400 hover:text-red-500 font-bold"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <select 
          className="w-full text-sm border-gray-300 rounded-lg text-gray-500"
          onChange={(e) => {
             if(e.target.value) handleAssigneeToggle(e.target.value);
             e.target.value = ""; 
          }}
        >
          <option value="">+ Add Assignee</option>
          {validAssignableUsers.map(u => (
            <option key={u._id} value={u._id} disabled={task.assigneeIds.some(a => String(a._id) === String(u._id))}>
              {u.name}
            </option>
          ))}
        </select>
        {validAssignableUsers.length === 0 && <span className="text-[10px] text-gray-400">No eligible assignees.</span>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
           <label className="text-xs font-semibold text-gray-500 uppercase">Start Date</label>
           <input 
             type="date" 
             className="w-full text-xs border-gray-300 rounded mt-1"
             value={task.startDate ? new Date(task.startDate).toISOString().split('T')[0] : ''}
             onChange={(e) => onUpdate({ startDate: e.target.value })}
           />
        </div>
        <div>
           <label className="text-xs font-semibold text-gray-500 uppercase">Due Date</label>
           <input 
             type="date" 
             className="w-full text-xs border-gray-300 rounded mt-1"
             value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''}
             onChange={(e) => onUpdate({ dueDate: e.target.value })}
           />
        </div>
      </div>

      <div className="space-y-2 pt-4 border-t border-gray-100">
        <label className="text-xs font-semibold text-gray-500 uppercase">Dependencies</label>
        {task.dependencies?.map((dep, idx) => (
           <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 p-2 rounded">
              <span className="flex items-center gap-1">
                {dep.relationType === 'BLOCKING' ? '⛔ Blocks' : '⏳ Waiting On'} 
                <span className="font-mono font-medium ml-1">Task...</span>
              </span>
              <button className="text-gray-400 hover:text-red-500">×</button>
           </div>
        ))}

        <div className="flex gap-1">
          <input 
            type="text" 
            placeholder="Task Key (e.g. WEB-1)" 
            className="flex-1 text-xs border-gray-300 rounded"
            value={depKey}
            onChange={(e) => setDepKey(e.target.value)}
          />
          <button onClick={addDependency} className="bg-gray-100 hover:bg-gray-200 px-2 rounded text-xs">+</button>
        </div>
      </div>

    </div>
  );
};

export default TaskSidebar;