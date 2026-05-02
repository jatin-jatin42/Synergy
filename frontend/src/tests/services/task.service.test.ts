import { describe, it, expect, vi, beforeEach } from 'vitest';
import { taskService } from '../../services/task.service';
import api from '../../services/api';

// Mock the API module
vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('taskService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch all tasks', async () => {
    const mockTasks = [{ _id: '1', title: 'Task 1' }];
    (api.get as any).mockResolvedValue({ data: mockTasks });

    const result = await taskService.getTasks();

    expect(api.get).toHaveBeenCalledWith('/tasks', { params: {} });
    expect(result).toEqual(mockTasks);
  });

  it('should fetch tasks filtered by project', async () => {
    const mockTasks = [{ _id: '1', title: 'Task 1', projectId: 'p1' }];
    (api.get as any).mockResolvedValue({ data: mockTasks });

    const result = await taskService.getTasks('p1');

    expect(api.get).toHaveBeenCalledWith('/tasks', { params: { projectId: 'p1' } });
    expect(result).toEqual(mockTasks);
  });

  it('should fetch a single task by ID', async () => {
    const mockTask = { _id: '1', title: 'Task 1' };
    (api.get as any).mockResolvedValue({ data: mockTask });

    const result = await taskService.getTaskById('1');

    expect(api.get).toHaveBeenCalledWith('/tasks/1');
    expect(result).toEqual(mockTask);
  });

  it('should create a task', async () => {
    const newTask = { title: 'New Task', projectId: 'p1' };
    const createdTask = { _id: '1', ...newTask };
    (api.post as any).mockResolvedValue({ data: createdTask });

    const result = await taskService.createTask(newTask as any);

    expect(api.post).toHaveBeenCalledWith('/tasks', newTask);
    expect(result).toEqual(createdTask);
  });

  it('should update a task', async () => {
    const updateData = { title: 'Updated Task' };
    const updatedTask = { _id: '1', ...updateData };
    (api.put as any).mockResolvedValue({ data: updatedTask });

    const result = await taskService.updateTask('1', updateData as any);

    expect(api.put).toHaveBeenCalledWith('/tasks/1', updateData);
    expect(result).toEqual(updatedTask);
  });

  it('should delete a task', async () => {
    const response = { msg: 'Task deleted' };
    (api.delete as any).mockResolvedValue({ data: response });

    const result = await taskService.deleteTask('1');

    expect(api.delete).toHaveBeenCalledWith('/tasks/1');
    expect(result).toEqual(response);
  });
});
