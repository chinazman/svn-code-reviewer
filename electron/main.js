const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const { join } = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(__dirname, 'preload.js')
    },
    title: 'SVN代码审核系统'
  });

  // 开发环境加载Next.js开发服务器
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV !== 'production') {
    // 先尝试加载测试页面
    mainWindow.loadFile(join(__dirname, '../test.html'));
    mainWindow.webContents.openDevTools();
    
    // 延迟加载Next.js应用
    setTimeout(() => {
      mainWindow.loadURL('http://localhost:3001').catch(err => {
        console.log('无法连接到Next.js服务器，使用测试页面');
      });
    }, 2000);
  } else {
    // 生产环境加载打包后的文件
    mainWindow.loadFile(join(__dirname, '../out/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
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

// 简单的IPC处理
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

ipcMain.handle('execute-svn-command', async (event, command, cwd) => {
  try {
    const { stdout, stderr } = await execAsync(command, { cwd });
    return {
      success: true,
      output: stdout,
      error: stderr
    };
  } catch (error) {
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

ipcMain.handle('open-external', async (event, url) => {
  await shell.openExternal(url);
});

// 模拟数据库API
ipcMain.handle('db-get-repositories', async () => {
  return [];
});

ipcMain.handle('db-add-repository', async (event, repo) => {
  return 1;
});

ipcMain.handle('db-update-repository', async (event, id, updates) => {
  return;
});

ipcMain.handle('db-delete-repository', async (event, id) => {
  return;
});

ipcMain.handle('db-get-review-records', async (event, repositoryId, status) => {
  return [];
});

ipcMain.handle('db-add-review-record', async (event, record) => {
  return 1;
});

ipcMain.handle('db-update-review-record', async (event, id, updates) => {
  return;
});

ipcMain.handle('db-get-ai-configs', async () => {
  return [];
});

ipcMain.handle('db-add-ai-config', async (event, config) => {
  return 1;
});

ipcMain.handle('db-update-ai-config', async (event, id, updates) => {
  return;
});

ipcMain.handle('db-get-default-ai-config', async () => {
  return null;
});

ipcMain.handle('db-get-system-prompts', async () => {
  return [];
});

ipcMain.handle('db-add-system-prompt', async (event, prompt) => {
  return 1;
});

ipcMain.handle('db-update-system-prompt', async (event, id, updates) => {
  return;
});

ipcMain.handle('db-get-default-system-prompt', async () => {
  return null;
});

// 模拟SVN API
ipcMain.handle('svn-is-valid-repository', async (event, path) => {
  return true;
});

ipcMain.handle('svn-get-repository-info', async (event, path) => {
  return {
    url: path,
    repositoryRoot: path,
    repositoryUuid: 'test-uuid',
    revision: '1',
    lastChangedAuthor: 'test-user',
    lastChangedDate: new Date().toISOString(),
    lastChangedRevision: '1'
  };
});

ipcMain.handle('svn-get-log-entries', async (event, path, options) => {
  return [
    {
      revision: '1',
      author: 'test-user',
      date: new Date().toISOString(),
      message: 'Test commit message',
      files: ['test.js']
    }
  ];
});

ipcMain.handle('svn-get-revision-details', async (event, path, revision) => {
  return {
    revision: revision,
    author: 'test-user',
    date: new Date().toISOString(),
    message: 'Test commit message',
    files: [
      {
        path: 'test.js',
        action: 'M',
        linesAdded: 10,
        linesRemoved: 5
      }
    ],
    linesAdded: 10,
    linesRemoved: 5
  };
});

ipcMain.handle('svn-search-commits', async (event, path, searchOptions) => {
  return [];
});

// 模拟AI API
ipcMain.handle('ai-test-connection', async (event, config) => {
  return true;
});

ipcMain.handle('ai-review', async (event, context, config) => {
  return {
    score: 85,
    summary: '代码质量良好，建议优化部分逻辑',
    issues: [
      {
        type: 'warning',
        category: 'style',
        message: '建议添加注释',
        file: 'test.js',
        line: 10,
        suggestion: '在复杂逻辑处添加注释'
      }
    ],
    suggestions: [
      '建议添加单元测试',
      '考虑重构重复代码'
    ],
    details: '这是一个模拟的AI审核结果'
  };
});
