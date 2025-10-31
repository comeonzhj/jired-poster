import axios from 'axios'
import { Config } from '../types'

export async function polishText(content: string, config: Config): Promise<string> {
  if (!config.enablePolishing || !config.llmBaseUrl || !config.llmApiKey) {
    return content
  }

  try {
    const response = await axios.post(
      `${config.llmBaseUrl}/v1/chat/completions`,
      {
        model: config.llmModelName,
        messages: [
          {
            role: 'system',
            content: config.llmSystemPrompt,
          },
          {
            role: 'user',
            content: content,
          },
        ],
        temperature: 0.7,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.llmApiKey}`,
        },
      }
    )

    return response.data.choices[0]?.message?.content || content
  } catch (error: any) {
    console.error('Failed to polish text:', error)
    throw new Error(error.response?.data?.error?.message || '润色失败')
  }
}

/**
 * 生成标题（调用大模型 API）
 */
export async function generateTitle(content: string, config: Config): Promise<string> {
  if (!config.llmBaseUrl || !config.llmApiKey) {
    // 如果没有配置大模型，返回内容的前20个字符
    return content.slice(0, 20)
  }

  try {
    const response = await axios.post(
      `${config.llmBaseUrl}/v1/chat/completions`,
      {
        model: config.llmModelName,
        messages: [
          {
            role: 'system',
            content: '你是一个标题生成助手。请根据用户提供的内容，生成一个简洁、吸引人的标题，标题长度不超过20个字。只返回标题，不要包含其他说明文字。',
          },
          {
            role: 'user',
            content: `请为以下内容生成一个标题：\n\n${content}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 50,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.llmApiKey}`,
        },
      }
    )

    const title = response.data.choices[0]?.message?.content?.trim() || content.slice(0, 20)
    // 确保标题不超过20字
    return title.length > 20 ? title.slice(0, 20) : title
  } catch (error: any) {
    console.error('Failed to generate title:', error)
    // 失败时返回内容的前20个字符
    return content.slice(0, 20)
  }
}

export async function getUploadToken(jikeToken: string): Promise<string> {
  try {
    const response = await axios.get('https://upload.ruguoapp.com/token?bucket=jike&uploadType=PIC', {
      headers: {
        'x-jike-access-token': jikeToken,
      },
    })

    return response.data.uptoken
  } catch (error: any) {
    console.error('Failed to get upload token:', error)
    throw new Error(error.response?.data?.message || '获取上传凭证失败')
  }
}

export async function uploadImageToQiniu(
  file: File,
  token: string
): Promise<string> {
  const formData = new FormData()
  formData.append('token', token)
  formData.append('file', file)

  try {
    const response = await axios.post('https://upload.qiniup.com/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    return response.data.key
  } catch (error: any) {
    console.error('Failed to upload image:', error)
    throw new Error(error.response?.data?.error || '图片上传失败')
  }
}

export async function uploadImages(
  files: File[],
  jikeToken: string
): Promise<string[]> {
  const uploadToken = await getUploadToken(jikeToken)
  const uploadPromises = files.map((file) => uploadImageToQiniu(file, uploadToken))
  return Promise.all(uploadPromises)
}

export async function publishToJike(
  content: string,
  pictureKeys: string[],
  jikeToken: string,
  topicId: string
): Promise<void> {
  try {
    await axios.post(
      'https://api.ruguoapp.com/1.0/originalPosts/create',
      {
        content,
        pictureKeys,
        submitToTopic: topicId,
        syncToPersonalUpdate: true,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-jike-access-token': jikeToken,
        },
      }
    )
  } catch (error: any) {
    console.error('Failed to publish:', error)
    throw new Error(error.response?.data?.error?.message || '发布失败')
  }
}

/**
 * 保存文件到临时目录并返回路径
 */
export async function saveFileToTemp(file: File): Promise<string> {
  if (!window.electronAPI) {
    throw new Error('Electron API 不可用')
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Array.from(new Uint8Array(arrayBuffer))
  const filename = `${Date.now()}_${file.name}`
  
  return await window.electronAPI.saveTempFile(buffer, filename)
}

/**
 * 发布到小红书
 */
export async function publishToXhs(
  title: string,
  desc: string,
  filePaths: string[],
  cookie: string
): Promise<void> {
  if (!window.electronAPI) {
    throw new Error('Electron API 不可用')
  }

  const result = await window.electronAPI.xhsPublish({
    title,
    desc,
    filePaths,
    cookie,
  })

  if (!result.success) {
    throw new Error(result.error || '发布失败')
  }
}

