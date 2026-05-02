import { useState, useEffect } from 'react';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import CreateTaskModal from '@/components/tasks/CreateTaskModal';
import EditTaskModal from '@/components/tasks/EditTaskModal'; 
import ConfirmDialog from '@/components/common/ConfirmDialogbox';
import TaskListHeader from '@/components/tasks/list/TaskListHeader';
import TaskListRow from '@/components/tasks/list/TaskListRow';

import { taskService } from '@/services/task.service';
import { buildTaskTree } from '@/utils/taskUtils';
import type { Task, TaskStatus, TaskPriority } from '@/types/task.types';
import { useNavigate } from 'react-router-dom';
import { useUsers } from '@/hooks/useUsers';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Tasks = () => {
  const navigate = useNavigate();
  const { users, fetchUsers } = useUsers();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [allTasks, setAllTasks] = useState<Task[]>([]); 
  const [displayedTasks, setDisplayedTasks] = useState<Task[]>([]); // Full processed list (Tree or Filtered)
  const [loading, setLoading] = useState(true);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Filter State
  const [filters, setFilters] = useState({
    status: '' as TaskStatus | '',
    priority: '' as TaskPriority | '',
    assigneeId: ''
  });

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [parentTask, setParentTask] = useState<Task | null>(null);
  const [editingTask] = useState<Task | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean; id: string | null}>({ isOpen: false, id: null });

  // Initial Load
  useEffect(() => { 
    fetchTasks(); 
    fetchUsers(); 
  }, []);

  // Filter & Tree Building Logic
  useEffect(() => {
    // Reset to page 1 whenever filters or data change
    setCurrentPage(1);

    const hasFilters = filters.status || filters.priority || filters.assigneeId;

    if (!hasFilters) {
      // No filters: Build Tree (Pagination counts Root nodes only)
      const tree = buildTaskTree(allTasks);
      setDisplayedTasks(tree);
    } else {
      // Filters active: Filter Flat List
      const filtered = allTasks.filter(task => {
        const matchStatus = filters.status ? task.status === filters.status : true;
        const matchPriority = filters.priority ? task.priority === filters.priority : true;
        const matchAssignee = filters.assigneeId 
          ? task.assigneeIds.some(u => u._id === filters.assigneeId) 
          : true;
        
        return matchStatus && matchPriority && matchAssignee;
      });
      setDisplayedTasks(filtered);
    }
  }, [allTasks, filters]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await taskService.getTasks();
      setAllTasks(data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  // --- PAGINATION CALCULATIONS ---
  const totalItems = displayedTasks.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);
  
  const currentTasks = displayedTasks.slice(startIndex, endIndex);

  // --- HANDLERS ---
  const handlePageChange = (direction: 'next' | 'prev') => {
    if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    } else if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleCreateClick = (parent: Task | null = null) => {
    setParentTask(parent);
    setIsCreateModalOpen(true);
  };

  const handleEditClick = (task: Task) => {
    navigate(`/tasks/${task._id}`);
  };

  const handleDeleteClick = (id: string) => {
    setConfirmDialog({ isOpen: true, id });
  };

  const confirmDelete = async () => {
    if (confirmDialog.id) {
        try {
            await taskService.deleteTask(confirmDialog.id);
            fetchTasks();
        } catch (error) {
            console.error("Delete failed", error);
        }
    }
    setConfirmDialog({ isOpen: false, id: null });
  };

  const clearFilters = () => {
    setFilters({ status: '', priority: '', assigneeId: '' });
  };

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        
        <main className="flex-1 flex flex-col">
          {/* --- PAGE HEADER --- */}
          <div className="px-6 py-5 border-b border-gray-200 bg-white">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
                <p className="text-sm text-gray-500 mt-1">Manage tasks, subtasks, and dependencies.</p>
              </div>
              <button
                onClick={() => handleCreateClick(null)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 shadow-sm"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                New Task
              </button>
            </div>

            {/* --- CONTROLS BAR (Filters + Pagination) --- */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              
              {/* Left: Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <select
                  className="text-sm border-gray-300 rounded-lg focus:border-gray-400 focus:outline-none focus:ring-0 py-1.5"
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  <option value="">All Statuses</option>
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="DONE">Done</option>
                </select>

                <select
                  className="text-sm border-gray-300 rounded-lg focus:border-gray-400 focus:outline-none focus:ring-0 py-1.5"
                  value={filters.priority}
                  onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value as any }))}
                >
                  <option value="">All Priorities</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>

                <select
                  className="text-sm border-gray-300 rounded-lg focus:border-gray-400 focus:outline-none focus:ring-0 py-1.5"
                  value={filters.assigneeId}
                  onChange={(e) => setFilters(prev => ({ ...prev, assigneeId: e.target.value }))}
                >
                  <option value="">All Assignees</option>
                  {users.map(u => (
                    <option key={u._id} value={u._id}>{u.name}</option>
                  ))}
                </select>

                {(filters.status || filters.priority || filters.assigneeId) && (
                  <button 
                    onClick={clearFilters}
                    className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-base">close</span>
                    Clear
                  </button>
                )}
              </div>

              {/* Right: Pagination */}
              {totalItems > 0 && (
                <div className="flex items-center gap-4 text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-lg border border-gray-200">
                  <span className="font-medium">
                    {startIndex + 1}-{endIndex} of {totalItems}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handlePageChange('prev')}
                      disabled={currentPage === 1}
                      className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={() => handlePageChange('next')}
                      disabled={currentPage === totalPages}
                      className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* --- TASK LIST CONTAINER --- */}
          <div className="flex-1 overflow-auto bg-white">
            <div className="min-w-[800px]"> 
              <TaskListHeader />
              
              {loading ? (
                <div className="p-8 text-center text-gray-500">Loading tasks...</div>
              ) : currentTasks.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center">
                  <div className="bg-gray-100 p-4 rounded-full mb-3">
                     <span className="material-symbols-outlined text-gray-400 text-4xl">
                       {allTasks.length > 0 ? 'filter_list_off' : 'checklist'}
                     </span>
                  </div>
                  <h3 className="text-gray-900 font-medium">
                    {allTasks.length > 0 ? 'No tasks match your filters' : 'No tasks found'}
                  </h3>
                </div>
              ) : (
                // Render only the current page of tasks
                currentTasks.map(task => (
                  <TaskListRow 
                    key={task._id} 
                    task={task} 
                    onEdit={handleEditClick}
                    onAddSubtask={handleCreateClick}
                    onDelete={handleDeleteClick}
                  />
                ))
              )}
            </div>
          </div>
        </main>
      </div>

      {/* --- MODALS --- */}
      <CreateTaskModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        onTaskCreated={fetchTasks}
        parentTask={parentTask} 
      />

      <EditTaskModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        task={editingTask} 
        onTaskUpdated={fetchTasks} 
      />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title="Delete Task?"
        message="Deleting a task will also delete all its subtasks. This action cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setConfirmDialog({ isOpen: false, id: null })}
        isDangerous={true}
      />
    </div>
  );
};

export default Tasks;