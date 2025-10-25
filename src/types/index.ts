// SVN相关类型定义
export interface SVNRevision {
  revision: string;
  author: string;
  date: string;
  message: string;
  files: SVNFileChange[];
  linesAdded: number;
  linesRemoved: number;
}

export interface SVNFileChange {
  path: string;
  action: 'A' | 'M' | 'D' | 'R'; // Added, Modified, Deleted, Replaced
  linesAdded?: number;
  linesRemoved?: number;
  diff?: string;
}

export interface SVNLogEntry {
  revision: string;
  author: string;
  date: string;
  message: string;
  files: string[];
}

// AI审核相关类型
export interface ReviewContext {
  revisions: SVNRevision[];
  systemPrompt: string;
  userPrompt?: string;
}

export interface ReviewResult {
  score: number; // 0-100
  summary: string;
  issues: ReviewIssue[];
  suggestions: string[];
  details: string;
}

export interface ReviewIssue {
  type: 'error' | 'warning' | 'info';
  category: 'security' | 'performance' | 'style' | 'quality' | 'other';
  message: string;
  file?: string;
  line?: number;
  suggestion?: string;
}

// 应用状态类型
export interface AppState {
  currentRepository: string | null;
  selectedRevisions: string[];
  searchFilters: SearchFilters;
  reviewResults: Map<string, ReviewResult>;
}

export interface SearchFilters {
  keyword: string;
  author: string;
  dateFrom: string;
  dateTo: string;
  status: 'all' | 'pending' | 'reviewed' | 'approved' | 'rejected';
}

// 配置类型
export interface SVNConfig {
  executablePath: string;
  repositories: RepositoryConfig[];
}

export interface RepositoryConfig {
  id: string;
  name: string;
  path: string;
  lastSync: string;
}

export interface AIConfig {
  id: string;
  name: string;
  protocol: 'openai' | 'custom';
  apiEndpoint: string;
  apiKey: string;
  modelName: string;
  maxTokens: number;
  temperature: number;
  timeout: number;
  isDefault: boolean;
}

export interface SystemPromptConfig {
  id: string;
  name: string;
  content: string;
  category: 'general' | 'security' | 'performance' | 'style';
  isDefault: boolean;
}

// Electron IPC类型
export interface ElectronAPI {
  selectDirectory: () => Promise<string | null>;
  executeSVNCommand: (command: string, cwd: string) => Promise<{ success: boolean; output: string; error?: string }>;
  getAppVersion: () => Promise<string>;
  openExternal: (url: string) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

// 表单类型
export interface RepositoryFormData {
  name: string;
  path: string;
  svnExecutablePath: string;
}

export interface AIConfigFormData {
  name: string;
  protocol: 'openai' | 'custom';
  apiEndpoint: string;
  apiKey: string;
  modelName: string;
  maxTokens: number;
  temperature: number;
  timeout: number;
  isDefault: boolean;
}

export interface SystemPromptFormData {
  name: string;
  content: string;
  category: 'general' | 'security' | 'performance' | 'style';
  isDefault: boolean;
}

// 导出所有数据库类型
export * from './db';
