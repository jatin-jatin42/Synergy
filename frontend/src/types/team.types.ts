export interface Team {
  _id: string;
  name: string;
  description?: string;
  managerId: string;
  members: string[];
  projectId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
