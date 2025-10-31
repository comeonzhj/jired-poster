# 即红发布助手

一个 Mac 桌面应用，可以快速发布内容到即刻和小红书平台，支持 AI 文本润色功能。

## 功能特性

1. **AI 文本润色**：输入内容后可以启用 AI 进行润色，让内容更加生动有趣
2. **多平台发布**：支持同时发布到即刻和小红书
3. **图片支持**：支持单张或多张图片上传，支持直接粘贴图片
4. **快捷操作**：使用 `Command+Shift+P` 全局快捷键快速唤醒应用

## 技术栈

- **前端框架**：React + TypeScript + Vite
- **桌面应用**：Electron
- **UI 框架**：Tailwind CSS
- **小红书发布**：基于 [xhs](https://github.com/ReaJason/xhs) 项目集成

## 安装和使用

### 开发环境

1. 克隆项目
```bash
git clone https://github.com/comeonzhj/jike-poster.git
cd jike-poster
```

2. 安装依赖
```bash
npm install
```

3. 安装 Python 依赖（用于小红书发布）
```bash
pip install xhs requests lxml
```

4. 运行开发版本
```bash
npm run electron:dev
```

### 打包应用

```bash
# 打包 Python 脚本（可选，用于生产环境）
python3 electron/xhs/build-python.py

# 打包应用
npm run electron:pack
```

打包后的应用在 `release/` 目录下。

## 配置说明

### 首次启动

首次启动需要配置：

1. **即刻 Access Token**
   - 打开即刻网页版并登录
   - 按 F12 打开开发者工具
   - 在 Network 标签中查看任意请求
   - 复制请求头中的 `x-jike-access-token`

2. **小红书 Cookie**（可选）
   - 打开小红书网页版并登录
   - 按 F12 打开开发者工具
   - 在 Application/Storage 中复制 Cookie

3. **大模型配置**（可选）
   - Base URL：API 基础地址
   - Model Name：模型名称
   - API Key：API 密钥
   - 系统提示：自定义润色提示词

## 使用说明

1. 按 `Command+Shift+P` 唤醒应用
2. 输入或粘贴内容（支持直接粘贴图片）
3. 选择发布平台（即刻/小红书）
4. 点击发布按钮

**注意**：小红书发布必须要有图片。

## 项目结构

```
.
├── electron/          # Electron 主进程代码
│   ├── main.js       # 主进程
│   ├── preload.js    # 预加载脚本
│   └── xhs/          # 小红书发布相关
├── src/              # React 前端代码
│   ├── components/   # UI 组件
│   └── utils/        # 工具函数
├── resources/        # 资源文件（Python 可执行文件等）
└── build/            # 构建产物
```

## 致谢

- 小红书发布服务基于 [xhs](https://github.com/ReaJason/xhs) 项目，感谢原作者的开源贡献

## License

MIT

