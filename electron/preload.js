const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  minimizeWindow: () => ipcRenderer.invoke('window-minimize'),
  closeWindow: () => ipcRenderer.invoke('window-close'),
  showWindow: () => ipcRenderer.invoke('window-show'),
  saveTempFile: (buffer, filename) => ipcRenderer.invoke('save-temp-file', { buffer, filename }),
  cleanupTempFiles: (filePaths) => ipcRenderer.invoke('cleanup-temp-files', filePaths),
  xhsPublish: (params) => ipcRenderer.invoke('xhs-publish', params),
})

