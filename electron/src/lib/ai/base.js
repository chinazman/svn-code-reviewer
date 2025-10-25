"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIAdapterFactory = exports.AIAdapter = void 0;
/**
 * AI适配器基类
 * 定义所有AI模型适配器必须实现的接口
 */
class AIAdapter {
    constructor(config) {
        this.config = config;
    }
    /**
     * 获取模型名称
     */
    getModelName() {
        return this.config.model_name;
    }
    /**
     * 获取配置信息
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * 更新配置
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
    /**
     * 格式化审核上下文为提示词
     */
    formatContext(context) {
        let prompt = `请审核以下SVN提交记录：\n\n`;
        for (const revision of context.revisions) {
            prompt += `## 提交记录 ${revision.revision}\n`;
            prompt += `**作者**: ${revision.author}\n`;
            prompt += `**时间**: ${revision.date}\n`;
            prompt += `**提交信息**: ${revision.message}\n`;
            prompt += `**文件变更**: ${revision.files.length} 个文件\n`;
            prompt += `**代码行数**: +${revision.linesAdded} -${revision.linesRemoved}\n\n`;
            if (revision.files.length > 0) {
                prompt += `### 变更文件列表:\n`;
                for (const file of revision.files) {
                    prompt += `- ${file.path} (${file.action})`;
                    if (file.linesAdded || file.linesRemoved) {
                        prompt += ` [+${file.linesAdded || 0}, -${file.linesRemoved || 0}]`;
                    }
                    prompt += `\n`;
                }
                prompt += `\n`;
            }
        }
        if (context.userPrompt) {
            prompt += `\n**用户特殊要求**: ${context.userPrompt}\n\n`;
        }
        return prompt;
    }
    /**
     * 解析AI响应为结构化结果
     */
    parseReviewResult(response) {
        try {
            // 尝试解析JSON格式的响应
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                return {
                    score: parsed.score || 0,
                    summary: parsed.summary || '',
                    issues: parsed.issues || [],
                    suggestions: parsed.suggestions || [],
                    details: parsed.details || response
                };
            }
        }
        catch (error) {
            // JSON解析失败，使用文本解析
        }
        // 文本格式解析
        const scoreMatch = response.match(/评分[：:]\s*(\d+)/i) || response.match(/Score[：:]\s*(\d+)/i);
        const score = scoreMatch ? parseInt(scoreMatch[1]) : 0;
        const summaryMatch = response.match(/总结[：:]\s*([^\n]+)/i) || response.match(/Summary[：:]\s*([^\n]+)/i);
        const summary = summaryMatch ? summaryMatch[1] : '';
        const issues = [];
        const issueMatches = response.match(/问题[：:]\s*([\s\S]*?)(?=建议|$)/i) || response.match(/Issues[：:]\s*([\s\S]*?)(?=Suggestions|$)/i);
        if (issueMatches) {
            const issueText = issueMatches[1];
            const issueLines = issueText.split('\n').filter(line => line.trim());
            for (const line of issueLines) {
                if (line.trim()) {
                    issues.push({
                        type: 'warning',
                        category: 'other',
                        message: line.trim()
                    });
                }
            }
        }
        const suggestions = [];
        const suggestionMatches = response.match(/建议[：:]\s*([\s\S]*?)$/i) || response.match(/Suggestions[：:]\s*([\s\S]*?)$/i);
        if (suggestionMatches) {
            const suggestionText = suggestionMatches[1];
            const suggestionLines = suggestionText.split('\n').filter(line => line.trim());
            suggestions.push(...suggestionLines);
        }
        return {
            score: Math.max(0, Math.min(100, score)),
            summary: summary || '审核完成',
            issues,
            suggestions,
            details: response
        };
    }
}
exports.AIAdapter = AIAdapter;
// AI适配器工厂
class AIAdapterFactory {
    static create(config) {
        switch (config.protocol) {
            case 'openai':
                // 延迟导入避免循环引用
                const { OpenAIAdapter } = require('./openai');
                return new OpenAIAdapter(config);
            case 'custom':
                // 延迟导入避免循环引用
                const { CustomAdapter } = require('./custom');
                return new CustomAdapter(config);
            default:
                throw new Error(`Unsupported AI protocol: ${config.protocol}`);
        }
    }
}
exports.AIAdapterFactory = AIAdapterFactory;
// 导入具体实现 - 延迟导入避免循环引用
