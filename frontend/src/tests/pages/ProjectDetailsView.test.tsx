import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProjectDetails from '../../pages/ProjectDetails';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { teamService } from '@/services/team.service';
import { dailyUpdateService } from '@/services/dailyUpdate.service';
import { userService } from '@/services/user.service';
import { BrowserRouter } from 'react-router-dom';

// Mock services
vi.mock('@/services/project.service', () => ({
  projectService: {
    getProjectById: vi.fn(),
    getProjects: vi.fn(),
  },
}));
vi.mock('@/services/task.service', () => ({
  taskService: {
    getTasks: vi.fn(),
    updateTask: vi.fn(),
  },
}));
vi.mock('@/services/team.service', () => ({
  teamService: {
    getAll: vi.fn(),
  },
}));
vi.mock('@/services/dailyUpdate.service', () => ({
  dailyUpdateService: {
    getUpdates: vi.fn(),
  },
}));
vi.mock('@/services/user.service', () => ({
  userService: {
    getAll: vi.fn(),
  },
}));
vi.mock('@/services/auth.service', () => ({
  getAuthUser: () => ({ id: 'u1', role: 'MANAGER' }),
}));

// Mock router hooks
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: 'p1' }),
    useNavigate: () => mockNavigate,
  };
});

// Mock child components to avoid clutter but keep EditTaskModal real-ish or mock it if needed
// Actually we want to test the integration with EditTaskModal, so we won't mock it fully, 
// but EditTaskModal imports services which we mocked.
// However, EditTaskModal is a default export, so if we don't mock it, it will be used.
// Let's use the real EditTaskModal but we need to ensure all its dependencies are mocked.
// We mocked projectService, userService, taskService.

vi.mock('@/components/common/Sidebar', () => ({ default: () => <div data-testid="sidebar">Sidebar</div> }));
vi.mock('@/components/common/Header', () => ({ default: () => <div data-testid="header">Header</div> }));

describe('ProjectDetails View Mode', () => {
  const mockProject = {
    _id: 'p1',
    name: 'Project Alpha',
    key: 'PA',
    status: 'ONGOING',
    description: 'Test Description',
    startDate: '2023-01-01',
    endDate: '2023-12-31',
    assignedManagerId: { name: 'Manager Mike' }
  };

  const mockTasks = [
    { 
      _id: 't1', 
      title: 'Task 1', 
      taskKey: 'PA-1', 
      status: 'TODO', 
      priority: 'HIGH', 
      assigneeId: { _id: 'u2', name: 'Alice' },
      projectId: { _id: 'p1', name: 'Project Alpha' },
      labels: ['bug']
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (projectService.getProjectById as any).mockResolvedValue(mockProject);
    (taskService.getTasks as any).mockResolvedValue(mockTasks);
    (teamService.getAll as any).mockResolvedValue([]);
    (dailyUpdateService.getUpdates as any).mockResolvedValue({ data: [], pagination: {} });
    (projectService.getProjects as any).mockResolvedValue([mockProject]);
    (userService.getAll as any).mockResolvedValue([{ _id: 'u2', name: 'Alice', role: 'EMPLOYEE' }]);
  });

  it('should open modal in read-only mode when View button is clicked', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => screen.getByText('Task 1'));

    // Find View button (visibility icon)
    const viewButtons = screen.getAllByTitle('View');
    expect(viewButtons.length).toBeGreaterThan(0);
    
    fireEvent.click(viewButtons[0]);

    // Check modal title
    await waitFor(() => {
      expect(screen.getByText('Task Details')).toBeInTheDocument();
    });

    // Check inputs are disabled
    const titleInput = screen.getByDisplayValue('Task 1');
    expect(titleInput).toBeDisabled();

    // Check Save button is not present
    expect(screen.queryByText('Save Changes')).not.toBeInTheDocument();
    
    // Check Close button is present
    expect(screen.getByText('Close')).toBeInTheDocument();
  });

  it('should open modal in edit mode when Edit button is clicked', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => screen.getByText('Task 1'));

    // Find Edit button
    const editButtons = screen.getAllByTitle('Edit');
    fireEvent.click(editButtons[0]);

    // Check modal title
    await waitFor(() => {
      expect(screen.getByText('Edit Task')).toBeInTheDocument();
    });

    // Check inputs are enabled (for Manager)
    const titleInput = screen.getByDisplayValue('Task 1');
    expect(titleInput).not.toBeDisabled();

    // Check Save button is present
    expect(screen.getByText('Save Changes')).toBeInTheDocument();
  });

  it('should open Create Task modal for subtask when Add Subtask button is clicked', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => screen.getByText('Task 1'));

    // Find Add Subtask button
    const addSubtaskButtons = screen.getAllByTitle('Add Subtask');
    expect(addSubtaskButtons.length).toBeGreaterThan(0);
    
    fireEvent.click(addSubtaskButtons[0]);

    // Check modal title contains "New Subtask for" and the parent task key
    await waitFor(() => {
      expect(screen.getByText(/New Subtask for PA-1/i)).toBeInTheDocument();
    });
  });
});
