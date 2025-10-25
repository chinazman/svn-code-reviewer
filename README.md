# SVN代码审核系统 - Web版

基于Next.js的纯Web应用，支持SVN代码审核和AI智能分析。

## 🚀 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 启动开发服务器
```bash
npm run dev
```

### 3. 访问应用
打开浏览器访问: http://localhost:3000

## ✨ 功能特性

### 🔍 SVN集成
- **路径输入**: 直接输入SVN仓库路径（本地路径或URL）
- **实时验证**: 自动验证SVN仓库有效性
- **智能搜索**: 支持关键字、作者、日期范围搜索
- **详细分析**: 获取完整的代码差异信息

### 🤖 AI审核
- **多协议支持**: OpenAI API + 自定义协议
- **智能分析**: 代码质量、安全性、性能、规范性评估
- **批量处理**: 支持选择多个提交记录进行批量审核
- **结构化结果**: 详细的评分、问题列表和改进建议

### 💾 数据管理
- **SQLite数据库**: 本地数据持久化
- **配置管理**: AI模型配置、系统提示词管理
- **历史记录**: 完整的审核历史保存
- **数据导出**: 支持导出审核报告

### 🎨 用户界面
- **现代化设计**: 基于shadcn/ui的现代界面
- **响应式布局**: 适配不同屏幕尺寸
- **实时反馈**: 加载状态和进度显示
- **多标签页**: 清晰的审核结果展示

## 📖 使用指南

### 1. 配置AI模型
1. 点击右上角"设置"按钮
2. 在"AI模型"标签页添加配置：
   - **OpenAI**: 使用OpenAI API
     - API端点: `https://api.openai.com/v1`
     - API密钥: 您的OpenAI API Key
     - 模型: `gpt-4` 或 `gpt-3.5-turbo`
   - **自定义**: 使用其他兼容OpenAI协议的AI服务
3. 测试连接确保配置正确

### 2. 添加SVN仓库
1. 在主页"SVN仓库配置"区域输入SVN路径
2. 支持格式：
   - 本地路径: `/path/to/svn/repo`
   - SVN URL: `https://svn.example.com/repo`
   - 文件协议: `file:///path/to/svn/repo`
3. 点击"添加仓库"进行验证和保存

### 3. 搜索提交记录
1. 选择已保存的仓库或输入新的SVN路径
2. 设置搜索条件：
   - **关键字**: 搜索提交信息内容
   - **作者**: 按提交用户名筛选
   - **日期范围**: 设置开始和结束日期
3. 点击"搜索提交记录"

### 4. 进行AI审核
1. 选择要审核的提交记录（支持多选）
2. 点击"开始AI审核"
3. 系统会调用配置的AI模型进行分析
4. 查看详细的审核结果和建议

## 🔧 技术架构

### 前端技术栈
- **Next.js 14**: React全栈框架
- **TypeScript**: 类型安全
- **Tailwind CSS**: 样式框架
- **shadcn/ui**: UI组件库

### 后端技术栈
- **Next.js API Routes**: 服务端API
- **SQLite**: 本地数据库
- **better-sqlite3**: 数据库驱动
- **child_process**: SVN命令执行

### AI集成
- **OpenAI API**: 主要AI服务
- **自定义协议**: 支持其他AI服务
- **axios**: HTTP客户端

## 📁 项目结构

```
svn-code-review/
├── src/
│   ├── app/
│   │   ├── api/              # API路由
│   │   │   ├── svn/          # SVN相关API
│   │   │   ├── db/           # 数据库API
│   │   │   └── ai/           # AI审核API
│   │   ├── page.tsx          # 主页面
│   │   ├── review/           # 审核页面
│   │   └── settings/         # 设置页面
│   ├── components/ui/        # UI组件
│   ├── lib/
│   │   ├── db.ts            # 数据库操作
│   │   ├── svn.ts           # SVN命令封装
│   │   └── ai/              # AI适配器
│   └── types/               # TypeScript类型
├── database/
│   └── schema.sql           # 数据库结构
└── public/                  # 静态资源
```

## 🛠️ 开发说明

### 环境要求
- Node.js 18+
- SVN命令行工具
- 现代浏览器

### 开发命令
```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm start

# 代码检查
npm run lint
```

### 添加新功能
1. **新的API端点**: 在`src/app/api/`下添加
2. **新的UI组件**: 在`src/components/`下添加
3. **新的页面**: 在`src/app/`下添加
4. **数据库变更**: 更新`database/schema.sql`

## 🔒 安全说明

- API密钥存储在本地SQLite数据库中
- 所有SVN命令在服务端执行
- 支持HTTPS部署
- 输入验证和错误处理

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📞 支持

如有问题，请查看：
1. 控制台错误信息
2. 确保SVN命令行工具已安装
3. 检查网络连接和API配置
4. 查看数据库文件权限