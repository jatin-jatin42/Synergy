export type WeeklyReportStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export interface WeeklyReport {
  _id: string;
  managerId: {
    _id: string;
    name: string;
    email: string;
  };
  projectId: {
    _id: string;
    name: string;
    key: string;
  };
  weekStart: string; // ISO Date string
  weekEnd: string;   // ISO Date string
  weekNumber?: number;
  summary: string;
  progressPercentage: number;
  teamPerformance?: string;
  issuesFaced?: string;
  nextWeekPlan?: string;
  status: WeeklyReportStatus;
  adminComment?: string;
  reviewedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  reviewedAt?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWeeklyReportPayload {
  projectId: string;
  weekStart: string;
  weekEnd: string;
  summary: string;
  progressPercentage: number;
  teamPerformance?: string;
  issuesFaced?: string;
  nextWeekPlan?: string;
  status?: WeeklyReportStatus;
}

export interface UpdateWeeklyReportPayload extends Partial<CreateWeeklyReportPayload> {}