# XHS API 服务完整使用指南

## 项目分析

这个项目是一个 Python 的小红书爬虫和工具库，主要功能包括：

### 核心功能
- **发布图文笔记**：`create_image_note()` 方法
- **发布视频笔记**：`create_video_note()` 方法  
- **获取笔记信息**：获取、搜索笔记等
- **用户操作**：关注、点赞、收藏等

### 原有 API 服务
项目中的 `xhs-api/app.py` 只提供了签名服务（`/sign` 和 `/a1`），用于生成请求签名。

### 新增完整 API 服务
我创建了 `app_full.py`，提供了完整的 REST API 接口，支持：
- 客户端初始化和管理
- 文件上传
- 发布图文笔记
- 发布视频笔记
- 搜索话题和用户
- 获取用户信息和笔记列表

## 部署方案

### 方案1：Docker 部署（推荐）

**优点**：
- 环境隔离
- 易于部署和管理
- 支持多平台

**步骤**：

```bash
# 1. 进入目录
cd xhs-api

# 2. 构建并启动
docker-compose up -d

# 3. 查看日志
docker-compose logs -f xhs-api

# 4. 测试服务
curl http://localhost:5005/health
```

**配置说明**：
- 服务端口：`5005`
- 上传目录：`./uploads`（会自动挂载到容器内）
- 如需挂载本地图片目录，修改 `docker-compose.yml` 中的 volumes

### 方案2：本地 Python 环境运行

```bash
# 1. 安装依赖
pip install -r requirements_api.txt

# 2. 运行服务
python app_full.py
```

## 在 Electron 应用中使用

### 1. 安装和启动 API 服务

在你的 Electron 应用中，可以通过以下方式启动 API 服务：

**方式A：在应用启动时检查并启动 Docker 容器**

```javascript
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function startXhsApi() {
  try {
    // 检查容器是否运行
    await execPromise('docker ps -f name=xhs-api --format "{{.Names}}"');
    
    // 如果未运行，启动容器
    await execPromise('docker-compose -f /path/to/xhs-api/docker-compose.yml up -d');
    
    // 等待服务就绪
    await waitForService('http://localhost:5005/health');
    
    console.log('XHS API 服务已启动');
  } catch (error) {
    console.error('启动服务失败:', error);
  }
}

async function waitForService(url, maxRetries = 10) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch (e) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  throw new Error('服务启动超时');
}
```

**方式B：直接运行 Python 脚本**

```javascript
const { spawn } = require('child_process');
const path = require('path');

function startXhsApi() {
  const pythonScript = spawn('python', [
    path.join(__dirname, '../xhs-api/app_full.py')
  ]);
  
  pythonScript.stdout.on('data', (data) => {
    console.log(`API: ${data}`);
  });
  
  pythonScript.stderr.on('data', (data) => {
    console.error(`API Error: ${data}`);
  });
}
```

### 2. 调用 API 发布笔记

使用 `electron-example.js` 中的 `XhsApiClient` 类：

```javascript
const XhsApiClient = require('./electron-example');

// 创建客户端实例
const client = new XhsApiClient('http://localhost:5005');

// 初始化（设置 cookie）
async function initClient() {
  const cookie = await getUserCookie(); // 从用户输入或存储中获取
  await client.init(cookie);
}

// 发布图文笔记的完整流程
async function publishNote(title, desc, imageFiles) {
  try {
    // 1. 初始化客户端
    await initClient();
    
    // 2. 上传图片文件
    const uploadedPaths = [];
    for (const file of imageFiles) {
      const result = await client.uploadFile(file);
      uploadedPaths.push(result.filepath);
    }
    
    // 3. 搜索话题（可选）
    const topicsResult = await client.searchTopics('Python');
    const selectedTopic = topicsResult.topics[0];
    
    // 4. 发布笔记
    const result = await client.publishImageNote({
      title,
      desc,
      imagePaths: uploadedPaths,
      topics: selectedTopic ? [selectedTopic] : [],
      isPrivate: false,
    });
    
    console.log('发布成功:', result);
    return result;
    
  } catch (error) {
    console.error('发布失败:', error);
    throw error;
  }
}

// 在渲染进程中使用（通过 IPC）
// main.js
const { ipcMain } = require('electron');
const client = new XhsApiClient('http://localhost:5005');

ipcMain.handle('xhs-publish', async (event, { title, desc, imagePaths }) => {
  await client.init(await getCookieFromStorage());
  return await client.publishImageNote({ title, desc, imagePaths });
});

// renderer.js
const { ipcRenderer } = require('electron');

async function handlePublish() {
  const result = await ipcRenderer.invoke('xhs-publish', {
    title: '我的笔记',
    desc: '笔记内容',
    imagePaths: ['/path/to/image.jpg']
  });
}
```

### 3. 文件路径处理

由于 Electron 应用和 API 服务可能运行在不同环境，需要处理文件路径：

**方式A：使用上传接口**

```javascript
// 读取本地文件并上传
const fs = require('fs').promises;
const FormData = require('form-data');
const fetch = require('node-fetch');

async function uploadLocalFile(localPath) {
  const fileBuffer = await fs.readFile(localPath);
  const formData = new FormData();
  formData.append('file', fileBuffer, path.basename(localPath));
  formData.append('session_id', 'my_session');
  
  const response = await fetch('http://localhost:5005/upload', {
    method: 'POST',
    body: formData
  });
  
  const result = await response.json();
  return result.filepath; // 返回服务器上的路径
}
```

**方式B：挂载本地目录到 Docker**

在 `docker-compose.yml` 中：

```yaml
volumes:
  - ./uploads:/app/uploads
  - /Users/yourname/Pictures:/app/images:ro  # 挂载本地图片目录
```

然后在 API 调用中使用 `/app/images/xxx.jpg`。

## 完整使用流程示例

```javascript
// 1. 启动服务（应用启动时）
await startXhsApi();

// 2. 用户登录/设置 Cookie
const cookie = await showLoginDialog();
await client.init(cookie);

// 3. 选择图片
const imageFiles = await showImagePicker(); // 使用 electron 的 dialog

// 4. 上传图片
const uploadedPaths = [];
for (const file of imageFiles) {
  const path = await uploadLocalFile(file);
  uploadedPaths.push(path);
}

// 5. 用户输入标题和内容
const title = '我的笔记标题';
const desc = '笔记内容描述';

// 6. 可选：搜索话题
const topics = await client.searchTopics('关键词');
const selectedTopics = topics.topics.slice(0, 2); // 选择前两个

// 7. 发布笔记
const result = await client.publishImageNote({
  title,
  desc,
  imagePaths: uploadedPaths,
  topics: selectedTopics,
  isPrivate: false
});

// 8. 显示结果
showNotification('发布成功！');
```


## 注意事项

1. **Cookie 管理**：
   - Cookie 需要定期更新
   - 建议存储在加密的本地存储中
   - 可以为用户提供手动更新 Cookie 的功能

2. **错误处理**：
   - Detail 处理网络错误
   - 处理 Cookie 过期的情况
   - 处理文件上传失败的情况

3. **安全性**：
   - 不要在客户端代码中硬编码 Cookie
   - 考虑添加请求认证
   - 生产环境使用 HTTPS

4. **性能优化**：
   - 图片上传可以并行处理
   - 添加上传进度显示
   - 缓存用户信息和话题搜索结果

## 故障排查

### 服务无法启动
- 检查端口 5005 是否被占用
- 检查 Docker 是否运行
- 查看日志：`docker-compose logs xhs-api`

### 发布失败
- 检查 Cookie 是否有效
- 检查文件路径是否正确
- 查看 API 返回的错误信息

### 跨域问题
- API 服务已配置 CORS
- 如果仍有问题，检查请求头设置

## 项目结构

```
xhs-api/
├── app.py              # 原始签名服务
├── app_full.py         # 完整 API 服务（新增）
├── Dockerfile          # 原始 Dockerfile
├── Dockerfile.full     # 完整服务 Dockerfile（新增）
├── docker-compose.yml  # Docker Compose 配置（新增）
├── requirements_api.txt # Python 依赖（新增）
├── electron-example.js # Electron 调用示例（新增）
├── API_USAGE.md        # API 使用文档（新增）
└── README_API.md       # 完整使用指南（本文件）
```

## 总结

通过这个方案，你可以在 Electron 应用中：
1. 通过 Docker 或本地 Python 运行 API 服务
2. 使用 REST API 调用发布小红书笔记的功能
3. 支持文件上传、话题搜索等辅助功能

这样就实现了将 Python 功能暴露为 HTTP API，供 JS/Electron 应用调用的目标。

