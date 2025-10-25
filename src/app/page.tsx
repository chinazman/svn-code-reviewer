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
  const [selectedRepository, setSelectedRepository] = useState<string | null>(null);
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
      const repos = await window.dbAPI.getRepositories();
      setRepositories(repos);
    } catch (err: any) {
      setError(`加载仓库列表失败: ${err.message}`);
    }
  };

  const selectRepository = async () => {
    try {
      const path = await window.electronAPI.selectDirectory();
      if (path) {
        // 检查是否为有效的SVN仓库
        const isValid = await window.svnAPI.isValidRepository(path);
        if (!isValid) {
          setError('选择的目录不是有效的SVN仓库');
          return;
        }

        // 获取仓库信息
        const info = await window.svnAPI.getRepositoryInfo(path);
        
        // 添加到数据库
        const repoId = await window.dbAPI.addRepository({
          name: info.url.split('/').pop() || 'Unknown Repository',
          path: path,
          svn_executable_path: 'svn'
        });

        // 重新加载仓库列表
        await loadRepositories();
        setSelectedRepository(path);
      }
    } catch (err: any) {
      setError(`选择仓库失败: ${err.message}`);
    }
  };

  const loadLogEntries = async () => {
    if (!selectedRepository) return;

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

      const entries = await window.svnAPI.getLogEntries(selectedRepository, options);
      setLogEntries(entries);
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

    // 跳转到审核页面，传递选中的revision
    const revisionList = Array.from(selectedRevisions);
    router.push(`/review?revisions=${revisionList.join(',')}&repository=${selectedRepository}`);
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

      {/* 仓库选择 */}
      <Card>
        <CardHeader>
          <CardTitle>选择SVN仓库</CardTitle>
          <CardDescription>选择一个本地SVN仓库目录开始审核</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <Button onClick={selectRepository}>
              选择仓库目录
            </Button>
            {selectedRepository && (
              <div className="text-sm text-muted-foreground">
                当前仓库: {selectedRepository}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 搜索过滤器 */}
      {selectedRepository && (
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
      {selectedRepository && logEntries.length === 0 && !loading && (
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