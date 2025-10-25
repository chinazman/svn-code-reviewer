import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function POST(request: NextRequest) {
  try {
    const { svnPath, revision } = await request.json();
    
    if (!svnPath || !revision) {
      return NextResponse.json({ error: 'SVN路径和版本号不能为空' }, { status: 400 });
    }

    // 获取基本信息
    const logOutput = await execAsync(`svn log -r ${revision} --xml`, {
      cwd: svnPath,
      timeout: 30000,
      encoding: 'utf8'
    });

    const logEntries = parseLogXML(logOutput.stdout);
    
    if (logEntries.length === 0) {
      return NextResponse.json({ error: `版本 ${revision} 未找到` }, { status: 404 });
    }

    const logEntry = logEntries[0];
    
    // 获取文件变更信息
    const diffOutput = await execAsync(`svn diff -r ${parseInt(revision) - 1}:${revision} --summarize`, {
      cwd: svnPath,
      timeout: 30000,
      encoding: 'utf8'
    });
    
    const files = parseDiffSummary(diffOutput.stdout);
    
    // 获取详细的diff信息
    const detailedDiff = await execAsync(`svn diff -r ${parseInt(revision) - 1}:${revision}`, {
      cwd: svnPath,
      timeout: 30000,
      encoding: 'utf8'
    });
    
    const fileChanges = parseDetailedDiff(detailedDiff.stdout, files);

    // 计算行数统计
    const linesAdded = fileChanges.reduce((sum, file) => sum + (file.linesAdded || 0), 0);
    const linesRemoved = fileChanges.reduce((sum, file) => sum + (file.linesRemoved || 0), 0);

    return NextResponse.json({
      revision,
      author: logEntry.author,
      date: logEntry.date,
      message: logEntry.message,
      files: fileChanges,
      linesAdded,
      linesRemoved
    });

  } catch (error: any) {
    console.error('SVN diff error:', error);
    return NextResponse.json({ 
      error: error.message.includes('ENOENT') 
        ? 'SVN命令未找到，请确保已安装SVN' 
        : '获取SVN差异时出错' 
    }, { status: 500 });
  }
}

function parseLogXML(xmlOutput: string) {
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

    entries.push({
      revision,
      author,
      date,
      message,
      files: []
    });
  }

  return entries;
}

function parseDiffSummary(diffOutput: string) {
  const files: string[] = [];
  const lines = diffOutput.split('\n');
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('Summary of changes')) {
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 2) {
        files.push(parts[parts.length - 1]);
      }
    }
  }
  
  return files;
}

function parseDetailedDiff(diffOutput: string, files: string[]) {
  const changes: any[] = [];
  const sections = diffOutput.split(/^Index: /m);
  
  for (let i = 1; i < sections.length; i++) {
    const section = sections[i];
    const lines = section.split('\n');
    const filePath = lines[0].trim();
    
    if (!files.includes(filePath)) continue;
    
    // 确定文件操作类型
    let action = 'M';
    if (section.includes('--- /dev/null')) {
      action = 'A'; // Added
    } else if (section.includes('+++ /dev/null')) {
      action = 'D'; // Deleted
    }
    
    // 计算行数变化
    let linesAdded = 0;
    let linesRemoved = 0;
    
    for (const line of lines) {
      if (line.startsWith('+') && !line.startsWith('+++')) {
        linesAdded++;
      } else if (line.startsWith('-') && !line.startsWith('---')) {
        linesRemoved++;
      }
    }
    
    changes.push({
      path: filePath,
      action,
      linesAdded,
      linesRemoved,
      diff: section
    });
  }
  
  return changes;
}

function extractXMLValue(xml: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}[^>]*>(.*?)<\/${tagName}>`, 's');
  const match = xml.match(regex);
  return match ? match[1].trim() : '';
}
