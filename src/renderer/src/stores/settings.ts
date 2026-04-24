import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const LS_KEY = 'wubi-notes:settings:v1'

interface Persisted {
  blindMode: boolean
  blindRevealAfter: number
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Persisted>
      return {
        blindMode: !!p.blindMode,
        blindRevealAfter: Math.max(1, Math.min(99, p.blindRevealAfter ?? 3))
      }
    }
  } catch {
    /* ignore */
  }
  return { blindMode: false, blindRevealAfter: 3 }
}

export const useSettingsStore = defineStore('settings', () => {
  const initial = load()
  const blindMode = ref(initial.blindMode)
  const blindRevealAfter = ref(initial.blindRevealAfter)

  watch([blindMode, blindRevealAfter], ([b, n]) => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ blindMode: b, blindRevealAfter: n }))
    } catch {
      /* ignore */
    }
  })

  function toggleBlind() {
    blindMode.value = !blindMode.value
  }

  function setRevealAfter(n: number) {
    blindRevealAfter.value = Math.max(1, Math.min(99, Math.floor(n) || 1))
  }

  return { blindMode, blindRevealAfter, toggleBlind, setRevealAfter }
})
