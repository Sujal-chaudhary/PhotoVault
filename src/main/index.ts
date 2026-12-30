import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join, basename, extname } from 'path'
import { readFile, stat } from 'fs/promises'
import type { PickResult, PickedImage } from '../shared/types'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

//these are my constants
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const MAX_FILES_PER_PICK = 10

const ALLOWED_EXTENSIONS = new Map<string, PickedImage['mimeType']>([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif']
])

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    //security flags
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    // Only allow https: links to open externally; prevents file:// or OS protocol handler abuse
    try {
      const parsed = new URL(details.url)
      if (parsed.protocol === 'https:') {
        void shell.openExternal(details.url)
      }
    } catch {
      // Ignore malformed URLs
    }
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

//business logic of my handelr:
async function pickImages(): Promise<PickResult> {
  //1. Open a native OS file picker(native dialog)
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  })

  //2. if user clicked cancel return empty result cleanly
  if (canceled || filePaths.length === 0) {
    return { images: [], rejected: [] }
  }

  //3. preaparing my output array
  const images: PickedImage[] = []
  const rejected: PickResult['rejected'] = [] // represent an object name rejected inside array

  //4.only using loop wiht for loop & not .forEach()
  for (let i = 0; i < filePaths.length; i++) {
    const filePath = filePaths[i] //filepaths means no. of file selected
    const name = basename(filePath)

    //rule 1: we can take 10 files at max
    if (i >= MAX_FILES_PER_PICK) {
      rejected.push({ name, reason: 'exceeds maximum of 10 files per pick' })
      continue
    }

    //rule 2: allowed extn -> MIME type
    const ext = extname(filePath).toLowerCase()
    const mimeType = ALLOWED_EXTENSIONS.get(ext)
    if (!mimeType) {
      rejected.push({ name, reason: 'Unsupported file type. Use JPG, PNG, WebP, or GIF.' })
      continue
    }

    // Rule 3: Check size BEFORE reading bytes, wrapped in try/catch so 1 bad file never throws
    try {
      const fileStats = await stat(filePath)
      if (!fileStats.isFile()) {
        rejected.push({ name, reason: 'Not a regular file' })
        continue
      }
      if (fileStats.size > MAX_FILE_SIZE_BYTES) {
        rejected.push({ name, reason: 'File exceeds 5 MB limit' })
        continue
      }

      const buffer = await readFile(filePath)
      images.push({
        name,
        mimeType,
        sizeBytes: fileStats.size,
        data: new Uint8Array(buffer)
      })
    } catch {
      rejected.push({ name, reason: 'Could not read file' })
    }
  }

  return { images, rejected }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  //registering my handler
  ipcMain.handle('photos:pick', pickImages)

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
