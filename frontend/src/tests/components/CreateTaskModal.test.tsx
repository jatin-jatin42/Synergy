import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CreateTaskModal from '../../components/tasks/CreateTaskModal';
import { taskService } from '@/services/task.service';
import { projectService } from '@/services/project.service';
import { userService } from '@/services/user.service';
import * as authService from '@/services/auth.service';

// Mock services
vi.mock('@/services/task.service', () => ({
  taskService: {
    createTask: vi.fn(),
  },
}));

vi.mock('@/services/project.service', () => ({
  projectService: {
    getProjects: vi.fn(),
  },
}));

vi.mock('@/services/user.service', () => ({
  userService: {
    getAll: vi.fn(),
  },
}));

vi.mock('@/services/auth.service', () => ({
  getAuthUser: vi.fn(),
}));

describe('CreateTaskModal', () => {
  const mockOnClose = vi.fn();
  const mockOnTaskCreated = vi.fn();

  const mockProjects = [
    { _id: 'p1', name: 'Project Alpha', key: 'PA' },
    { _id: 'p2', name: 'Project Beta', key: 'PB' },
  ];

  const mockUsers = [
    { _id: 'u1', name: 'Alice', role: 'MANAGER' },
    { _id: 'u2', name: 'Bob', role: 'EMPLOYEE', managerId: 'u1' },
  ];

  const mockAdminUser = { id: 'admin1', role: 'ADMIN', name: 'Admin User' };

  beforeEach(() => {
    vi.clearAllMocks();
    (authService.getAuthUser as any).mockReturnValue(mockAdminUser);
    (projectService.getProjects as any).mockResolvedValue(mockProjects);
    (userService.getAll as any).mockResolvedValue(mockUsers);
  });

  it('should not render when isOpen is false', () => {
    render(
      <CreateTaskModal
        isOpen={false}
        onClose={mockOnClose}
        onTaskCreated={mockOnTaskCreated}
      />
    );
    expect(screen.queryByText('Create New Task')).not.toBeInTheDocument();
  });

  it('should render correctly when isOpen is true', async () => {
    render(
      <CreateTaskModal
        isOpen={true}
        onClose={mockOnClose}
        onTaskCreated={mockOnTaskCreated}
      />
    );

    expect(screen.getByText('Create New Task')).toBeInTheDocument();
    expect(screen.getByText('Task Title')).toBeInTheDocument();
    
    // Wait for data to load
    await waitFor(() => {
      expect(projectService.getProjects).toHaveBeenCalled();
      expect(userService.getAll).toHaveBeenCalled();
    });
  });

  it('should load projects and users into select options', async () => {
    render(
      <CreateTaskModal
        isOpen={true}
        onClose={mockOnClose}
        onTaskCreated={mockOnTaskCreated}
      />
    );

    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.getByText('Select Project')).toBeInTheDocument();
    });

    // Check if options are present (by finding them in the document after user interaction or just existence)
    // Since they are in a select, we can try to find the option elements directly if the select is open, 
    // but standard HTML select options are always in the DOM.
    expect(screen.getByText('Project Alpha (PA)')).toBeInTheDocument();
    expect(screen.getByText('Alice (MANAGER)')).toBeInTheDocument();
  });

  it('should show validation error if submitting empty form', async () => {
    render(
      <CreateTaskModal
        isOpen={true}
        onClose={mockOnClose}
        onTaskCreated={mockOnTaskCreated}
      />
    );

    // Wait for data load to prevent act warning
    await waitFor(() => screen.getByText('Select Project'));

    const createButton = screen.getByRole('button', { name: /Create Task/i });
    fireEvent.click(createButton);

    // HTML5 validation usually prevents submission, but if we want to test custom validation or just that it doesn't call service
    expect(taskService.createTask).not.toHaveBeenCalled();
  });

  it('should call createTask on valid submission', async () => {
    (taskService.createTask as any).mockResolvedValue({ _id: 't1', title: 'New Task' });

    render(
      <CreateTaskModal
        isOpen={true}
        onClose={mockOnClose}
        onTaskCreated={mockOnTaskCreated}
      />
    );

    // Wait for data
    await waitFor(() => screen.getByText('Project Alpha (PA)'));

    // Fill form
    fireEvent.change(screen.getByPlaceholderText('e.g. Fix login bug'), {
      target: { value: 'Test Task' },
    });

    // Select Project
    // Note: finding select by name or label is robust
    // The label is "Project *"
    // We can use getAllByRole('combobox') but let's try direct selector or label
    // The component uses native <select>, so we can find by display value if we want, or by label
    // Let's use container queries or simple getByRole if possible.
    // Given the structure, let's try changing the select values directly.
    
    // Project Select
    const projectSelect = screen.getByRole('combobox', { name: /Project/i }); // Matches "Project *"
    fireEvent.change(projectSelect, { target: { value: 'p1' } });

    // Assignee Select
    const assigneeSelect = screen.getByRole('combobox', { name: /Assignee/i });
    fireEvent.change(assigneeSelect, { target: { value: 'u1' } });

    // Submit
    const createButton = screen.getByRole('button', { name: /Create Task/i });
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(taskService.createTask).toHaveBeenCalledWith(expect.objectContaining({
        title: 'Test Task',
        projectId: 'p1',
        assigneeId: 'u1',
        priority: 'HIGH', // default
        status: 'TODO', // default
      }));
      expect(mockOnTaskCreated).toHaveBeenCalled();
      expect(mockOnClose).toHaveBeenCalled();
    });
  });
});
