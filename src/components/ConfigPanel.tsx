import { useState, useEffect } from 'react'
import { Config } from '../types'

interface ConfigPanelProps {
  config: Config | null
  onClose: () => void
  onSave: (config: Config) => void
}

export default function ConfigPanel({ config, onClose, onSave }: ConfigPanelProps) {
  const [formData, setFormData] = useState<Config>({
    llmBaseUrl: '',
    llmModelName: '',
    llmApiKey: '',
    llmSystemPrompt: '',
    enablePolishing: true,
    jikeToken: '',
    topicId: '55e02198dcef9f0e00d7b3c3',
    xhsCookie: '',
  })

  useEffect(() => {
    if (config) {
      setFormData(config)
    }
  }, [config])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-dark/80 flex items-center justify-center z-50">
      <div className="bg-dark border border-gray/20 rounded-lg w-full max-w-md m-4 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-gray/20 flex-shrink-0">
          <h2 className="text-light text-lg font-medium">设置</h2>
          <button
            onClick={onClose}
            className="text-gray hover:text-light transition-colors"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* 大模型配置 */}
            <div className="space-y-3">
              <h3 className="text-light text-sm font-medium">大模型配置</h3>
              
              <div>
                <label className="block text-gray text-xs mb-1">Base URL</label>
                <input
                  type="text"
                  value={formData.llmBaseUrl}
                  onChange={(e) => setFormData({ ...formData, llmBaseUrl: e.target.value })}
                  placeholder="https://api.openai.com"
                  className="w-full px-3 py-2 bg-light rounded text-dark text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-gray text-xs mb-1">Model Name</label>
                <input
                  type="text"
                  value={formData.llmModelName}
                  onChange={(e) => setFormData({ ...formData, llmModelName: e.target.value })}
                  placeholder="gpt-4"
                  className="w-full px-3 py-2 bg-light rounded text-dark text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-gray text-xs mb-1">API Key</label>
                <input
                  type="password"
                  value={formData.llmApiKey}
                  onChange={(e) => setFormData({ ...formData, llmApiKey: e.target.value })}
                  placeholder="sk-..."
                  className="w-full px-3 py-2 bg-light rounded text-dark text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-gray text-xs mb-1">系统提示</label>
                <textarea
                  value={formData.llmSystemPrompt}
                  onChange={(e) => setFormData({ ...formData, llmSystemPrompt: e.target.value })}
                  placeholder="你是一个内容创作助手..."
                  rows={3}
                  className="w-full px-3 py-2 bg-light rounded text-dark text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-gray cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.enablePolishing}
                  onChange={(e) => setFormData({ ...formData, enablePolishing: e.target.checked })}
                  className="w-3 h-3 rounded"
                />
                <span>默认启用润色</span>
              </label>
            </div>

            {/* 即刻配置 */}
            <div className="space-y-3 pt-4 border-t border-gray/20">
              <h3 className="text-light text-sm font-medium">即刻配置</h3>
              
              <div>
                <label className="block text-gray text-xs mb-1">Access Token</label>
                <input
                  type="password"
                  value={formData.jikeToken}
                  onChange={(e) => setFormData({ ...formData, jikeToken: e.target.value })}
                  placeholder="从浏览器获取 x-jike-access-token"
                  className="w-full px-3 py-2 bg-light rounded text-dark text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-gray text-xs mb-1">话题 ID</label>
                <input
                  type="text"
                  value={formData.topicId}
                  onChange={(e) => setFormData({ ...formData, topicId: e.target.value })}
                  placeholder="55e02198dcef9f0e00d7b3c3"
                  className="w-full px-3 py-2 bg-light rounded text-dark text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            {/* 小红书配置 */}
            <div className="space-y-3 pt-4 border-t border-gray/20">
              <h3 className="text-light text-sm font-medium flex items-center gap-2">
                <span>小红书配置</span>
                <span className="text-[10px] text-xhs">#FF213A</span>
              </h3>
              
              <div>
                <label className="block text-gray text-xs mb-1">Cookie</label>
                <input
                  type="password"
                  value={formData.xhsCookie}
                  onChange={(e) => setFormData({ ...formData, xhsCookie: e.target.value })}
                  placeholder="从浏览器获取小红书 Cookie"
                  className="w-full px-3 py-2 bg-light rounded text-dark text-sm focus:outline-none focus:ring-2 focus:ring-xhs"
                />
                <p className="text-[10px] text-gray mt-1">小红书网页版登录后，从浏览器开发者工具中复制 Cookie</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 p-4 border-t border-gray/20 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray hover:bg-gray/80 text-dark rounded-lg font-medium transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-accent hover:bg-accent/80 text-dark rounded-lg font-medium transition-colors"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

