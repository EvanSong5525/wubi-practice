<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import type { CharCode } from '../data/simplified'
import { chaizi98 } from '../data/chaizi98'
import { useProgressStore } from '../stores/progress'
import { useSettingsStore } from '../stores/settings'

interface Props {
  prompts: CharCode[]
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

const position = ref(0)         // prompts 下标
const keyIndex = ref(0)         // 当前字内已敲对的键数
const correct = ref(0)
const mistakes = ref(0)
const errorFlash = ref(false)
const startTs = ref(0)
const done = ref(false)
const hintOpen = ref(props.showHint)
const currentMiss = ref(0)      // 当前键上的错字次数（盲打揭示计数）
const revealCurrent = ref(false) // 盲打模式下，是否按 / 手动揭示当前键

const progress = useProgressStore()
const settings = useSettingsStore()
const { blindMode, blindRevealAfter } = storeToRefs(settings)

const current = computed<CharCode | undefined>(() => props.prompts[position.value])
const typedPart = computed(() => current.value?.code.slice(0, keyIndex.value) ?? '')
const expectedKey = computed(() => current.value?.code[keyIndex.value])
const currentRoots = computed(() => {
  const c = current.value
  if (!c) return ''
  return chaizi98[c.char]?.roots ?? ''
})

// 拆分行是否整块可见（非盲打 = hintOpen；盲打 = 达到阈值或按 /）
const hintsRevealed = computed(() => {
  if (blindMode.value) return currentRevealed.value
  return hintOpen.value
})

const liveAccuracy = computed(() => {
  const total = correct.value + mistakes.value
  return total === 0 ? 1 : correct.value / total
})

// 盲打下单个键位是否应被揭示
const currentRevealed = computed(
  () => revealCurrent.value || currentMiss.value >= blindRevealAfter.value
)

// 该索引的键是否显示（字母与字根同步）
function isKeyVisible(i: number): boolean {
  if (i < keyIndex.value) return true // 已敲过的，始终显示
  // 当前键与后续键：盲打下按 currentRevealed（阈值或 / 触发，整字一起揭示）
  if (blindMode.value) return currentRevealed.value
  return hintOpen.value
}

function reset() {
  position.value = 0
  keyIndex.value = 0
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

  if (e.key === '/' && !e.shiftKey) {
    if (blindMode.value) {
      revealCurrent.value = true
    } else {
      hintOpen.value = !hintOpen.value
    }
    e.preventDefault()
    return
  }

  if (e.key === 'Backspace') {
    if (keyIndex.value > 0) {
      keyIndex.value -= 1
      if (correct.value > 0) correct.value -= 1
      currentMiss.value = 0
      revealCurrent.value = false
    }
    e.preventDefault()
    return
  }

  if (e.key.length !== 1) return
  const exp = expectedKey.value
  if (!exp) return

  if (startTs.value === 0) startTs.value = Date.now()

  if (e.key.toUpperCase() === exp.toUpperCase()) {
    correct.value += 1
    keyIndex.value += 1
    errorFlash.value = false
    currentMiss.value = 0
    revealCurrent.value = false
    progress.recordKey(true)
    // 当前字打完？推进到下一字
    if (keyIndex.value >= (current.value?.code.length ?? 0)) {
      position.value += 1
      keyIndex.value = 0
      if (position.value >= props.prompts.length) finish()
    }
  } else {
    mistakes.value += 1
    currentMiss.value += 1
    errorFlash.value = true
    progress.recordKey(false)
    if (current.value) {
      emit('error', { display: current.value.char, expected: current.value.code })
    }
    setTimeout(() => (errorFlash.value = false), 250)
  }
  e.preventDefault()
}

function finish() {
  done.value = true
  const total = correct.value + mistakes.value
  const accuracy = total === 0 ? 1 : correct.value / total
  const elapsedMs = startTs.value ? Date.now() - startTs.value : 0
  const cpm = elapsedMs > 0 ? props.prompts.length / (elapsedMs / 60000) : 0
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
  <div class="char-input" :class="{ 'is-error': errorFlash }">
    <!-- 字符条：当前字高亮，已完成字变淡 -->
    <div class="strip">
      <span
        v-for="(p, i) in prompts"
        :key="i"
        class="ch"
        :class="{
          done: i < position,
          current: i === position && !done,
          pending: i > position
        }"
      >{{ p.char }}</span>
    </div>

    <!-- 当前字放大展示 + 码提示 -->
    <div class="focus-card">
      <div class="focus-char">{{ current?.char ?? '' }}</div>
      <div v-if="currentRoots" class="roots-line">
        <span class="roots">{{ hintsRevealed ? currentRoots : '·'.repeat(currentRoots.length) }}</span>
      </div>
      <div class="code-line">
        <template v-if="current">
          <span
            v-for="(ch, i) in current.code"
            :key="i"
            class="code-key"
            :class="{
              typed: i < keyIndex,
              next: i === keyIndex && !done
            }"
          >{{ isKeyVisible(i) ? ch : '·' }}</span>
        </template>
      </div>
      <div v-if="blindMode" class="hint-off">
        盲打模式 · 错 {{ blindRevealAfter }} 次后揭示 · 按 / 立即揭示
      </div>
      <div v-else-if="!hintOpen" class="hint-off">提示已关闭 · 按 / 切换</div>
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
@font-face {
  font-family: 'Wubi98Roots';
  src: url('../assets/fonts/wubi98-roots.woff2') format('woff2');
  font-display: block;
}

.char-input {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0 0;
}

.strip {
  font-size: 22px;
  line-height: 2;
  letter-spacing: 0.3em;
  margin-bottom: 28px;
  text-align: center;
  max-width: 640px;
  color: var(--text-dim);
  user-select: none;
}

.ch.done { color: var(--text-muted); }
.ch.current {
  color: var(--text);
  background: var(--active);
  padding: 2px 6px;
  border-radius: 3px;
  border-bottom: 2px solid var(--accent);
}
.ch.pending { color: var(--text-dim); }

.focus-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 28px 48px;
  border: 1px dashed var(--border);
  border-radius: 6px;
  margin-bottom: 20px;
  min-width: 280px;
}

.char-input.is-error .focus-card {
  border-color: var(--error);
  background: rgba(214, 69, 69, 0.05);
}

.focus-char {
  font-size: 64px;
  line-height: 1.1;
  margin-bottom: 14px;
  color: var(--text);
}

.roots-line {
  margin-bottom: 10px;
  line-height: 1;
}

.roots {
  font-family: 'Wubi98Roots', 'Menlo', monospace;
  font-size: 30px;
  letter-spacing: 0.15em;
  color: var(--text);
}

.code-line {
  display: flex;
  gap: 6px;
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 15px;
}

.code-key {
  min-width: 24px;
  padding: 2px 8px;
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text-muted);
  background: var(--bg);
  text-align: center;
}

.code-key.typed {
  color: var(--text);
  background: var(--active);
}

.code-key.next {
  border-color: var(--accent);
  color: var(--text);
}

.hint-off {
  font-size: 11px;
  color: var(--text-dim);
  margin-top: 10px;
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
