export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type TaskRelationType = 'BLOCKING' | 'WAITING_ON';

export interface TaskSpecificField {
  _id?: string;
  key: string;
  value: string;
}

// User subset for assignees/reporters
export interface TaskUser {
  _id: string;
  name: string;
  email?: string;
  role?: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  managerId?: string | null;
  avatar?: string;
}

export interface TaskProject {
  _id: string;
  name: string;
  key: string;
}

// --- SUB-FEATURES ---

export interface ChecklistItem {
  _id?: string;
  text: string;
  isCompleted: boolean;
}

export interface TaskChecklist {
  _id?: string;
  title: string;
  items: ChecklistItem[];
}

export interface TaskDependency {
  dependentTaskId: string;
  relationType: TaskRelationType;
}

export interface TaskCustomFieldValue {
  fieldDefinitionId: string;
  value: any;
}

// --- MAIN TASK INTERFACE ---

export interface Task {
  _id: string;
  projectId: TaskProject; 
  parentTaskId?: string | null;
  taskKey: string;
  title: string;
  
  description?: any; // TipTap JSON or Template String
  
  priority: TaskPriority;
  status: TaskStatus;
  
  assigneeIds: TaskUser[]; 
  reporterId: TaskUser; 
  
  startDate?: string;
  dueDate?: string;
  
  labels: string[];
  attachments: string[];
  estimatedHours?: number;
  actualHours?: number;

  dependencies: TaskDependency[];
  checklists: TaskChecklist[];
  customFieldValues: TaskCustomFieldValue[];
  taskSpecificFields: TaskSpecificField[];

  createdAt: string;
  updatedAt: string;
  
  subtasks?: Task[]; 
}

// --- API PAYLOADS ---

export interface CreateTaskPayload {
  projectId: string;
  parentTaskId?: string;
  title: string;
  description?: any;
  priority: TaskPriority;
  status?: TaskStatus;
  
  assigneeIds: string[];
  
  startDate?: string;
  dueDate?: string;
  estimatedHours?: number;
  labels?: string[];
  attachments?: string[];

  dependencies?: TaskDependency[];
  checklists?: TaskChecklist[];
  customFieldValues?: TaskCustomFieldValue[];
  taskSpecificFields?: TaskSpecificField[];
}

export interface UpdateTaskPayload {
  title?: string;
  description?: any;
  priority?: TaskPriority;
  status?: TaskStatus;
  
  assigneeIds?: string[];
  
  startDate?: string;
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  labels?: string[];
  attachments?: string[];

  dependencies?: TaskDependency[];
  checklists?: TaskChecklist[];
  customFieldValues?: TaskCustomFieldValue[];
  taskSpecificFields?: TaskSpecificField[];
  
  projectId?: string; 
}