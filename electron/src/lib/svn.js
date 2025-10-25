"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SVNManager = void 0;
exports.getSVNManager = getSVNManager;
const child_process_1 = require("child_process");
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class SVNManager {
    constructor(executablePath = 'svn', timeout = 30000) {
        this.defaultExecutablePath = executablePath;
        this.defaultTimeout = timeout;
    }
    async executeCommand(command, options) {
        const { executablePath = this.defaultExecutablePath, workingDirectory, timeout = this.defaultTimeout } = options;
        const fullCommand = `${executablePath} ${command}`;
        try {
            const { stdout, stderr } = await execAsync(fullCommand, {
                cwd: workingDirectory,
                timeout,
                encoding: 'utf8'
            });
            if (stderr && !stderr.includes('warning')) {
                throw new Error(`SVN command failed: ${stderr}`);
            }
            return stdout;
        }
        catch (error) {
            if (error.code === 'ENOENT') {
                throw new Error(`SVN executable not found at: ${executablePath}. Please check your SVN installation.`);
            }
            throw new Error(`SVN command execution failed: ${error.message}`);
        }
    }
    /**
     * 检查SVN仓库是否有效
     */
    async isValidRepository(path) {
        try {
            await this.executeCommand('info', { workingDirectory: path });
            return true;
        }
        catch {
            return false;
        }
    }
    /**
     * 获取SVN仓库信息
     */
    async getRepositoryInfo(path) {
        const output = await this.executeCommand('info', { workingDirectory: path });
        const info = {};
        output.split('\n').forEach(line => {
            const [key, ...valueParts] = line.split(':');
            if (key && valueParts.length > 0) {
                const value = valueParts.join(':').trim();
                const cleanKey = key.trim().replace(/\s+/g, '_').toLowerCase();
                info[cleanKey] = value;
            }
        });
        return {
            url: info.url || '',
            repositoryRoot: info.repository_root || '',
            repositoryUuid: info.repository_uuid || '',
            revision: info.revision || '',
            lastChangedAuthor: info.last_changed_author || '',
            lastChangedDate: info.last_changed_date || '',
            lastChangedRevision: info.last_changed_revision || ''
        };
    }
    /**
     * 获取SVN日志记录
     */
    async getLogEntries(path, options = {}) {
        const { limit = 100, author, fromDate, toDate, keyword } = options;
        let command = `log --xml -l ${limit}`;
        if (author) {
            command += ` --search "${author}"`;
        }
        if (fromDate) {
            command += ` -r {${fromDate}}`;
        }
        if (toDate) {
            command += `:${toDate}`;
        }
        const output = await this.executeCommand(command, { workingDirectory: path });
        return this.parseLogXML(output, keyword);
    }
    /**
     * 获取特定版本的详细信息
     */
    async getRevisionDetails(path, revision) {
        // 获取基本信息
        const logOutput = await this.executeCommand(`log -r ${revision} --xml`, { workingDirectory: path });
        const logEntries = this.parseLogXML(logOutput);
        if (logEntries.length === 0) {
            throw new Error(`Revision ${revision} not found`);
        }
        const logEntry = logEntries[0];
        // 获取文件变更信息
        const diffOutput = await this.executeCommand(`diff -r ${parseInt(revision) - 1}:${revision} --summarize`, { workingDirectory: path });
        const files = this.parseDiffSummary(diffOutput);
        // 获取详细的diff信息
        const detailedDiff = await this.executeCommand(`diff -r ${parseInt(revision) - 1}:${revision}`, { workingDirectory: path });
        const fileChanges = this.parseDetailedDiff(detailedDiff, files);
        // 计算行数统计
        const linesAdded = fileChanges.reduce((sum, file) => sum + (file.linesAdded || 0), 0);
        const linesRemoved = fileChanges.reduce((sum, file) => sum + (file.linesRemoved || 0), 0);
        return {
            revision,
            author: logEntry.author,
            date: logEntry.date,
            message: logEntry.message,
            files: fileChanges,
            linesAdded,
            linesRemoved
        };
    }
    /**
     * 解析SVN日志XML输出
     */
    parseLogXML(xmlOutput, keyword) {
        const entries = [];
        // 简单的XML解析（生产环境建议使用专门的XML解析库）
        const logMatch = xmlOutput.match(/<log>(.*?)<\/log>/s);
        if (!logMatch)
            return entries;
        const logContent = logMatch[1];
        const entryMatches = logContent.match(/<logentry[^>]*>(.*?)<\/logentry>/gs);
        if (!entryMatches)
            return entries;
        for (const entryMatch of entryMatches) {
            const revision = this.extractXMLValue(entryMatch, 'revision');
            const author = this.extractXMLValue(entryMatch, 'author');
            const date = this.extractXMLValue(entryMatch, 'date');
            const message = this.extractXMLValue(entryMatch, 'msg');
            // 过滤关键字
            if (keyword && !message.toLowerCase().includes(keyword.toLowerCase()) &&
                !author.toLowerCase().includes(keyword.toLowerCase())) {
                continue;
            }
            // 解析文件列表
            const files = [];
            const pathMatches = entryMatch.match(/<path[^>]*>(.*?)<\/path>/g);
            if (pathMatches) {
                for (const pathMatch of pathMatches) {
                    const filePath = this.extractXMLValue(pathMatch, 'path');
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
    /**
     * 解析diff摘要输出
     */
    parseDiffSummary(diffOutput) {
        const files = [];
        const lines = diffOutput.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('Summary of changes')) {
                // 提取文件路径（跳过状态标识符）
                const parts = trimmed.split(/\s+/);
                if (parts.length >= 2) {
                    files.push(parts[parts.length - 1]);
                }
            }
        }
        return files;
    }
    /**
     * 解析详细diff输出
     */
    parseDetailedDiff(diffOutput, files) {
        const changes = [];
        const sections = diffOutput.split(/^Index: /m);
        for (let i = 1; i < sections.length; i++) {
            const section = sections[i];
            const lines = section.split('\n');
            const filePath = lines[0].trim();
            if (!files.includes(filePath))
                continue;
            // 确定文件操作类型
            let action = 'M';
            if (section.includes('--- /dev/null')) {
                action = 'A'; // Added
            }
            else if (section.includes('+++ /dev/null')) {
                action = 'D'; // Deleted
            }
            // 计算行数变化
            let linesAdded = 0;
            let linesRemoved = 0;
            for (const line of lines) {
                if (line.startsWith('+') && !line.startsWith('+++')) {
                    linesAdded++;
                }
                else if (line.startsWith('-') && !line.startsWith('---')) {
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
    /**
     * 从XML中提取值
     */
    extractXMLValue(xml, tagName) {
        const regex = new RegExp(`<${tagName}[^>]*>(.*?)<\/${tagName}>`, 's');
        const match = xml.match(regex);
        return match ? match[1].trim() : '';
    }
    /**
     * 搜索提交记录
     */
    async searchCommits(path, searchOptions) {
        return this.getLogEntries(path, searchOptions);
    }
    /**
     * 获取文件历史
     */
    async getFileHistory(path, filePath, limit = 50) {
        const command = `log "${filePath}" --xml -l ${limit}`;
        const output = await this.executeCommand(command, { workingDirectory: path });
        return this.parseLogXML(output);
    }
}
exports.SVNManager = SVNManager;
// 单例模式
let svnInstance = null;
function getSVNManager(executablePath) {
    if (!svnInstance || (executablePath && svnInstance.defaultExecutablePath !== executablePath)) {
        svnInstance = new SVNManager(executablePath);
    }
    return svnInstance;
}
exports.default = SVNManager;
