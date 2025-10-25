// 数据库类型定义，与 src/lib/db.ts 保持一致

export interface Repository {
  id: number;
  name: string;
  path: string;
  svn_executable_path?: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewRecord {
  id: number;
  repository_id: number;
  revision: string;
  author: string;
  commit_message?: string;
  commit_date: string;
  files_changed: number;
  lines_added: number;
  lines_removed: number;
  review_status: 'pending' | 'reviewed' | 'approved' | 'rejected';
  ai_review_result?: string;
  created_at: string;
  updated_at: string;
}

export interface AIConfig {
  id: number;
  name: string;
  protocol: 'openai' | 'custom';
  api_endpoint: string;
  api_key: string;
  model_name: string;
  max_tokens: number;
  temperature: number;
  timeout: number;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface SystemPrompt {
  id: number;
  name: string;
  content: string;
  category: 'general' | 'security' | 'performance' | 'style';
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReviewHistory {
  id: number;
  review_record_id: number;
  ai_config_id: number;
  system_prompt_id: number;
  review_result: string;
  review_score?: number;
  review_time: string;
}
