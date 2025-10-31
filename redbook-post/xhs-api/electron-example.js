/**
 * Electron 应用中使用 xhs API 的示例代码
 * 
 * 使用前请确保：
 * 1. xhs-api 服务已启动（可以通过 Docker 部署）
 * 2. 已获取小红书 cookie
 */

const API_BASE_URL = 'http://localhost:5005'; // 修改为你的 API 服务地址

class XhsApiClient {
  constructor(baseUrl = API_BASE_URL) {
    this.baseUrl = baseUrl;
    this.sessionId = `electron_${Date.now()}`;
  }

  /**
   * 发送请求的通用方法
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`);
      }
      
      return data;
    } catch (error) {
      console.error('API 请求失败:', error);
      throw error;
    }
  }

  /**
   * 初始化客户端（设置 cookie）
   * @param {string} cookie - 小红书 cookie 字符串
   */
  async init(cookie) {
    return this.request('/init', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.sessionId,
        cookie: cookie,
      }),
    });
  }

  /**
   * 上传文件（图片或视频）
   * @param {File|Buffer} file - 文件对象
   * @returns {Promise<string>} 返回文件路径
   */
  async uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('session_id', this.sessionId);

    const response = await fetch(`${this.baseUrl}/upload`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || '上传失败');
    }

    return data.filepath;
  }

  /**
   * 发布图文笔记
   * @param {Object} params
   * @param {string} params.title - 笔记标题
   * @param {string} params.desc - 笔记内容
   * @param {string[]} params.imagePaths - 图片文件路径数组（服务器上的路径）
   * @param {Array} params.topics - 话题列表（可选）
   * @param {Array} params.ats - @用户列表（可选）
   * @param {string} params.postTime - 发布时间，格式：'2024-01-01 12:00:00'（可选）
   * @param {boolean} params.isPrivate - 是否私密发布（可选）
   */
  async publishImageNote({
    title,
    desc,
    imagePaths,
    topics = [],
    ats = [],
    postTime,
    isPrivate = false,
  }) {
    return this.request('/publish/image', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.sessionId,
        title,
        desc,
        files: imagePaths,
        topics,
        ats,
        post_time: postTime,
        is_private: isPrivate,
      }),
    });
  }

  /**
   * 发布视频笔记
   * @param {Object} params
   * @param {string} params.title - 视频标题
   * @param {string} params.desc - 视频描述
   * @param {string} params.videoPath - 视频文件路径（服务器上的路径）
   * @param {string} params.coverPath - 封面图片路径（可选）
   * @param {Array} params.topics - 话题列表（可选）
   * @param {Array} params.ats - @用户列表（可选）
   * @param {string} params.postTime - 发布时间（可选）
   * @param {boolean} params.isPrivate - 是否私密发布（可选）
   */
  async publishVideoNote({
    title,
    desc,
    videoPath,
    coverPath,
    topics = [],
    ats = [],
    postTime,
    isPrivate = false,
  }) {
    return this.request('/publish/video', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.sessionId,
        title,
        desc,
        video_path: videoPath,
        cover_path: coverPath,
        topics,
        ats,
        post_time: postTime,
        is_private: isPrivate,
      }),
    });
  }

  /**
   * 搜索话题建议
   * @param {string} keyword - 搜索关键词
   */
  async searchTopics(keyword) {
    return this.request('/suggest/topic', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.sessionId,
        keyword,
      }),
    });
  }

  /**
   * 搜索用户建议（用于@用户）
   * @param {string} keyword - 搜索关键词
   */
  async searchUsers(keyword) {
    return this.request('/suggest/user', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.sessionId,
        keyword,
      }),
    });
  }

  /**
   * 获取当前登录用户信息
   */
  async getUserInfo() {
    return this.request('/user/info', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.sessionId,
      }),
    });
  }

  /**
   * 获取已发布的笔记列表
   * @param {number} page - 页码（可选）
   * @param {number} tab - 标签（可选）
   */
  async getNotesList(page = 0, tab = 0) {
    return this.request('/notes/list', {
      method: 'POST',
      body: JSON.stringify({
        session_id: this.sessionId,
        page,
        tab,
      }),
    });
  }

  /**
   * 健康检查
   */
  async healthCheck() {
    return this.request('/health', {
      method: 'GET',
    });
  }
}

// 使用示例
async function example() {
  const client = new XhsApiClient('http://localhost:5005');

  try {
    // 1. 检查服务是否可用
    await client.healthCheck();
    console.log('服务可用');

    // 2. 初始化客户端（需要提供 cookie）
    const cookie = 'your_xiaohongshu_cookie_here';
    await client.init(cookie);
    console.log('客户端初始化成功');

    // 3. 获取用户信息
    const userInfo = await client.getUserInfo();
    console.log('用户信息:', userInfo);

    // 4. 搜索话题
    const topics = await client.searchTopics('Python');
    console.log('话题搜索结果:', topics);

    // 5. 上传图片并发布笔记
    // 注意：这里假设图片已经通过其他方式上传到服务器，或者使用 uploadFile 方法
    // 实际上，需要先将本地文件复制到服务器可访问的路径
    
    // 方式1：使用服务器上已存在的文件路径
    const imagePaths = [
      '/app/uploads/image1.jpg',
      '/app/uploads/image2.jpg',
    ];

    const result = await client.publishImageNote({
      title: '我的第一篇笔记',
      desc: '这是通过 API 发布的笔记内容\n支持换行',
      imagePaths,
      topics: topics.topics.slice(0, 1), // 使用第一个话题
      isPrivate: false,
    });

    console.log('发布成功:', result);

  } catch (error) {
    console.error('操作失败:', error);
  }
}

// 在 Electron 中使用
// 示例：在渲染进程中调用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = XhsApiClient;
}

// 如果是在 Electron 主进程中，可以使用 ipcMain/ipcRenderer
// 示例代码：
/*
// 主进程 (main.js)
const { ipcMain } = require('electron');
const XhsApiClient = require('./xhs-api-client');

const client = new XhsApiClient('http://localhost:5005');

ipcMain.handle('xhs-init', async (event, cookie) => {
  return await client.init(cookie);
});

ipcMain.handle('xhs-publish-image', async (event, params) => {
  return await client.publishImageNote(params);
});

// 渲染进程 (renderer.js)
const { ipcRenderer } = require('electron');

async function publishNote() {
  await ipcRenderer.invoke('xhs-init', 'your_cookie');
  const result = await ipcRenderer.invoke('xhs-publish-image', {
    title: '标题',
    desc: '内容',
    imagePaths: ['/path/to/image.jpg'],
  });
  console.log(result);
}
*/

