'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { SearchFilters, SVNLogEntry } from '@/types';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const [repositories, setRepositories] = useState<any[]>([]);
  const [currentSvnPath, setCurrentSvnPath] = useState<string>('');
  const [logEntries, setLogEntries] = useState<SVNLogEntry[]>([]);
  const [selectedRevisions, setSelectedRevisions] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>({
    keyword: '',
    author: '',
    dateFrom: '',
    dateTo: '',
    status: 'all'
  });

  const router = useRouter();

  useEffect(() => {
    loadRepositories();
  }, []);

  const loadRepositories = async () => {
    try {
      const response = await fetch('/api/db/repositories');
      const data = await response.json();
      if (data.repositories) {
        setRepositories(data.repositories);
      }
    } catch (err: any) {
      setError(`加载仓库列表失败: ${err.message}`);
    }
  };

  const validateSvnPath = async (svnPath: string) => {
    try {
      const response = await fetch('/api/svn/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ svnPath })
      });
      
      const data = await response.json();
      return data;
    } catch (err: any) {
      return { valid: false, error: err.message };
    }
  };

  const addRepository = async () => {
    if (!currentSvnPath.trim()) {
      setError('请输入SVN路径');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 验证SVN路径
      const validation = await validateSvnPath(currentSvnPath);
      if (!validation.valid) {
        setError(validation.error || '无效的SVN仓库路径');
        return;
      }

      // 添加到数据库
      const response = await fetch('/api/db/repositories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: validation.info.url.split('/').pop() || 'Unknown Repository',
          path: currentSvnPath,
          svn_executable_path: 'svn'
        })
      });

      if (response.ok) {
        setCurrentSvnPath('');
        await loadRepositories();
        setError(null);
      } else {
        const data = await response.json();
        setError(data.error || '添加仓库失败');
      }
    } catch (err: any) {
      setError(`添加仓库失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadLogEntries = async () => {
    if (!currentSvnPath) {
      setError('请先添加SVN仓库');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const options = {
        limit: 100,
        author: filters.author || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        keyword: filters.keyword || undefined
      };

      const response = await fetch('/api/svn/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ svnPath: currentSvnPath, options })
      });

      const data = await response.json();
      if (data.entries) {
        setLogEntries(data.entries);
      } else {
        setError(data.error || '加载提交记录失败');
      }
    } catch (err: any) {
      setError(`加载提交记录失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRevisionSelect = (revision: string, checked: boolean) => {
    const newSelected = new Set(selectedRevisions);
    if (checked) {
      newSelected.add(revision);
    } else {
      newSelected.delete(revision);
    }
    setSelectedRevisions(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedRevisions(new Set(logEntries.map(entry => entry.revision)));
    } else {
      setSelectedRevisions(new Set());
    }
  };

  const startReview = () => {
    if (selectedRevisions.size === 0) {
      setError('请选择要审核的提交记录');
      return;
    }

    if (!currentSvnPath) {
      setError('请先添加SVN仓库');
      return;
    }

    // 跳转到审核页面，传递选中的revision
    const revisionList = Array.from(selectedRevisions);
    router.push(`/review?revisions=${revisionList.join(',')}&svnPath=${encodeURIComponent(currentSvnPath)}`);
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('zh-CN');
    } catch {
      return dateString;
    }
  };

  const getActionBadgeVariant = (files: string[]) => {
    if (files.length > 10) return 'destructive';
    if (files.length > 5) return 'secondary';
    return 'default';
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">SVN代码审核系统</h1>
        <Button onClick={() => router.push('/settings')} variant="outline">
          设置
        </Button>
        </div>

      {/* SVN仓库配置 */}
      <Card>
        <CardHeader>
          <CardTitle>SVN仓库配置</CardTitle>
          <CardDescription>输入SVN仓库路径开始审核</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <Input
              placeholder="输入SVN仓库路径，例如: /path/to/svn/repo 或 https://svn.example.com/repo"
              value={currentSvnPath}
              onChange={(e) => setCurrentSvnPath(e.target.value)}
              className="flex-1"
            />
            <Button onClick={addRepository} disabled={loading}>
              {loading ? '添加中...' : '添加仓库'}
            </Button>
          </div>
          {currentSvnPath && (
            <div className="mt-2 text-sm text-muted-foreground">
              当前仓库: {currentSvnPath}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 已保存的仓库列表 */}
      {repositories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>已保存的仓库</CardTitle>
            <CardDescription>选择已保存的仓库或添加新仓库</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {repositories.map((repo) => (
                <div
                  key={repo.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    currentSvnPath === repo.path
                      ? 'border-blue-500 bg-blue-50'
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setCurrentSvnPath(repo.path)}
                >
                  <h3 className="font-medium">{repo.name}</h3>
                  <p className="text-sm text-muted-foreground truncate">{repo.path}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 搜索过滤器 */}
      {currentSvnPath && (
        <Card>
          <CardHeader>
            <CardTitle>搜索过滤器</CardTitle>
            <CardDescription>设置搜索条件来筛选提交记录</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium">关键字</label>
                <Input
                  placeholder="搜索提交信息..."
                  value={filters.keyword}
                  onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">作者</label>
                <Input
                  placeholder="提交用户名..."
                  value={filters.author}
                  onChange={(e) => setFilters({ ...filters, author: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">开始日期</label>
                <Input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">结束日期</label>
                <Input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-4">
              <Button onClick={loadLogEntries} disabled={loading}>
                {loading ? '搜索中...' : '搜索提交记录'}
              </Button>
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

      {/* 提交记录列表 */}
      {logEntries.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>提交记录列表</CardTitle>
                <CardDescription>
                  找到 {logEntries.length} 条记录，已选择 {selectedRevisions.size} 条
                </CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={selectedRevisions.size === logEntries.length && logEntries.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm">全选</span>
                <Button 
                  onClick={startReview} 
                  disabled={selectedRevisions.size === 0}
                  className="ml-4"
                >
                  开始AI审核 ({selectedRevisions.size})
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">选择</TableHead>
                  <TableHead>版本</TableHead>
                  <TableHead>作者</TableHead>
                  <TableHead>提交时间</TableHead>
                  <TableHead>提交信息</TableHead>
                  <TableHead>文件数量</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logEntries.map((entry) => (
                  <TableRow key={entry.revision}>
                    <TableCell>
                      <Checkbox
                        checked={selectedRevisions.has(entry.revision)}
                        onCheckedChange={(checked) => 
                          handleRevisionSelect(entry.revision, checked as boolean)
                        }
                      />
                    </TableCell>
                    <TableCell className="font-mono">{entry.revision}</TableCell>
                    <TableCell>{entry.author}</TableCell>
                    <TableCell>{formatDate(entry.date)}</TableCell>
                    <TableCell className="max-w-md truncate" title={entry.message}>
                      {entry.message}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getActionBadgeVariant(entry.files)}>
                        {entry.files.length} 个文件
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* 空状态 */}
      {currentSvnPath && logEntries.length === 0 && !loading && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              没有找到符合条件的提交记录
        </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}