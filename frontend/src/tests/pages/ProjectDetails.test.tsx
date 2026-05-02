import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProjectDetails from '../../pages/ProjectDetails';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { teamService } from '@/services/team.service';
import { dailyUpdateService } from '@/services/dailyUpdate.service';
import { BrowserRouter } from 'react-router-dom';

// Mock services
vi.mock('@/services/project.service', () => ({
  projectService: {
    getProjectById: vi.fn(),
  },
}));
vi.mock('@/services/task.service', () => ({
  taskService: {
    getTasks: vi.fn(),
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

// Mock child components to avoid clutter
vi.mock('@/components/common/Sidebar', () => ({ default: () => <div data-testid="sidebar">Sidebar</div> }));
vi.mock('@/components/common/Header', () => ({ default: () => <div data-testid="header">Header</div> }));

describe('ProjectDetails Page', () => {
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
    { _id: 't1', title: 'Task 1', taskKey: 'PA-1', status: 'TODO', priority: 'HIGH', assigneeId: { name: 'Alice' } },
    { _id: 't2', title: 'Task 2', taskKey: 'PA-2', status: 'DONE', priority: 'MEDIUM', assigneeId: { name: 'Bob' } }
  ];

  const mockTeams = [
    { _id: 'tm1', name: 'Team A', projectId: 'p1', managerName: 'Manager Mike', employeeCount: 5 }
  ];

  const mockUpdates = [
    { _id: 'u1', workDone: 'Update 1', date: '2023-10-01', employeeId: { name: 'Alice' } }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (projectService.getProjectById as any).mockResolvedValue(mockProject);
    (taskService.getTasks as any).mockResolvedValue(mockTasks);
    (teamService.getAll as any).mockResolvedValue(mockTeams);
    (dailyUpdateService.getUpdates as any).mockResolvedValue({ data: mockUpdates, pagination: {} });
  });

  it('should render loading state initially', () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );
    expect(screen.getByText('Loading project details...')).toBeInTheDocument();
  });

  it('should render project details after loading', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Project Alpha')).toBeInTheDocument();
      expect(screen.getByText('PA')).toBeInTheDocument();
      expect(screen.getByText('Test Description')).toBeInTheDocument();
      expect(screen.getByText('Manager Mike')).toBeInTheDocument();
    });
  });

  it('should render tasks tab by default', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => screen.getByText('Task 1'));
    expect(screen.getByText('Task 2')).toBeInTheDocument();
    expect(screen.getByText('Tasks (2)')).toHaveClass('text-blue-600');
  });

  it('should switch to Daily Updates tab', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => screen.getByText('Project Alpha'));

    const updatesTab = screen.getByText(/Daily Updates/);
    fireEvent.click(updatesTab);

    await waitFor(() => {
      expect(screen.getByText('Update 1')).toBeInTheDocument();
      expect(screen.getByText('Alice')).toBeInTheDocument();
    });
  });

  it('should switch to Teams tab', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => screen.getByText('Project Alpha'));

    const teamsTab = screen.getByText(/Teams/);
    fireEvent.click(teamsTab);

    await waitFor(() => {
      expect(screen.getByText('Team A')).toBeInTheDocument();
      expect(screen.getByText('Members (5)')).toBeInTheDocument();
    });
  });

  it('should navigate back when back button is clicked', async () => {
    render(
      <BrowserRouter>
        <ProjectDetails />
      </BrowserRouter>
    );

    await waitFor(() => screen.getByText('Back to Projects'));
    
    fireEvent.click(screen.getByText('Back to Projects'));
    expect(mockNavigate).toHaveBeenCalledWith('/projects');
  });
});
