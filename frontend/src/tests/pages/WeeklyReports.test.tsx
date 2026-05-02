import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import WeeklyReports from '../../pages/WeeklyReports';
import { weeklyReportService } from '../../services/weeklyReport.service';
import { getAuthUser } from '../../services/auth.service';
import { BrowserRouter } from 'react-router-dom';

// Mock services
vi.mock('../../services/weeklyReport.service');
vi.mock('../../services/auth.service');

// Mock child components to avoid complex rendering
vi.mock('../../components/common/Sidebar', () => ({
  default: () => <div data-testid="sidebar">Sidebar</div>
}));
vi.mock('../../components/common/Header', () => ({
  default: () => <div data-testid="header">Header</div>
}));
vi.mock('../../components/weeklyReports/CreateWeeklyReportModal', () => ({
  default: ({ isOpen, onClose }: any) => (
    isOpen ? <div data-testid="create-modal"><button onClick={onClose}>Close</button></div> : null
  )
}));
vi.mock('../../components/weeklyReports/ViewWeeklyReportModal', () => ({
  default: ({ isOpen, onClose, report }: any) => (
    isOpen ? <div data-testid="view-modal">{report?.summary}<button onClick={onClose}>Close</button></div> : null
  )
}));

describe('WeeklyReports Page', () => {
  const mockReports = [
    {
      _id: '1',
      projectId: { name: 'Project A' },
      weekStart: '2023-01-01',
      weekEnd: '2023-01-07',
      status: 'DRAFT',
      progressPercentage: 50,
      summary: 'Summary 1',
      nextWeekPlan: 'Plan 1',
      managerId: { name: 'Manager 1' },
      createdAt: '2023-01-01'
    },
    {
      _id: '2',
      projectId: { name: 'Project B' },
      weekStart: '2023-01-08',
      weekEnd: '2023-01-14',
      status: 'SUBMITTED',
      progressPercentage: 100,
      summary: 'Summary 2',
      nextWeekPlan: 'Plan 2',
      managerId: { name: 'Manager 1' },
      createdAt: '2023-01-08'
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (weeklyReportService.getAll as any).mockResolvedValue(mockReports);
  });

  it('renders loading state initially', () => {
    (getAuthUser as any).mockReturnValue({ role: 'MANAGER' });
    render(
      <BrowserRouter>
        <WeeklyReports />
      </BrowserRouter>
    );
    expect(screen.getByText('Loading reports...')).toBeInTheDocument();
  });

  it('renders reports after fetching', async () => {
    (getAuthUser as any).mockReturnValue({ role: 'MANAGER' });
    render(
      <BrowserRouter>
        <WeeklyReports />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Project A')).toBeInTheDocument();
      expect(screen.getByText('Project B')).toBeInTheDocument();
    });
  });

  it('shows "Create Report" button for Managers', async () => {
    (getAuthUser as any).mockReturnValue({ role: 'MANAGER' });
    render(
      <BrowserRouter>
        <WeeklyReports />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Create Report')).toBeInTheDocument();
    });
  });

  it('hides "Create Report" button for Employees', async () => {
    (getAuthUser as any).mockReturnValue({ role: 'EMPLOYEE' });
    render(
      <BrowserRouter>
        <WeeklyReports />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Create Report')).not.toBeInTheDocument();
    });
  });

  it('filters reports correctly', async () => {
    (getAuthUser as any).mockReturnValue({ role: 'MANAGER' });
    render(
      <BrowserRouter>
        <WeeklyReports />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Project A')).toBeInTheDocument();
      expect(screen.getByText('Project B')).toBeInTheDocument();
    });

    // Click "Draft" filter
    fireEvent.click(screen.getByText('Draft'));
    
    expect(screen.getByText('Project A')).toBeInTheDocument();
    expect(screen.queryByText('Project B')).not.toBeInTheDocument();

    // Click "Submitted" filter
    fireEvent.click(screen.getByText('Submitted'));

    expect(screen.queryByText('Project A')).not.toBeInTheDocument();
    expect(screen.getByText('Project B')).toBeInTheDocument();
  });

  it('opens view modal when a report is clicked', async () => {
    (getAuthUser as any).mockReturnValue({ role: 'MANAGER' });
    render(
      <BrowserRouter>
        <WeeklyReports />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Project A')).toBeInTheDocument();
    });

    // Click the report card (finding by text inside it)
    fireEvent.click(screen.getByText('Project A'));

    expect(screen.getByTestId('view-modal')).toBeInTheDocument();
    const modal = screen.getByTestId('view-modal');
    expect(modal).toHaveTextContent('Summary 1');
  });

  it('opens create modal when "Create Report" is clicked', async () => {
    (getAuthUser as any).mockReturnValue({ role: 'MANAGER' });
    render(
      <BrowserRouter>
        <WeeklyReports />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Create Report')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Create Report'));

    expect(screen.getByTestId('create-modal')).toBeInTheDocument();
  });
});
