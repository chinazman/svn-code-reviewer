"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = require("path");
const child_process_1 = require("child_process");
const util_1 = require("util");
const db_1 = require("../src/lib/db");
const svn_1 = require("../src/lib/svn");
const base_1 = require("../src/lib/ai/base");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
let mainWindow;
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: (0, path_1.join)(__dirname, 'preload.js')
        },
        icon: (0, path_1.join)(__dirname, '../public/icon.png'),
        title: 'SVN代码审核系统'
    });
    // 开发环境加载Next.js开发服务器
    if (process.env.NODE_ENV === 'development') {
        mainWindow.loadURL('http://localhost:3000');
        mainWindow.webContents.openDevTools();
    }
    else {
        // 生产环境加载打包后的文件
        mainWindow.loadFile((0, path_1.join)(__dirname, '../out/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
electron_1.app.whenReady().then(() => {
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
// IPC处理函数
electron_1.ipcMain.handle('select-directory', async () => {
    const result = await electron_1.dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory'],
        title: '选择SVN仓库目录'
    });
    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});
electron_1.ipcMain.handle('execute-svn-command', async (event, command, cwd) => {
    try {
        const { stdout, stderr } = await execAsync(command, { cwd });
        return {
            success: true,
            output: stdout,
            error: stderr
        };
    }
    catch (error) {
        return {
            success: false,
            output: '',
            error: error.message
        };
    }
});
electron_1.ipcMain.handle('get-app-version', () => {
    return electron_1.app.getVersion();
});
electron_1.ipcMain.handle('open-external', async (event, url) => {
    await electron_1.shell.openExternal(url);
});
// 数据库相关IPC
electron_1.ipcMain.handle('db-get-repositories', async () => {
    const db = (0, db_1.getDatabase)();
    return db.getRepositories();
});
electron_1.ipcMain.handle('db-add-repository', async (event, repo) => {
    const db = (0, db_1.getDatabase)();
    return db.addRepository(repo);
});
electron_1.ipcMain.handle('db-update-repository', async (event, id, updates) => {
    const db = (0, db_1.getDatabase)();
    return db.updateRepository(id, updates);
});
electron_1.ipcMain.handle('db-delete-repository', async (event, id) => {
    const db = (0, db_1.getDatabase)();
    return db.deleteRepository(id);
});
electron_1.ipcMain.handle('db-get-review-records', async (event, repositoryId, status) => {
    const db = (0, db_1.getDatabase)();
    return db.getReviewRecords(repositoryId, status);
});
electron_1.ipcMain.handle('db-add-review-record', async (event, record) => {
    const db = (0, db_1.getDatabase)();
    return db.addReviewRecord(record);
});
electron_1.ipcMain.handle('db-update-review-record', async (event, id, updates) => {
    const db = (0, db_1.getDatabase)();
    return db.updateReviewRecord(id, updates);
});
electron_1.ipcMain.handle('db-get-ai-configs', async () => {
    const db = (0, db_1.getDatabase)();
    return db.getAIConfigs();
});
electron_1.ipcMain.handle('db-add-ai-config', async (event, config) => {
    const db = (0, db_1.getDatabase)();
    return db.addAIConfig(config);
});
electron_1.ipcMain.handle('db-update-ai-config', async (event, id, updates) => {
    const db = (0, db_1.getDatabase)();
    return db.updateAIConfig(id, updates);
});
electron_1.ipcMain.handle('db-get-default-ai-config', async () => {
    const db = (0, db_1.getDatabase)();
    return db.getDefaultAIConfig();
});
electron_1.ipcMain.handle('db-get-system-prompts', async () => {
    const db = (0, db_1.getDatabase)();
    return db.getSystemPrompts();
});
electron_1.ipcMain.handle('db-add-system-prompt', async (event, prompt) => {
    const db = (0, db_1.getDatabase)();
    return db.addSystemPrompt(prompt);
});
electron_1.ipcMain.handle('db-update-system-prompt', async (event, id, updates) => {
    const db = (0, db_1.getDatabase)();
    return db.updateSystemPrompt(id, updates);
});
electron_1.ipcMain.handle('db-get-default-system-prompt', async () => {
    const db = (0, db_1.getDatabase)();
    return db.getDefaultSystemPrompt();
});
// SVN相关IPC
electron_1.ipcMain.handle('svn-is-valid-repository', async (event, path) => {
    const svn = (0, svn_1.getSVNManager)();
    return svn.isValidRepository(path);
});
electron_1.ipcMain.handle('svn-get-repository-info', async (event, path) => {
    const svn = (0, svn_1.getSVNManager)();
    return svn.getRepositoryInfo(path);
});
electron_1.ipcMain.handle('svn-get-log-entries', async (event, path, options) => {
    const svn = (0, svn_1.getSVNManager)();
    return svn.getLogEntries(path, options);
});
electron_1.ipcMain.handle('svn-get-revision-details', async (event, path, revision) => {
    const svn = (0, svn_1.getSVNManager)();
    return svn.getRevisionDetails(path, revision);
});
electron_1.ipcMain.handle('svn-search-commits', async (event, path, searchOptions) => {
    const svn = (0, svn_1.getSVNManager)();
    return svn.searchCommits(path, searchOptions);
});
// AI审核相关IPC
electron_1.ipcMain.handle('ai-test-connection', async (event, config) => {
    try {
        const adapter = base_1.AIAdapterFactory.create(config);
        return await adapter.testConnection();
    }
    catch (error) {
        return false;
    }
});
electron_1.ipcMain.handle('ai-review', async (event, context, config) => {
    try {
        const adapter = base_1.AIAdapterFactory.create(config);
        const result = await adapter.review(context);
        // 保存审核历史
        const db = (0, db_1.getDatabase)();
        await db.addReviewHistory({
            review_record_id: 0, // 这里需要根据实际情况设置
            ai_config_id: config.id,
            system_prompt_id: 0, // 这里需要根据实际情况设置
            review_result: JSON.stringify(result),
            review_score: result.score
        });
        return result;
    }
    catch (error) {
        throw new Error(`AI审核失败: ${error.message}`);
    }
});
// 应用关闭时清理数据库连接
electron_1.app.on('before-quit', () => {
    const db = (0, db_1.getDatabase)();
    db.close();
});
