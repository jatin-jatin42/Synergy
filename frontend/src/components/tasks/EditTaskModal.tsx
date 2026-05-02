import { useState, useEffect } from 'react';
import type { Task } from '@/types/task.types';
import type { Project } from '@/types/project.types';
import { taskService } from '@/services/task.service';
import { projectService } from '@/services/project.service';
import { useUsers } from '@/hooks/useUsers';
import { useTeams } from '@/hooks/useTeams'; 

import TaskMainContent from './detail/TaskMainContent';
import TaskSidebar from './detail/TaskSidebar';
import ActivityLog from './detail/ActivityLog';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  onTaskUpdated: () => void;
  readOnly?: boolean;
}

const EditTaskModal = ({ isOpen, onClose, task, onTaskUpdated }: Props) => {
  const [activeTab, setActiveTab] = useState<'DETAILS' | 'ACTIVITY'>('DETAILS');
  const [currentTask, setCurrentTask] = useState<Task | null>(null);
  const [projectContext, setProjectContext] = useState<Project | undefined>(undefined);
  
  const { users, fetchUsers } = useUsers(); 
  const { fetchTeams } = useTeams(); 

  // Initialize task data when modal opens
  useEffect(() => {
    if (isOpen) {
        // Load Users & Teams (Teams needed for validAssignees logic in Sidebar)
        fetchUsers();
        fetchTeams();

        if (task) {
            setCurrentTask(task);
            // Fetch full project details (to get customFieldDefinitions and team members)
            if (task.projectId?._id) {
                projectService.getProjectById(task.projectId._id)
                .then(p => setProjectContext(p))
                .catch(err => console.error("Failed to load project context", err));
            }
        }
    } else {
      setProjectContext(undefined);
    }
  }, [isOpen, task, fetchUsers, fetchTeams]);

  const handleUpdate = async (updates: Partial<Task>) => {
    if (!currentTask) return;

    // 1. Optimistic Update (Instant UI feedback)
    const updatedLocal = { ...currentTask, ...updates };
    setCurrentTask(updatedLocal as Task);

    // 2. API Call
    try {
      // Need to format array of objects back to array of strings for the API if we modified assignees
      // We process the updates to match UpdateTaskPayload
      const payload: any = { ...updates };

      if (updates.assigneeIds && Array.isArray(updates.assigneeIds) && updates.assigneeIds.length > 0) {
        // If it's an array of objects (TaskUser), map to IDs
        if (typeof updates.assigneeIds[0] === 'object') {
             payload.assigneeIds = updates.assigneeIds.map((u: any) => u._id || u.id); 
        }
      }

      await taskService.updateTask(currentTask._id, payload);
      
      // 3. Notify Parent
      onTaskUpdated(); 
    } catch (error) {
      console.error("Failed to update task", error);
      // Revert on failure
      setCurrentTask(task); 
    }
  };

  if (!isOpen || !currentTask) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-5xl h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* --- HEADER --- */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-3">
             <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">
               {currentTask.taskKey}
             </span>
             {/* Editable Title */}
             <input 
               type="text" 
               className="text-xl font-bold text-gray-900 border p-1  hover:bg-gray-50 rounded px-2 -ml-2 w-[400px] focus:outline-none focus:ring-0 focus:border-gray-400"
               value={currentTask.title}
               onChange={(e) => setCurrentTask({...currentTask, title: e.target.value})}
               onBlur={(e) => handleUpdate({ title: e.target.value })}
             />
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* --- BODY --- */}
        <div className="flex flex-1 overflow-hidden">
          
          {/* MAIN CONTENT (Scrollable) */}
          <div className="flex-1 flex flex-col min-w-0 bg-white">
            {/* Tabs */}
            <div className="flex border-b border-gray-200 px-6">
              <button 
                onClick={() => setActiveTab('DETAILS')}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'DETAILS' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                Task Details
              </button>
              <button 
                onClick={() => setActiveTab('ACTIVITY')}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'ACTIVITY' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                Activity
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'DETAILS' ? (
                <TaskMainContent 
                  task={currentTask} 
                  project={projectContext}
                  onUpdate={handleUpdate} 
                />
              ) : (
                <ActivityLog />
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR (Fixed Width, Scrollable) */}
          <div className="w-[320px] bg-gray-50 border-l border-gray-200 overflow-y-auto p-5">
            <TaskSidebar 
              task={currentTask} 
              users={users} 
              onUpdate={handleUpdate} 
            />
          </div>

        </div>
      </div>
    </div>
  );
};

export default EditTaskModal;