import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import CreateProjectModal from '@/components/projects/CreateProjectModal'; // We created this earlier
import { projectService } from '@/services/project.service';
import EditProjectModal from '@/components/projects/EditProjectModal'; // ADDED
import ConfirmDialog from '@/components/common/ConfirmDialogbox'; // ADDED
import type { Project, ProjectStatus } from '../types/project.types';
import { getAuthUser } from '@/services/auth.service';

const Projects = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  
  // Edit/Delete States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean; id: string | null}>({
    isOpen: false, id: null
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  
  const authUser = getAuthUser();
  const isAdmin = authUser?.role === 'ADMIN';
  const isManager = authUser?.role === 'MANAGER';

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await projectService.getProjects();
      setProjects(data);
    } catch (error) {
      console.error("Failed to fetch projects", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (confirmDialog.id) {
        try {
            await projectService.deleteProject(confirmDialog.id);
            fetchProjects();
        } catch (error) {
            console.error("Delete failed", error);
            alert("Failed to delete project");
        }
    }
    setConfirmDialog({ isOpen: false, id: null });
  };

  const getStatusColor = (status: ProjectStatus) => {
    switch (status) {
      case 'ONGOING': return 'bg-green-100 text-zinc-800';
      case 'PLANNING': return 'bg-blue-100 text-blue-800';
      case 'ON HOLD': return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      case 'COMPLETED': return 'bg-yellow-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Helper to check permissions per project card
  const canEdit = (project: Project) => {
    if (isAdmin) return true;
    if (isManager && project.assignedManagerId?._id === authUser?.id) return true;
    return false;
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
            {isAdmin && (
              <button
                onClick={() => setIsCreateOpen(true)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                
                New Project
              </button>
            )}
          </div>

          {/* Project List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              <p className="text-gray-500">Loading projects...</p>
            ) : projects.length === 0 ? (
              <p className="text-gray-500 col-span-3 text-center py-10">No projects found.</p>
            ) : (
              projects.map((project) => (
                <div key={project._id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col h-full hover:shadow-md transition">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 
                        onClick={() => navigate(`/projects/${project._id}`)}
                        className="font-bold text-gray-900 text-lg cursor-pointer hover:text-blue-600"
                      >
                        {project.name}
                      </h3>
                      <p className="text-xs text-gray-500 font-mono mt-1">{project.key}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(project.status)}`}>
                      {project.status}
                    </span>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3 grow">
                    {project.description || "No description provided."}
                  </p>
                  
                  <div className="space-y-3 pt-4 border-t border-gray-100">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Manager:</span>
                        <span className="font-medium text-gray-900">{project.assignedManagerId?.name || 'Unassigned'}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Priority:</span>
                        <span className="font-medium text-gray-900">{project.priority}</span>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-2 mt-2 pt-2">
                        {/* <button 
                            onClick={() => navigate(`/projects/${project._id}`)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Project Details"
                        >
                            <span className="material-symbols-outlined text-xl">visibility</span>
                        </button> */}

                        {(canEdit(project) || isAdmin) && (
                            <>
                                {canEdit(project) && (
                                    <button 
                                        onClick={() => { setEditingProject(project); setIsEditOpen(true); }}
                                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                        title="Edit"
                                    >
                                        <span className="material-symbols-outlined text-xl">edit</span>
                                    </button>
                                )}
                                {isAdmin && (
                                    <button 
                                        onClick={() => setConfirmDialog({ isOpen: true, id: project._id })}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Delete"
                                    >
                                        <span className="material-symbols-outlined text-xl">delete</span>
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </main>

        <CreateProjectModal 
          isOpen={isCreateOpen} 
          onClose={() => setIsCreateOpen(false)} 
          onSuccess={fetchProjects} 
        />

        <EditProjectModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          project={editingProject}
          onSuccess={fetchProjects}
        />

        <ConfirmDialog
            isOpen={confirmDialog.isOpen}
            title="Delete Project?"
            message="This will delete the project and ALL associated tasks. This action cannot be undone."
            onConfirm={handleDelete}
            onCancel={() => setConfirmDialog({ isOpen: false, id: null })}
            isDangerous={true}
        />
      </div>
    </div>
  );
};

export default Projects;