export type UserRole = 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';

export interface User {
  projectId: string;
  id?: string;
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  managerId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Team {
  id?: string;
  _id: string;
  name: string;
  managerId: string | User;
  managerName?: string;
  projectId?: string;
  projectName?: string;
  members: (string | User)[];
  employeeCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserStats {
  totalUsers: number;
  activeProjects: number;
  numberOfTeams: number;
}

export interface UserFilters {
  role?: UserRole;
  active?: boolean;
}