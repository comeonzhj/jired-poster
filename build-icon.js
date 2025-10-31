const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const iconPath = path.join(__dirname, 'icon.png')
const iconDir = path.join(__dirname, 'build')
const iconsetPath = path.join(iconDir, 'icon.iconset')

// 检查源图标是否存在
if (!fs.existsSync(iconPath)) {
  console.error('错误: icon.png 文件不存在')
  process.exit(1)
}

// 创建必要的目录
if (!fs.existsSync(iconDir)) {
  fs.mkdirSync(iconDir, { recursive: true })
}
if (!fs.existsSync(iconsetPath)) {
  fs.mkdirSync(iconsetPath, { recursive: true })
}

console.log('正在生成 Mac 应用图标...')

// Mac 图标需要的尺寸
const sizes = [
  { size: 16, scale: 1 },
  { size: 16, scale: 2 },
  { size: 32, scale: 1 },
  { size: 32, scale: 2 },
  { size: 128, scale: 1 },
  { size: 128, scale: 2 },
  { size: 256, scale: 1 },
  { size: 256, scale: 2 },
  { size: 512, scale: 1 },
  { size: 512, scale: 2 },
  { size: 1024, scale: 1 },
  { size: 1024, scale: 2 },
]

try {
  // 使用 sips 命令生成各种尺寸的图标
  sizes.forEach(({ size, scale }) => {
    const pixelSize = size * scale
    const filename = scale === 1 
      ? `icon_${size}x${size}.png`
      : `icon_${size}x${size}@${scale}x.png`
    const outputPath = path.join(iconsetPath, filename)
    
    try {
      execSync(`sips -z ${pixelSize} ${pixelSize} "${iconPath}" --out "${outputPath}"`, {
        stdio: 'ignore'
      })
      console.log(`✓ 生成 ${filename}`)
    } catch (error) {
      console.warn(`⚠ 生成 ${filename} 失败，跳过`)
    }
  })

  // 转换为 .icns 格式
  const icnsPath = path.join(iconDir, 'icon.icns')
  console.log('正在转换为 .icns 格式...')
  
  execSync(`iconutil -c icns "${iconsetPath}" -o "${icnsPath}"`, {
    stdio: 'inherit'
  })

  console.log(`✓ 图标生成成功: ${icnsPath}`)
  
  // 清理临时文件
  fs.rmSync(iconsetPath, { recursive: true })
  console.log('✓ 清理临时文件完成')
  
} catch (error) {
  console.error('错误:', error.message)
  process.exit(1)
}


