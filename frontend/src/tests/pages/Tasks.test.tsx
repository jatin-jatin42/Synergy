import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Tasks from '../../pages/Tasks';
import { taskService } from '@/services/task.service';
import * as authService from '@/services/auth.service';

// Mock services
vi.mock('@/services/task.service', () => ({
  taskService: {
    getTasks: vi.fn(),
  },
}));

vi.mock('@/services/auth.service', () => ({
  getAuthUser: vi.fn(),
}));

// Mock child components
vi.mock('@/components/common/Sidebar', () => ({
  default: () => <div data-testid="sidebar">Sidebar</div>,
}));

vi.mock('@/components/common/Header', () => ({
  default: () => <div data-testid="header">Header</div>,
}));

vi.mock('@/components/tasks/CreateTaskModal', () => ({
  default: ({ isOpen, onClose, onTaskCreated }: any) => (
    isOpen ? (
      <div data-testid="create-task-modal">
        <button onClick={onClose}>Close</button>
        <button onClick={onTaskCreated}>Create</button>
      </div>
    ) : null
  ),
}));

describe('Tasks Page', () => {
  const mockTasks = [
    {
      _id: '1',
      title: 'Task 1',
      taskKey: 'T-1',
      projectId: { name: 'Project A' },
      assigneeId: { name: 'Alice' },
      priority: 'HIGH',
      status: 'TODO',
    },
    {
      _id: '2',
      title: 'Task 2',
      taskKey: 'T-2',
      projectId: { name: 'Project B' },
      assigneeId: { name: 'Bob' },
      priority: 'LOW',
      status: 'DONE',
    },
  ];

  const mockAdminUser = { id: 'admin1', role: 'ADMIN', name: 'Admin' };
  const mockEmployeeUser = { id: 'user1', role: 'EMPLOYEE', name: 'User' };

  beforeEach(() => {
    vi.clearAllMocks();
    (taskService.getTasks as any).mockResolvedValue(mockTasks);
    (authService.getAuthUser as any).mockReturnValue(mockAdminUser);
  });

  it('should render tasks list', async () => {
    render(<Tasks />);

    expect(screen.getByText('Tasks')).toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Task 1')).toBeInTheDocument();
      expect(screen.getByText('Task 2')).toBeInTheDocument();
    });

    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('should filter tasks by status', async () => {
    render(<Tasks />);

    await waitFor(() => screen.getByText('Task 1'));

    const filterSelect = screen.getByRole('combobox');
    fireEvent.change(filterSelect, { target: { value: 'DONE' } });

    expect(screen.queryByText('Task 1')).not.toBeInTheDocument(); // TODO
    expect(screen.getByText('Task 2')).toBeInTheDocument(); // DONE
  });

  it('should show create button for ADMIN', async () => {
    (authService.getAuthUser as any).mockReturnValue(mockAdminUser);
    render(<Tasks />);
    
    await waitFor(() => screen.getByText('Tasks'));
    expect(screen.getByText('Create Task')).toBeInTheDocument();
  });

  it('should NOT show create button for EMPLOYEE', async () => {
    (authService.getAuthUser as any).mockReturnValue(mockEmployeeUser);
    render(<Tasks />);
    
    await waitFor(() => screen.getByText('Tasks'));
    expect(screen.queryByText('Create Task')).not.toBeInTheDocument();
  });

  it('should open create task modal when button clicked', async () => {
    render(<Tasks />);
    
    await waitFor(() => screen.getByText('Create Task'));
    fireEvent.click(screen.getByText('Create Task'));

    expect(screen.getByTestId('create-task-modal')).toBeInTheDocument();
  });

  it('should refresh tasks when task is created', async () => {
    render(<Tasks />);
    
    await waitFor(() => screen.getByText('Create Task'));
    fireEvent.click(screen.getByText('Create Task'));

    const createButton = screen.getByText('Create'); // Inside mock modal
    fireEvent.click(createButton);

    expect(taskService.getTasks).toHaveBeenCalledTimes(2); // Initial load + refresh
  });
});
