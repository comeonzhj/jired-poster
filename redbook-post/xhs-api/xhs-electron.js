/**
 * Electron 应用中的 XHS 发布功能封装
 * 直接调用 Python 脚本，无需部署服务
 * 
 * 使用前需要：
 * 1. 安装 Python 和 xhs 库：pip install xhs
 * 2. 或者将 Python 环境和依赖打包到 Electron 应用中
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

class XhsElectron {
  constructor(options = {}) {
    // Python 可执行文件路径
    // 如果使用 pyinstaller 打包，直接使用打包的可执行文件（无需 scriptPath）
    // 如果使用系统 Python，需要提供 scriptPath
    this.executablePath = options.executablePath || options.pythonPath;
    this.pythonPath = options.pythonPath || 'python';
    this.scriptPath = options.scriptPath || path.join(__dirname, 'xhs_cli.py');
    
    // Cookie 存储（可选，也可以每次都传入）
    this.cookie = options.cookie;
  }

  /**
   * 执行 Python 命令
   */
  async executeCommand(command, args) {
    return new Promise((resolve, reject) => {
      // 准备输入数据
      const inputData = JSON.stringify({
        command,
        args: {
          ...args,
          cookie: args.cookie || this.cookie
        }
      });

      // 如果提供了可执行文件路径（打包后的），直接使用它
      // 否则使用 python + 脚本路径
      const commandPath = this.executablePath || this.pythonPath;
      const commandArgs = this.executablePath ? [] : [this.scriptPath];

      // 启动 Python 进程
      const pythonProcess = spawn(commandPath, commandArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false
      });

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          try {
            const error = JSON.parse(stderr);
            reject(new Error(error.error || stderr || `进程退出，代码: ${code}`));
          } catch (e) {
            reject(new Error(stderr || `进程退出，代码: ${code}`));
          }
          return;
        }

        try {
          const result = JSON.parse(stdout);
          if (result.error) {
            reject(new Error(result.error));
          } else {
            resolve(result);
          }
        } catch (e) {
          reject(new Error(`解析结果失败: ${stdout}`));
        }
      });

      // 发送输入数据
      pythonProcess.stdin.write(inputData);
      pythonProcess.stdin.end();
    });
  }

  /**
   * 设置 Cookie
   */
  setCookie(cookie) {
    this.cookie = cookie;
  }

  /**
   * 获取用户信息
   */
  async getUserInfo(cookie) {
    return this.executeCommand('get_user_info', { cookie });
  }

  /**
   * 发布图文笔记
   * @param {Object} params
   * @param {string} params.title - 笔记标题
   * @param {string} params.desc - 笔记内容
   * @param {string[]} params.files - 图片文件路径数组（本地绝对路径）
   * @param {Array} params.topics - 话题列表（可选）
   * @param {Array} params.ats - @用户列表（可选）
   * @param {string} params.postTime - 发布时间，格式：'2024-01-01 12:00:00'（可选）
   * @param {boolean} params.isPrivate - 是否私密发布（可选）
   * @param {string} params.cookie - Cookie（如果未通过 setCookie 设置，需要传入）
   */
  async publishImageNote({
    title,
    desc = '',
    files,
    topics = [],
    ats = [],
    postTime,
    isPrivate = false,
    cookie
  }) {
    if (!files || files.length === 0) {
      throw new Error('files 是必需的');
    }

    // 验证文件是否存在
    for (const file of files) {
      try {
        await fs.access(file);
      } catch (e) {
        throw new Error(`文件不存在: ${file}`);
      }
    }

    return this.executeCommand('publish_image', {
      title,
      desc,
      files,
      topics,
      ats,
      post_time: postTime,
      is_private: isPrivate,
      cookie
    });
  }

  /**
   * 发布视频笔记
   */
  async publishVideoNote({
    title,
    desc = '',
    videoPath,
    coverPath,
    topics = [],
    ats = [],
    postTime,
    isPrivate = false,
    cookie
  }) {
    // 验证文件是否存在
    try {
      await fs.access(videoPath);
    } catch (e) {
      throw new Error(`视频文件不存在: ${videoPath}`);
    }

    if (coverPath) {
      try {
        await fs.access(coverPath);
      } catch (e) {
        throw new Error(`封面文件不存在: ${coverPath}`);
      }
    }

    return this.executeCommand('publish_video', {
      title,
      desc,
      video_path: videoPath,
      cover_path: coverPath,
      topics,
      ats,
      post_time: postTime,
      is_private: isPrivate,
      cookie
    });
  }

  /**
   * 搜索话题建议
   */
  async searchTopics(keyword, cookie) {
    return this.executeCommand('search_topics', {
      keyword,
      cookie
    });
  }

  /**
   * 搜索用户建议（用于@用户）
   */
  async searchUsers(keyword, cookie) {
    return this.executeCommand('search_users', {
      keyword,
      cookie
    });
  }

  /**
   * 获取笔记列表
   */
  async getNotesList(page = 0, tab = 0, cookie) {
    return this.executeCommand('get_notes_list', {
      page,
      tab,
      cookie
    });
  }
}

// 使用示例
async function example() {
  const xhs = new XhsElectron({
    // pythonPath: 'python',  // 使用系统 Python
    // 或者使用打包的 Python：
    // pythonPath: path.join(__dirname, 'python', 'python.exe'),  // Windows
    // pythonPath: path.join(__dirname, 'python', 'bin', 'python'),  // macOS/Linux
    cookie: 'your_cookie_here'  // 可选，也可以每次调用时传入
  });

  try {
    // 1. 获取用户信息
    const userInfo = await xhs.getUserInfo();
    console.log('用户信息:', userInfo);

    // 2. 搜索话题
    const topics = await xhs.searchTopics('Python');
    console.log('话题搜索结果:', topics);

    // 3. 发布图文笔记
    const result = await xhs.publishImageNote({
      title: '我的笔记标题',
      desc: '笔记内容描述',
      files: [
        '/Users/username/Pictures/image1.jpg',
        '/Users/username/Pictures/image2.jpg'
      ],
      topics: topics.topics.slice(0, 1),  // 使用第一个话题
      isPrivate: false
    });

    console.log('发布成功:', result);
  } catch (error) {
    console.error('操作失败:', error);
  }
}

// 在 Electron 中使用（通过 IPC）
// main.js 示例：
/*
const { ipcMain } = require('electron');
const XhsElectron = require('./xhs-electron');

const xhs = new XhsElectron({
  cookie: await getCookieFromStorage()
});

ipcMain.handle('xhs-publish-image', async (event, params) => {
  return await xhs.publishImageNote(params);
});

ipcMain.handle('xhs-search-topics', async (event, keyword) => {
  return await xhs.searchTopics(keyword);
});
*/

// renderer.js 示例：
/*
const { ipcRenderer } = require('electron');

async function publishNote() {
  const result = await ipcRenderer.invoke('xhs-publish-image', {
    title: '标题',
    desc: '内容',
    files: ['/path/to/image.jpg']
  });
  console.log(result);
}
*/

module.exports = XhsElectron;

