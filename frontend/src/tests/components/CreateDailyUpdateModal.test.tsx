import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CreateDailyUpdateModal from '../../components/dailyUpdates/CreateDailyUpdateModal';
import { dailyUpdateService } from '@/services/dailyUpdate.service';
import { projectService } from '@/services/project.service';

// Mock services
vi.mock('@/services/dailyUpdate.service', () => ({
  dailyUpdateService: {
    createUpdate: vi.fn(),
  },
}));

vi.mock('@/services/project.service', () => ({
  projectService: {
    getProjects: vi.fn(),
  },
}));

describe('CreateDailyUpdateModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  const mockProjects = [
    { _id: 'p1', name: 'Project Alpha', key: 'PA' },
    { _id: 'p2', name: 'Project Beta', key: 'PB' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (projectService.getProjects as any).mockResolvedValue(mockProjects);
  });

  it('should not render when isOpen is false', () => {
    render(<CreateDailyUpdateModal isOpen={false} onClose={mockOnClose} onSuccess={mockOnSuccess} />);
    expect(screen.queryByText('Log Daily Update')).not.toBeInTheDocument();
  });

  it('should render correctly when isOpen is true', async () => {
    render(<CreateDailyUpdateModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);
    
    expect(screen.getByText('New Daily Update')).toBeInTheDocument();
    
    await waitFor(() => {
      expect(projectService.getProjects).toHaveBeenCalled();
    });
  });

  it('should load projects into select options', async () => {
    render(<CreateDailyUpdateModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    await waitFor(() => {
      expect(screen.getByText('Project Alpha (PA)')).toBeInTheDocument();
      expect(screen.getByText('Project Beta (PB)')).toBeInTheDocument();
    });
  });

  it('should call createUpdate on valid submission', async () => {
    (dailyUpdateService.createUpdate as any).mockResolvedValue({});

    render(<CreateDailyUpdateModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    await waitFor(() => screen.getByText('Project Alpha (PA)'));

    // Fill form
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'p1' } });
    fireEvent.change(screen.getByPlaceholderText('What did you achieve?'), { target: { value: 'Completed task A' } });
    fireEvent.change(screen.getByPlaceholderText('Any issues hindering progress?'), { target: { value: 'None' } });
    fireEvent.change(screen.getByPlaceholderText('Next steps...'), { target: { value: 'Start task B' } });

    fireEvent.click(screen.getByText('Submit Update'));

    await waitFor(() => {
      expect(dailyUpdateService.createUpdate).toHaveBeenCalledWith({
        projectId: 'p1',
        workDone: 'Completed task A',
        blockers: 'None',
        tomorrowPlan: 'Start task B'
      });
      expect(mockOnSuccess).toHaveBeenCalled();
    });
  });
});
