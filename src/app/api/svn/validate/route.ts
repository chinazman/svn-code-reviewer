import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function POST(request: NextRequest) {
  try {
    const { svnPath } = await request.json();
    
    if (!svnPath) {
      return NextResponse.json({ error: 'SVN路径不能为空' }, { status: 400 });
    }

    // 验证SVN仓库是否有效
    const { stdout, stderr } = await execAsync(`svn info "${svnPath}"`, {
      timeout: 10000,
      encoding: 'utf8'
    });

    if (stderr && !stderr.includes('warning')) {
      return NextResponse.json({ 
        valid: false, 
        error: '无效的SVN仓库路径' 
      });
    }

    // 解析SVN信息
    const info: any = {};
    stdout.split('\n').forEach(line => {
      const [key, ...valueParts] = line.split(':');
      if (key && valueParts.length > 0) {
        const value = valueParts.join(':').trim();
        const cleanKey = key.trim().replace(/\s+/g, '_').toLowerCase();
        info[cleanKey] = value;
      }
    });

    return NextResponse.json({
      valid: true,
      info: {
        url: info.url || '',
        repositoryRoot: info.repository_root || '',
        repositoryUuid: info.repository_uuid || '',
        revision: info.revision || '',
        lastChangedAuthor: info.last_changed_author || '',
        lastChangedDate: info.last_changed_date || '',
        lastChangedRevision: info.last_changed_revision || ''
      }
    });

  } catch (error: any) {
    console.error('SVN validation error:', error);
    return NextResponse.json({ 
      valid: false, 
      error: error.message.includes('ENOENT') 
        ? 'SVN命令未找到，请确保已安装SVN' 
        : '验证SVN仓库时出错' 
    }, { status: 500 });
  }
}
