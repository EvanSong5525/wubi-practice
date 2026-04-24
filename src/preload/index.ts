import { contextBridge, ipcRenderer } from 'electron'

const api = {
  onBossKeyToggle: (handler: () => void) => {
    ipcRenderer.on('boss-key:toggle', handler)
    return () => ipcRenderer.removeListener('boss-key:toggle', handler)
  },
  onChaiziOpen: (handler: () => void) => {
    ipcRenderer.on('chaizi:open', handler)
    return () => ipcRenderer.removeListener('chaizi:open', handler)
  }
}

export interface PersistedArticle {
  id: string
  title: string
  body: string
  createdAt: number
}

export interface PersistedProgress {
  lessonId: string
  status: string
  bestAccuracy: number
  bestSpeed: number
  attempts: number
  updatedAt: number
}

export interface PersistedError {
  lessonId: string
  itemDisplay: string
  itemExpected: string
  mistakes: number
  lastSeenAt: number
}

const wubi = {
  articles: {
    list: (): Promise<PersistedArticle[]> => ipcRenderer.invoke('articles:list'),
    add: (a: PersistedArticle): Promise<void> => ipcRenderer.invoke('articles:add', a),
    remove: (id: string): Promise<void> => ipcRenderer.invoke('articles:remove', id),
    getActive: (): Promise<string | null> => ipcRenderer.invoke('articles:getActive'),
    setActive: (id: string | null): Promise<void> =>
      ipcRenderer.invoke('articles:setActive', id)
  },
  userCodes: {
    list: (): Promise<Record<string, string>> => ipcRenderer.invoke('userCodes:list'),
    set: (ch: string, code: string): Promise<void> =>
      ipcRenderer.invoke('userCodes:set', ch, code),
    remove: (ch: string): Promise<void> => ipcRenderer.invoke('userCodes:remove', ch)
  },
  progress: {
    list: (): Promise<PersistedProgress[]> => ipcRenderer.invoke('progress:list'),
    upsert: (p: PersistedProgress): Promise<void> =>
      ipcRenderer.invoke('progress:upsert', p)
  },
  errors: {
    record: (lessonId: string, itemDisplay: string, itemExpected: string): Promise<void> =>
      ipcRenderer.invoke('errors:record', lessonId, itemDisplay, itemExpected),
    list: (limit?: number): Promise<PersistedError[]> =>
      ipcRenderer.invoke('errors:list', limit),
    remove: (lessonId: string, itemDisplay: string): Promise<void> =>
      ipcRenderer.invoke('errors:remove', lessonId, itemDisplay),
    clear: (): Promise<void> => ipcRenderer.invoke('errors:clear')
  }
}

contextBridge.exposeInMainWorld('api', api)
contextBridge.exposeInMainWorld('wubi', wubi)

export type Api = typeof api
export type Wubi = typeof wubi
