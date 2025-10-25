'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { AIConfig, SystemPrompt, Repository } from '@/types';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const router = useRouter();
  
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [aiConfigs, setAIConfigs] = useState<AIConfig[]>([]);
  const [systemPrompts, setSystemPrompts] = useState<SystemPrompt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // 表单状态
  const [newAIConfig, setNewAIConfig] = useState({
    name: '',
    protocol: 'openai' as 'openai' | 'custom',
    api_endpoint: 'https://api.openai.com/v1',
    api_key: '',
    model_name: 'gpt-4',
    max_tokens: 4000,
    temperature: 0.7,
    timeout: 30000,
    is_default: false
  });

  const [newSystemPrompt, setNewSystemPrompt] = useState({
    name: '',
    content: '',
    category: 'general' as 'general' | 'security' | 'performance' | 'style',
    is_default: false
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [reposResponse, configsResponse, promptsResponse] = await Promise.all([
        fetch('/api/db/repositories'),
        fetch('/api/db/ai-configs'),
        fetch('/api/db/system-prompts')
      ]);
      
      const repos = await reposResponse.json();
      const configs = await configsResponse.json();
      const prompts = await promptsResponse.json();
      
      setRepositories(repos.repositories || []);
      setAIConfigs(configs.configs || []);
      setSystemPrompts(prompts.prompts || []);
    } catch (err: any) {
      setError(`加载配置失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAIConfig = async () => {
    if (!newAIConfig.name || !newAIConfig.api_key) {
      setError('请填写必填字段');
      return;
    }

    try {
      const response = await fetch('/api/db/ai-configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAIConfig)
      });
      
      if (response.ok) {
        setSuccess('AI配置添加成功');
        setNewAIConfig({
          name: '',
          protocol: 'openai',
          api_endpoint: 'https://api.openai.com/v1',
          api_key: '',
          model_name: 'gpt-4',
          max_tokens: 4000,
          temperature: 0.7,
          timeout: 30000,
          is_default: false
        });
        loadData();
      } else {
        const data = await response.json();
        setError(data.error || '添加AI配置失败');
      }
    } catch (err: any) {
      setError(`添加AI配置失败: ${err.message}`);
    }
  };

  const handleAddSystemPrompt = async () => {
    if (!newSystemPrompt.name || !newSystemPrompt.content) {
      setError('请填写必填字段');
      return;
    }

    try {
      const response = await fetch('/api/db/system-prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSystemPrompt)
      });
      
      if (response.ok) {
        setSuccess('系统提示词添加成功');
        setNewSystemPrompt({
          name: '',
          content: '',
          category: 'general',
          is_default: false
        });
        loadData();
      } else {
        const data = await response.json();
        setError(data.error || '添加系统提示词失败');
      }
    } catch (err: any) {
      setError(`添加系统提示词失败: ${err.message}`);
    }
  };

  const handleDeleteRepository = async (id: number) => {
    if (!confirm('确定要删除这个仓库吗？')) return;

    try {
      const response = await fetch(`/api/db/repositories?id=${id}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        setSuccess('仓库删除成功');
        loadData();
      } else {
        const data = await response.json();
        setError(data.error || '删除仓库失败');
      }
    } catch (err: any) {
      setError(`删除仓库失败: ${err.message}`);
    }
  };

  const testAIConnection = async (config: AIConfig) => {
    try {
      const response = await fetch('/api/ai/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config })
      });
      
      const data = await response.json();
      if (data.success) {
        setSuccess(`AI连接测试成功: ${config.name}`);
      } else {
        setError(`AI连接测试失败: ${config.name}`);
      }
    } catch (err: any) {
      setError(`AI连接测试失败: ${err.message}`);
    }
  };

  const setDefaultAIConfig = async (id: number) => {
    try {
      // 先取消所有默认配置
      for (const config of aiConfigs) {
        if (config.is_default) {
          await fetch('/api/db/ai-configs', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: config.id, updates: { is_default: false } })
          });
        }
      }
      // 设置新的默认配置
      await fetch('/api/db/ai-configs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, updates: { is_default: true } })
      });
      setSuccess('默认AI配置已更新');
      loadData();
    } catch (err: any) {
      setError(`设置默认AI配置失败: ${err.message}`);
    }
  };

  const setDefaultSystemPrompt = async (id: number) => {
    try {
      // 先取消所有默认配置
      for (const prompt of systemPrompts) {
        if (prompt.is_default) {
          await fetch('/api/db/system-prompts', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: prompt.id, updates: { is_default: false } })
          });
        }
      }
      // 设置新的默认配置
      await fetch('/api/db/system-prompts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, updates: { is_default: true } })
      });
      setSuccess('默认系统提示词已更新');
      loadData();
    } catch (err: any) {
      setError(`设置默认系统提示词失败: ${err.message}`);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">系统设置</h1>
        <Button onClick={() => router.push('/')} variant="outline">
          返回首页
        </Button>
      </div>

      {/* 消息提示 */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="text-red-600">{error}</div>
          </CardContent>
        </Card>
      )}

      {success && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="text-green-600">{success}</div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="repositories" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="repositories">SVN仓库</TabsTrigger>
          <TabsTrigger value="ai-configs">AI模型</TabsTrigger>
          <TabsTrigger value="system-prompts">审核规则</TabsTrigger>
        </TabsList>

        {/* SVN仓库配置 */}
        <TabsContent value="repositories" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>SVN仓库管理</CardTitle>
              <CardDescription>管理已添加的SVN仓库</CardDescription>
            </CardHeader>
            <CardContent>
              {repositories.length > 0 ? (
                <div className="space-y-4">
                  {repositories.map((repo) => (
                    <div key={repo.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h3 className="font-medium">{repo.name}</h3>
                        <p className="text-sm text-muted-foreground">{repo.path}</p>
                        <p className="text-xs text-muted-foreground">
                          添加时间: {new Date(repo.created_at).toLocaleString('zh-CN')}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleDeleteRepository(repo.id)}
                        variant="destructive"
                        size="sm"
                      >
                        删除
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  暂无SVN仓库，请在首页添加
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI模型配置 */}
        <TabsContent value="ai-configs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>AI模型配置</CardTitle>
              <CardDescription>配置AI审核模型</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* 添加新配置 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ai-name">配置名称</Label>
                    <Input
                      id="ai-name"
                      value={newAIConfig.name}
                      onChange={(e) => setNewAIConfig({ ...newAIConfig, name: e.target.value })}
                      placeholder="例如: OpenAI GPT-4"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ai-protocol">协议类型</Label>
                    <Select
                      value={newAIConfig.protocol}
                      onValueChange={(value: 'openai' | 'custom') => 
                        setNewAIConfig({ ...newAIConfig, protocol: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="custom">自定义</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="ai-endpoint">API端点</Label>
                    <Input
                      id="ai-endpoint"
                      value={newAIConfig.api_endpoint}
                      onChange={(e) => setNewAIConfig({ ...newAIConfig, api_endpoint: e.target.value })}
                      placeholder="https://api.openai.com/v1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ai-key">API密钥</Label>
                    <Input
                      id="ai-key"
                      type="password"
                      value={newAIConfig.api_key}
                      onChange={(e) => setNewAIConfig({ ...newAIConfig, api_key: e.target.value })}
                      placeholder="sk-..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="ai-model">模型名称</Label>
                    <Input
                      id="ai-model"
                      value={newAIConfig.model_name}
                      onChange={(e) => setNewAIConfig({ ...newAIConfig, model_name: e.target.value })}
                      placeholder="gpt-4"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ai-tokens">最大令牌数</Label>
                    <Input
                      id="ai-tokens"
                      type="number"
                      value={newAIConfig.max_tokens}
                      onChange={(e) => setNewAIConfig({ ...newAIConfig, max_tokens: parseInt(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ai-temp">温度</Label>
                    <Input
                      id="ai-temp"
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={newAIConfig.temperature}
                      onChange={(e) => setNewAIConfig({ ...newAIConfig, temperature: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ai-timeout">超时时间(ms)</Label>
                    <Input
                      id="ai-timeout"
                      type="number"
                      value={newAIConfig.timeout}
                      onChange={(e) => setNewAIConfig({ ...newAIConfig, timeout: parseInt(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button onClick={handleAddAIConfig}>
                    添加AI配置
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 现有配置列表 */}
          <Card>
            <CardHeader>
              <CardTitle>现有AI配置</CardTitle>
            </CardHeader>
            <CardContent>
              {aiConfigs.length > 0 ? (
                <div className="space-y-4">
                  {aiConfigs.map((config) => (
                    <div key={config.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium">{config.name}</h3>
                          {config.is_default && (
                            <Badge variant="default">默认</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {config.protocol} • {config.model_name} • {config.api_endpoint}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => testAIConnection(config)}
                          variant="outline"
                          size="sm"
                        >
                          测试连接
                        </Button>
                        {!config.is_default && (
                          <Button
                            onClick={() => setDefaultAIConfig(config.id)}
                            variant="outline"
                            size="sm"
                          >
                            设为默认
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  暂无AI配置
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 系统提示词配置 */}
        <TabsContent value="system-prompts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>系统提示词配置</CardTitle>
              <CardDescription>配置AI审核的系统提示词</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* 添加新提示词 */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="prompt-name">提示词名称</Label>
                      <Input
                        id="prompt-name"
                        value={newSystemPrompt.name}
                        onChange={(e) => setNewSystemPrompt({ ...newSystemPrompt, name: e.target.value })}
                        placeholder="例如: 通用代码审核"
                      />
                    </div>
                    <div>
                      <Label htmlFor="prompt-category">分类</Label>
                      <Select
                        value={newSystemPrompt.category}
                        onValueChange={(value: 'general' | 'security' | 'performance' | 'style') => 
                          setNewSystemPrompt({ ...newSystemPrompt, category: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="general">通用</SelectItem>
                          <SelectItem value="security">安全性</SelectItem>
                          <SelectItem value="performance">性能</SelectItem>
                          <SelectItem value="style">代码风格</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="prompt-content">提示词内容</Label>
                    <Textarea
                      id="prompt-content"
                      value={newSystemPrompt.content}
                      onChange={(e) => setNewSystemPrompt({ ...newSystemPrompt, content: e.target.value })}
                      placeholder="输入系统提示词..."
                      rows={8}
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button onClick={handleAddSystemPrompt}>
                      添加系统提示词
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 现有提示词列表 */}
          <Card>
            <CardHeader>
              <CardTitle>现有系统提示词</CardTitle>
            </CardHeader>
            <CardContent>
              {systemPrompts.length > 0 ? (
                <div className="space-y-4">
                  {systemPrompts.map((prompt) => (
                    <div key={prompt.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium">{prompt.name}</h3>
                          <Badge variant="outline">{prompt.category}</Badge>
                          {prompt.is_default && (
                            <Badge variant="default">默认</Badge>
                          )}
                        </div>
                        {!prompt.is_default && (
                          <Button
                            onClick={() => setDefaultSystemPrompt(prompt.id)}
                            variant="outline"
                            size="sm"
                          >
                            设为默认
                          </Button>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground bg-gray-50 p-3 rounded">
                        <pre className="whitespace-pre-wrap">{prompt.content}</pre>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  暂无系统提示词
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
