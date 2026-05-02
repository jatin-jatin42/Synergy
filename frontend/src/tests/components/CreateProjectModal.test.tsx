import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CreateProjectModal from '../../components/projects/CreateProjectModal';
import { projectService } from '@/services/project.service';
import { userService } from '@/services/user.service';

// Mock services
vi.mock('@/services/project.service', () => ({
  projectService: {
    createProject: vi.fn(),
  },
}));

vi.mock('@/services/user.service', () => ({
  userService: {
    getAll: vi.fn(),
  },
}));

describe('CreateProjectModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  const mockManagers = [
    { _id: 'm1', name: 'Manager Mike', role: 'MANAGER', active: true },
    { _id: 'm2', name: 'Manager Mary', role: 'MANAGER', active: true },
    { _id: 'u1', name: 'User Bob', role: 'EMPLOYEE', active: true }, // Should be filtered out
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (userService.getAll as any).mockResolvedValue(mockManagers);
  });

  it('should not render when isOpen is false', () => {
    render(<CreateProjectModal isOpen={false} onClose={mockOnClose} onSuccess={mockOnSuccess} />);
    expect(screen.queryByText('Create New Project')).not.toBeInTheDocument();
  });

  it('should render correctly when isOpen is true', async () => {
    render(<CreateProjectModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);
    
    expect(screen.getByText('Create New Project')).toBeInTheDocument();
    expect(screen.getByLabelText(/Project Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Key/i)).toBeInTheDocument();
    
    // Wait for managers to load
    await waitFor(() => {
      expect(userService.getAll).toHaveBeenCalled();
    });
  });

  it('should load managers into select options', async () => {
    render(<CreateProjectModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    await waitFor(() => {
      expect(screen.getByText('Manager Mike')).toBeInTheDocument();
      expect(screen.getByText('Manager Mary')).toBeInTheDocument();
    });

    expect(screen.queryByText('User Bob')).not.toBeInTheDocument();
  });

  it('should call createProject on valid submission', async () => {
    (projectService.createProject as any).mockResolvedValue({});

    render(<CreateProjectModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    // Wait for managers
    await waitFor(() => screen.getByText('Manager Mike'));

    // Fill form
    fireEvent.change(screen.getByPlaceholderText('Marketing Website'), { target: { value: 'New Project' } });
    fireEvent.change(screen.getByPlaceholderText('WEB'), { target: { value: 'NP' } });
    fireEvent.change(screen.getByRole('combobox', { name: /Assigned Manager/i }), { target: { value: 'm1' } });
    
    // Submit
    const createButton = screen.getByRole('button', { name: /Create Project/i });
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(projectService.createProject).toHaveBeenCalledWith(expect.objectContaining({
        name: 'New Project',
        key: 'NP',
        assignedManagerId: 'm1',
      }));
      expect(mockOnSuccess).toHaveBeenCalled();
    });
  });

  it('should show error message on failure', async () => {
    const errorMsg = 'Project key already exists';
    (projectService.createProject as any).mockRejectedValue({
      response: { data: { msg: errorMsg } }
    });

    render(<CreateProjectModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    // Wait for managers
    await waitFor(() => screen.getByText('Manager Mike'));

    // Fill form
    fireEvent.change(screen.getByPlaceholderText('Marketing Website'), { target: { value: 'New Project' } });
    fireEvent.change(screen.getByPlaceholderText('WEB'), { target: { value: 'NP' } });
    fireEvent.change(screen.getByRole('combobox', { name: /Assigned Manager/i }), { target: { value: 'm1' } });
    
    // Submit
    fireEvent.click(screen.getByRole('button', { name: /Create Project/i }));

    await waitFor(() => {
      expect(screen.getByText(errorMsg)).toBeInTheDocument();
    });
  });
});
