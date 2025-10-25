// Electron API类型声明
declare global {
  interface Window {
    electronAPI: {
      selectDirectory: () => Promise<string | null>;
      executeSVNCommand: (command: string, cwd: string) => Promise<{ success: boolean; output: string; error?: string }>;
      getAppVersion: () => Promise<string>;
      openExternal: (url: string) => Promise<void>;
    };
    dbAPI: {
      getRepositories: () => Promise<any[]>;
      addRepository: (repo: any) => Promise<number>;
      updateRepository: (id: number, updates: any) => Promise<void>;
      deleteRepository: (id: number) => Promise<void>;
      getReviewRecords: (repositoryId?: number, status?: string) => Promise<any[]>;
      addReviewRecord: (record: any) => Promise<number>;
      updateReviewRecord: (id: number, updates: any) => Promise<void>;
      getAIConfigs: () => Promise<any[]>;
      addAIConfig: (config: any) => Promise<number>;
      updateAIConfig: (id: number, updates: any) => Promise<void>;
      getDefaultAIConfig: () => Promise<any>;
      getSystemPrompts: () => Promise<any[]>;
      addSystemPrompt: (prompt: any) => Promise<number>;
      updateSystemPrompt: (id: number, updates: any) => Promise<void>;
      getDefaultSystemPrompt: () => Promise<any>;
    };
    svnAPI: {
      isValidRepository: (path: string) => Promise<boolean>;
      getRepositoryInfo: (path: string) => Promise<any>;
      getLogEntries: (path: string, options?: any) => Promise<any[]>;
      getRevisionDetails: (path: string, revision: string) => Promise<any>;
      searchCommits: (path: string, searchOptions: any) => Promise<any[]>;
    };
    aiAPI: {
      testConnection: (config: any) => Promise<boolean>;
      review: (context: any, config: any) => Promise<any>;
    };
  }
}

export {};
