import { AIAdapter, AIConfig } from './base';
import { ReviewContext, ReviewResult } from '@/types';

/**
 * OpenAI协议适配器
 * 支持OpenAI API和兼容OpenAI协议的其他服务
 */
export class OpenAIAdapter extends AIAdapter {
  private apiUrl: string;

  constructor(config: AIConfig) {
    super(config);
    this.apiUrl = config.api_endpoint.endsWith('/') 
      ? `${config.api_endpoint}chat/completions`
      : `${config.api_endpoint}/chat/completions`;
  }

  async review(context: ReviewContext): Promise<ReviewResult> {
    const prompt = this.formatContext(context);
    
    const messages = [
      {
        role: 'system',
        content: context.systemPrompt
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    const requestBody = {
      model: this.config.model_name,
      messages,
      max_tokens: this.config.max_tokens,
      temperature: this.config.temperature,
      stream: false
    };

    try {
      const response = await this.makeRequest(requestBody);
      
      if (!response.choices || response.choices.length === 0) {
        throw new Error('No response from AI model');
      }

      const content = response.choices[0].message?.content || '';
      return this.parseReviewResult(content);
    } catch (error: any) {
      throw new Error(`AI review failed: ${error.message}`);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const testMessages = [
        {
          role: 'system',
          content: 'You are a helpful assistant.'
        },
        {
          role: 'user',
          content: 'Hello, please respond with "OK" to confirm the connection.'
        }
      ];

      const requestBody = {
        model: this.config.model_name,
        messages: testMessages,
        max_tokens: 10,
        temperature: 0
      };

      const response = await this.makeRequest(requestBody);
      return response.choices && response.choices.length > 0;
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
   * 格式化审核上下文为OpenAI格式
   */
  protected formatContext(context: ReviewContext): string {
    let prompt = `请审核以下SVN提交记录，并按照以下格式返回结果：

{
  "score": 85,
  "summary": "整体代码质量良好，但存在一些需要改进的地方",
  "issues": [
    {
      "type": "warning",
      "category": "security",
      "message": "发现潜在的安全问题",
      "file": "src/auth.js",
      "line": 42,
      "suggestion": "建议使用更安全的密码哈希方法"
    }
  ],
  "suggestions": [
    "建议添加更多的单元测试",
    "考虑重构重复代码"
  ],
  "details": "详细的审核分析..."
}

提交记录详情：\n\n`;
    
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

      // 如果有diff信息，添加部分内容
      if (revision.files.some(f => f.diff)) {
        prompt += `### 代码变更详情:\n`;
        for (const file of revision.files.slice(0, 3)) { // 只显示前3个文件的diff
          if (file.diff) {
            prompt += `\n**文件**: ${file.path}\n`;
            prompt += `\`\`\`diff\n${file.diff.substring(0, 1000)}...\n\`\`\`\n`;
          }
        }
        if (revision.files.length > 3) {
          prompt += `\n... 还有 ${revision.files.length - 3} 个文件有变更\n`;
        }
      }
    }

    if (context.userPrompt) {
      prompt += `\n**用户特殊要求**: ${context.userPrompt}\n\n`;
    }

    prompt += `\n请仔细分析以上提交记录，从代码质量、安全性、性能、规范性等方面进行评估，并按照上述JSON格式返回结果。`;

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
