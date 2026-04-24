import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

export interface UserArticle {
  id: string
  title: string
  body: string
  createdAt: number
}

const LS_KEY = 'wubi-notes:articles:v1'

interface LegacyPersisted {
  articles: UserArticle[]
  activeId: string | null
}

async function migrateFromLocalStorage(): Promise<boolean> {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as LegacyPersisted
    for (const a of parsed.articles ?? []) {
      await window.wubi.articles.add(a)
    }
    if (parsed.activeId) await window.wubi.articles.setActive(parsed.activeId)
    localStorage.removeItem(LS_KEY)
    return true
  } catch {
    return false
  }
}

export const useArticleStore = defineStore('articles', () => {
  const articles = ref<UserArticle[]>([])
  const activeId = ref<string | null>(null)
  const ready = ref(false)

  const active = computed(
    () => articles.value.find((a) => a.id === activeId.value) ?? null
  )

  async function init() {
    const existing = await window.wubi.articles.list()
    if (existing.length === 0) {
      await migrateFromLocalStorage()
    }
    articles.value = await window.wubi.articles.list()
    activeId.value = await window.wubi.articles.getActive()
    ready.value = true
  }

  async function add(title: string, body: string): Promise<UserArticle> {
    const a: UserArticle = {
      id: `a${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: title.trim() || '未命名',
      body,
      createdAt: Date.now()
    }
    await window.wubi.articles.add(a)
    articles.value = [a, ...articles.value]
    activeId.value = a.id
    await window.wubi.articles.setActive(a.id)
    return a
  }

  async function remove(id: string) {
    await window.wubi.articles.remove(id)
    articles.value = articles.value.filter((a) => a.id !== id)
    if (activeId.value === id) {
      activeId.value = null
      await window.wubi.articles.setActive(null)
    }
  }

  async function select(id: string | null) {
    activeId.value = id
    await window.wubi.articles.setActive(id)
  }

  return { articles, activeId, active, ready, init, add, remove, select }
})
