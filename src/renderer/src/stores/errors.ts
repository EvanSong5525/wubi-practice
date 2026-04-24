import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface ErrorRow {
  lessonId: string
  itemDisplay: string
  itemExpected: string
  mistakes: number
  lastSeenAt: number
}

export const useErrorsStore = defineStore('errors', () => {
  const rows = ref<ErrorRow[]>([])

  async function record(lessonId: string, itemDisplay: string, itemExpected: string) {
    await window.wubi.errors.record(lessonId, itemDisplay, itemExpected)
  }

  async function refresh(limit = 100) {
    rows.value = await window.wubi.errors.list(limit)
  }

  async function remove(lessonId: string, itemDisplay: string) {
    await window.wubi.errors.remove(lessonId, itemDisplay)
    rows.value = rows.value.filter(
      (r) => !(r.lessonId === lessonId && r.itemDisplay === itemDisplay)
    )
  }

  async function clear() {
    await window.wubi.errors.clear()
    rows.value = []
  }

  return { rows, record, refresh, remove, clear }
})
