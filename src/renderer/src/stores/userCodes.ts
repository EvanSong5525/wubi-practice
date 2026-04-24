import { defineStore } from 'pinia'
import { ref } from 'vue'

const LS_KEY = 'wubi-notes:user-codes:v1'

/** 合法的 98 版编码：1-4 位小写 a-z */
export function isValidCode(code: string): boolean {
  return /^[a-z]{1,4}$/.test(code)
}

async function migrateFromLocalStorage(): Promise<boolean> {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as Record<string, string>
    if (!parsed || typeof parsed !== 'object') return false
    for (const [ch, code] of Object.entries(parsed)) {
      if (isValidCode(code)) await window.wubi.userCodes.set(ch, code)
    }
    localStorage.removeItem(LS_KEY)
    return true
  } catch {
    return false
  }
}

export const useUserCodesStore = defineStore('userCodes', () => {
  const codes = ref<Record<string, string>>({})
  const ready = ref(false)

  async function init() {
    const existing = await window.wubi.userCodes.list()
    if (Object.keys(existing).length === 0) {
      await migrateFromLocalStorage()
    }
    codes.value = await window.wubi.userCodes.list()
    ready.value = true
  }

  async function set(ch: string, code: string): Promise<boolean> {
    const normalized = code.trim().toLowerCase()
    if (!isValidCode(normalized)) return false
    if ([...ch].length !== 1) return false
    await window.wubi.userCodes.set(ch, normalized)
    codes.value = { ...codes.value, [ch]: normalized }
    return true
  }

  async function remove(ch: string) {
    if (!(ch in codes.value)) return
    await window.wubi.userCodes.remove(ch)
    const next = { ...codes.value }
    delete next[ch]
    codes.value = next
  }

  async function clear() {
    for (const ch of Object.keys(codes.value)) {
      await window.wubi.userCodes.remove(ch)
    }
    codes.value = {}
  }

  return { codes, ready, init, set, remove, clear }
})
