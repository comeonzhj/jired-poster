const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs').promises
const fsSync = require('fs')

class XhsElectron {
  constructor(options = {}) {
    // Python 可执行文件路径
    // 如果使用 pyinstaller 打包，直接使用打包的可执行文件（无需 scriptPath）
    // 如果使用系统 Python，需要提供 scriptPath
    this.executablePath = options.executablePath // 只有明确指定 executablePath 时才使用
    this.pythonPath = options.pythonPath || 'python3'
    this.scriptPath = options.scriptPath || path.join(__dirname, 'xhs_cli.py')
    
    // Cookie 存储（可选，也可以每次都传入）
    this.cookie = options.cookie
  }

  /**
   * 执行 Python 命令
   */
  async executeCommand(command, args) {
    return new Promise((resolve, reject) => {
      // 确保 args 中的 cookie 被正确设置
      const finalArgs = {
        ...args,
        cookie: args.cookie || this.cookie
      }

      // 准备输入数据 - 确保 JSON 正确序列化
      const inputData = JSON.stringify({
        command,
        args: finalArgs
      }, null, 0) + '\n' // 添加换行符确保 Python 能正确读取

      // 如果提供了可执行文件路径（打包后的），直接使用它
      // 否则使用 python + 脚本路径
      let commandPath, commandArgs
      
      if (this.executablePath) {
        // 使用打包的可执行文件
        commandPath = this.executablePath
        commandArgs = []
        
        // 验证可执行文件是否存在
        if (!fsSync.existsSync(commandPath)) {
          reject(new Error(`Python 可执行文件不存在: ${commandPath}`))
          return
        }
      } else {
        // 使用系统 Python + 脚本路径
        commandPath = this.pythonPath
        if (!this.scriptPath) {
          reject(new Error('脚本路径未设置'))
          return
        }
        // 确保脚本路径是绝对路径
        commandArgs = [path.isAbsolute(this.scriptPath) ? this.scriptPath : path.resolve(this.scriptPath)]
        
        // 验证脚本是否存在
        if (!fsSync.existsSync(commandArgs[0])) {
          reject(new Error(`Python 脚本不存在: ${commandArgs[0]}`))
          return
        }
      }

      console.log('Executing Python:', commandPath, commandArgs.join(' '))
      console.log('Executable exists:', this.executablePath ? fsSync.existsSync(commandPath) : 'N/A')
      console.log('Script path:', this.scriptPath)
      console.log('Script exists:', this.scriptPath ? fsSync.existsSync(this.scriptPath) : 'N/A')
      console.log('Input data preview:', inputData.substring(0, 200))

      // 启动 Python 进程
      const spawnOptions = {
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false
      }
      
      // 只在有脚本路径时设置工作目录（生产环境使用打包的可执行文件时不需要）
      if (this.scriptPath && fsSync.existsSync(this.scriptPath)) {
        spawnOptions.cwd = path.dirname(this.scriptPath)
      }

      const pythonProcess = spawn(commandPath, commandArgs, spawnOptions)

      let stdout = ''
      let stderr = ''

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString()
      })

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString()
      })

      pythonProcess.on('error', (error) => {
        console.error('Python process error:', error)
        reject(new Error(`无法启动 Python 进程: ${error.message}`))
      })

      pythonProcess.on('close', (code) => {
        console.log('Python process closed with code:', code)
        console.log('Raw stdout:', stdout)
        console.log('Raw stderr:', stderr)

        if (code !== 0) {
          try {
            const error = JSON.parse(stderr)
            reject(new Error(error.error || stderr || `进程退出，代码: ${code}`))
          } catch (e) {
            reject(new Error(stderr || `进程退出，代码: ${code}`))
          }
          return
        }

        try {
          // 清理 stdout：移除所有非 JSON 行，只保留 JSON 输出
          const lines = stdout.split('\n').filter(line => line.trim())
          let jsonLine = null
          
          // 从后往前查找 JSON 行
          for (let i = lines.length - 1; i >= 0; i--) {
            const line = lines[i].trim()
            if (line.startsWith('{') && line.endsWith('}')) {
              try {
                JSON.parse(line)
                jsonLine = line
                break
              } catch (e) {
                // 不是有效的 JSON，继续查找
              }
            }
          }
          
          if (!jsonLine) {
            // 如果找不到 JSON，尝试解析整个 stdout
            jsonLine = stdout.trim()
          }
          
          const result = JSON.parse(jsonLine)
          if (result.error) {
            reject(new Error(result.error))
          } else {
            resolve(result)
          }
        } catch (e) {
          reject(new Error(`解析结果失败: ${stdout}. 错误: ${e.message}`))
        }
      })

      // 发送输入数据
      pythonProcess.stdin.write(inputData, 'utf8')
      pythonProcess.stdin.end()
    })
  }

  /**
   * 设置 Cookie
   */
  setCookie(cookie) {
    this.cookie = cookie
  }

  /**
   * 获取用户信息
   */
  async getUserInfo(cookie) {
    return this.executeCommand('get_user_info', { cookie })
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
      throw new Error('files 是必需的')
    }

    // 验证文件是否存在
    for (const file of files) {
      try {
        await fs.access(file)
      } catch (e) {
        throw new Error(`文件不存在: ${file}`)
      }
    }

    // 确保所有参数都是正确的类型
    const params = {
      title: String(title),
      desc: String(desc || ''),
      files: Array.isArray(files) ? files : [],
      topics: Array.isArray(topics) ? topics : [],
      ats: Array.isArray(ats) ? ats : [],
      cookie: cookie || this.cookie
    }

    // 只有当有值时才添加可选参数
    if (postTime) {
      params.post_time = String(postTime)
    }
    if (typeof isPrivate === 'boolean') {
      params.is_private = isPrivate
    }

    return this.executeCommand('publish_image', params)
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
      await fs.access(videoPath)
    } catch (e) {
      throw new Error(`视频文件不存在: ${videoPath}`)
    }

    if (coverPath) {
      try {
        await fs.access(coverPath)
      } catch (e) {
        throw new Error(`封面文件不存在: ${coverPath}`)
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
    })
  }

  /**
   * 搜索话题建议
   */
  async searchTopics(keyword, cookie) {
    return this.executeCommand('search_topics', {
      keyword,
      cookie
    })
  }

  /**
   * 搜索用户建议（用于@用户）
   */
  async searchUsers(keyword, cookie) {
    return this.executeCommand('search_users', {
      keyword,
      cookie
    })
  }

  /**
   * 获取笔记列表
   */
  async getNotesList(page = 0, tab = 0, cookie) {
    return this.executeCommand('get_notes_list', {
      page,
      tab,
      cookie
    })
  }
}

module.exports = XhsElectron
