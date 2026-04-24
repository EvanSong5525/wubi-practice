import { ipcMain } from 'electron'
import {
  addArticle,
  clearErrors,
  getMeta,
  listArticles,
  listErrors,
  listProgress,
  listUserCodes,
  recordError,
  removeArticle,
  removeError,
  removeUserCode,
  setMeta,
  setUserCode,
  upsertProgress,
  type DbArticle,
  type DbLessonProgress
} from './db'

export function registerIpc(): void {
  /* articles */
  ipcMain.handle('articles:list', () => listArticles())
  ipcMain.handle('articles:add', (_e, a: DbArticle) => addArticle(a))
  ipcMain.handle('articles:remove', (_e, id: string) => removeArticle(id))
  ipcMain.handle('articles:getActive', () => getMeta('active_article_id'))
  ipcMain.handle('articles:setActive', (_e, id: string | null) =>
    setMeta('active_article_id', id)
  )

  /* user codes */
  ipcMain.handle('userCodes:list', () => listUserCodes())
  ipcMain.handle('userCodes:set', (_e, ch: string, code: string) => setUserCode(ch, code))
  ipcMain.handle('userCodes:remove', (_e, ch: string) => removeUserCode(ch))

  /* progress */
  ipcMain.handle('progress:list', () => listProgress())
  ipcMain.handle('progress:upsert', (_e, p: DbLessonProgress) => upsertProgress(p))

  /* errors (错题本) */
  ipcMain.handle(
    'errors:record',
    (_e, lessonId: string, itemDisplay: string, itemExpected: string) =>
      recordError(lessonId, itemDisplay, itemExpected)
  )
  ipcMain.handle('errors:list', (_e, limit?: number) => listErrors(limit))
  ipcMain.handle('errors:remove', (_e, lessonId: string, itemDisplay: string) =>
    removeError(lessonId, itemDisplay)
  )
  ipcMain.handle('errors:clear', () => clearErrors())
}
