export type DailyUpdateStatus = 'DRAFT' | 'PENDING' | 'REVIEWED' | 'FLAGGED' | 'REJECTED';

export interface DailyUpdate {
  _id: string;
  employeeId: {
    _id: string;
    name: string;
    email: string;
  };
  managerId: string;
  projectId: {
    _id: string;
    name: string;
    key: string;
  };
  date: string;
  hours: number;
  workDone: string;
  blockers?: string;
  tomorrowPlan?: string;
  status: DailyUpdateStatus;
  managerComment?: string;
  submittedAt?: string;
  reviewedBy?: { _id: string; name: string };
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDailyUpdatePayload {
  projectId: string;
  hours: number;
  workDone: string;
  blockers?: string;
  tomorrowPlan?: string;
  date?: string;
}

export interface UpdateDailyUpdatePayload {
  projectId?: string;
  hours?: number;
  workDone?: string;
  blockers?: string;
  tomorrowPlan?: string;
  status?: DailyUpdateStatus;
}

export interface ReviewDailyUpdatePayload {
  status: DailyUpdateStatus;
  managerComment?: string;
}