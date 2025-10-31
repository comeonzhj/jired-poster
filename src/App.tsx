import { useState, useEffect } from 'react'
import ContentEditor from './components/ContentEditor'
import ConfigPanel from './components/ConfigPanel'
import LoginPanel from './components/LoginPanel'
import { getConfig, saveConfig } from './utils/config'
import type { Config } from './types'

declare global {
  interface Window {
    electronAPI?: {
      minimizeWindow: () => Promise<void>
      closeWindow: () => Promise<void>
      showWindow: () => Promise<void>
      saveTempFile: (buffer: number[], filename: string) => Promise<string>
      cleanupTempFiles: (filePaths: string[]) => Promise<void>
      xhsPublish: (params: {
        title: string
        desc: string
        filePaths: string[]
        cookie: string
      }) => Promise<{ success: boolean; error?: string; data?: any }>
    }
  }
}

function App() {
  const [config, setConfig] = useState<Config | null>(null)
  const [showConfig, setShowConfig] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    loadConfig()
  }, [])

  const loadConfig = async () => {
    const savedConfig = await getConfig()
    setConfig(savedConfig)
    setIsLoggedIn(!!savedConfig?.jikeToken)
  }

  const handleConfigUpdate = async (newConfig: Config) => {
    await saveConfig(newConfig)
    setConfig(newConfig)
    setIsLoggedIn(!!newConfig.jikeToken)
  }

  const handleClose = () => {
    if (window.electronAPI) {
      window.electronAPI.closeWindow()
    }
  }

  const handleMinimize = () => {
    if (window.electronAPI) {
      window.electronAPI.minimizeWindow()
    }
  }

  return (
    <div className="w-full h-screen bg-dark rounded-lg overflow-hidden flex flex-col">
      {/* 标题栏 */}
      <div className="flex items-center justify-between px-4 py-3 bg-dark border-b border-gray/20">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-accent"></div>
          <span className="text-light text-sm font-medium">即红发布助手</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowConfig(true)}
            className="text-gray hover:text-light transition-colors text-xs"
          >
            设置
          </button>
          <button
            onClick={handleMinimize}
            className="w-3 h-3 rounded-full bg-gray hover:bg-accent transition-colors"
          />
          <button
            onClick={handleClose}
            className="w-3 h-3 rounded-full bg-gray hover:bg-red-500 transition-colors"
          />
        </div>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto">
        {!isLoggedIn ? (
          <LoginPanel onLogin={handleConfigUpdate} />
        ) : (
          <ContentEditor config={config!} />
        )}
      </div>

      {/* 配置面板 */}
      {showConfig && (
        <ConfigPanel
          config={config}
          onClose={() => setShowConfig(false)}
          onSave={handleConfigUpdate}
        />
      )}
    </div>
  )
}

export default App

