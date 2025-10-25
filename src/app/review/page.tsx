'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SVNRevision, ReviewResult, ReviewIssue } from '@/types';

export default function ReviewPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [revisions, setRevisions] = useState<SVNRevision[]>([]);
  const [reviewResults, setReviewResults] = useState<Map<string, ReviewResult>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentReviewing, setCurrentReviewing] = useState<string | null>(null);

  const revisionList = useMemo(() => 
    searchParams.get('revisions')?.split(',') || [], 
    [searchParams]
  );
  const svnPath = useMemo(() => 
    searchParams.get('svnPath') || '', 
    [searchParams]
  );

  const loadRevisionDetails = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const details: SVNRevision[] = [];
      for (const revision of revisionList) {
        const response = await fetch('/api/svn/diff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ svnPath, revision })
        });
        
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || '获取提交详情失败');
        }
        
        const detail = await response.json();
        details.push(detail);
      }
      setRevisions(details);
    } catch (err: any) {
      setError(`加载提交详情失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [revisionList, svnPath]);

  useEffect(() => {
    if (revisionList.length === 0) {
      router.push('/');
      return;
    }
    loadRevisionDetails();
  }, [revisionList, svnPath, loadRevisionDetails, router]);

  const startAIReview = async () => {
    if (revisions.length === 0) return;

    setLoading(true);
    setError(null);
    setProgress(0);
    setReviewResults(new Map());

    try {
      // 获取默认AI配置和系统提示词
      const [aiConfigResponse, systemPromptResponse] = await Promise.all([
        fetch('/api/db/ai-configs'),
        fetch('/api/db/system-prompts')
      ]);

      const aiConfigs = await aiConfigResponse.json();
      const systemPrompts = await systemPromptResponse.json();

      const aiConfig = aiConfigs.configs?.find((config: any) => config.is_default) || aiConfigs.configs?.[0];
      const systemPrompt = systemPrompts.prompts?.find((prompt: any) => prompt.is_default) || systemPrompts.prompts?.[0];

      if (!aiConfig) {
        throw new Error('请先配置AI模型');
      }

      if (!systemPrompt) {
        throw new Error('请先配置系统提示词');
      }

      // 逐个审核每个revision
      for (let i = 0; i < revisions.length; i++) {
        const revision = revisions[i];
        setCurrentReviewing(revision.revision);
        
        try {
          const context = {
            revisions: [revision],
            systemPrompt: systemPrompt.content,
            userPrompt: undefined
          };

          const response = await fetch('/api/ai/review', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ context, config: aiConfig })
          });

          if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || 'AI审核失败');
          }

          const data = await response.json();
          setReviewResults(prev => new Map(prev.set(revision.revision, data.result)));
        } catch (err: any) {
          console.error(`审核 ${revision.revision} 失败:`, err);
          // 继续审核其他revision
        }

        setProgress(((i + 1) / revisions.length) * 100);
      }

      setCurrentReviewing(null);
    } catch (err: any) {
      setError(`AI审核失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 80) return 'default';
    if (score >= 60) return 'secondary';
    return 'destructive';
  };

  const getIssueTypeColor = (type: string) => {
    switch (type) {
      case 'error': return 'text-red-600';
      case 'warning': return 'text-yellow-600';
      case 'info': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  const getIssueTypeBadgeVariant = (type: string) => {
    switch (type) {
      case 'error': return 'destructive';
      case 'warning': return 'secondary';
      case 'info': return 'default';
      default: return 'outline';
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('zh-CN');
    } catch {
      return dateString;
    }
  };

  const exportReport = () => {
    const report = {
      svnPath: svnPath,
      reviewTime: new Date().toISOString(),
      revisions: revisions.map(rev => ({
        revision: rev.revision,
        author: rev.author,
        date: rev.date,
        message: rev.message,
        filesChanged: rev.files.length,
        linesAdded: rev.linesAdded,
        linesRemoved: rev.linesRemoved,
        reviewResult: reviewResults.get(rev.revision)
      }))
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `svn-review-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading && revisions.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">加载中...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">AI代码审核</h1>
          <p className="text-muted-foreground">
            审核 {revisions.length} 个提交记录
          </p>
          <p className="text-sm text-muted-foreground">
            SVN路径: {svnPath}
          </p>
        </div>
        <div className="flex space-x-2">
          <Button onClick={() => router.push('/')} variant="outline">
            返回
          </Button>
          {reviewResults.size > 0 && (
            <Button onClick={exportReport}>
              导出报告
            </Button>
          )}
        </div>
      </div>

      {/* 审核进度 */}
      {loading && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>审核进度</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} />
              {currentReviewing && (
                <div className="text-sm text-muted-foreground">
                  正在审核版本 {currentReviewing}...
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 错误提示 */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="text-red-600">{error}</div>
          </CardContent>
        </Card>
      )}

      {/* 开始审核按钮 */}
      {!loading && reviewResults.size === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <p>准备开始AI审核，将分析以下提交记录：</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {revisions.map(rev => (
                  <Badge key={rev.revision} variant="outline">
                    {rev.revision}
                  </Badge>
                ))}
              </div>
              <Button onClick={startAIReview} size="lg">
                开始AI审核
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 审核结果 */}
      {reviewResults.size > 0 && (
        <div className="space-y-6">
          {revisions.map((revision) => {
            const result = reviewResults.get(revision.revision);
            if (!result) return null;

            return (
              <Card key={revision.revision}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center space-x-2">
                        <span>版本 {revision.revision}</span>
                        <Badge variant={getScoreBadgeVariant(result.score)}>
                          {result.score} 分
                        </Badge>
                      </CardTitle>
                      <CardDescription>
                        {revision.author} • {formatDate(revision.date)}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <div className={`text-2xl font-bold ${getScoreColor(result.score)}`}>
                        {result.score}
                      </div>
                      <div className="text-sm text-muted-foreground">评分</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="summary" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="summary">概览</TabsTrigger>
                      <TabsTrigger value="issues">问题</TabsTrigger>
                      <TabsTrigger value="suggestions">建议</TabsTrigger>
                      <TabsTrigger value="details">详情</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="summary" className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">审核总结</h4>
                        <p className="text-sm text-muted-foreground">{result.summary}</p>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold">{revision.files.length}</div>
                          <div className="text-sm text-muted-foreground">文件变更</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">+{revision.linesAdded}</div>
                          <div className="text-sm text-muted-foreground">新增行</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-600">-{revision.linesRemoved}</div>
                          <div className="text-sm text-muted-foreground">删除行</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold">{result.issues.length}</div>
                          <div className="text-sm text-muted-foreground">发现问题</div>
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="issues" className="space-y-4">
                      {result.issues.length > 0 ? (
                        <div className="space-y-3">
                          {result.issues.map((issue, index) => (
                            <div key={index} className="border rounded-lg p-4">
                              <div className="flex items-start space-x-2">
                                <Badge variant={getIssueTypeBadgeVariant(issue.type)}>
                                  {issue.type}
                                </Badge>
                                <div className="flex-1">
                                  <p className="font-medium">{issue.message}</p>
                                  {issue.file && (
                                    <p className="text-sm text-muted-foreground">
                                      文件: {issue.file}
                                      {issue.line && ` (第 ${issue.line} 行)`}
                                    </p>
                                  )}
                                  {issue.suggestion && (
                                    <p className="text-sm text-blue-600 mt-1">
                                      建议: {issue.suggestion}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-muted-foreground py-8">
                          未发现问题
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="suggestions" className="space-y-4">
                      {result.suggestions.length > 0 ? (
                        <div className="space-y-2">
                          {result.suggestions.map((suggestion, index) => (
                            <div key={index} className="flex items-start space-x-2">
                              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                              <p className="text-sm">{suggestion}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-muted-foreground py-8">
                          暂无建议
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="details" className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">提交信息</h4>
                        <p className="text-sm bg-gray-50 p-3 rounded">{revision.message}</p>
                      </div>
                      <div>
                        <h4 className="font-medium mb-2">变更文件</h4>
                        <div className="space-y-1">
                          {revision.files.map((file, index) => (
                            <div key={index} className="flex items-center space-x-2 text-sm">
                              <Badge variant="outline" className="text-xs">
                                {file.action}
                              </Badge>
                              <span className="font-mono">{file.path}</span>
                              {(file.linesAdded || file.linesRemoved) && (
                                <span className="text-muted-foreground">
                                  (+{file.linesAdded || 0}, -{file.linesRemoved || 0})
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium mb-2">AI详细分析</h4>
                        <pre className="text-sm bg-gray-50 p-3 rounded whitespace-pre-wrap">
                          {result.details}
                        </pre>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}