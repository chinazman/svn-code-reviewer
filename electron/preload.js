const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的API给渲染进程
const electronAPI = {
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  executeSVNCommand: (command, cwd) => 
    ipcRenderer.invoke('execute-svn-command', command, cwd),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url)
};

// 数据库API
const dbAPI = {
  getRepositories: () => ipcRenderer.invoke('db-get-repositories'),
  addRepository: (repo) => ipcRenderer.invoke('db-add-repository', repo),
  updateRepository: (id, updates) => ipcRenderer.invoke('db-update-repository', id, updates),
  deleteRepository: (id) => ipcRenderer.invoke('db-delete-repository', id),
  
  getReviewRecords: (repositoryId, status) => 
    ipcRenderer.invoke('db-get-review-records', repositoryId, status),
  addReviewRecord: (record) => ipcRenderer.invoke('db-add-review-record', record),
  updateReviewRecord: (id, updates) => 
    ipcRenderer.invoke('db-update-review-record', id, updates),
  
  getAIConfigs: () => ipcRenderer.invoke('db-get-ai-configs'),
  addAIConfig: (config) => ipcRenderer.invoke('db-add-ai-config', config),
  updateAIConfig: (id, updates) => ipcRenderer.invoke('db-update-ai-config', id, updates),
  getDefaultAIConfig: () => ipcRenderer.invoke('db-get-default-ai-config'),
  
  getSystemPrompts: () => ipcRenderer.invoke('db-get-system-prompts'),
  addSystemPrompt: (prompt) => ipcRenderer.invoke('db-add-system-prompt', prompt),
  updateSystemPrompt: (id, updates) => ipcRenderer.invoke('db-update-system-prompt', id, updates),
  getDefaultSystemPrompt: () => ipcRenderer.invoke('db-get-default-system-prompt')
};

// SVN API
const svnAPI = {
  isValidRepository: (path) => ipcRenderer.invoke('svn-is-valid-repository', path),
  getRepositoryInfo: (path) => ipcRenderer.invoke('svn-get-repository-info', path),
  getLogEntries: (path, options) => ipcRenderer.invoke('svn-get-log-entries', path, options),
  getRevisionDetails: (path, revision) => 
    ipcRenderer.invoke('svn-get-revision-details', path, revision),
  searchCommits: (path, searchOptions) => 
    ipcRenderer.invoke('svn-search-commits', path, searchOptions)
};

// AI API
const aiAPI = {
  testConnection: (config) => ipcRenderer.invoke('ai-test-connection', config),
  review: (context, config) => ipcRenderer.invoke('ai-review', context, config)
};

// 暴露所有API
contextBridge.exposeInMainWorld('electronAPI', electronAPI);
contextBridge.exposeInMainWorld('dbAPI', dbAPI);
contextBridge.exposeInMainWorld('svnAPI', svnAPI);
contextBridge.exposeInMainWorld('aiAPI', aiAPI);
