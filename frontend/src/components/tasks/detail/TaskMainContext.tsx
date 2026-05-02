import { useState } from 'react';
import type { Task } from '../../../types/task.types';
import { Plus, ChevronRight, LayoutList } from 'lucide-react';

interface Props {
  task: Task;
  project?: any;
  onUpdate: (updates: Partial<Task>) => void;
  onAddSubtask?: () => void;
  onSubtaskClick?: (id: string) => void;
}

const TaskMainContent = ({ task, project, onUpdate, onAddSubtask, onSubtaskClick }: Props) => {
  const [desc, setDesc] = useState(task.description || {});
  const [newChecklistText, setNewChecklistText] = useState('');

  const handleDescriptionSave = (content: any) => {
    onUpdate({ description: content });
  };

  const handleAttachmentsChange = (newAttachments: string[]) => {
    onUpdate({ attachments: newAttachments });
  };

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

  const handleSpecificFieldsChange = (newFields: any[]) => {
    onUpdate({ taskSpecificFields: newFields });
  };

  const subtasks = task.subtasks || [];

  return (
    <div className="space-y-8">
      
      {/* 1. DESCRIPTION */}
      <div className="group">
        <div className="flex items-center gap-2 mb-2">
            <LayoutList size={16} className="text-gray-400" />
            <h3 className="text-sm font-semibold text-gray-700">Description</h3>
        </div>
        <div className="ml-6">
            <div className="p-4 border border-gray-200 rounded-lg bg-white text-sm text-gray-600">
              {task.description ? JSON.stringify(task.description) : 'No description added'}
            </div>
        </div>
      </div>

      {/* 2. TASK SPECIFIC FIELDS */}
      {task.taskSpecificFields && task.taskSpecificFields.length > 0 && (
        <div className="ml-6 bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Task Details</h3>
          <div className="space-y-2">
            {task.taskSpecificFields.map((field, idx) => (
              <div key={idx} className="flex items-center justify-between border-b border-gray-100 pb-2 last:border-0">
                <span className="text-sm text-gray-600 font-medium">{field.key}</span>
                <span className="text-sm text-gray-700">{field.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SUBTASKS */}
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
        
        {subtasks.length > 0 ? (
            <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                {/* Header for the list */}
                <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 flex items-center text-xs font-medium text-gray-500">
                    <span className="flex-1">Task</span>
                    <span className="w-20">Status</span>
                    <span className="w-20">Assignee</span>
                </div>

                {subtasks.map(sub => (
                    <div 
                        key={sub._id} 
                        onClick={() => onSubtaskClick && onSubtaskClick(sub._id)}
                        className="flex items-center gap-3 p-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 bg-white cursor-pointer transition-all group"
                    >
                        {/* Status Dot */}
                        <div className={`w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-sm shrink-0 ${
                            sub.status === 'DONE' ? 'bg-green-500' : 
                            sub.status === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-gray-300'
                        }`} />
                        
                        {/* Title */}
                        <span className="text-sm text-gray-700 flex-1 font-medium group-hover:text-blue-600 transition-colors truncate">
                            {sub.title}
                        </span>
                        
                        {/* Status Badge */}
                        <span className="w-20 text-xs text-gray-500 font-medium">
                            {sub.status.replace('_', ' ')}
                        </span>
                        
                        {/* Assignee Avatars */}
                        <div className="w-20 flex items-center justify-end gap-2">
                            <div className="flex -space-x-1.5">
                                {sub.assigneeIds?.slice(0, 2).map((u: any) => (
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
                <p className="text-xs text-gray-400 mt-1">Break this task into smaller steps</p>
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

      {/* 4. CHECKLIST */}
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

      {/* 5. ATTACHMENTS */}
      <div className="ml-6">
         <div className="mb-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Attachments</h3>
         </div>
         {task.attachments && task.attachments.length > 0 ? (
           <div className="space-y-2">
             {task.attachments.map((url, idx) => (
               <div key={idx} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50 hover:bg-gray-100 transition">
                 <a 
                   href={url} 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="text-sm text-blue-600 hover:underline truncate"
                 >
                   Attachment {idx + 1}
                 </a>
                 <button 
                   onClick={() => handleAttachmentsChange(task.attachments!.filter((_, i) => i !== idx))}
                   className="text-gray-400 hover:text-red-600 text-sm"
                 >
                   ✕
                 </button>
               </div>
             ))}
           </div>
         ) : (
           <div className="text-sm text-gray-500 p-4 border border-dashed border-gray-200 rounded-lg text-center">
             No attachments yet
           </div>
         )}
      </div>

    </div>
  );
};

export default TaskMainContent;