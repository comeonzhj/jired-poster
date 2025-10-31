# XHS API 使用文档

## 概述

这是一个基于 Flask 的小红书 API 服务，提供了发布图文笔记、视频笔记等功能。可以通过 HTTP API 在 Electron 应用或其他应用中使用。

## 快速开始

### 1. 使用 Docker 部署（推荐）

```bash
cd xhs-api

# 构建并启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

或者使用 Dockerfile 直接构建：

```bash
docker build -f Dockerfile.full -t xhs-api-full .
docker run -d -p 5005:5005 -v $(pwd)/uploads:/app/uploads xhs-api-full
```

### 2. 本地运行

```bash
cd xhs-api

# 安装依赖
pip install -r requirements_api.txt

# 运行服务
python app_full.py
```

服务将在 `http://localhost:5005` 启动。

## API 接口说明

### 1. 健康检查

```http
GET /health
```

**响应：**
```json
{
  "status": "ok"
}
```

### 2. 初始化客户端

```http
POST /init
Content-Type: application/json

{
  "session_id": "your_session_id",  // 可选，默认 "default"
  "cookie": "your_xiaohongshu_cookie_string"
}
```

**响应：**
```json
{
  "status": "success",
  "session_id": "your_session_id",
  "user_info": {
    // 用户信息
  }
}
```

### 3. 上传文件

```http
POST /upload
Content-Type: multipart/form-data

file: <文件>
session_id: "your_session_id"  // 可选
```

**响应：**
```json
{
  "status": "success",
  "filepath": "/path/to/uploaded/file.jpg",
  "filename": "file.jpg"
}
```

### 4. 发布图文笔记

```http
POST /publish/image
Content-Type: application/json

{
  "session_id": "your_session_id",
  "title": "笔记标题",
  "desc": "笔记内容描述",
  "files": [
    "/path/to/image1.jpg",
    "/path/to/image2.jpg"
  ],
  "topics": [  // 可选
    {
      "id": "topic_id",
      "name": "话题名称",
      "type": "topic",
      "link": "话题链接"
    }
  ],
  "ats": [  // 可选
    {
      "nickname": "用户名",
      "user_id": "user_id",
      "name": "用户名"
    }
  ],
  "post_time": "2024-01-01 12:00:00",  // 可选，定时发布
  "is_private": false  // 可选，是否私密
}
```

### 5. 发布视频笔记

```http
POST /publish/video
Content-Type: application/json

{
  "session_id": "your_session_id",
  "title": "视频标题",
  "desc": "视频描述",
  "video_path": "/path/to/video.mp4",
  "cover_path": "/path/to/cover.jpg",  // 可选
  "topics": [],  // 可选
  "ats": [],  // 可选
  "post_time": "2024-01-01 12:00:00",  // 可选
  "is_private": false  // 可选
}
```

### 6. 搜索话题建议

```http
POST /suggest/topic
Content-Type: application/json

{
  "session_id": "your_session_id",
  "keyword": "搜索关键词"
}
```

### 7. 搜索用户建议

```http
POST /suggest/user
Content-Type: application/json

{
  "session_id": "your_session_id",
  "keyword": "搜索关键词"
}
```

### 8. 获取用户信息

```http
POST /user/info
Content-Type: application/json

{
  "session_id": "your_session_id"
}
```

### 9. 获取笔记列表

```http
POST /notes/list
Content-Type: application/json

{
  "session_id": "your_session_id",
  "page": 0,  // 可选
  "tab": 0    // 可选
}
```

## 在 Electron 中使用

### 方式1：直接使用 Fetch API

```javascript
// 初始化
const response = await fetch('http://localhost:5005/init', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    session_id: 'my_session',
    cookie: 'your_cookie_here'
  })
});

// 发布图文笔记
const result = await fetch('http://localhost:5005/publish/image', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    session_id: 'my_session',
    title: '笔记标题',
    desc: '笔记内容',
    files: ['/path/to/image.jpg']
  })
});
```

### 方式2：使用封装的客户端类

参考 `electron-example.js` 文件，其中提供了完整的 `XhsApiClient` 类。

```javascript
const XhsApiClient = require('./electron-example');

const client = new XhsApiClient('http://localhost:5005');

// 初始化
await client.init('your_cookie');

// 发布笔记
await client.publishImageNote({
  title: '标题',
  desc: '内容',
  imagePaths: ['/path/to/image.jpg']
});
```

### 方式3：通过 IPC 在主进程中使用

在主进程中封装 API 调用，通过 IPC 与渲染进程通信，避免跨域问题。

## 获取 Cookie

1. 在浏览器中登录小红书（https://www.xiaohongshu.com）
2. 打开开发者工具（F12）
3. 在 Network 标签中，访问任意小红书页面
4. 查看请求头中的 Cookie，复制完整的 cookie 字符串

注意：Cookie 可能会过期，需要定期更新。

## 文件路径说明

发布笔记时，`files` 或 `video_path` 中的路径应该是服务器（Docker 容器）内部可访问的路径。

- 如果使用 Docker，可以通过 `volumes` 挂载本地目录
- 或者先通过 `/upload` 接口上传文件，然后使用返回的 `filepath`

## 注意事项

1. **Cookie 安全**：Cookie 包含登录凭证，请妥善保管，不要泄露
2. **会话管理**：同一个 `session_id` 会共享同一个客户端实例，建议为不同用户使用不同的 `session_id`
3. **文件路径**：确保服务器可以访问指定的文件路径
4. **错误处理**：所有接口都可能返回错误，请做好错误处理
5. **生产环境**：本服务仅用于开发测试，生产环境需要：
   - 添加身份验证
   - 使用数据库存储会话信息
   - 添加请求限流
   - 使用 HTTPS

## 常见问题

### Q: 如何将本地文件上传到服务器？

A: 有两种方式：
1. 使用 `/upload` la口上传文件
2. 通过 Docker volumes 挂载本地目录

### Q: Cookie 多久会过期？

A: Cookie 有效期取决于小红书平台，通常几天到几周不等。过期后需要重新获取。

### Q: 可以同时支持多个账号吗？

A: 可以，使用不同的 `session_id` 即可。

## 故障排查

1. **服务无法启动**：检查端口 5005 是否被占用
2. **发布失败**：检查 cookie 是否有效、文件路径是否正确
3. **跨域问题**：服务已配置 CORS，如果还有问题，检查请求头设置

