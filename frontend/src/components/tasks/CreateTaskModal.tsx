import { useState, useEffect, useMemo } from 'react';
import type { Task, CreateTaskPayload } from '@/types/task.types';
import type { Project, CustomFieldDefinition } from '@/types/project.types';
import { taskService } from '@/services/task.service';
import { projectService } from '@/services/project.service';
import { useUsers } from '@/hooks/useUsers'; 
import { useTeams } from '@/hooks/useTeams'; 
import { useAuth } from '@/context/AuthContext'; 
import CustomFieldInput from './detail/CustomFieldInput'; 
import RichTextEditor from '@/components/editor/RichTextEditor';
import AttachmentUpload from './AttachmentUpload'; 
import { 
  TEMPLATES,
  serializeDescription,
  mapFieldsToNewTemplate
} from '@/utils/descriptionTemplate';
import type { TemplateKey } from '@/utils/descriptionTemplate';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onTaskCreated: () => void;
  parentTask?: Task | null; 
}

const CreateTaskModal = ({ isOpen, onClose, onTaskCreated, parentTask }: Props) => {
  const { user: currentUser } = useAuth();
  const { users, fetchUsers } = useUsers();
  const { teams, fetchTeams } = useTeams();
  
  // --- DESCRIPTION TEMPLATE STATE ---
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [templateFields, setTemplateFields] = useState<Record<string, any>>({});
  
  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      fetchTeams();
    }
  }, [isOpen, fetchUsers, fetchTeams]);
  
  // State
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState<any>(undefined); // Used when no template is selected
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [customFieldValues, setCustomFieldValues] = useState<{ fieldDefinitionId: string; value: any }[]>([]);
  const [attachments, setAttachments] = useState<string[]>([]);
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  
  // Loading states
  const [loading, setLoading] = useState(false); // Form submission
  const [isProjectLoading, setIsProjectLoading] = useState(false); // Fetching project details

  // --- FILTER ASSIGNEES LOGIC (ROBUST FIX) ---
  const validAssignees = useMemo(() => {
    if (!currentUser) return [];

    const currentIdStr = String((currentUser as any)._id || currentUser.id || '');
    
    // Combine global users and project-specific members to ensure we don't miss anyone
    let allAvailableUsers = [...users];

    // 1. Identify Project Team Members (if a project is selected)
    let projectTeamMemberIds: string[] = [];
    
    if (selectedProject && selectedProject.team) {
        let teamData = null;

        const teamId = typeof selectedProject.team === 'object' ? selectedProject.team._id : selectedProject.team;
        
        if (teamId) {
             // Prefer selectedProject.team because 'getProjectById' deeply populates members.
             if (typeof selectedProject.team === 'object' && selectedProject.team !== null) {
                 teamData = selectedProject.team as any;
             } 
             
             // Fallback to global list if project didn't have full team data
             if (!teamData) {
                 teamData = teams.find(t => t._id === teamId);
             }
        }
        
        if (teamData && teamData.members) {
             projectTeamMemberIds = teamData.members.map((m: any) => String(m._id || m));
             
             // Add team members to available list if they aren't already there
             if (Array.isArray(teamData.members)) {
                 const teamUsers = teamData.members as any[];
                 teamUsers.forEach(tm => {
                     // Only add if it's an object (populated) and not already in list
                     if (typeof tm === 'object' && tm._id && !allAvailableUsers.find(u => u._id === tm._id)) {
                         allAvailableUsers.push(tm);
                     }
                 });
             }
        }
    }

    // Filter the combined list
    return allAvailableUsers.filter(u => {
      const uIdStr = String(u._id || u.id);

      // Rule A: Self is always allowed
      if (uIdStr === currentIdStr) return true;

      // Rule B: If user is in the Selected Project's Team, allow them
      if (projectTeamMemberIds.includes(uIdStr)) return true;

      // Rule C: Fallback to all users if NO Project is selected (or if Project has NO team)
      if (!selectedProject || !selectedProject.team) {
          return true; 
      }

      // Rule D: Role-based hierarchy (Fallback)
      if (currentUser.role === 'ADMIN') return true;
      if (currentUser.role === 'MANAGER') {
         // Direct Report Check
         const uManagerId = u.managerId ? String((u.managerId as any)._id || u.managerId) : '';
         return uManagerId === currentIdStr;
      }

      return false;
    });
  }, [users, teams, currentUser, selectedProject]);


  useEffect(() => {
    if (isOpen && !parentTask) {
      projectService.getProjects().then(setProjects).catch(console.error);
    }
  }, [isOpen, parentTask]);

  // Initial load for Subtasks (Parent Project)
  useEffect(() => {
    if (parentTask) {
       const pId = typeof parentTask.projectId === 'string' 
          ? parentTask.projectId 
          : parentTask.projectId?._id;
       if (pId) {
          setProjectId(pId);
          setIsProjectLoading(true);
          projectService.getProjectById(pId)
            .then(p => {
                setSelectedProject(p);
                setIsProjectLoading(false);
            })
            .catch(err => {
                console.error(err);
                setIsProjectLoading(false);
            });
       }
    }
  }, [parentTask]);

  // Handle Project Selection Change
  const handleProjectChange = async (pId: string) => {
    setProjectId(pId);
    setAssigneeIds([]); // Clear assignees on project switch to avoid invalid states
    
    if (!pId) { 
        setSelectedProject(null); 
        return; 
    }

    setIsProjectLoading(true); // Start Loading
    try {
      const proj = await projectService.getProjectById(pId);
      setSelectedProject(proj);
    } catch (err) { 
      console.error(err);
      // Fallback: try to find it in the list if API fails
      const backup = projects.find(p => p._id === pId) || null;
      setSelectedProject(backup);
    } finally {
        setIsProjectLoading(false); // Stop Loading
    }
  };

  const handleTemplateChange = (newTemplateId: string) => {
    // Switching back to free text
    if (!newTemplateId) {
      if (activeTemplateId) {
        const tmpl = TEMPLATES.find(t => t.id === activeTemplateId);
        if (tmpl) {
          const explanationVal = templateFields[tmpl.defaultExplanationKey];
          if (explanationVal) {
            setDescription(explanationVal);
          }
        }
      }
      setActiveTemplateId(null);
      setTemplateFields({});
      return;
    }

    const tmpl = TEMPLATES.find(t => t.id === newTemplateId);
    if (!tmpl) return;

    let oldFields = {};
    let oldRemainder: any = undefined;

    if (activeTemplateId) {
        oldFields = { ...templateFields };
        const oldTmpl = TEMPLATES.find(t => t.id === activeTemplateId);
        if (oldTmpl && templateFields[oldTmpl.defaultExplanationKey]) {
            oldRemainder = templateFields[oldTmpl.defaultExplanationKey];
        }
    } else {
        oldRemainder = description;
    }

    const mappedFields = mapFieldsToNewTemplate(
        oldFields,
        activeTemplateId,
        newTemplateId,
        oldRemainder
    );

    setTemplateFields(mappedFields);
    setActiveTemplateId(newTemplateId);
  };

  const handleTemplateFieldChange = (keyId: string, value: any) => {
    setTemplateFields(prev => ({ ...prev, [keyId]: value }));
  };

  const renderTemplateField = (key: TemplateKey) => {
    const value = templateFields[key.id] || '';

    switch (key.type) {
      case 'richtext':
        return (
          <div key={key.id} className="mb-4">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
              {key.label} {key.required && <span className="text-red-500">*</span>}
            </label>
            <RichTextEditor
              content={value}
              onChange={(json) => handleTemplateFieldChange(key.id, json)}
              onBlur={(json) => handleTemplateFieldChange(key.id, json)}
            />
          </div>
        );
      case 'multiline':
        return (
          <div key={key.id} className="mb-2">
            <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
              {key.label} {key.required && <span className="text-red-500">*</span>}
            </label>
            <textarea
              className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-0 focus:border-gray-300 transition-all resize-none"
              rows={4}
              placeholder={key.placeholder}
              value={value}
              onChange={(e) => handleTemplateFieldChange(key.id, e.target.value)}
            />
          </div>
        );
      case 'list':
        return (
          <div key={key.id} className="mb-2">
            <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
              {key.label} (One per line)
            </label>
            <textarea
              className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-sm font-mono bg-gray-50 focus:outline-none focus:ring-0 focus:border-gray-300 resize-none"
              rows={4}
              placeholder={key.placeholder}
              value={Array.isArray(value) ? value.join('\n') : value}
              onChange={(e) => handleTemplateFieldChange(key.id, e.target.value.split('\n'))}
            />
          </div>
        );
      case 'code':
        return (
          <div key={key.id} className="mb-2">
            <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
              {key.label}
            </label>
            <textarea
              className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-xs font-mono bg-gray-50 text-gray-800 focus:outline-none focus:ring-0 focus:border-gray-300 resize-none"
              rows={5}
              value={value}
              onChange={(e) => handleTemplateFieldChange(key.id, e.target.value)}
            />
          </div>
        );
      case 'select':
        return (
          <div key={key.id} className="mb-4">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
              {key.label}
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-0 focus:border-gray-300"
              value={value}
              onChange={(e) => handleTemplateFieldChange(key.id, e.target.value)}
            >
              <option value="">Select...</option>
              {key.placeholder?.split('/').map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        );
      case 'date':
        return (
          <div key={key.id} className="mb-4">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">{key.label}</label>
            <input
              type="date"
              className="p-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-0 focus:border-gray-300"
              value={value}
              onChange={(e) => handleTemplateFieldChange(key.id, e.target.value)}
            />
          </div>
        );
      default:
        return (
          <div key={key.id} className="mb-4">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
              {key.label} {key.required && <span className="text-red-500">*</span>}
            </label>
            <input
              type="text"
              className="w-full p-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-0 focus:border-gray-300 transition-all"
              placeholder={key.placeholder}
              value={value}
              onChange={(e) => handleTemplateFieldChange(key.id, e.target.value)}
            />
            {key.type === 'mention' && <p className="text-[10px] text-gray-400 mt-1">Use @username</p>}
            {key.type === 'tags' && <p className="text-[10px] text-gray-400 mt-1">Comma separated</p>}
          </div>
        );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !projectId) return;

    setLoading(true);
    try {
      // Resolve description based on whether a template is active
      let finalDescription: any = undefined;

      if (activeTemplateId) {
        const tmpl = TEMPLATES.find(t => t.id === activeTemplateId);
        if (tmpl) {
          finalDescription = serializeDescription(activeTemplateId, templateFields, tmpl.defaultExplanationKey);
        }
      } else if (description && Object.keys(description).length > 0) {
        finalDescription = description;
      }

      const payload: CreateTaskPayload = {
        projectId,
        title,
        description: finalDescription,
        priority,
        assigneeIds,
        dueDate: dueDate || undefined,
        startDate: startDate || undefined,
        customFieldValues,
        attachments,
        parentTaskId: parentTask?._id 
      };

      await taskService.createTask(payload);
      
      // Reset and Close
      setTitle(''); 
      setDescription({}); 
      setAssigneeIds([]); 
      setCustomFieldValues([]); 
      setAttachments([]);
      setActiveTemplateId(null);
      setTemplateFields({});
      onTaskCreated();
      onClose();
    } catch (error) {
      console.error('Failed to create task', error);
      alert('Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  const addAssignee = (userId: string) => {
    if (!assigneeIds.includes(userId)) setAssigneeIds(prev => [...prev, userId]);
  };

  const removeAssignee = (userId: string) => {
    setAssigneeIds(prev => prev.filter(id => id !== userId));
  };

  const handleCustomFieldChange = (defId: string, val: any) => {
     setCustomFieldValues(prev => {
       const filtered = prev.filter(item => item.fieldDefinitionId !== defId);
       return [...filtered, { fieldDefinitionId: defId, value: val }];
     });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              {parentTask ? 'Create Subtask' : 'Create New Task'}
            </h2>
            {parentTask && (
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">subdirectory_arrow_right</span>
                Parent: {parentTask.title}
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
             <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          
          {/* Project Select */}
          {!parentTask && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Project</label>
              <select 
                className="w-full text-sm border-gray-300 rounded-lg border p-1 focus:outline-none focus:ring-0 focus:border-gray-400"
                value={projectId}
                onChange={(e) => handleProjectChange(e.target.value)}
                required
              >
                <option value="">Select a Project...</option>
                {projects.map(p => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Task Title</label>
            <input 
              type="text" 
              className="w-full text-sm border-gray-300 rounded-lg border p-1 focus:outline-none focus:ring-0 focus:border-gray-400"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
             {/* Priority */}
             <div>
               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Priority</label>
               <select 
                  className="w-full text-sm border-gray-300 rounded-lg border p-1 focus:outline-none focus:ring-0 focus:border-gray-400"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
               >
                 <option value="LOW">Low</option>
                 <option value="MEDIUM">Medium</option>
                 <option value="HIGH">High</option>
                 <option value="CRITICAL">Critical</option>
               </select>
             </div>
             
             {/* Assignees */}
             <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                  Assignees {currentUser?.role === 'EMPLOYEE' && '(Self only)'}
                </label>
                
                {/* 1. Render Selected Tags */}
                <div className="flex flex-wrap gap-2 mb-2">
                  {assigneeIds.map(id => {
                     const user = users.find(u => String(u._id) === String(id) || String(u.id) === String(id));
                     if (!user) return null;
                     return (
                       <span key={id} className="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full flex items-center gap-1 border border-gray-100">
                         {user.name}
                         <button 
                           type="button"
                           onClick={() => removeAssignee(id)}
                           className="hover:text-red-500 flex items-center justify-center rounded-full w-4 h-4 hover:bg-white "
                         >
                           <span className="material-symbols-outlined text-[10px]">close</span>
                         </button>
                       </span>
                     );
                  })}
                </div>

                {/* 2. Selection Dropdown */}
                <div className="relative">
                    <select 
                    className={`w-full text-sm border-gray-300 rounded-lg border p-1 focus:outline-none focus:ring-0 focus:border-gray-400 ${isProjectLoading ? 'opacity-50 cursor-wait' : ''}`}
                    onChange={(e) => {
                        if(e.target.value) addAssignee(e.target.value);
                        e.target.value = "";
                    }}
                    disabled={isProjectLoading}
                    >
                    <option value="">{isProjectLoading ? 'Loading Project Details...' : '+ Add Person'}</option>
                    
                    {!isProjectLoading && validAssignees
                        .filter(u => !assigneeIds.includes(String(u._id || u.id)))
                        .map(u => {
                        const uid = String(u._id || u.id);
                        return (
                            <option key={uid} value={uid}>
                            {u.name} {uid === String((currentUser as any)?._id || currentUser?.id) ? '(You)' : ''}
                            </option>
                        );
                    })}
                    </select>
                    
                    {isProjectLoading && (
                        <div className="absolute right-3 top-2.5">
                            <span className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin block"></span>
                        </div>
                    )}
                </div>
                
                {!isProjectLoading && validAssignees.length === 0 && projectId && (
                   <p className="text-[10px] text-yellow-600 mt-1">
                     No eligible assignees found. 
                     {selectedProject?.team ? ' Team has no members.' : ' Project has no team assigned.'}
                   </p>
                )}
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Start Date</label>
               <input type="date" className="w-full text-sm border-gray-300 rounded-lg border p-1 focus:outline-none focus:ring-0 focus:border-gray-400" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
               <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Due Date</label>
               <input type="date" className="w-full text-sm border-gray-300 rounded-lg border p-1 focus:outline-none focus:ring-0 focus:border-gray-400" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-gray-500 uppercase">Description</label>
              <select
                className="text-[11px] border border-gray-200 rounded px-2 py-1 bg-gray-50 hover:bg-gray-100 cursor-pointer outline-none focus:border-blue-300 text-gray-600"
                value={activeTemplateId || ''}
                onChange={(e) => handleTemplateChange(e.target.value)}
              >
                <option value="">No Template (Free Text)</option>
                <optgroup label="Templates">
                  {TEMPLATES.map(t => (
                    <option key={t.id} value={t.id}>{t.displayName}</option>
                  ))}
                </optgroup>
              </select>
            </div>

            {activeTemplateId ? (
              <div className="bg-gray-50/50 p-3 rounded-lg border border-gray-200/60 space-y-2">
                <div className="flex items-center gap-2 mb-2 pb-1 border-b border-gray-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                    {TEMPLATES.find(t => t.id === activeTemplateId)?.displayName} Template
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {TEMPLATES.find(t => t.id === activeTemplateId)?.keys.map(key => renderTemplateField(key))}
                </div>
              </div>
            ) : (
              <RichTextEditor content={description} onChange={(json) => setDescription(json)} />
            )}
          </div>
          <div>
              <AttachmentUpload attachments={attachments} onChange={setAttachments} />
          </div>

          {selectedProject?.customFieldDefinitions && selectedProject.customFieldDefinitions.length > 0 && (
             <div className="pt-2 border-t border-gray-100 animate-in fade-in duration-300">
                <label className="block text-xs font-bold text-gray-700 mb-2">Project Fields</label>
                <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
                  {selectedProject.customFieldDefinitions.map((def: CustomFieldDefinition) => (
                    <div key={def._id}>
                      <label className="block text-[10px] text-gray-500 uppercase mb-1">{def.name}</label>
                      <CustomFieldInput 
                         definition={def}
                         value={customFieldValues.find(v => v.fieldDefinitionId === def._id)?.value}
                         onChange={(val) => handleCustomFieldChange(def._id, val)}
                      />
                    </div>
                  ))}
                </div>
             </div>
          )}

        </form>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900">Cancel</button>
          <button 
            onClick={handleSubmit}
            disabled={loading || isProjectLoading || !title || !projectId}
            className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {loading ? 'Creating...' : 'Create Task'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default CreateTaskModal;