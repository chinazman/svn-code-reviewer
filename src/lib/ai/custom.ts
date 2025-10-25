import { AIAdapter, AIConfig } from './base';
import { ReviewContext, ReviewResult } from '@/types';

/**
 * 自定义协议适配器
 * 用于支持其他AI服务或本地模型
 */
export class CustomAdapter extends AIAdapter {
  private apiUrl: string;

  constructor(config: AIConfig) {
    super(config);
    this.apiUrl = config.api_endpoint;
  }

  async review(context: ReviewContext): Promise<ReviewResult> {
    const prompt = this.formatContext(context);
    
    const requestBody = {
      model: this.config.model_name,
      prompt: prompt,
      system_prompt: context.systemPrompt,
      max_tokens: this.config.max_tokens,
      temperature: this.config.temperature
    };

    try {
      const response = await this.makeRequest(requestBody);
      
      if (!response.content && !response.text && !response.response) {
        throw new Error('No response from AI model');
      }

      const content = response.content || response.text || response.response || '';
      return this.parseReviewResult(content);
    } catch (error: any) {
      throw new Error(`AI review failed: ${error.message}`);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const requestBody = {
        model: this.config.model_name,
        prompt: 'Hello, please respond with "OK" to confirm the connection.',
        system_prompt: 'You are a helpful assistant.',
        max_tokens: 10,
        temperature: 0
      };

      const response = await this.makeRequest(requestBody);
      return !!(response.content || response.text || response.response);
    } catch (error) {
      return false;
    }
  }

  private async makeRequest(requestBody: any): Promise<any> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.api_key}`
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API request failed: ${response.status} ${response.statusText}. ${errorData.error?.message || ''}`);
      }

      return await response.json();
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      
      throw error;
    }
  }

  /**
   * 格式化审核上下文为自定义格式
   */
  protected formatContext(context: ReviewContext): string {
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
          prompt += `- ${file.path} (${this.getActionDescription(file.action)})`;
          if (file.linesAdded || file.linesRemoved) {
            prompt += ` [+${file.linesAdded || 0}, -${file.linesRemoved || 0}]`;
          }
          prompt += `\n`;
        }
        prompt += `\n`;
      }

      // 添加部分diff信息
      if (revision.files.some(f => f.diff)) {
        prompt += `### 代码变更详情:\n`;
        for (const file of revision.files.slice(0, 2)) { // 只显示前2个文件的diff
          if (file.diff) {
            prompt += `\n**文件**: ${file.path}\n`;
            prompt += `\`\`\`diff\n${file.diff.substring(0, 500)}...\n\`\`\`\n`;
          }
        }
        if (revision.files.length > 2) {
          prompt += `\n... 还有 ${revision.files.length - 2} 个文件有变更\n`;
        }
      }
    }

    if (context.userPrompt) {
      prompt += `\n**用户特殊要求**: ${context.userPrompt}\n\n`;
    }

    prompt += `\n请从以下几个方面进行评估：
1. 代码质量：代码是否清晰、可读、符合最佳实践
2. 安全性：是否存在安全漏洞或潜在风险
3. 性能：是否可能影响系统性能
4. 规范性：是否符合团队编码规范
5. 完整性：提交信息是否完整，变更是否合理

请为每个问题提供具体的改进建议，并给出0-100的评分。`;

    return prompt;
  }

  private getActionDescription(action: string): string {
    const actionMap: { [key: string]: string } = {
      'A': '新增',
      'M': '修改',
      'D': '删除',
      'R': '替换'
    };
    return actionMap[action] || action;
  }
}
