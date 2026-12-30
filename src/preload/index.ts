import { contextBridge, ipcRenderer } from 'electron'
import type { PickResult } from '../shared/types'

const api = {
  pickImages: (): Promise<PickResult> => ipcRenderer.invoke('photos:pick') // we wrote the req now we have to write handler for it in main process
}

if (process.contextIsolated) {
  //now on runtime preload will attach window.api
  contextBridge.exposeInMainWorld('api', api)
} else {
  console.error('context isolation is disabled')
}

/* why it exists?
Preload runs in a special middle ground — it can only talk to Electron's ipcRenderer, and it can safely expose a tiny API onto window in React using contextBridge. 
*/
