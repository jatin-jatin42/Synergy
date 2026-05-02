// src/types/resource.types.ts

// --- Common Types ---

export interface UserSummary {
  _id: string;
  name: string;
  email: string;
  role?: string;
}

// --- Learning Resource Types ---

export type LearningCategory = 'Tutorial' | 'Article' | 'Video' | 'Course' | 'Documentation';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LearningResource {
  _id: string;
  title: string;
  description?: string;
  category: LearningCategory;
  url: string;
  tags: string[];
  difficulty: DifficultyLevel;
  createdBy: UserSummary | string;
  updatedBy?: UserSummary | string;
  isActive: boolean;
  views: number;
  likes: number;
  likedBy: string[];
  createdAt: string;
  updatedAt: string;
  
  // Computed
  isLiked?: boolean;
  hasViewed?: boolean;
}

export interface LearningResourceFilters {
  category?: string;
  difficulty?: string;
  search?: string;
  sort?: string; // ADDED
  page?: number;
  limit?: number;
}

export interface CreateLearningResourcePayload {
  title: string;
  description?: string;
  category: LearningCategory;
  url: string;
  tags?: string[];
  difficulty?: DifficultyLevel;
}

// --- Tool & Tech Resource Types ---

export type ToolCategory = 'DevOps' | 'Frontend' | 'Backend' | 'Database' | 'Design' | 'Testing';
export type ToolPricing = 'Free' | 'Freemium' | 'Paid' | 'Open Source';

export interface ToolResource {
  _id: string;
  toolName: string;
  description?: string;
  category: ToolCategory;
  officialUrl: string;
  documentationUrl?: string;
  logoUrl?: string;
  tags: string[];
  techStack?: string[];
  pricing: ToolPricing;
  features?: string[];
  useCases?: string[];
  createdBy: UserSummary | string;
  updatedBy?: UserSummary | string;
  isActive: boolean;
  rating?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ToolResourceFilters {
  category?: string;
  pricing?: string;
  search?: string;
  sort?: string; // ADDED
  page?: number;
  limit?: number;
}

export interface CreateToolResourcePayload {
  toolName: string;
  description?: string;
  category: ToolCategory;
  officialUrl: string;
  documentationUrl?: string;
  tags?: string[];
  techStack?: string[];
  pricing?: ToolPricing;
  features?: string[];
  useCases?: string[];
}