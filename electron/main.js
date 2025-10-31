const { app, BrowserWindow, globalShortcut, ipcMain, dialog } = require('electron')
const path = require('path')
const fs = require('fs').promises

const XhsElectron = require('./xhs/xhs-electron')

let mainWindow = null
let xhs = null
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

// 获取 Python 可执行文件路径
function getPythonPath() {
  if (isDev) {
    // 开发环境：尝试使用系统 Python
    return 'python3'
  } else {
    // 生产环境：使用打包的 Python 可执行文件
    const pythonDir = path.join(process.resourcesPath, 'python')
    if (process.platform === 'win32') {
      return path.join(pythonDir, 'xhs-cli.exe')
    } else {
      return path.join(pythonDir, 'xhs-cli')
    }
  }
}

// 初始化 XHS
function initXhs() {
  const pythonPath = getPythonPath()
  const scriptPath = isDev ? path.join(__dirname, 'xhs', 'xhs_cli.py') : null
  
  console.log('Initializing XHS with:', {
    pythonPath,
    scriptPath,
    isDev,
    __dirname
  })
  
  xhs = new XhsElectron({
    pythonPath: pythonPath,
    scriptPath: scriptPath
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 600,
    height: 700,
    backgroundColor: '#1E1E1E',
    frame: false,
    transparent: true,
    hasShadow: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    show: false,
    skipTaskbar: false,
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.on('blur', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide()
    }
  })
}

function toggleWindow() {
  if (!mainWindow) {
    createWindow()
    mainWindow?.show()
    return
  }

  if (mainWindow.isVisible()) {
    mainWindow.hide()
  } else {
    mainWindow.show()
    mainWindow.focus()
  }
}

app.whenReady().then(() => {
  initXhs()
  createWindow()

  // 注册全局快捷键 Command+Shift+P
  globalShortcut.register('CommandOrControl+Shift+P', () => {
    toggleWindow()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

// IPC handlers
ipcMain.handle('window-minimize', () => {
  mainWindow?.minimize()
})

ipcMain.handle('window-close', () => {
  mainWindow?.hide()
})

ipcMain.handle('window-show', () => {
  mainWindow?.show()
})

// 保存文件到临时目录
ipcMain.handle('save-temp-file', async (event, { buffer, filename }) => {
  const tempDir = path.join(app.getPath('temp'), 'jike-poster')
  await fs.mkdir(tempDir, { recursive: true })
  const filePath = path.join(tempDir, filename)
  await fs.writeFile(filePath, Buffer.from(buffer))
  return filePath
})

// 清理临时文件
ipcMain.handle('cleanup-temp-files', async (event, filePaths) => {
  for (const filePath of filePaths) {
    try {
      await fs.unlink(filePath)
    } catch (e) {
      console.error(`Failed to delete ${filePath}:`, e)
    }
  }
})

// 发布到小红书
ipcMain.handle('xhs-publish', async (event, { title, desc, filePaths, cookie }) => {
  try {
    if (!xhs) {
      initXhs()
    }
    
    if (cookie) {
      xhs.setCookie(cookie)
    }
    
    const result = await xhs.publishImageNote({
      title,
      desc,
      files: filePaths,
      cookie
    })
    
    return { success: true, data: result }
  } catch (error) {
    console.error('XHS publish error:', error)
    return { success: false, error: error.message || '发布失败' }
  }
})

