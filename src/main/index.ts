import { app, BrowserWindow, globalShortcut, shell } from 'electron'
import { join } from 'path'
import { closeDb, initDb } from './db'
import { registerIpc } from './ipc'

// AppImage 里 chrome-sandbox 帮助程序无法设置 SUID，关掉沙箱以便正常启动。
app.commandLine.appendSwitch('no-sandbox')

// 开发和生产用不同的 userData，避免 dev 写入的数据进到打包产物里。
if (!app.isPackaged) {
  app.setPath('userData', join(app.getPath('appData'), 'wubi-notes-dev'))
}

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 500,
    title: 'Notes',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  initDb()
  registerIpc()
  createWindow()

  const okBoss = globalShortcut.register('CommandOrControl+Shift+H', () => {
    if (!mainWindow) return
    mainWindow.webContents.send('boss-key:toggle')
  })
  console.log('[shortcut] boss (Ctrl+Shift+H):', okBoss ? 'ok' : 'FAILED')

  // 拆字速查：全局快捷键，从任意应用按下即唤起窗口并跳到拆字页
  const okChaizi = globalShortcut.register('CommandOrControl+Shift+K', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    if (!mainWindow.isVisible()) mainWindow.show()
    mainWindow.focus()
    mainWindow.webContents.send('chaizi:open')
  })
  console.log('[shortcut] chaizi (Ctrl+Shift+K):', okChaizi ? 'ok' : 'FAILED')

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  closeDb()
})
