import { useState } from 'react'
import { Config, ImageFile } from '../types'
import { polishText, uploadImages, publishToJike, generateTitle, saveFileToTemp, publishToXhs } from '../utils/api'

declare global {
  interface Window {
    electronAPI?: {
      cleanupTempFiles: (filePaths: string[]) => Promise<void>
    }
  }
}

interface ContentEditorProps {
  config: Config
}

export default function ContentEditor({ config }: ContentEditorProps) {
  const [content, setContent] = useState('')
  const [images, setImages] = useState<ImageFile[]>([])
  const [isPublishing, setIsPublishing] = useState(false)
  const [enablePolishing, setEnablePolishing] = useState(config.enablePolishing)
  const [publishToJikeEnabled, setPublishToJikeEnabled] = useState(true)
  const [publishToXhsEnabled, setPublishToXhsEnabled] = useState(false)

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const newImages: ImageFile[] = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }))
    setImages([...images, ...newImages])
  }

  const handleRemoveImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index)
    URL.revokeObjectURL(images[index].preview)
    setImages(newImages)
  }

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items)
    const imageItems = items.filter((item) => item.type.startsWith('image/'))

    if (imageItems.length > 0) {
      e.preventDefault()
      const newImages: ImageFile[] = (await Promise.all(
        imageItems.map((item) => {
          const file = item.getAsFile()
          if (!file) return null
          return {
            file,
            preview: URL.createObjectURL(file),
          }
        })
      )).filter((img): img is ImageFile => img !== null)
      setImages([...images, ...newImages])
    }
  }

  const handlePublish = async () => {
    if (!content.trim() && images.length === 0) {
      alert('请至少输入文本或添加图片')
      return
    }

    // 检查小红书发布条件
    if (publishToXhsEnabled && images.length === 0) {
      alert('小红书必须发布图片，请先添加图片')
      return
    }

    setIsPublishing(true)

    try {
      // 1. 润色文本（如果启用）
      let finalContent = content
      if (enablePolishing && content.trim()) {
        finalContent = await polishText(content, { ...config, enablePolishing })
      }

      const promises: Promise<any>[] = []

      // 2. 发布到即刻
      if (publishToJikeEnabled && config.jikeToken) {
        promises.push(
          (async () => {
            const pictureKeys: string[] = []
            if (images.length > 0) {
              const files = images.map((img) => img.file)
              const keys = await uploadImages(files, config.jikeToken)
              pictureKeys.push(...keys)
            }
            await publishToJike(finalContent, pictureKeys, config.jikeToken, config.topicId)
          })()
        )
      }

      // 3. 发布到小红书
      if (publishToXhsEnabled && config.xhsCookie && images.length > 0) {
        promises.push(
          (async () => {
            // 生成标题
            const title = await generateTitle(finalContent, config)
            
            // 保存图片到临时目录
            const filePaths: string[] = []
            for (const img of images) {
              const filePath = await saveFileToTemp(img.file)
              filePaths.push(filePath)
            }
            
            // 发布到小红书
            await publishToXhs(title, finalContent, filePaths, config.xhsCookie)
            
            // 清理临时文件
            if (window.electronAPI) {
              await window.electronAPI.cleanupTempFiles(filePaths)
            }
          })()
        )
      }

      await Promise.all(promises)

      // 4. 清空内容
      setContent('')
      images.forEach((img) => URL.revokeObjectURL(img.preview))
      setImages([])
      setPublishToXhsEnabled(false)

      alert('发布成功！')
    } catch (error: any) {
      console.error('Failed to publish:', error)
      alert(`发布失败: ${error.message || '未知错误'}`)
    } finally {
      setIsPublishing(false)
    }
  }

  return (
    <div className="p-4 space-y-4">
      {/* 文本输入 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-light text-sm font-medium">内容</label>
          <label className="flex items-center gap-2 text-xs text-gray cursor-pointer">
            <input
              type="checkbox"
              checked={enablePolishing}
              onChange={(e) => setEnablePolishing(e.target.checked)}
              className="w-3 h-3 rounded"
            />
            <span>启用润色</span>
          </label>
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onPaste={handlePaste}
          placeholder="输入或粘贴内容，支持直接粘贴图片..."
          className="w-full h-40 px-3 py-2 bg-light rounded-lg text-dark text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* 图片预览 */}
      {images.length > 0 && (
        <div className="space-y-2">
          <label className="text-light text-sm font-medium">图片</label>
          <div className="grid grid-cols-3 gap-2">
            {images.map((img, index) => (
              <div key={index} className="relative group">
                <img
                  src={img.preview}
                  alt={`预览 ${index + 1}`}
                  className="w-full h-24 object-cover rounded-lg"
                />
                <button
                  onClick={() => handleRemoveImage(index)}
                  className="absolute top-1 right-1 w-5 h-5 bg-dark/80 text-light rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 发布选项 */}
      <div className="space-y-2">
        <label className="text-light text-sm font-medium">发布平台</label>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs text-gray cursor-pointer">
            <input
              type="checkbox"
              checked={publishToJikeEnabled}
              onChange={(e) => setPublishToJikeEnabled(e.target.checked)}
              className="w-3 h-3 rounded"
            />
            <span>发布到即刻</span>
          </label>
          <label className={`flex items-center gap-2 text-xs cursor-pointer ${images.length === 0 ? 'text-gray' : 'text-gray'}`}>
            <input
              type="checkbox"
              checked={publishToXhsEnabled}
              onChange={(e) => setPublishToXhsEnabled(e.target.checked)}
              disabled={images.length === 0}
              className="w-3 h-3 rounded"
            />
            <span className="flex items-center gap-1">
              发布到小红书
              {images.length === 0 && (
                <span className="text-xhs text-[10px]">(需添加图片)</span>
              )}
            </span>
          </label>
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-2">
        <label className="flex-1 px-4 py-2 bg-gray hover:bg-gray/80 text-dark rounded-lg cursor-pointer text-center text-sm font-medium transition-colors">
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
            className="hidden"
          />
          添加图片
        </label>
        <button
          onClick={handlePublish}
          disabled={
            isPublishing ||
            (!content.trim() && images.length === 0) ||
            (publishToXhsEnabled && images.length === 0) ||
            (!publishToJikeEnabled && !publishToXhsEnabled)
          }
          className="flex-1 px-4 py-2 bg-accent hover:bg-accent/80 disabled:bg-gray disabled:text-gray-500 text-dark rounded-lg font-medium transition-colors relative"
        >
          {isPublishing ? '发布中...' : '发布'}
          {publishToXhsEnabled && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-xhs rounded-full"></span>
          )}
        </button>
      </div>
    </div>
  )
}
