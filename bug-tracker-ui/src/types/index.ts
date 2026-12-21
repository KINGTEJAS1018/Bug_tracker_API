export type UserRole = 'admin' | 'developer' | 'reporter';

export type BugStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

export type BugPriority = 'low' | 'medium' | 'high' | 'critical';

export interface ApiSuccessResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiErrorResponse {
  success?: boolean;
  message?: string;
}

export interface User {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface AuthPayload {
  token: string;
  user: User;
}

export interface Project {
  _id: string;
  name: string;
  description: string;
  createdBy?: User;
  members: User[];
  openBugsCount?: number;
  totalBugsCount?: number;
  createdAt?: string;
}

export interface Tag {
  _id: string;
  name: string;
  color?: string;
}

export interface Bug {
  _id: string;
  title: string;
  description: string;
  status: BugStatus;
  priority: BugPriority;
  project: string;
  reportedBy?: User;
  assignedTo?: User | null;
  tags?: Tag[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface BugsListResult {
  bugs: Bug[];
  pagination: Pagination;
}

export interface Comment {
  _id: string;
  content: string;
  bug: string;
  author?: User;
  createdAt?: string;
}

export interface Profile {
  _id: string;
  user: User;
  bio: string;
  avatar: string;
  github: string;
  updatedAt?: string;
}

export interface BugFilters {
  status: BugStatus | '';
  priority: BugPriority | '';
  assignee: string;
}

export interface FeedbackMessage {
  type: 'success' | 'error';
  text: string;
}
