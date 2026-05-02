import type { User as GlobalUser, Team as GlobalTeam, UserStats as GlobalUserStats } from '@/types/user.types';

// Re-export types
export type User = GlobalUser;
export type Team = GlobalTeam;
export type UserStats = GlobalUserStats;

// Stats Types


// Table Props Types
export interface UserTableProps {
  users: User[];
  loading: boolean;
  onEdit: (user: User) => void;
  onPromote: (userId: string) => void;
  onDeactivate: (userId: string) => void;
  onActivate: (userId: string) => void;
  onDelete: (userId: string) => void;
}

export interface TeamTableProps {
  teams: Team[];
  loading: boolean;
  onEdit: (team: Team) => void;
  onDelete: (teamId: string) => void;
}

// Stats Props
export interface TeamStatsProps {
  stats: UserStats;
  isEmployeeViewingOwnAccount: boolean;
}

// Layout Props
export interface TeamLayoutProps {
  children: React.ReactNode;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

// Pagination Props
export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  itemCount: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

// Confirm Dialog Props
export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDangerous?: boolean;
}

// Confirmation Modal State
export interface ConfirmModalState {
  isOpen: boolean;
  action: string | null;
  id: string | null;
}

// Modal Props Types
export interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  onSuccess: (userData: Partial<User>) => void;
}

export interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onSuccess: (userData: Partial<User>) => void;
}

export interface CreateTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  onSuccess: (teamData: Partial<Team>) => void;
}

export interface EditTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: Team | null;
  users: User[];
  onSuccess: (teamData: Partial<Team>) => void;
}
