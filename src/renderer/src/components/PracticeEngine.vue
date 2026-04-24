<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useProgressStore } from '../stores/progress'

interface Props {
  passage: string
}

const props = defineProps<Props>()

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

const progress = useProgressStore()

const expectedChar = computed(() => props.passage[position.value])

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
}

function onKey(e: KeyboardEvent) {
  if (done.value) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return

  if (e.key === 'Backspace') {
    if (position.value > 0) {
      position.value -= 1
      if (correct.value > 0) correct.value -= 1
    }
    e.preventDefault()
    return
  }

  if (e.key.length !== 1) return

  if (startTs.value === 0) startTs.value = Date.now()

  const expected = expectedChar.value
  if (e.key === expected) {
    correct.value += 1
    position.value += 1
    errorFlash.value = false
    progress.recordKey(true)
    if (position.value >= props.passage.length) finish()
  } else {
    mistakes.value += 1
    errorFlash.value = true
    progress.recordKey(false)
    if (expected) emit('error', { display: expected, expected })
    setTimeout(() => (errorFlash.value = false), 200)
  }
  e.preventDefault()
}

function finish() {
  done.value = true
  const total = correct.value + mistakes.value
  const accuracy = total === 0 ? 1 : correct.value / total
  const elapsedMs = startTs.value ? Date.now() - startTs.value : 0
  const cpm = elapsedMs > 0 ? (correct.value / (elapsedMs / 60000)) : 0
  emit('complete', {
    correct: correct.value,
    mistakes: mistakes.value,
    accuracy,
    elapsedMs,
    cpm
  })
}

watch(() => props.passage, reset)

onMounted(() => {
  reset()
  window.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
})

defineExpose({ reset })
</script>

<template>
  <div class="engine" :class="{ 'is-error': errorFlash, 'is-done': done }">
    <pre class="passage"><span
        v-for="(ch, i) in passage"
        :key="i"
        class="ch"
        :class="{
          done: i < position,
          current: i === position && !done,
          pending: i > position
        }"
      >{{ ch }}</span></pre>

    <div class="meta">
      <span>{{ position }} / {{ passage.length }}</span>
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
.engine {
  font-family: 'Menlo', 'Consolas', 'Source Code Pro', monospace;
}

.passage {
  font-family: inherit;
  font-size: 20px;
  line-height: 2;
  letter-spacing: 0.08em;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--text-dim);
  margin: 0 0 20px;
  user-select: none;
}

.ch {
  padding: 2px 1px;
  transition: background-color 0.08s, color 0.08s;
}

.ch.done {
  color: var(--text);
}

.ch.current {
  color: var(--text);
  background: var(--active);
  border-bottom: 2px solid var(--accent);
}

.engine.is-error .ch.current {
  background: rgba(214, 69, 69, 0.18);
  border-bottom-color: var(--error);
  color: var(--error);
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
