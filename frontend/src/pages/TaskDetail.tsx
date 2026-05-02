import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '@/components/common/Sidebar';
import { taskService } from '@/services/task.service';
import { useUsers } from '@/hooks/useUsers'; // ADDED: To fetch assignees
import type { Task } from '@/types/task.types';
import TaskMainContent from '@/components/tasks/detail/TaskMainContent';
import TaskProperties from '@/components/tasks/detail/TaskProperties'; 
import TaskActivity from '@/components/tasks/detail/TaskActivity'; 
import CreateTaskModal from '@/components/tasks/CreateTaskModal'; // ADDED: To create subtasks
import { Loader2, X, ChevronRight, MoreHorizontal } from 'lucide-react';

const TaskDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Data State
  const [task, setTask] = useState<Task | null>(null);
  const [parentTask, setParentTask] = useState<Task | null>(null); // For breadcrumbs
  const [loading, setLoading] = useState(true);
  
  // Actions State
  const { fetchUsers } = useUsers(); // Need users for the Assignee dropdown
  const [isCreateSubtaskOpen, setIsCreateSubtaskOpen] = useState(false);

  useEffect(() => {
    // Load users once on mount so dropdowns work
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (id) fetchTask(id);
  }, [id]);

  const fetchTask = async (taskId: string) => {
    setLoading(true);
    try {
      const data = await taskService.getTaskById(taskId);
      setTask(data);
      
      // If this is a subtask, fetch its parent for breadcrumbs (optional polish)
      if (data.parentTaskId) {
         try {
            const pTask = await taskService.getTaskById(data.parentTaskId as string);
            setParentTask(pTask);
         } catch (e) { console.error("Parent fetch failed", e); }
      } else {
         setParentTask(null);
      }

    } catch (error) {
      console.error("Failed to fetch task", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (updates: Partial<Task>) => {
    if (!task) return;
    
    // Safety: For simple fields, update optimistically.
    // For complex fields (assignees), wait for server response.
    const isComplexUpdate = updates.assigneeIds !== undefined;

    if (!isComplexUpdate) {
        setTask({ ...task, ...updates } as Task);
    }

    try {
      // Prepare payload: if assigneeIds are present (TaskUser[]), map to strings
      const payload: any = { ...updates };
      if (updates.assigneeIds) {
        payload.assigneeIds = updates.assigneeIds.map(u => u._id);
      }

      const updatedTask = await taskService.updateTask(task._id, payload);
      setTask(updatedTask); 
    } catch (err) {
      console.error("Update failed", err);
    }
  };

  if (loading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin text-blue-600" /></div>;
  if (!task) return <div>Task not found</div>;

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* --- HEADER BAR --- */}
        <div className="h-14 border-b border-gray-200 flex items-center justify-between px-4 bg-white shrink-0">
          <div className="flex items-center text-sm text-gray-500 gap-2">
             {/* Parent Breadcrumb if exists */}
             {parentTask && (
                <>
                    <span 
                        className="hover:underline cursor-pointer hover:text-blue-600"
                        onClick={() => navigate(`/tasks/${parentTask._id}`)}
                    >
                        {parentTask.taskKey}
                    </span>
                    <ChevronRight size={14} />
                </>
             )}
             <span className="bg-gray-100 px-2 py-0.5 rounded text-xs font-mono text-gray-700">{task.taskKey}</span>
             <div className="w-px h-4 bg-gray-300 mx-2"></div>
             <span className="font-medium text-gray-700 truncate max-w-[300px]">{task.title}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-gray-100 rounded text-gray-500"><MoreHorizontal size={18} /></button>
            <div className="h-4 w-px bg-gray-300 mx-1"></div>
            <button 
              onClick={() => navigate('/tasks')} 
              className="p-2 hover:bg-gray-100 rounded text-gray-500 hover:text-red-500"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* --- MAIN BODY --- */}
        <div className="flex flex-1 overflow-hidden">
          
          {/* LEFT: Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="max-w-4xl mx-auto p-8">
              
              {/* Status */}
              <div className="flex items-center justify-between mb-6">
                 <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-gray-100 text-xs font-bold text-gray-600 uppercase tracking-wide cursor-pointer hover:bg-gray-200 transition">
                    <span className={`w-2 h-2 rounded-full ${task.status === 'DONE' ? 'bg-green-500' : 'bg-blue-500'}`}></span>
                    {task.status.replace('_', ' ')}
                 </div>
              </div>

              {/* Title */}
              <input 
                type="text" 
                className="w-full text-3xl font-bold text-gray-900 border-none p-0 placeholder-gray-300 mb-6 focus:outline-none focus:ring-0"
                value={task.title}
                onChange={(e) => setTask({ ...task, title: e.target.value })}
                onBlur={(e) => handleUpdate({ title: e.target.value })}
              />

              {/* Properties */}
              <div className="mb-8">
                <TaskProperties task={task} onUpdate={handleUpdate} />
              </div>

              <hr className="border-gray-100 mb-8" />

              {/* Main Content */}
              <TaskMainContent 
                task={task} 
                onUpdate={handleUpdate} 
                project={task.projectId as any}
                // Pass handlers for subtasks
                onAddSubtask={() => setIsCreateSubtaskOpen(true)}
                onSubtaskClick={(subId) => navigate(`/tasks/${subId}`)}
              />
            </div>
          </div>

          {/* RIGHT: Activity */}
          <div className="w-[400px] border-l border-gray-200 bg-gray-50/50 hidden xl:flex flex-col">
             <TaskActivity />
          </div>

        </div>
      </div>

      {/* --- SUBTASK MODAL --- */}
      <CreateTaskModal 
        isOpen={isCreateSubtaskOpen}
        onClose={() => setIsCreateSubtaskOpen(false)}
        onTaskCreated={() => fetchTask(id!)} // Refresh current task to show new subtask
        parentTask={task}
      />
    </div>
  );
};

export default TaskDetail;