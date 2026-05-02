export type ProjectStatus = 'PLANNING' | 'ONGOING' | 'ON HOLD' | 'COMPLETED' | 'CANCELLED';
export type ProjectPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type CustomFieldType = 'TEXT' | 'NUMBER' | 'DROPDOWN' | 'DATE' | 'CHECKBOX';

export interface CustomFieldDefinition {
  _id: string;
  name: string;
  type: CustomFieldType;
  options?: string[]; // For dropdowns
}

export interface Project {
  _id: string;
  name: string;
  key: string;
  description?: string;
  priority: ProjectPriority;
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  
  assignedManagerId: {
    _id: string;
    name: string;
    email: string;
  };
  
  // NEW: Team Field
  team?: {
    _id: string;
    name: string;
    members?: any[]; // Allow members array
  } | string;

  createdBy: {
    _id: string;
    name: string;
  };
  
  // Definitions for custom fields available in this project
  customFieldDefinitions: CustomFieldDefinition[];

  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectPayload {
  name: string;
  key: string;
  description?: string;
  priority: ProjectPriority;
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  assignedManagerId: string;
  
  // NEW: Team ID
  team?: string;

  customFieldDefinitions?: Omit<CustomFieldDefinition, '_id'>[];
}

export interface UpdateProjectPayload extends Partial<CreateProjectPayload> {}