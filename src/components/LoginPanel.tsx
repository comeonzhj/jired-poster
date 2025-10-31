import { useState } from 'react'
import { Config } from '../types'

interface LoginPanelProps {
  onLogin: (config: Config) => void
}

export default function LoginPanel({ onLogin }: LoginPanelProps) {
  const [token, setToken] = useState('')
  const [topicId, setTopicId] = useState('55e02198dcef9f0e00d7b3c3')
  const [xhsCookie, setXhsCookie] = useState('')

  const handleLogin = () => {
    if (!token.trim()) {
      alert('请输入 Access Token')
      return
    }

    // 创建默认配置并保存 token
    const config: Config = {
      llmBaseUrl: '',
      llmModelName: '',
      llmApiKey: '',
      llmSystemPrompt: '你是一个内容创作助手，请对用户输入的内容进行润色，使其更加生动有趣，同时保持原意不变。',
      enablePolishing: true,
      jikeToken: token,
      topicId: topicId || '55e02198dcef9f0e00d7b3c3',
      xhsCookie: xhsCookie || '',
    }

    onLogin(config)
  }

  return (
    <div className="p-6 space-y-4">
      <div className="text-center space-y-2">
        <h2 className="text-light text-xl font-medium">欢迎使用即红发布助手</h2>
        <p className="text-gray text-sm">请先配置即刻 Access Token</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-gray text-xs mb-2">获取 Access Token 方法：</label>
          <div className="bg-gray/10 rounded-lg p-3 text-xs text-gray space-y-1">
            <p>1. 打开即刻网页版并登录</p>
            <p>2. 按 F12 打开开发者工具</p>
            <p>3. 在 Network 标签中查看任意请求</p>
            <p>4. 找到请求头中的 x-jike-access-token</p>
            <p>5. 复制并粘贴到下方</p>
          </div>
        </div>

        <div>
          <label className="block text-light text-sm mb-2">Access Token</label>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="粘贴 x-jike-access-token"
            className="w-full px-3 py-2 bg-light rounded-lg text-dark text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div>
          <label className="block text-light text-sm mb-2">默认发布话题ID（可选）</label>
          <input
            type="text"
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            placeholder="55e02198dcef9f0e00d7b3c3"
            className="w-full px-3 py-2 bg-light rounded-lg text-dark text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="pt-4 border-t border-gray/20">
          <div className="flex items-center gap-2 mb-2">
            <label className="block text-light text-sm">小红书 Cookie（可选）</label>
            <span className="text-[10px] text-xhs">#FF213A</span>
          </div>
          <input
            type="password"
            value={xhsCookie}
            onChange={(e) => setXhsCookie(e.target.value)}
            placeholder="从浏览器获取小红书 Cookie（可选）"
            className="w-full px-3 py-2 bg-light rounded-lg text-dark text-sm focus:outline-none focus:ring-2 focus:ring-xhs"
          />
          <p className="text-[10px] text-gray mt-1">小红书网页版登录后，从浏览器开发者工具中复制 Cookie</p>
        </div>

        <button
          onClick={handleLogin}
          disabled={!token.trim()}
          className="w-full px-4 py-3 bg-accent hover:bg-accent/80 disabled:bg-gray disabled:text-gray-500 text-dark rounded-lg font-medium transition-colors"
        >
          保存配置
        </button>
      </div>
    </div>
  )
}

