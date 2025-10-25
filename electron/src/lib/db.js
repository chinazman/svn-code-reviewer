"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDatabase = getDatabase;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
class DatabaseManager {
    constructor() {
        const dbPath = path_1.default.join(process.cwd(), 'database', 'svn-review.db');
        this.db = new better_sqlite3_1.default(dbPath);
        this.initializeDatabase();
    }
    initializeDatabase() {
        // 读取schema文件并执行
        const fs = require('fs');
        const schemaPath = path_1.default.join(process.cwd(), 'database', 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');
        // 分割SQL语句并执行
        const statements = schema.split(';').filter((stmt) => stmt.trim());
        for (const statement of statements) {
            if (statement.trim()) {
                this.db.exec(statement);
            }
        }
    }
    // 仓库管理
    async addRepository(repo) {
        const stmt = this.db.prepare(`
      INSERT INTO repositories (name, path, svn_executable_path)
      VALUES (?, ?, ?)
    `);
        const result = stmt.run(repo.name, repo.path, repo.svn_executable_path);
        return result.lastInsertRowid;
    }
    async getRepositories() {
        const stmt = this.db.prepare('SELECT * FROM repositories ORDER BY created_at DESC');
        return stmt.all();
    }
    async getRepositoryById(id) {
        const stmt = this.db.prepare('SELECT * FROM repositories WHERE id = ?');
        return stmt.get(id);
    }
    async updateRepository(id, updates) {
        const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const values = fields.map(field => updates[field]);
        const stmt = this.db.prepare(`
      UPDATE repositories 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
        stmt.run(...values, id);
    }
    async deleteRepository(id) {
        const stmt = this.db.prepare('DELETE FROM repositories WHERE id = ?');
        stmt.run(id);
    }
    // 审核记录管理
    async addReviewRecord(record) {
        const stmt = this.db.prepare(`
      INSERT INTO review_records 
      (repository_id, revision, author, commit_message, commit_date, files_changed, lines_added, lines_removed, review_status, ai_review_result)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
        const result = stmt.run(record.repository_id, record.revision, record.author, record.commit_message, record.commit_date, record.files_changed, record.lines_added, record.lines_removed, record.review_status, record.ai_review_result);
        return result.lastInsertRowid;
    }
    async getReviewRecords(repositoryId, status) {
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
        return stmt.all(...params);
    }
    async updateReviewRecord(id, updates) {
        const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const values = fields.map(field => updates[field]);
        const stmt = this.db.prepare(`
      UPDATE review_records 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
        stmt.run(...values, id);
    }
    // AI配置管理
    async addAIConfig(config) {
        const stmt = this.db.prepare(`
      INSERT INTO ai_configs (name, protocol, api_endpoint, api_key, model_name, max_tokens, temperature, timeout, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
        const result = stmt.run(config.name, config.protocol, config.api_endpoint, config.api_key, config.model_name, config.max_tokens, config.temperature, config.timeout, config.is_default);
        return result.lastInsertRowid;
    }
    async getAIConfigs() {
        const stmt = this.db.prepare('SELECT * FROM ai_configs ORDER BY is_default DESC, created_at DESC');
        return stmt.all();
    }
    async getDefaultAIConfig() {
        const stmt = this.db.prepare('SELECT * FROM ai_configs WHERE is_default = 1 LIMIT 1');
        return stmt.get();
    }
    async updateAIConfig(id, updates) {
        const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const values = fields.map(field => updates[field]);
        const stmt = this.db.prepare(`
      UPDATE ai_configs 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
        stmt.run(...values, id);
    }
    // 系统提示词管理
    async addSystemPrompt(prompt) {
        const stmt = this.db.prepare(`
      INSERT INTO system_prompts (name, content, category, is_default)
      VALUES (?, ?, ?, ?)
    `);
        const result = stmt.run(prompt.name, prompt.content, prompt.category, prompt.is_default);
        return result.lastInsertRowid;
    }
    async getSystemPrompts() {
        const stmt = this.db.prepare('SELECT * FROM system_prompts ORDER BY is_default DESC, created_at DESC');
        return stmt.all();
    }
    async getDefaultSystemPrompt() {
        const stmt = this.db.prepare('SELECT * FROM system_prompts WHERE is_default = 1 LIMIT 1');
        return stmt.get();
    }
    async updateSystemPrompt(id, updates) {
        const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const values = fields.map(field => updates[field]);
        const stmt = this.db.prepare(`
      UPDATE system_prompts 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
        stmt.run(...values, id);
    }
    // 审核历史管理
    async addReviewHistory(history) {
        const stmt = this.db.prepare(`
      INSERT INTO review_history (review_record_id, ai_config_id, system_prompt_id, review_result, review_score)
      VALUES (?, ?, ?, ?, ?)
    `);
        const result = stmt.run(history.review_record_id, history.ai_config_id, history.system_prompt_id, history.review_result, history.review_score);
        return result.lastInsertRowid;
    }
    async getReviewHistory(recordId) {
        const stmt = this.db.prepare(`
      SELECT rh.*, ac.name as ai_config_name, sp.name as system_prompt_name
      FROM review_history rh
      LEFT JOIN ai_configs ac ON rh.ai_config_id = ac.id
      LEFT JOIN system_prompts sp ON rh.system_prompt_id = sp.id
      WHERE rh.review_record_id = ?
      ORDER BY rh.review_time DESC
    `);
        return stmt.all(recordId);
    }
    close() {
        this.db.close();
    }
}
// 单例模式
let dbInstance = null;
function getDatabase() {
    if (!dbInstance) {
        dbInstance = new DatabaseManager();
    }
    return dbInstance;
}
exports.default = DatabaseManager;
