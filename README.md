# SVN代码审核系统

基于Next.js + Electron + AI的SVN代码审核工具，支持智能代码审核和批量处理。

## 功能特性

- 🔍 **SVN集成**: 读取本地SVN仓库，支持多种搜索条件
- 🤖 **AI审核**: 支持OpenAI协议，可扩展其他AI模型
- 📊 **批量处理**: 支持选择多个提交记录进行批量审核
- ⚙️ **灵活配置**: 可配置AI模型、审核规则和系统提示词
- 📱 **桌面应用**: 基于Electron的跨平台桌面应用
- 💾 **数据持久化**: 使用SQLite存储配置和审核历史

## 技术栈

- **前端**: Next.js 14 + React 19 + TypeScript
- **UI组件**: shadcn/ui + Tailwind CSS
- **桌面框架**: Electron
- **数据库**: SQLite (better-sqlite3)
- **AI集成**: OpenAI API + 自定义协议支持

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 开发模式运行

```bash
# 启动Next.js开发服务器和Electron
npm run electron-dev
```

### 3. 构建应用

```bash
# 构建生产版本
npm run electron-build

# 仅构建不发布
npm run electron-dist
```

## 使用说明

### 1. 添加SVN仓库

1. 点击"选择仓库目录"按钮
2. 选择本地SVN仓库目录
3. 系统会自动验证并添加仓库

### 2. 搜索提交记录

- **关键字**: 搜索提交信息内容
- **作者**: 按提交用户名筛选
- **日期范围**: 设置时间范围
- 点击"搜索提交记录"开始查询

### 3. AI审核

1. 选择要审核的提交记录（支持多选）
2. 点击"开始AI审核"
3. 系统会调用配置的AI模型进行审核
4. 查看审核结果和改进建议

### 4. 配置设置

在设置页面可以配置：

- **SVN仓库管理**: 查看和管理已添加的仓库
- **AI模型配置**: 添加和配置AI模型（OpenAI、自定义协议）
- **审核规则**: 自定义系统提示词和审核规则

## 配置说明

### AI模型配置

支持两种协议类型：

1. **OpenAI协议**: 兼容OpenAI API的服务
   - API端点: `https://api.openai.com/v1`
   - 模型: `gpt-4`, `gpt-3.5-turbo` 等

2. **自定义协议**: 支持其他AI服务
   - 自定义API端点
   - 自定义请求格式

### 系统提示词

可以配置不同类型的审核规则：

- **通用**: 基础代码质量审核
- **安全性**: 重点关注安全漏洞
- **性能**: 重点关注性能问题
- **代码风格**: 重点关注编码规范

## 项目结构

```
svn-code-review/
├── src/
│   ├── app/                 # Next.js页面
│   │   ├── page.tsx        # 主页面
│   │   ├── review/         # 审核页面
│   │   └── settings/       # 配置页面
│   ├── components/ui/      # shadcn UI组件
│   ├── lib/
│   │   ├── ai/            # AI适配器
│   │   ├── db.ts          # 数据库操作
│   │   └── svn.ts         # SVN命令封装
│   └── types/             # TypeScript类型
├── electron/              # Electron主进程
├── database/              # 数据库Schema
└── public/               # 静态资源
```

## 开发说明

### 添加新的AI协议

1. 在 `src/lib/ai/` 目录下创建新的适配器类
2. 继承 `AIAdapter` 基类
3. 实现 `review()` 和 `testConnection()` 方法
4. 在 `AIAdapterFactory` 中注册新协议

### 自定义审核规则

1. 在设置页面添加新的系统提示词
2. 设置合适的分类和内容
3. 设为默认提示词即可使用

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！