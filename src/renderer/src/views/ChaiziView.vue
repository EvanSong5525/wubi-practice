<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { chaizi98, type Chaizi } from '../data/chaizi98'

interface Row {
  char: string
  hit: Chaizi | null
}

const input = ref('')
const rows = ref<Row[]>([])
const inputEl = ref<HTMLInputElement | null>(null)

function run() {
  const s = input.value.trim()
  if (!s) {
    rows.value = []
    return
  }
  rows.value = Array.from(s).map((ch) => ({
    char: ch,
    hit: chaizi98[ch] ?? null
  }))
}

function onEnter(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    run()
  }
}

function focusInput() {
  nextTick(() => {
    inputEl.value?.focus()
    inputEl.value?.select()
  })
}

const hasResult = computed(() => rows.value.length > 0)

onMounted(() => {
  focusInput()
  window.addEventListener('chaizi:focus', focusInput)
})

onUnmounted(() => {
  window.removeEventListener('chaizi:focus', focusInput)
})
</script>

<template>
  <article class="chaizi">
    <h1>拆字</h1>
    <p class="intro muted">
      输入汉字查看 98 版拆分、编码、拼音。全局快捷键 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd> 可随时唤起本页。
    </p>

    <div class="toolbar">
      <input
        ref="inputEl"
        v-model="input"
        class="input"
        type="text"
        placeholder="输入一个或多个汉字，按 Enter 查询"
        @keydown="onEnter"
      />
      <button class="btn" @click="run">查询</button>
    </div>

    <div v-if="hasResult" class="table">
      <div class="thead">
        <span class="col-char">汉字</span>
        <span class="col-code">98 编码</span>
        <span class="col-roots">拆分</span>
        <span class="col-pinyin">拼音</span>
      </div>
      <div v-for="(r, i) in rows" :key="i" class="trow">
        <span class="col-char">{{ r.char }}</span>
        <template v-if="r.hit">
          <span class="col-code code">{{ r.hit.code }}</span>
          <span class="col-roots roots">{{ r.hit.roots }}</span>
          <span class="col-pinyin">{{ r.hit.pinyin.join(' / ') || '—' }}</span>
        </template>
        <template v-else>
          <span class="col-code muted">—</span>
          <span class="col-roots muted">未收录</span>
          <span class="col-pinyin muted">—</span>
        </template>
      </div>
    </div>

    <p v-else class="empty muted">输入汉字后按 Enter 开始。</p>
  </article>
</template>

<style scoped>
@font-face {
  font-family: 'Wubi98Roots';
  src: url('../assets/fonts/wubi98-roots.woff2') format('woff2');
  font-display: block;
}

.chaizi {
  flex: 1;
  overflow-y: auto;
  padding: 40px 60px;
  max-width: 860px;
}

h1 {
  font-size: 22px;
  font-weight: 500;
  margin-bottom: 12px;
  color: var(--text);
}

.intro {
  margin-bottom: 20px;
}

.intro.muted {
  color: var(--text-muted);
  font-size: 13px;
}

.intro kbd {
  display: inline-block;
  padding: 0 5px;
  margin: 0 1px;
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 11px;
  line-height: 16px;
  color: var(--text);
  background: var(--active);
  border: 1px solid var(--border);
  border-radius: 3px;
}

.toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
}

.input {
  flex: 1;
  max-width: 480px;
  height: 32px;
  padding: 0 10px;
  font-size: 14px;
  border: 1px solid var(--border);
  border-radius: 3px;
  background: var(--bg);
  color: var(--text);
  font-family: inherit;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.btn {
  height: 32px;
  padding: 0 16px;
  font-size: 13px;
  border: 1px solid var(--accent);
  background: var(--accent);
  color: #fff;
  border-radius: 3px;
  cursor: pointer;
  font-family: inherit;
}

.btn:hover {
  filter: brightness(1.1);
}

.table {
  border: 1px solid var(--border);
  border-radius: 3px;
  font-size: 13px;
}

.thead,
.trow {
  display: grid;
  grid-template-columns: 80px 120px 1fr 160px;
  align-items: center;
  padding: 10px 14px;
  gap: 12px;
}

.thead {
  font-weight: 500;
  color: var(--text-muted);
  background: var(--bg-sidebar);
  border-bottom: 1px solid var(--border);
  font-size: 12px;
  letter-spacing: 0.3px;
}

.trow + .trow {
  border-top: 1px solid var(--border);
}

.col-char {
  font-size: 24px;
  line-height: 1;
  color: var(--text);
}

.code {
  font-family: 'Menlo', 'Consolas', monospace;
  color: var(--accent);
  letter-spacing: 0.1em;
}

.roots {
  font-family: 'Wubi98Roots', 'Menlo', monospace;
  font-size: 26px;
  line-height: 1;
  letter-spacing: 0.12em;
  color: var(--text);
}

.muted {
  color: var(--text-dim);
}

.empty {
  padding: 40px 0;
  font-size: 13px;
}
</style>
