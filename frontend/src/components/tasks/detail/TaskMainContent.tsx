import { useState, useEffect } from 'react';
import type { Task } from '@/types/task.types';
import type { CustomFieldDefinition, Project } from '@/types/project.types';
import CustomFieldInput from './CustomFieldInput';
import RichTextEditor from '@/components/editor/RichTextEditor';
import AttachmentUpload from '../AttachmentUpload';
import TaskSpecificFieldEditor from '../TaskSpecificFieldEditor'; 
import { Plus, ChevronRight, LayoutList, Undo } from 'lucide-react';
import { 
  TEMPLATES, 
  parseDescription, 
  serializeDescription, 
  mapFieldsToNewTemplate
} from '@/utils/descriptionTemplate';
import type { TemplateKey } from '@/utils/descriptionTemplate';

interface Props {
  task: Task;
  project?: Project;
  onUpdate: (updates: Partial<Task>) => void;
  onAddSubtask?: () => void;
  onSubtaskClick?: (id: string) => void;
}

const TaskMainContent = ({ task, project, onUpdate, onAddSubtask, onSubtaskClick }: Props) => {
  // --- TEMPLATE STATE ---
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [templateFields, setTemplateFields] = useState<Record<string, any>>({});
  
  // Backup for Undo functionality
  const [undoBackup, setUndoBackup] = useState<{id: string|null, fields: Record<string, any>} | null>(null);

  // Initialize from Task Description
  useEffect(() => {
    const { templateId, fields, remainder } = parseDescription(task.description);
    setActiveTemplateId(templateId);
    
    if (templateId) {
       // If template exists, ensure the remainder is put into the proper key
       const template = TEMPLATES.find(t => t.id === templateId);
       if (template) {
           setTemplateFields({
               ...fields,
               [template.defaultExplanationKey]: remainder
           });
       } else {
           // Unknown template ID (maybe deleted?), treat as free text
           setActiveTemplateId(null);
       }
    } else {
       // No template - treating raw description as is (Free Text)
       // We don't set templateFields here because we aren't in template mode
    }
  }, [task._id]); // Only re-parse if task ID changes (switching tasks)

  // --- HANDLERS ---

  const handleTemplateChange = (newTemplateId: string) => {
    // 1. Create Backup
    const currentRaw = task.description; 
    // We backup the *parsed* state if we were already in a template, or the raw if not.
    // For simplicity, we backup the logical state.
    const { templateId: oldId, fields: oldFields, remainder: oldRemainder } = parseDescription(currentRaw);
    
    setUndoBackup({
        id: oldId,
        fields: oldId ? { ...oldFields, [TEMPLATES.find(t=>t.id===oldId)?.defaultExplanationKey || '']: oldRemainder } : { description: oldRemainder }
    });

    // 2. Map Fields
    const mappedFields = mapFieldsToNewTemplate(
        oldId ? oldFields : {}, 
        oldId, 
        newTemplateId, 
        oldRemainder
    );

    // 3. Update State
    setActiveTemplateId(newTemplateId);
    setTemplateFields(mappedFields);
    
    // 4. Save immediately to lock in the template format.
    const newTemplate = TEMPLATES.find(t => t.id === newTemplateId);
    if (newTemplate) {
        const serialized = serializeDescription(newTemplateId, mappedFields, newTemplate.defaultExplanationKey);
        onUpdate({ description: serialized });
    }
  };

  const handleUndoTemplate = () => {
      if (!undoBackup) return;
      
      if (undoBackup.id === null) {
          // Revert to free text (assumes 'description' key held the text)
          const desc = undoBackup.fields['description'] || undoBackup.fields['summary'] || "";
          setActiveTemplateId(null);
          setTemplateFields({});
          onUpdate({ description: desc }); // Revert backend
      } else {
          // Revert to previous template
          setActiveTemplateId(undoBackup.id);
          setTemplateFields(undoBackup.fields);
          const tmpl = TEMPLATES.find(t => t.id === undoBackup.id);
          if (tmpl) {
             const serialized = serializeDescription(undoBackup.id, undoBackup.fields, tmpl.defaultExplanationKey);
             onUpdate({ description: serialized });
          }
      }
      setUndoBackup(null);
  };

  const handleFieldChange = (keyId: string, value: any) => {
    const newFields = { ...templateFields, [keyId]: value };
    setTemplateFields(newFields);
    
    if (activeTemplateId) {
        const tmpl = TEMPLATES.find(t => t.id === activeTemplateId);
        if (tmpl) {
            const serialized = serializeDescription(activeTemplateId, newFields, tmpl.defaultExplanationKey);
            onUpdate({ description: serialized });
        }
    }
  };

  const handleFreeTextChange = (content: any) => {
      // Direct update for non-template mode
      onUpdate({ description: content });
  };

  // --- OTHER HANDLERS (Existing) ---
  const handleAttachmentsChange = (newAttachments: string[]) => {
    onUpdate({ attachments: newAttachments });
  };

  // Helper for Checklist state (local to this component)
  const [newChecklistText, setNewChecklistText] = useState('');

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistText.trim()) return;

    const currentChecklists = task.checklists && task.checklists.length > 0 
      ? [...task.checklists] 
      : [{ title: 'Checklist', items: [] }];

    const targetList = { ...currentChecklists[0] };
    targetList.items = [...targetList.items, { text: newChecklistText, isCompleted: false }];
    
    currentChecklists[0] = targetList;
    onUpdate({ checklists: currentChecklists });
    setNewChecklistText('');
  };

  const toggleChecklistItem = (itemIndex: number) => {
    if (!task.checklists || task.checklists.length === 0) return;
    const newChecklists = [...task.checklists];
    const items = [...newChecklists[0].items];
    items[itemIndex] = { ...items[itemIndex], isCompleted: !items[itemIndex].isCompleted };
    newChecklists[0].items = items;
    onUpdate({ checklists: newChecklists });
  };

  const handleCustomFieldChange = (defId: string, val: any) => {
    const currentValues = task.customFieldValues ? [...task.customFieldValues] : [];
    const index = currentValues.findIndex(cv => cv.fieldDefinitionId === defId);
    if (index > -1) {
      currentValues[index] = { fieldDefinitionId: defId, value: val };
    } else {
      currentValues.push({ fieldDefinitionId: defId, value: val });
    }
    onUpdate({ customFieldValues: currentValues });
  };

  const handleSpecificFieldsChange = (newFields: any[]) => {
    onUpdate({ taskSpecificFields: newFields });
  };

  // --- RENDER HELPERS ---
  const renderTemplateField = (key: TemplateKey) => {
      const value = templateFields[key.id] || '';
      
      switch (key.type) {
          case 'richtext':
              return (
                <div key={key.id} className="mb-2">
                    <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                        {key.label} {key.required && <span className="text-red-500">*</span>}
                    </label>
                    <RichTextEditor 
                        content={value}
                        onChange={(json) => handleFieldChange(key.id, json)}
                        // Using onBlur to ensure last edits are captured if needed, 
                        // though onChange handles updates.
                        onBlur={(json) => handleFieldChange(key.id, json)}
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
                          className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-0 focus:border-gray-300 transition-all resize-none [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400"
                          rows={4}
                          placeholder={key.placeholder}
                          value={value}
                          onChange={(e) => handleFieldChange(key.id, e.target.value)}
                      />
                  </div>
              );
          case 'list': 
             // Simple implementation for list: textarea split by lines
             return (
                <div key={key.id} className="mb-2">
                    <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                        {key.label} (One per line)
                    </label>
                    <textarea
                        className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-sm font-mono bg-gray-50 focus:outline-none focus:ring-0 focus:border-gray-300 resize-none [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400"
                        rows={4}
                        placeholder={key.placeholder}
                        value={Array.isArray(value) ? value.join('\n') : value}
                        onChange={(e) => handleFieldChange(key.id, e.target.value.split('\n'))}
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
                        className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-xs font-mono bg-gray-50 text-gray-800 focus:outline-none focus:ring-0 focus:border-gray-300 resize-none [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400"
                        rows={5}
                        value={value}
                        onChange={(e) => handleFieldChange(key.id, e.target.value)}
                    />
                </div>
              );
          case 'select':
              return (
                  <div key={key.id} className="mb-2">
                      <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                          {key.label}
                      </label>
                      <select 
                          className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-0 focus:border-gray-300"
                          value={value}
                          onChange={(e) => handleFieldChange(key.id, e.target.value)}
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
                    <div key={key.id} className="mb-2">
                        <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">{key.label}</label>
                        <input 
                            type="date"
                            className="py-1.5 px-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-0 focus:border-gray-300"
                            value={value}
                            onChange={(e) => handleFieldChange(key.id, e.target.value)}
                        />
                    </div>
                );
          default: // single-line, mention, tags, file (using text for now)
              return (
                  <div key={key.id} className="mb-2">
                      <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                          {key.label} {key.required && <span className="text-red-500">*</span>}
                      </label>
                      <input
                          type="text"
                          className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-0 focus:border-gray-300 transition-all"
                          placeholder={key.placeholder}
                          value={value}
                          onChange={(e) => handleFieldChange(key.id, e.target.value)}
                      />
                      {key.type === 'mention' && <p className="text-[10px] text-gray-400 mt-1">Use @username</p>}
                      {key.type === 'tags' && <p className="text-[10px] text-gray-400 mt-1">Comma separated</p>}
                  </div>
              );
      }
  };

  const activeTemplate = TEMPLATES.find(t => t.id === activeTemplateId);

  return (
    <div className="space-y-8">
      
      {/* 1. DESCRIPTION / TEMPLATE SECTION */}
      <div className="group">
        <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
                <LayoutList size={16} className="text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-700">Description</h3>
            </div>
            
            {/* Template Selector */}
            <div className="flex items-center gap-2">
                {undoBackup && (
                    <button 
                        onClick={handleUndoTemplate}
                        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 mr-2"
                        title="Undo template change"
                    >
                        <Undo size={12} /> Undo
                    </button>
                )}
                <select 
                    className="text-xs border border-gray-200 rounded px-2 py-1 bg-gray-50 hover:bg-gray-100 cursor-pointer outline-none focus:border-blue-300 transition-colors text-gray-600"
                    value={activeTemplateId || ""}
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
        </div>

        <div className="ml-6">
            {activeTemplateId && activeTemplate ? (
                <div className="bg-gray-50/50 p-4 rounded-lg border border-gray-200/60 shadow-sm space-y-2">
                    {/* Template Header Badge */}
                    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                            {activeTemplate.displayName} Template
                        </span>
                    </div>
                    
                    {/* Render Fields */}
                    <div className="grid grid-cols-1 gap-1">
                        {activeTemplate.keys.map(key => renderTemplateField(key))}
                    </div>
                </div>
            ) : (
                // Fallback / Default Rich Text Editor
                <RichTextEditor 
                    content={task.description && typeof task.description === 'object' ? task.description : parseDescription(task.description).remainder} 
                    onChange={handleFreeTextChange} 
                    onBlur={handleFreeTextChange}
                />
            )}
        </div>
      </div>

      {/* 2. TASK SPECIFIC FIELDS */}
      <div className="ml-6 bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
          <TaskSpecificFieldEditor 
             fields={task.taskSpecificFields || []}
             onChange={handleSpecificFieldsChange}
          />
      </div>

      {/* 3. CUSTOM FIELDS */}
      {project?.customFieldDefinitions && project.customFieldDefinitions.length > 0 && (
        <div className="ml-6">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Custom Fields</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {project.customFieldDefinitions.map((def: CustomFieldDefinition) => {
              const fieldVal = task.customFieldValues?.find(v => v.fieldDefinitionId === def._id)?.value;
              return (
                <div key={def._id} className="flex items-center justify-between group border-b border-transparent hover:border-gray-100 pb-1">
                  <label className="text-sm text-gray-500 font-medium min-w-[100px]">{def.name}</label>
                  <div className="flex-1 max-w-[200px]">
                    <CustomFieldInput 
                      definition={def} 
                      value={fieldVal} 
                      onChange={(val) => handleCustomFieldChange(def._id, val)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. SUBTASKS */}
      <div className="ml-6">
        <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Subtasks</h3>
            {onAddSubtask && (
                <button 
                    onClick={onAddSubtask}
                    className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                >
                    <Plus size={14} />
                    Add Subtask
                </button>
            )}
        </div>
        
        {task.subtasks && task.subtasks.length > 0 ? (
            <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 flex items-center text-xs font-medium text-gray-500">
                    <span className="flex-1">Task</span>
                    <span className="w-20">Assignee</span>
                </div>

                {task.subtasks.map(sub => (
                    <div 
                        key={sub._id} 
                        onClick={() => onSubtaskClick && onSubtaskClick(sub._id)}
                        className="flex items-center gap-3 p-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 bg-white cursor-pointer transition-all group"
                    >
                        <div className={`w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-sm flex-shrink-0 ${
                            sub.status === 'DONE' ? 'bg-green-500' : 
                            sub.status === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-gray-300'
                        }`} />
                        <span className="text-sm text-gray-700 flex-1 font-medium group-hover:text-blue-600 transition-colors truncate">
                            {sub.title}
                        </span>
                        <div className="w-20 flex items-center justify-end gap-2">
                            <div className="flex -space-x-1.5">
                                {sub.assigneeIds?.slice(0,3).map((u: any) => (
                                    <div key={u._id} title={u.name} className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-bold ring-2 ring-white">
                                        {u.name?.charAt(0)}
                                    </div>
                                ))}
                            </div>
                            <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-400" />
                        </div>
                    </div>
                ))}
            </div>
        ) : (
            <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50 hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
                    <LayoutList size={20} className="text-gray-400" />
                </div>
                <p className="text-sm text-gray-500 font-medium">No subtasks yet</p>
                {onAddSubtask && (
                    <button 
                        onClick={onAddSubtask}
                        className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                    >
                        Create your first subtask &rarr;
                    </button>
                )}
            </div>
        )}
      </div>

      {/* 5. CHECKLIST */}
      <div className="ml-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Checklist</h3>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
             {task.checklists?.[0]?.items.filter(i => i.isCompleted).length || 0} / {task.checklists?.[0]?.items.length || 0}
          </span>
        </div>
        
        <div className="space-y-1 mb-3">
          {task.checklists?.[0]?.items.map((item, idx) => (
            <div key={idx} className="flex items-start gap-3 group py-1">
              <input 
                type="checkbox" 
                checked={item.isCompleted} 
                onChange={() => toggleChecklistItem(idx)}
                className="mt-0.5 h-4 w-4 text-blue-600 rounded border-gray-300 cursor-pointer focus:ring-0"
              />
              <span className={`text-sm transition-colors ${item.isCompleted ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                {item.text}
              </span>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddChecklistItem} className="flex items-center gap-2">
          <Plus size={14} className="text-gray-400" />
          <input
            type="text"
            className="text-sm text-gray-600 placeholder-gray-400 border p-1 hover:bg-gray-50 focus:bg-white w-full rounded px-2 py-1 transition-colors focus:border-gray-400 focus:outline-none focus:ring-0"
            placeholder="Add item"
            value={newChecklistText}
            onChange={(e) => setNewChecklistText(e.target.value)}
          />
        </form>
      </div>

      {/* 6. ATTACHMENTS */}
      <div className="ml-6">
         <div className="mb-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Attachments</h3>
         </div>
         <AttachmentUpload 
            attachments={task.attachments || []} 
            onChange={handleAttachmentsChange} 
         />
      </div>

    </div>
  );
};

export default TaskMainContent;