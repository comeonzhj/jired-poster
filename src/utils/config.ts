import { Config } from './types'

const CONFIG_KEY = 'jike-poster-config'

export async function getConfig(): Promise<Config | null> {
  try {
    const configStr = localStorage.getItem(CONFIG_KEY)
    if (!configStr) {
      return getDefaultConfig()
    }
    return JSON.parse(configStr)
  } catch (error) {
    console.error('Failed to load config:', error)
    return getDefaultConfig()
  }
}

export async function saveConfig(config: Config): Promise<void> {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
  } catch (error) {
    console.error('Failed to save config:', error)
    throw error
  }
}

function getDefaultConfig(): Config {
  return {
    llmBaseUrl: '',
    llmModelName: '',
    llmApiKey: '',
    llmSystemPrompt: '你是一个内容创作助手，请对用户输入的内容进行润色，使其更加生动有趣，同时保持原意不变。',
    enablePolishing: true,
    jikeToken: '',
    topicId: '55e02198dcef9f0e00d7b3c3', // 默认话题ID
    xhsCookie: '',
  }
}

