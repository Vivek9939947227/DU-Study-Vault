export type ResourceCategory =
  | 'PYQ'
  | 'Notes'
  | 'Syllabus'
  | 'Important Questions';

export type CategoryFilter = 'All' | ResourceCategory;

export interface StudyResource {
  id: string;
  title: string;
  program: string;
  year: string;
  semester: string;
  category: string;
  file_url: string;
  added_on: string;
}

export interface NewResourceItem {
  title: string;
  program: string;
  year: string;
  semester: string;
  category: ResourceCategory;
  file_url: string;
  added_on: string;
}

export interface FilterState {
  search: string;
  program: string;
  year: string;
  semester: string;
  category: CategoryFilter;
}

export interface VaultStats {
  totalResources: number;
  totalPrograms: number;
  totalYears: number;
}

export interface FilterOptions {
  programs: string[];
  years: string[];
  semesters: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface ValidationErrors {
  title?: string;
  program?: string;
  year?: string;
  semester?: string;
  category?: string;
  file_url?: string;
  botToken?: string;
  channelUsername?: string;
  file?: string;
}
