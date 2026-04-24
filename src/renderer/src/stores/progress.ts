import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { lessons, firstLessonId, getDependents } from '../data/lessons'

export type LessonStatus = 'locked' | 'active' | 'passed'

export interface LessonProgress {
  status: LessonStatus
  bestAccuracy: number
  bestSpeed: number
  attempts: number
  updatedAt: number
}

const LS_KEY = 'wubi-notes:progress:v1'

interface LegacyPersistedState {
  lessons: Record<string, LessonProgress>
}

function emptyProgress(status: LessonStatus): LessonProgress {
  return { status, bestAccuracy: 0, bestSpeed: 0, attempts: 0, updatedAt: 0 }
}

async function migrateFromLocalStorage(): Promise<void> {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as LegacyPersistedState
    for (const [lessonId, p] of Object.entries(parsed.lessons ?? {})) {
      await window.wubi.progress.upsert({
        lessonId,
        status: p.status,
        bestAccuracy: p.bestAccuracy,
        bestSpeed: p.bestSpeed,
        attempts: p.attempts,
        updatedAt: p.updatedAt
      })
    }
    localStorage.removeItem(LS_KEY)
  } catch {
    /* ignore */
  }
}

export const useProgressStore = defineStore('progress', () => {
  const lessonMap = ref<Record<string, LessonProgress>>({})
  const ready = ref(false)

  const sessionCorrect = ref(0)
  const sessionTotal = ref(0)
  const savedHint = ref('')

  const sessionAccuracy = computed(() =>
    sessionTotal.value === 0 ? 1 : sessionCorrect.value / sessionTotal.value
  )

  async function init() {
    const existing = await window.wubi.progress.list()
    if (existing.length === 0) {
      await migrateFromLocalStorage()
    }
    const rows = await window.wubi.progress.list()
    const map: Record<string, LessonProgress> = {}
    for (const l of lessons) {
      const row = rows.find((r) => r.lessonId === l.id)
      map[l.id] = row
        ? {
            status: row.status as LessonStatus,
            bestAccuracy: row.bestAccuracy,
            bestSpeed: row.bestSpeed,
            attempts: row.attempts,
            updatedAt: row.updatedAt
          }
        : emptyProgress(l.id === firstLessonId ? 'active' : 'locked')
    }
    // 追加解锁：新增课时若前置已通过，自动从 locked 升为 active
    let changed = true
    while (changed) {
      changed = false
      for (const l of lessons) {
        if (map[l.id].status !== 'locked') continue
        if (!l.prerequisite) continue
        if (map[l.prerequisite]?.status === 'passed') {
          map[l.id] = { ...map[l.id], status: 'active' }
          changed = true
          // 同步回 DB，下次启动直接读到 active
          void window.wubi.progress.upsert({
            lessonId: l.id,
            status: 'active',
            bestAccuracy: 0,
            bestSpeed: 0,
            attempts: 0,
            updatedAt: Date.now()
          })
        }
      }
    }
    lessonMap.value = map
    ready.value = true
  }

  function getStatus(id: string): LessonStatus {
    return lessonMap.value[id]?.status ?? 'locked'
  }

  function getProgress(id: string): LessonProgress {
    return lessonMap.value[id] ?? emptyProgress('locked')
  }

  function recordKey(correct: boolean) {
    sessionTotal.value += 1
    if (correct) sessionCorrect.value += 1
  }

  function resetSession() {
    sessionCorrect.value = 0
    sessionTotal.value = 0
  }

  async function completePassage(
    lessonId: string,
    stats: { accuracy: number; charsPerMinute: number }
  ) {
    const lesson = lessons.find((l) => l.id === lessonId)
    if (!lesson) return
    const prev = lessonMap.value[lessonId] ?? emptyProgress('active')
    const next: LessonProgress = {
      status: prev.status,
      bestAccuracy: Math.max(prev.bestAccuracy, stats.accuracy),
      bestSpeed: Math.max(prev.bestSpeed, stats.charsPerMinute),
      attempts: prev.attempts + 1,
      updatedAt: Date.now()
    }
    if (stats.accuracy >= lesson.passAccuracy) {
      next.status = 'passed'
      for (const depId of getDependents(lessonId)) {
        const d = lessonMap.value[depId]
        if (d && d.status === 'locked') {
          lessonMap.value[depId] = { ...d, status: 'active' }
          await window.wubi.progress.upsert({
            lessonId: depId,
            status: 'active',
            bestAccuracy: d.bestAccuracy,
            bestSpeed: d.bestSpeed,
            attempts: d.attempts,
            updatedAt: Date.now()
          })
        }
      }
    } else if (prev.status === 'locked') {
      next.status = 'active'
    }
    lessonMap.value[lessonId] = next
    await window.wubi.progress.upsert({
      lessonId,
      status: next.status,
      bestAccuracy: next.bestAccuracy,
      bestSpeed: next.bestSpeed,
      attempts: next.attempts,
      updatedAt: next.updatedAt
    })
    flashSaved()
  }

  let hintTimer: ReturnType<typeof setTimeout> | null = null
  function flashSaved() {
    savedHint.value = '已保存'
    if (hintTimer) clearTimeout(hintTimer)
    hintTimer = setTimeout(() => (savedHint.value = ''), 1200)
  }

  async function resetAll() {
    const map: Record<string, LessonProgress> = {}
    for (const l of lessons) {
      const p = emptyProgress(l.id === firstLessonId ? 'active' : 'locked')
      map[l.id] = p
      await window.wubi.progress.upsert({
        lessonId: l.id,
        status: p.status,
        bestAccuracy: 0,
        bestSpeed: 0,
        attempts: 0,
        updatedAt: Date.now()
      })
    }
    lessonMap.value = map
    sessionCorrect.value = 0
    sessionTotal.value = 0
  }

  return {
    lessonMap,
    ready,
    sessionCorrect,
    sessionTotal,
    sessionAccuracy,
    savedHint,
    init,
    getStatus,
    getProgress,
    recordKey,
    resetSession,
    completePassage,
    resetAll
  }
})
