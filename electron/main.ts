import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { getDatabase } from '../src/lib/db';
import { getSVNManager } from '../src/lib/svn';
import { AIAdapterFactory } from '../src/lib/ai/base';
import { ReviewContext } from '../src/types';

const execAsync = promisify(exec);

let mainWindow: BrowserWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(__dirname, 'preload.js')
    },
    icon: join(__dirname, '../public/icon.png'),
    title: 'SVN代码审核系统'
  });

  // 开发环境加载Next.js开发服务器
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    // 生产环境加载打包后的文件
    mainWindow.loadFile(join(__dirname, '../out/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null as any;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC处理函数
ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: '选择SVN仓库目录'
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('execute-svn-command', async (event, command: string, cwd: string) => {
  try {
    const { stdout, stderr } = await execAsync(command, { cwd });
    return {
      success: true,
      output: stdout,
      error: stderr
    };
  } catch (error: any) {
    return {
      success: false,
      output: '',
      error: error.message
    };
  }
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('open-external', async (event, url: string) => {
  await shell.openExternal(url);
});

// 数据库相关IPC
ipcMain.handle('db-get-repositories', async () => {
  const db = getDatabase();
  return db.getRepositories();
});

ipcMain.handle('db-add-repository', async (event, repo) => {
  const db = getDatabase();
  return db.addRepository(repo);
});

ipcMain.handle('db-update-repository', async (event, id, updates) => {
  const db = getDatabase();
  return db.updateRepository(id, updates);
});

ipcMain.handle('db-delete-repository', async (event, id) => {
  const db = getDatabase();
  return db.deleteRepository(id);
});

ipcMain.handle('db-get-review-records', async (event, repositoryId?, status?) => {
  const db = getDatabase();
  return db.getReviewRecords(repositoryId, status);
});

ipcMain.handle('db-add-review-record', async (event, record) => {
  const db = getDatabase();
  return db.addReviewRecord(record);
});

ipcMain.handle('db-update-review-record', async (event, id, updates) => {
  const db = getDatabase();
  return db.updateReviewRecord(id, updates);
});

ipcMain.handle('db-get-ai-configs', async () => {
  const db = getDatabase();
  return db.getAIConfigs();
});

ipcMain.handle('db-add-ai-config', async (event, config) => {
  const db = getDatabase();
  return db.addAIConfig(config);
});

ipcMain.handle('db-update-ai-config', async (event, id, updates) => {
  const db = getDatabase();
  return db.updateAIConfig(id, updates);
});

ipcMain.handle('db-get-default-ai-config', async () => {
  const db = getDatabase();
  return db.getDefaultAIConfig();
});

ipcMain.handle('db-get-system-prompts', async () => {
  const db = getDatabase();
  return db.getSystemPrompts();
});

ipcMain.handle('db-add-system-prompt', async (event, prompt) => {
  const db = getDatabase();
  return db.addSystemPrompt(prompt);
});

ipcMain.handle('db-update-system-prompt', async (event, id, updates) => {
  const db = getDatabase();
  return db.updateSystemPrompt(id, updates);
});

ipcMain.handle('db-get-default-system-prompt', async () => {
  const db = getDatabase();
  return db.getDefaultSystemPrompt();
});

// SVN相关IPC
ipcMain.handle('svn-is-valid-repository', async (event, path: string) => {
  const svn = getSVNManager();
  return svn.isValidRepository(path);
});

ipcMain.handle('svn-get-repository-info', async (event, path: string) => {
  const svn = getSVNManager();
  return svn.getRepositoryInfo(path);
});

ipcMain.handle('svn-get-log-entries', async (event, path: string, options) => {
  const svn = getSVNManager();
  return svn.getLogEntries(path, options);
});

ipcMain.handle('svn-get-revision-details', async (event, path: string, revision: string) => {
  const svn = getSVNManager();
  return svn.getRevisionDetails(path, revision);
});

ipcMain.handle('svn-search-commits', async (event, path: string, searchOptions) => {
  const svn = getSVNManager();
  return svn.searchCommits(path, searchOptions);
});

// AI审核相关IPC
ipcMain.handle('ai-test-connection', async (event, config) => {
  try {
    const adapter = AIAdapterFactory.create(config);
    return await adapter.testConnection();
  } catch (error: any) {
    return false;
  }
});

ipcMain.handle('ai-review', async (event, context: ReviewContext, config) => {
  try {
    const adapter = AIAdapterFactory.create(config);
    const result = await adapter.review(context);
    
    // 保存审核历史
    const db = getDatabase();
    await db.addReviewHistory({
      review_record_id: 0, // 这里需要根据实际情况设置
      ai_config_id: config.id,
      system_prompt_id: 0, // 这里需要根据实际情况设置
      review_result: JSON.stringify(result),
      review_score: result.score
    });
    
    return result;
  } catch (error: any) {
    throw new Error(`AI审核失败: ${error.message}`);
  }
});

// 应用关闭时清理数据库连接
app.on('before-quit', () => {
  const db = getDatabase();
  db.close();
});
