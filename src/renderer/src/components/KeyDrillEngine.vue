<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import type { DrillItem } from '../data/wubi98'
import { useProgressStore } from '../stores/progress'
import { useSettingsStore } from '../stores/settings'

interface Props {
  prompts: DrillItem[]
  showHint?: boolean
}

const props = withDefaults(defineProps<Props>(), { showHint: true })

const emit = defineEmits<{
  (
    e: 'complete',
    stats: { correct: number; mistakes: number; accuracy: number; elapsedMs: number; cpm: number }
  ): void
  (e: 'error', item: { display: string; expected: string }): void
}>()

const position = ref(0)
const correct = ref(0)
const mistakes = ref(0)
const errorFlash = ref(false)
const startTs = ref(0)
const done = ref(false)
const hintOpen = ref(props.showHint)
const currentMiss = ref(0)
const revealCurrent = ref(false)

const progress = useProgressStore()
const settings = useSettingsStore()
const { blindMode, blindRevealAfter } = storeToRefs(settings)

const current = computed<DrillItem | undefined>(() => props.prompts[position.value])

const hintVisible = computed(() => {
  if (blindMode.value) {
    return revealCurrent.value || currentMiss.value >= blindRevealAfter.value
  }
  return hintOpen.value
})

const liveAccuracy = computed(() => {
  const total = correct.value + mistakes.value
  return total === 0 ? 1 : correct.value / total
})

function reset() {
  position.value = 0
  correct.value = 0
  mistakes.value = 0
  errorFlash.value = false
  startTs.value = 0
  done.value = false
  currentMiss.value = 0
  revealCurrent.value = false
}

function onKey(e: KeyboardEvent) {
  if (done.value) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return

  // 切换提示：按 / 键
  if (e.key === '/' && !e.shiftKey) {
    if (blindMode.value) {
      revealCurrent.value = true
    } else {
      hintOpen.value = !hintOpen.value
    }
    e.preventDefault()
    return
  }

  if (e.key.length !== 1) return
  const c = current.value
  if (!c) return

  if (startTs.value === 0) startTs.value = Date.now()

  if (e.key.toUpperCase() === c.expected.toUpperCase()) {
    correct.value += 1
    position.value += 1
    errorFlash.value = false
    currentMiss.value = 0
    revealCurrent.value = false
    progress.recordKey(true)
    if (position.value >= props.prompts.length) finish()
  } else {
    mistakes.value += 1
    currentMiss.value += 1
    errorFlash.value = true
    progress.recordKey(false)
    emit('error', { display: c.display, expected: c.expected })
    setTimeout(() => (errorFlash.value = false), 250)
  }
  e.preventDefault()
}

function finish() {
  done.value = true
  const total = correct.value + mistakes.value
  const accuracy = total === 0 ? 1 : correct.value / total
  const elapsedMs = startTs.value ? Date.now() - startTs.value : 0
  const cpm = elapsedMs > 0 ? correct.value / (elapsedMs / 60000) : 0
  emit('complete', { correct: correct.value, mistakes: mistakes.value, accuracy, elapsedMs, cpm })
}

watch(() => props.prompts, reset)

onMounted(() => {
  reset()
  window.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="drill" :class="{ 'is-error': errorFlash }">
    <div class="prompt-card">
      <div class="prompt-char">{{ current?.display ?? '' }}</div>
      <div class="prompt-hint">
        <template v-if="hintVisible && current">
          按 <span class="key">{{ current.expected }}</span> 键
          <span v-if="current.keyName && current.keyName !== current.display" class="kn">
            （{{ current.keyName }} 键）
          </span>
        </template>
        <template v-else-if="blindMode">
          <span class="muted">盲打模式 · 错 {{ blindRevealAfter }} 次后揭示 · 按 / 立即揭示</span>
        </template>
        <template v-else>
          <span class="muted">提示已关闭 · 按 / 切换</span>
        </template>
      </div>
    </div>

    <div class="meta">
      <span>{{ position }} / {{ prompts.length }}</span>
      <span class="sep">·</span>
      <span>正确 {{ correct }}</span>
      <span class="sep">·</span>
      <span>错 {{ mistakes }}</span>
      <span class="sep">·</span>
      <span>正确率 {{ (liveAccuracy * 100).toFixed(0) }}%</span>
    </div>
  </div>
</template>

<style scoped>
.drill {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0 0;
  transition: background 0.1s;
}

.prompt-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 60px 24px;
  min-height: 220px;
  min-width: 280px;
  border: 1px dashed var(--border);
  border-radius: 6px;
  margin-bottom: 24px;
  transition: border-color 0.15s, background 0.15s;
}

.drill.is-error .prompt-card {
  border-color: var(--error);
  background: rgba(214, 69, 69, 0.05);
}

.prompt-char {
  font-size: 72px;
  line-height: 1.2;
  color: var(--text);
  margin-bottom: 16px;
  user-select: none;
}

.prompt-hint {
  font-size: 14px;
  color: var(--text-muted);
}

.key {
  display: inline-block;
  min-width: 20px;
  padding: 1px 8px;
  margin: 0 2px;
  font-family: 'Menlo', 'Consolas', monospace;
  font-weight: 500;
  color: var(--text);
  background: var(--active);
  border: 1px solid var(--border);
  border-radius: 3px;
}

.kn {
  color: var(--text-muted);
  margin-left: 4px;
}

.muted {
  color: var(--text-dim);
}

.meta {
  font-size: 12px;
  color: var(--text-muted);
  display: flex;
  gap: 6px;
}

.sep {
  color: var(--text-dim);
}
</style>
