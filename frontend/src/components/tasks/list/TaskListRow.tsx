import { useState } from 'react';
import type { Task } from '@/types/task.types';

interface TaskListRowProps {
  task: Task;
  depth?: number; // Tracks nesting level for indentation
  onEdit: (task: Task) => void;
  onAddSubtask: (parentTask: Task) => void;
  onDelete: (id: string) => void;
}

const TaskListRow = ({ task, depth = 0, onEdit, onAddSubtask, onDelete }: TaskListRowProps) => {
  const [isExpanded, setIsExpanded] = useState(true);

  // Dynamic indentation style
  const paddingLeft = `${depth * 24 + 16}px`; // 16px base padding + 24px per level

  const priorityColors = {
    CRITICAL: 'text-red-600 bg-red-50 border-red-200',
    HIGH: 'text-orange-600 bg-orange-50 border-orange-200',
    MEDIUM: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    LOW: 'text-green-600 bg-green-50 border-green-200',
  };

  const statusColors = {
    DONE: 'bg-green-500',
    IN_PROGRESS: 'bg-blue-500',
    IN_REVIEW: 'bg-purple-500',
    TODO: 'bg-gray-400',
  };

  return (
    <>
      {/* --- THE ROW ITSELF --- */}
      <div className="group flex items-center border-b border-gray-100 hover:bg-gray-50 transition-colors text-sm py-2">
        
        {/* COL 1: Task Name & Expansion */}
        <div 
          className="flex-1 min-w-[300px] flex items-center gap-2 pr-4"
          style={{ paddingLeft }}
        >
          {/* Expand/Collapse Chevron */}
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className={`p-1 rounded hover:bg-gray-200 text-gray-400 transition-transform ${
              (task.subtasks && task.subtasks.length > 0) ? '' : 'invisible'
            } ${isExpanded ? 'rotate-90' : ''}`}
          >
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>

          {/* Task Status Dot (Quick Indicator) */}
          <div className={`w-2.5 h-2.5 rounded-full ${statusColors[task.status] || 'bg-gray-300'}`} />

          <div className="flex flex-col cursor-pointer" onClick={() => onEdit(task)}>
            <span className="text-gray-900 font-medium truncate group-hover:text-blue-600 transition-colors">
              {task.title}
            </span>
            <span className="text-[10px] text-gray-400 font-mono">{task.taskKey}</span>
          </div>
        </div>

        {/* COL 2: Status Badge */}
        <div className="w-32 hidden md:flex items-center">
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200 uppercase">
            {task.status.replace('_', ' ')}
          </span>
        </div>

        {/* COL 3: Priority */}
        <div className="w-32 hidden md:flex items-center">
          <span className={`px-2 py-0.5 rounded text-xs font-medium border ${priorityColors[task.priority]}`}>
            {task.priority}
          </span>
        </div>

        {/* COL 4: Multiple Assignees (Overlapping Avatars) */}
        <div className="w-40 hidden lg:flex items-center">
          <div className="flex -space-x-2 overflow-hidden">
            {task.assigneeIds.length > 0 ? (
              task.assigneeIds.map((user, idx) => (
                <div 
                  key={user._id || idx} 
                  className="inline-block h-6 w-6 rounded-full ring-2 ring-white bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-600"
                  title={user.name}
                >
                  {user.name.charAt(0)}
                </div>
              ))
            ) : (
              <span className="text-gray-400 text-xs italic">Unassigned</span>
            )}
          </div>
        </div>

        {/* COL 5: Due Date */}
        <div className="w-32 hidden lg:flex items-center text-gray-500 text-xs">
          {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '-'}
        </div>

        {/* COL 6: Actions */}
        <div className="w-20 flex justify-end px-4 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => onAddSubtask(task)}
            title="Add Subtask"
            className="text-gray-400 hover:text-blue-600 p-1"
          >
            <span className="material-symbols-outlined text-[18px]">add_task</span>
          </button>
          <button 
            onClick={() => onDelete(task._id)}
            title="Delete"
            className="text-gray-400 hover:text-red-600 p-1"
          >
            <span className="material-symbols-outlined text-[18px]">delete</span>
          </button>
        </div>
      </div>

      {/* --- RECURSIVE RENDER CHILDREN --- */}
      {isExpanded && task.subtasks && task.subtasks.map((subtask) => (
        <TaskListRow 
          key={subtask._id} 
          task={subtask} 
          depth={depth + 1} 
          onEdit={onEdit}
          onAddSubtask={onAddSubtask}
          onDelete={onDelete}
        />
      ))}
    </>
  );
};

export default TaskListRow;