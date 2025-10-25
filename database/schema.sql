-- SVN代码审核系统数据库Schema

-- SVN仓库配置表
CREATE TABLE IF NOT EXISTS repositories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    path TEXT NOT NULL UNIQUE,
    svn_executable_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 审核记录表
CREATE TABLE IF NOT EXISTS review_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    repository_id INTEGER NOT NULL,
    revision TEXT NOT NULL,
    author TEXT NOT NULL,
    commit_message TEXT,
    commit_date DATETIME NOT NULL,
    files_changed INTEGER DEFAULT 0,
    lines_added INTEGER DEFAULT 0,
    lines_removed INTEGER DEFAULT 0,
    review_status TEXT DEFAULT 'pending', -- pending, reviewed, approved, rejected
    ai_review_result TEXT, -- JSON格式存储AI审核结果
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (repository_id) REFERENCES repositories(id),
    UNIQUE(repository_id, revision)
);

-- AI模型配置表
CREATE TABLE IF NOT EXISTS ai_configs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    protocol TEXT NOT NULL, -- openai, custom
    api_endpoint TEXT NOT NULL,
    api_key TEXT NOT NULL,
    model_name TEXT NOT NULL,
    max_tokens INTEGER DEFAULT 4000,
    temperature REAL DEFAULT 0.7,
    timeout INTEGER DEFAULT 30000,
    is_default BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 系统提示词配置表
CREATE TABLE IF NOT EXISTS system_prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT DEFAULT 'general', -- general, security, performance, style
    is_default BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 审核历史表
CREATE TABLE IF NOT EXISTS review_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    review_record_id INTEGER NOT NULL,
    ai_config_id INTEGER NOT NULL,
    system_prompt_id INTEGER NOT NULL,
    review_result TEXT NOT NULL, -- JSON格式存储详细审核结果
    review_score INTEGER, -- 0-100评分
    review_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (review_record_id) REFERENCES review_records(id),
    FOREIGN KEY (ai_config_id) REFERENCES ai_configs(id),
    FOREIGN KEY (system_prompt_id) REFERENCES system_prompts(id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_review_records_repository ON review_records(repository_id);
CREATE INDEX IF NOT EXISTS idx_review_records_author ON review_records(author);
CREATE INDEX IF NOT EXISTS idx_review_records_date ON review_records(commit_date);
CREATE INDEX IF NOT EXISTS idx_review_records_status ON review_records(review_status);
CREATE INDEX IF NOT EXISTS idx_review_history_record ON review_history(review_record_id);

-- 插入默认数据
INSERT OR IGNORE INTO ai_configs (name, protocol, api_endpoint, api_key, model_name, is_default) 
VALUES ('OpenAI GPT-4', 'openai', 'https://api.openai.com/v1', '', 'gpt-4', 1);

INSERT OR IGNORE INTO system_prompts (name, content, category, is_default) 
VALUES ('通用代码审核', '你是一个专业的代码审核专家。请仔细分析以下SVN提交记录，从以下几个方面进行评估：

1. 代码质量：代码是否清晰、可读、符合最佳实践
2. 安全性：是否存在安全漏洞或潜在风险
3. 性能：是否可能影响系统性能
4. 规范性：是否符合团队编码规范
5. 完整性：提交信息是否完整，变更是否合理

请为每个问题提供具体的改进建议，并给出0-100的评分。', 'general', 1);
