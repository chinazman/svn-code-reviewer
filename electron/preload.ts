import { contextBridge, ipcRenderer } from 'electron';
import { ElectronAPI } from '../src/types';

// 暴露安全的API给渲染进程
const electronAPI: ElectronAPI = {
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  executeSVNCommand: (command: string, cwd: string) => 
    ipcRenderer.invoke('execute-svn-command', command, cwd),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url)
};

// 数据库API
const dbAPI = {
  getRepositories: () => ipcRenderer.invoke('db-get-repositories'),
  addRepository: (repo: any) => ipcRenderer.invoke('db-add-repository', repo),
  updateRepository: (id: number, updates: any) => ipcRenderer.invoke('db-update-repository', id, updates),
  deleteRepository: (id: number) => ipcRenderer.invoke('db-delete-repository', id),
  
  getReviewRecords: (repositoryId?: number, status?: string) => 
    ipcRenderer.invoke('db-get-review-records', repositoryId, status),
  addReviewRecord: (record: any) => ipcRenderer.invoke('db-add-review-record', record),
  updateReviewRecord: (id: number, updates: any) => 
    ipcRenderer.invoke('db-update-review-record', id, updates),
  
  getAIConfigs: () => ipcRenderer.invoke('db-get-ai-configs'),
  addAIConfig: (config: any) => ipcRenderer.invoke('db-add-ai-config', config),
  updateAIConfig: (id: number, updates: any) => ipcRenderer.invoke('db-update-ai-config', id, updates),
  getDefaultAIConfig: () => ipcRenderer.invoke('db-get-default-ai-config'),
  
  getSystemPrompts: () => ipcRenderer.invoke('db-get-system-prompts'),
  addSystemPrompt: (prompt: any) => ipcRenderer.invoke('db-add-system-prompt', prompt),
  updateSystemPrompt: (id: number, updates: any) => ipcRenderer.invoke('db-update-system-prompt', id, updates),
  getDefaultSystemPrompt: () => ipcRenderer.invoke('db-get-default-system-prompt')
};

// SVN API
const svnAPI = {
  isValidRepository: (path: string) => ipcRenderer.invoke('svn-is-valid-repository', path),
  getRepositoryInfo: (path: string) => ipcRenderer.invoke('svn-get-repository-info', path),
  getLogEntries: (path: string, options?: any) => ipcRenderer.invoke('svn-get-log-entries', path, options),
  getRevisionDetails: (path: string, revision: string) => 
    ipcRenderer.invoke('svn-get-revision-details', path, revision),
  searchCommits: (path: string, searchOptions: any) => 
    ipcRenderer.invoke('svn-search-commits', path, searchOptions)
};

// AI API
const aiAPI = {
  testConnection: (config: any) => ipcRenderer.invoke('ai-test-connection', config),
  review: (context: any, config: any) => ipcRenderer.invoke('ai-review', context, config)
};

// 暴露所有API
contextBridge.exposeInMainWorld('electronAPI', electronAPI);
contextBridge.exposeInMainWorld('dbAPI', dbAPI);
contextBridge.exposeInMainWorld('svnAPI', svnAPI);
contextBridge.exposeInMainWorld('aiAPI', aiAPI);

// 类型声明
declare global {
  interface Window {
    electronAPI: ElectronAPI;
    dbAPI: typeof dbAPI;
    svnAPI: typeof svnAPI;
    aiAPI: typeof aiAPI;
  }
}
