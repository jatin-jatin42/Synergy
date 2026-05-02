import type { Task } from "@/types/task.types";

/**
 * Converts a flat array of tasks into a nested tree structure.
 * @param tasks - The flat array of tasks from the API
 * @returns An array of root tasks, each containing a populated 'subtasks' array.
 */
export const buildTaskTree = (tasks: Task[]): Task[] => {
  const taskMap: Record<string, Task> = {};
  
  // 1. Initialize map and add a blank subtasks array to every task
  tasks.forEach(task => {
    taskMap[task._id] = { ...task, subtasks: [] };
  });

  const rootTasks: Task[] = [];

  // 2. Link children to parents
  tasks.forEach(task => {
    if (task.parentTaskId && taskMap[task.parentTaskId]) {
      // If it has a parent, push it to the parent's subtasks array
      taskMap[task.parentTaskId].subtasks?.push(taskMap[task._id]);
    } else {
      // If no parent (or parent missing), it's a root task
      rootTasks.push(taskMap[task._id]);
    }
  });

  return rootTasks;
};