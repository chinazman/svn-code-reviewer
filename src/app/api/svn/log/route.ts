import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function POST(request: NextRequest) {
  try {
    const { svnPath, options = {} } = await request.json();
    
    if (!svnPath) {
      return NextResponse.json({ error: 'SVN路径不能为空' }, { status: 400 });
    }

    const { limit = 100, author, fromDate, toDate, keyword } = options;
    
    let command = `svn log --xml -l ${limit}`;
    
    if (author) {
      command += ` --search "${author}"`;
    }
    
    if (fromDate) {
      command += ` -r {${fromDate}}`;
    }
    
    if (toDate) {
      command += `:${toDate}`;
    }

    const { stdout, stderr } = await execAsync(command, {
      cwd: svnPath,
      timeout: 30000,
      encoding: 'utf8'
    });

    if (stderr && !stderr.includes('warning')) {
      throw new Error(`SVN命令失败: ${stderr}`);
    }

    const entries = parseLogXML(stdout, keyword);
    
    return NextResponse.json({ entries });

  } catch (error: any) {
    console.error('SVN log error:', error);
    return NextResponse.json({ 
      error: error.message.includes('ENOENT') 
        ? 'SVN命令未找到，请确保已安装SVN' 
        : '获取SVN日志时出错' 
    }, { status: 500 });
  }
}

function parseLogXML(xmlOutput: string, keyword?: string) {
  const entries: any[] = [];
  
  const logMatch = xmlOutput.match(/<log>(.*?)<\/log>/s);
  if (!logMatch) return entries;

  const logContent = logMatch[1];
  const entryMatches = logContent.match(/<logentry[^>]*>(.*?)<\/logentry>/gs);
  
  if (!entryMatches) return entries;

  for (const entryMatch of entryMatches) {
    const revision = extractXMLValue(entryMatch, 'revision');
    const author = extractXMLValue(entryMatch, 'author');
    const date = extractXMLValue(entryMatch, 'date');
    const message = extractXMLValue(entryMatch, 'msg');
    
    // 过滤关键字
    if (keyword && !message.toLowerCase().includes(keyword.toLowerCase()) && 
        !author.toLowerCase().includes(keyword.toLowerCase())) {
      continue;
    }

    // 解析文件列表
    const files: string[] = [];
    const pathMatches = entryMatch.match(/<path[^>]*>(.*?)<\/path>/g);
    if (pathMatches) {
      for (const pathMatch of pathMatches) {
        const filePath = extractXMLValue(pathMatch, 'path');
        if (filePath) {
          files.push(filePath);
        }
      }
    }

    entries.push({
      revision,
      author,
      date,
      message,
      files
    });
  }

  return entries;
}

function extractXMLValue(xml: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}[^>]*>(.*?)<\/${tagName}>`, 's');
  const match = xml.match(regex);
  return match ? match[1].trim() : '';
}
