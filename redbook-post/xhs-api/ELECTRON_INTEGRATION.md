# 将 XHS 发布功能直接集成到 Electron 应用

## 方案概述

不依赖 Docker 服务，直接将 Python 代码集成到 Electron 应用中。通过 `child_process` 调用 Python 脚本执行发布功能。

## 优点

- ✅ 无需部署服务，用户直接使用
- ✅ 可以打包到 Electron 应用中一起分发
- ✅ 不依赖外部服务，更加稳定
- ✅ 适合分发给最终用户

## 方案步骤

### 1. 准备文件

将以下文件复制到你的 Electron 项目中：

```
your-electron-app/
├── main.js
├── renderer.js
├── xhs/                    # xhs 库和脚本
│   ├── xhs_cli.py         # Python CLI 脚本
│   ├── xhs-electron.js    # Node.js 封装类
│   └── ...                 # xhs Python 库的代码
```

### 2. 安装 Python 依赖

**开发环境：**

```bash
pip install xhs requests lxml
```

**用户环境：**
需要确保用户的系统安装了 Python 3.7+，或者你打包 Python 环境（见第4步）。

### 3. 在 Electron 中使用

#### 方式 A：使用系统 Python（简单但需要用户安装 Python）

```javascript
// main.js
const { app, ipcMain } = require('electron');
const XhsElectron = require('./xhs/xhs-electron');

const xhs = new XhsElectron({
  pythonPath: 'python',  // 或 'python3'
  scriptPath: path.join(__dirname, 'xhs', 'xhs_cli.py')
});

// 从存储中读取 cookie
async function getCookie() {
  // 你的 cookie 获取逻辑
  return storedCookie;
}

ipcMain.handle('xhs-publish', async (event, { title, desc, files }) => {
  const cookie = await getCookie();
  return await xhs.publishImageNote({
    title,
    desc,
    files,
    cookie
  });
});
```

```javascript
// renderer.js
const { ipcRenderer } = require('electron');

async function publishNote() {
  try {
    const result = await ipcRenderer.invoke('xhs-publish', {
      title: '我的笔记',
      desc: '笔记内容',
      files: [
        '/path/to/image1.jpg',
        '/path/to/image2.jpg'
      ]
    });
    console.log('发布成功:', result);
  } catch (error) {
    console.error('发布失败:', error);
  }
}
```

#### 方式 B：打包 Python 环境（推荐，用户无需安装 Python）

使用 `pyinstaller` 将 Python 脚本打包成可执行文件：

```bash
# 安装 pyinstaller
pip install pyinstaller

# 打包 xhs_cli.py
pyinstaller --onefile --name xhs-cli xhs_cli.py

# 这会在 dist/ 目录生成可执行文件
# Windows: xhs-cli.exe
# macOS/Linux: xhs-cli
```

然后在 Electron 中指向这个可执行文件：

```javascript
// main.js
const path = require('path');
const { app } = require('electron');
const XhsElectron = require('./xhs/xhs-electron');

// 根据平台选择可执行文件路径
function getPythonPath() {
  if (process.platform === 'win32') {
    return path.join(__dirname, 'resources', 'xhs-cli.exe');
  } else {
    return path.join(__dirname, 'resources', 'xhs-cli');
  }
}

const xhs = new XhsElectron({
  pythonPath: getPythonPath(),  // 使用打包的可执行文件
  scriptPath: null  // 不需要，因为已经打包在一起
});
```

**注意**：使用 `pyinstaller` 打包时，需要修改 `xhs_cli.py`，因为它会被打包进可执行文件。

### 4. 更完善的打包方案：使用 electron-builder

使用 `electron-builder` 将 Python 环境一起打包：

1. **安装 electron-builder**

```bash
npm install --save-dev electron-builder
```

2. **配置 package.json**

```json
{
  "build": {
    "appId": "com.yourcompany.yourapp",
    "files": [
      "main.js",
      "renderer.js",
      "xhs/**/*",
      "resources/**/*"
    ],
    "extraResources": [
      {
        "from": "python-dist",
        "to": "python",
        "filter": ["**/*"]
      }
    ]
  }
}
```

3. **准备 Python 可执行文件**

对于 Windows：
```bash
pyinstaller --onefile --name xhs-cli xhs_cli.py
# 复制 dist/xhs-cli.exe 到 python-dist/
```

对于 macOS：
```bash
pyinstaller --onefile --name xhs-cli xhs_cli.py
# 复制 dist/xhs-cli 到 python-dist/
```

对于 Linux：
```bash
pyinstaller --onefile --name xhs-cli xhs_cli.py
# 复制 dist/xhs-cli 到 python-dist/
```

4. **在代码中获取打包后的路径**

```javascript
// main.js
const path = require('path');
const { app } = require('electron');

function getPythonPath() {
  const isDev = process.env.NODE_ENV === 'development';
  
  if (isDev) {
    // 开发环境使用系统 Python
    return 'python';
  } else {
    // 生产环境使用打包的 Python
    const pythonDir = path.join(process.resourcesPath, 'python');
    if (process.platform === 'win32') {
      return path.join(pythonDir, 'xhs-cli.exe');
    } else {
      return path.join(pythonDir, 'xhs-cli');
    }
  }
}

const xhs = new XhsElectron({
  pythonPath: getPythonPath()
});
```

### 5. 处理文件路径

Electron 应用中，用户选择的文件路径需要转换为系统路径：

```javascript
// 使用 Electron 的 dialog 选择文件
const { dialog } = require('electron');

async function selectImages() {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }
    ]
  });
  
  if (!result.canceled) {
    return result.filePaths;  // 返回文件路径数组
  }
  return [];
}
```

### 6. 完整示例：发布笔记功能

```javascript
// main.js
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const XhsElectron = require('./xhs/xhs-electron');

let xhs;

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.loadFile('index.html');
}

app.whenReady().then(() => {
  // 初始化 XHS
  xhs = new XhsElectron({
    pythonPath: getPythonPath(),
    scriptPath: path.join(__dirname, 'xhs', 'xhs_cli.py'),
    cookie: getCookieFromStorage()
  });

  createWindow();
});

// IPC 处理
ipcMain.handle('xhs-publish-image', async (event, params) => {
  try {
    const result = await xhs.publishImageNote(params);
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('xhs-search-topics', async (event, keyword) => {
  try {
    const result = await xhs.searchTopics(keyword);
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('xhs-get-user-info', async () => {
  try {
    const result = await xhs.getUserInfo();
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
```

```javascript
// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('xhs', {
  publishImage: (params) => ipcRenderer.invoke('xhs-publish-image', params),
  searchTopics: (keyword) => ipcRenderer.invoke('xhs-search-topics', keyword),
  getUserInfo: () => ipcRenderer.invoke('xhs-get-user-info')
});
```

```html
<!-- renderer.html -->
<!DOCTYPE html>
<html>
<head>
  <title>XHS 发布工具</title>
</head>
<body>
  <h1>发布小红书笔记</h1>
  <input type="text" id="title" placeholder="标题">
  <textarea id="desc" placeholder="内容"></textarea>
  <input type="file" id="images" multiple accept="image/*">
  <button onclick="publish()">发布</button>

  <script>
    async function publish() {
      const title = document.getElementById('title').value;
      const desc = document.getElementById('desc').value;
      const files = Array.from(document.getElementById('images').files).map(f => f.path);
      
      const result = await window.xhs.publishImage({
        title,
        desc,
        files
      });
      
      if (result.success) {
        alert('发布成功！');
      } else {
        alert('发布失败：' + result.error);
      }
    }
  </script>
</body>
</html>
```

## 注意事项

1. **Python 环境**：
   - 开发环境：确保安装了 Python 和 xhs 库
   - 生产环境：需要打包 Python 可执行文件或要求用户安装 Python

2. **文件路径**：
   - Windows 和 macOS/Linux 路径格式不同
   - 使用 `path` 模块处理路径，避免硬编码

3. **错误处理**：
   - Python 进程可能失败，需要捕获错误
   - Cookie 可能过期，需要提示用户更新

4. **打包大小**：
   - 打包 Python 环境会增加应用体积（几十MB到几百MB）
   - 考虑使用 `pyinstaller --onefile` 减少文件数量

5. **性能**：
   - Python 进程启动需要时间，考虑使用进程池
   - 大文件上传可能需要显示进度

## 推荐方案

对于分发给用户的 Electron 应用，推荐：
1. 使用 `pyinstaller` 将 Python 脚本打包成可执行文件
2. 使用 `electron-builder` 打包 Electron 应用
3. 将 Python 可执行文件作为 `extraResources` 打包进去
4. 在运行时检测并使用打包的 Python 可执行文件

这样用户无需安装 Python，应用可以直接使用。

