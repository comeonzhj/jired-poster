export interface Config {
  // 大模型配置
  llmBaseUrl: string
  llmModelName: string
  llmApiKey: string
  llmSystemPrompt: string
  enablePolishing: boolean

  // 即刻配置
  jikeToken: string
  topicId: string

  // 小红书配置
  xhsCookie: string
}

export interface ImageFile {
  file: File
  preview: string
  key?: string
  localPath?: string // 用于小红书发布的本地路径
}

