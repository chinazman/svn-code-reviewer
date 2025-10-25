import Database from 'better-sqlite3';
import path from 'path';

// 数据库类型定义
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

class DatabaseManager {
  private db: Database.Database;

  constructor() {
    const dbPath = path.join(process.cwd(), 'database', 'svn-review.db');
    this.db = new Database(dbPath);
    this.initializeDatabase();
  }

  private initializeDatabase() {
    // 读取schema文件并执行
    const fs = require('fs');
    const schemaPath = path.join(process.cwd(), 'database', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // 分割SQL语句并执行
    const statements = schema.split(';').filter((stmt: string) => stmt.trim());
    for (const statement of statements) {
      if (statement.trim()) {
        this.db.exec(statement);
      }
    }
  }

  // 仓库管理
  async addRepository(repo: Omit<Repository, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    const stmt = this.db.prepare(`
      INSERT INTO repositories (name, path, svn_executable_path)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(repo.name, repo.path, repo.svn_executable_path);
    return result.lastInsertRowid as number;
  }

  async getRepositories(): Promise<Repository[]> {
    const stmt = this.db.prepare('SELECT * FROM repositories ORDER BY created_at DESC');
    return stmt.all() as Repository[];
  }

  async getRepositoryById(id: number): Promise<Repository | null> {
    const stmt = this.db.prepare('SELECT * FROM repositories WHERE id = ?');
    return stmt.get(id) as Repository | null;
  }

  async updateRepository(id: number, updates: Partial<Repository>): Promise<void> {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => updates[field as keyof Repository]);
    
    const stmt = this.db.prepare(`
      UPDATE repositories 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    stmt.run(...values, id);
  }

  async deleteRepository(id: number): Promise<void> {
    const stmt = this.db.prepare('DELETE FROM repositories WHERE id = ?');
    stmt.run(id);
  }

  // 审核记录管理
  async addReviewRecord(record: Omit<ReviewRecord, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    const stmt = this.db.prepare(`
      INSERT INTO review_records 
      (repository_id, revision, author, commit_message, commit_date, files_changed, lines_added, lines_removed, review_status, ai_review_result)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      record.repository_id,
      record.revision,
      record.author,
      record.commit_message,
      record.commit_date,
      record.files_changed,
      record.lines_added,
      record.lines_removed,
      record.review_status,
      record.ai_review_result
    );
    return result.lastInsertRowid as number;
  }

  async getReviewRecords(repositoryId?: number, status?: string): Promise<ReviewRecord[]> {
    let query = 'SELECT * FROM review_records';
    const conditions = [];
    const params = [];

    if (repositoryId) {
      conditions.push('repository_id = ?');
      params.push(repositoryId);
    }
    if (status) {
      conditions.push('review_status = ?');
      params.push(status);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY commit_date DESC';

    const stmt = this.db.prepare(query);
    return stmt.all(...params) as ReviewRecord[];
  }

  async updateReviewRecord(id: number, updates: Partial<ReviewRecord>): Promise<void> {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => updates[field as keyof ReviewRecord]);
    
    const stmt = this.db.prepare(`
      UPDATE review_records 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    stmt.run(...values, id);
  }

  // AI配置管理
  async addAIConfig(config: Omit<AIConfig, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    const stmt = this.db.prepare(`
      INSERT INTO ai_configs (name, protocol, api_endpoint, api_key, model_name, max_tokens, temperature, timeout, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      config.name,
      config.protocol,
      config.api_endpoint,
      config.api_key,
      config.model_name,
      config.max_tokens,
      config.temperature,
      config.timeout,
      config.is_default
    );
    return result.lastInsertRowid as number;
  }

  async getAIConfigs(): Promise<AIConfig[]> {
    const stmt = this.db.prepare('SELECT * FROM ai_configs ORDER BY is_default DESC, created_at DESC');
    return stmt.all() as AIConfig[];
  }

  async getDefaultAIConfig(): Promise<AIConfig | null> {
    const stmt = this.db.prepare('SELECT * FROM ai_configs WHERE is_default = 1 LIMIT 1');
    return stmt.get() as AIConfig | null;
  }

  async updateAIConfig(id: number, updates: Partial<AIConfig>): Promise<void> {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => updates[field as keyof AIConfig]);
    
    const stmt = this.db.prepare(`
      UPDATE ai_configs 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    stmt.run(...values, id);
  }

  // 系统提示词管理
  async addSystemPrompt(prompt: Omit<SystemPrompt, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    const stmt = this.db.prepare(`
      INSERT INTO system_prompts (name, content, category, is_default)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(prompt.name, prompt.content, prompt.category, prompt.is_default);
    return result.lastInsertRowid as number;
  }

  async getSystemPrompts(): Promise<SystemPrompt[]> {
    const stmt = this.db.prepare('SELECT * FROM system_prompts ORDER BY is_default DESC, created_at DESC');
    return stmt.all() as SystemPrompt[];
  }

  async getDefaultSystemPrompt(): Promise<SystemPrompt | null> {
    const stmt = this.db.prepare('SELECT * FROM system_prompts WHERE is_default = 1 LIMIT 1');
    return stmt.get() as SystemPrompt | null;
  }

  async updateSystemPrompt(id: number, updates: Partial<SystemPrompt>): Promise<void> {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => updates[field as keyof SystemPrompt]);
    
    const stmt = this.db.prepare(`
      UPDATE system_prompts 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    stmt.run(...values, id);
  }

  // 审核历史管理
  async addReviewHistory(history: Omit<ReviewHistory, 'id' | 'review_time'>): Promise<number> {
    const stmt = this.db.prepare(`
      INSERT INTO review_history (review_record_id, ai_config_id, system_prompt_id, review_result, review_score)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      history.review_record_id,
      history.ai_config_id,
      history.system_prompt_id,
      history.review_result,
      history.review_score
    );
    return result.lastInsertRowid as number;
  }

  async getReviewHistory(recordId: number): Promise<ReviewHistory[]> {
    const stmt = this.db.prepare(`
      SELECT rh.*, ac.name as ai_config_name, sp.name as system_prompt_name
      FROM review_history rh
      LEFT JOIN ai_configs ac ON rh.ai_config_id = ac.id
      LEFT JOIN system_prompts sp ON rh.system_prompt_id = sp.id
      WHERE rh.review_record_id = ?
      ORDER BY rh.review_time DESC
    `);
    return stmt.all(recordId) as ReviewHistory[];
  }

  close() {
    this.db.close();
  }
}

// 单例模式
let dbInstance: DatabaseManager | null = null;

export function getDatabase(): DatabaseManager {
  if (!dbInstance) {
    dbInstance = new DatabaseManager();
  }
  return dbInstance;
}

export default DatabaseManager;
