import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Projects from '../../pages/Projects';
import { projectService } from '@/services/project.service';
import * as authService from '@/services/auth.service';

// Mock services
vi.mock('@/services/project.service', () => ({
  projectService: {
    getProjects: vi.fn(),
    deleteProject: vi.fn(),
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

vi.mock('@/components/projects/CreateProjectModal', () => ({
  default: ({ isOpen, onClose, onSuccess }: any) => (
    isOpen ? (
      <div data-testid="create-project-modal">
        <button onClick={onClose}>Close</button>
        <button onClick={onSuccess}>Create</button>
      </div>
    ) : null
  ),
}));

vi.mock('@/components/projects/EditProjectModal', () => ({
  default: ({ isOpen }: any) => (
    isOpen ? <div data-testid="edit-project-modal">Edit Project Modal</div> : null
  ),
}));

vi.mock('@/components/common/ConfirmDialogbox', () => ({
  default: ({ isOpen, onConfirm }: any) => (
    isOpen ? (
      <div data-testid="confirm-dialog">
        <button onClick={onConfirm}>Confirm Delete</button>
      </div>
    ) : null
  ),
}));

describe('Projects Page', () => {
  const mockProjects = [
    {
      _id: '1',
      name: 'Project Alpha',
      key: 'PA',
      status: 'ONGOING',
      priority: 'HIGH',
      description: 'Test Description',
      assignedManagerId: { _id: 'm1', name: 'Manager Mike' },
    },
    {
      _id: '2',
      name: 'Project Beta',
      key: 'PB',
      status: 'PLANNING',
      priority: 'LOW',
      description: 'Another Description',
      assignedManagerId: { _id: 'm2', name: 'Manager Mary' },
    },
  ];

  const mockAdminUser = { id: 'admin1', role: 'ADMIN', name: 'Admin' };
  const mockManagerUser = { id: 'm1', role: 'MANAGER', name: 'Manager Mike' };


  beforeEach(() => {
    vi.clearAllMocks();
    (projectService.getProjects as any).mockResolvedValue(mockProjects);
    (authService.getAuthUser as any).mockReturnValue(mockAdminUser);
  });

  it('should render projects list', async () => {
    render(<BrowserRouter><Projects /></BrowserRouter>);

    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Loading projects...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Project Alpha')).toBeInTheDocument();
      expect(screen.getByText('Project Beta')).toBeInTheDocument();
    });

    expect(screen.getByText('Manager Mike')).toBeInTheDocument();
    expect(screen.getByText('Manager Mary')).toBeInTheDocument();
  });

  it('should show "New Project" button for ADMIN', async () => {
    (authService.getAuthUser as any).mockReturnValue(mockAdminUser);
    render(<BrowserRouter><Projects /></BrowserRouter>);
    
    await waitFor(() => screen.getByText('Projects'));
    expect(screen.getByText('New Project')).toBeInTheDocument();
  });

  it('should NOT show "New Project" button for MANAGER or EMPLOYEE', async () => {
    (authService.getAuthUser as any).mockReturnValue(mockManagerUser);
    render(<BrowserRouter><Projects /></BrowserRouter>);
    
    await waitFor(() => screen.getByText('Projects'));
    expect(screen.queryByText('New Project')).not.toBeInTheDocument();
  });

  it('should open create project modal when button clicked', async () => {
    render(<BrowserRouter><Projects /></BrowserRouter>);
    
    await waitFor(() => screen.getByText('New Project'));
    fireEvent.click(screen.getByText('New Project'));

    expect(screen.getByTestId('create-project-modal')).toBeInTheDocument();
  });

  it('should show edit/delete buttons for ADMIN', async () => {
    (authService.getAuthUser as any).mockReturnValue(mockAdminUser);
    render(<BrowserRouter><Projects /></BrowserRouter>);
    
    await waitFor(() => screen.getByText('Project Alpha'));
    
    const editButtons = screen.getAllByTitle('Edit');
    const deleteButtons = screen.getAllByTitle('Delete');
    
    expect(editButtons.length).toBeGreaterThan(0);
    expect(deleteButtons.length).toBeGreaterThan(0);
  });

  it('should show edit button for assigned MANAGER but NO delete button', async () => {
    (authService.getAuthUser as any).mockReturnValue(mockManagerUser); // m1
    render(<BrowserRouter><Projects /></BrowserRouter>);
    
    await waitFor(() => screen.getByText('Project Alpha')); // Assigned to m1
    
    // Should see edit for Project Alpha (index 0 if rendered in order, but let's just check existence)
    // Note: Project Beta is assigned to m2, so m1 shouldn't see edit for it.
    // However, finding specific buttons in a list without test-ids on rows is tricky.
    // We'll just check that AT LEAST ONE edit button exists (for the assigned project).
    
    const editButtons = screen.getAllByTitle('Edit');
    expect(editButtons.length).toBe(1); // Only for Project Alpha
    
    expect(screen.queryByTitle('Delete')).not.toBeInTheDocument();
  });

  it('should delete project when confirmed', async () => {
    render(<BrowserRouter><Projects /></BrowserRouter>);
    
    await waitFor(() => screen.getByText('Project Alpha'));
    
    const deleteButtons = screen.getAllByTitle('Delete');
    fireEvent.click(deleteButtons[0]);

    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();
    
    fireEvent.click(screen.getByText('Confirm Delete'));

    await waitFor(() => {
      expect(projectService.deleteProject).toHaveBeenCalledWith('1');
      expect(projectService.getProjects).toHaveBeenCalledTimes(2); // Initial + Refresh
    });
  });
});
