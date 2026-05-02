import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { teamService } from '@/services/team.service';
import { dailyUpdateService } from '@/services/dailyUpdate.service';
import type { Project } from '@/types/project.types';
import type { Task } from '@/types/task.types';
import type { Team } from '@/types/user.types';
import type { DailyUpdate } from '@/types/dailyUpdate.types';
import EditTaskModal from '@/components/tasks/EditTaskModal';
import CreateTaskModal from '@/components/tasks/CreateTaskModal';
import ConfirmDialog from '@/components/common/ConfirmDialogbox';
import { getAuthUser } from '@/services/auth.service';

const ProjectDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Data State
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [updates, setUpdates] = useState<DailyUpdate[]>([]);
  const [activeTab, setActiveTab] = useState<'TASKS' | 'UPDATES' | 'TEAM'>('TASKS');

  // Edit/Delete State
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [parentTaskForSubtask, setParentTaskForSubtask] = useState<Task | null>(null);
  const [isReadOnlyModal, setIsReadOnlyModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean; id: string | null}>({
    isOpen: false, id: null
  });
  
  const authUser = getAuthUser();

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [projData, taskData, teamData, updateData] = await Promise.all([
          projectService.getProjectById(id),
          taskService.getTasks(id), // Fetch tasks for this project
          teamService.getAll(),     // Fetch all teams
          dailyUpdateService.getUpdates({ projectId: id }) // Fetch updates for this project
        ]);

        setProject(projData);
        setTasks(taskData);
        // Filter teams that are assigned to this project
        setTeams(teamData.filter(t => t.projectId === id || (t.projectId as any)?._id === id));
        setUpdates(updateData.data);

      } catch (error) {
        console.error("Failed to load project details", error);
        // navigate('/projects'); // Optional: redirect on error
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, navigate]);

  const refreshTasks = async () => {
    if (!id) return;
    try {
      const taskData = await taskService.getTasks(id);
      setTasks(taskData);
    } catch (error) {
      console.error("Failed to refresh tasks", error);
    }
  };

  const handleDeleteTask = async () => {
    if (confirmDialog.id) {
        try {
            await taskService.deleteTask(confirmDialog.id);
            // Update local state
            setTasks(prev => prev.filter(t => t._id !== confirmDialog.id));
        } catch (error) {
            console.error("Delete failed", error);
            alert("Failed to delete task");
        }
    }
    setConfirmDialog({ isOpen: false, id: null });
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading project details...</p>
      </div>
    );
  }

  if (!project) return null;

  // Calculate Progress
  const completedTasks = tasks.filter(t => t.status === 'DONE').length;
  const progress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          
          {/* Breadcrumb / Back */}
          <button 
            onClick={() => navigate('/projects')}
            className="flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
          >
            <span className="material-symbols-outlined text-lg mr-1">arrow_back</span>
            Back to Projects
          </button>

          {/* Project Header Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                    {project.key}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    project.status === 'ONGOING' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {project.status}
                  </span>
                </div>
                <p className="text-gray-600 max-w-3xl">{project.description || "No description provided."}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Manager</p>
                <div className="flex items-center justify-end gap-2 mt-1">
                  <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold">
                    {project.assignedManagerId?.name?.charAt(0) || 'M'}
                  </div>
                  <span className="font-medium text-gray-900">{project.assignedManagerId?.name || 'Unassigned'}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-8 border-t border-gray-100 pt-6">
              <div className="flex-1">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Progress</span>
                  <span className="font-medium text-gray-900">{progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                </div>
              </div>
              <div className="flex gap-6 text-sm">
                <div>
                  <p className="text-gray-500">Start Date</p>
                  <p className="font-medium text-gray-900">{project.startDate ? new Date(project.startDate).toLocaleDateString() : '-'}</p>
                </div>
                <div>
                  <p className="text-gray-500">End Date</p>
                  <p className="font-medium text-gray-900">{project.endDate ? new Date(project.endDate).toLocaleDateString() : '-'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="flex gap-6">
              {['TASKS', 'UPDATES', 'TEAM'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`pb-3 text-sm font-medium border-b-2 transition ${
                    activeTab === tab 
                      ? 'border-blue-600 text-blue-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab === 'TASKS' ? `Tasks (${tasks.length})` : 
                   tab === 'UPDATES' ? `Daily Updates (${updates.length})` : 
                   `Teams (${teams.length})`}
                </button>
              ))}
            </nav>
          </div>

          {/* Content Area */}
          <div className="space-y-4">
            
            {/* TASKS TAB */}
            {activeTab === 'TASKS' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                  <h3 className="font-bold text-gray-700">Project Tasks</h3>
                  {(authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER') && (
                    <button
                      onClick={() => { setParentTaskForSubtask(null); setIsCreateModalOpen(true); }}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">add</span>
                      Create Task
                    </button>
                  )}
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-500 font-medium">
                    <tr>
                      <th className="px-4 py-3">Task</th>
                      <th className="px-4 py-3">Assignee</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                       <tr><td colSpan={5} className="text-center py-4">Loading...</td></tr>
                    ) : tasks.filter(t => !t.parentTaskId).length === 0 ? (
                       <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No tasks created yet.</td></tr>
                    ) : (
                      tasks.filter(t => !t.parentTaskId).map(parent => {
                        const subtasks = tasks.filter(t => t.parentTaskId === parent._id);
                        return (
                          <React.Fragment key={parent._id}>
                            {/* Parent Row */}
                            <tr className="hover:bg-gray-50">
                              <td className="px-4 py-3">
                                <div>
                                  <p className="font-medium text-gray-900">{parent.title}</p>
                                  <p className="text-xs text-gray-500">{parent.taskKey}</p>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {parent.assigneeIds && parent.assigneeIds.length > 0 ? parent.assigneeIds[0].name : 'Unassigned'}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  parent.priority === 'HIGH' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800'
                                }`}>{parent.priority}</span>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  parent.status === 'DONE' ? 'bg-green-100 text-green-800' : 'bg-blue-50 text-blue-700'
                                }`}>{parent.status.replace('_', ' ')}</span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="flex justify-end gap-2">
                                  {/* Add Subtask Button */}
                                  {(authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER' || parent.assigneeIds?.some(u => u._id === authUser?.id)) && (
                                    <button 
                                      onClick={() => { setParentTaskForSubtask(parent); setIsCreateModalOpen(true); }}
                                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                      title="Add Subtask"
                                    >
                                      <span className="material-symbols-outlined text-xl">add_task</span>
                                    </button>
                                  )}
                                  <button 
                                    onClick={() => { setEditingTask(parent); setIsReadOnlyModal(true); setIsEditModalOpen(true); }}
                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="View"
                                  >
                                    <span className="material-symbols-outlined text-xl">visibility</span>
                                  </button>
                                  <button 
                                    onClick={() => { setEditingTask(parent); setIsReadOnlyModal(false); setIsEditModalOpen(true); }}
                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Edit"
                                  >
                                    <span className="material-symbols-outlined text-xl">edit</span>
                                  </button>
                                  {(authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER') && (
                                    <button 
                                      onClick={() => setConfirmDialog({ isOpen: true, id: parent._id })}
                                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                      title="Delete"
                                    > 
                                      <span className="material-symbols-outlined text-xl">delete</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>

                            {/* Subtask Rows */}
                            {subtasks.map(sub => (
                              <tr key={sub._id} className="hover:bg-gray-50 bg-gray-50/50">
                                <td className="px-4 py-3">
                                  <div className="flex items-start gap-2 pl-8">
                                    <span className="material-symbols-outlined text-gray-400 text-lg rotate-90">subdirectory_arrow_right</span>
                                    <div>
                                      <p className="font-medium text-gray-700">{sub.title}</p>
                                      <p className="text-xs text-gray-500">{sub.taskKey}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-gray-600">
                                  {sub.assigneeIds && sub.assigneeIds.length > 0 ? sub.assigneeIds[0].name : 'Unassigned'}
                                </td>
                                <td className="px-4 py-3">
                                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                                    sub.priority === 'HIGH' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800'
                                  }`}>{sub.priority}</span>
                                </td>
                                <td className="px-4 py-3">
                                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                                    sub.status === 'DONE' ? 'bg-green-100 text-green-800' : 'bg-blue-50 text-blue-700'
                                  }`}>{sub.status.replace('_', ' ')}</span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="flex justify-end gap-2">
                                    <button 
                                      onClick={() => { setEditingTask(sub); setIsReadOnlyModal(true); setIsEditModalOpen(true); }}
                                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                      title="View"
                                    >
                                      <span className="material-symbols-outlined text-xl">visibility</span>
                                    </button>
                                    <button 
                                      onClick={() => { setEditingTask(sub); setIsReadOnlyModal(false); setIsEditModalOpen(true); }}
                                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                      title="Edit"
                                    >
                                      <span className="material-symbols-outlined text-xl">edit</span>
                                    </button>
                                    {/* Delete Subtask: Admin/Manager OR Reporter */}
                                    {((authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER') || 
                                      (sub.reporterId?._id === authUser?.id)) && (
                                      <button 
                                        onClick={() => setConfirmDialog({ isOpen: true, id: sub._id })}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Delete"
                                      > 
                                        <span className="material-symbols-outlined text-xl">delete</span>
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* UPDATES TAB */}
            {activeTab === 'UPDATES' && (
              <div className="space-y-4">
                {updates.map(update => (
                  <div key={update._id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold text-xs">
                          {(update.employeeId as any).name?.charAt(0)}
                        </div>
                        <span className="font-medium text-gray-900">{(update.employeeId as any).name}</span>
                      </div>
                      <span className="text-xs text-gray-500">{new Date(update.date).toLocaleDateString()}</span>
                    </div>
                    <div className="pl-10">
                      <p className="text-sm text-gray-800"><span className="font-semibold">Work Done:</span> {update.workDone}</p>
                      {update.blockers && <p className="text-sm text-red-600 mt-1"><span className="font-semibold">Blocker:</span> {update.blockers}</p>}
                    </div>
                  </div>
                ))}
                {updates.length === 0 && <p className="text-center text-gray-500 py-8">No daily updates yet.</p>}
              </div>
            )}

            {/* TEAMS TAB */}
            {activeTab === 'TEAM' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {teams.map(team => (
                  <div key={team._id} className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
                    <h3 className="font-bold text-gray-900">{team.name}</h3>
                    <p className="text-sm text-gray-500 mb-4">Manager: {team.managerName || 'Unknown'}</p>
                    <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                      <p className="font-medium mb-1">Members ({team.employeeCount || 0})</p>
                      {/* Note: To show specific member names, backend getTeams needs to populate 'members'. 
                          Currently it returns count. */}
                    </div>
                  </div>
                ))}
                {teams.length === 0 && <p className="col-span-2 text-center text-gray-500 py-8">No teams assigned to this project.</p>}
              </div>
            )}

          </div>
        </main>

        <EditTaskModal 
          isOpen={isEditModalOpen} 
          onClose={() => setIsEditModalOpen(false)} 
          task={editingTask} 
          onTaskUpdated={refreshTasks} 
          readOnly={isReadOnlyModal}
        />

        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onTaskCreated={refreshTasks}
          parentTask={parentTaskForSubtask}
        />

        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          title="Delete Task?"
          message="Are you sure you want to delete this task?"
          onConfirm={handleDeleteTask}
          onCancel={() => setConfirmDialog({ isOpen: false, id: null })}
          isDangerous={true}
        />
      </div>
    </div>
  );
};

export default ProjectDetails;