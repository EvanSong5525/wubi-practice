<script setup lang="ts">
import { ref } from 'vue'
import { useArticleStore } from '../stores/articles'
import { useUserCodesStore } from '../stores/userCodes'
import { coverageOf } from '../data/chars98'

const store = useArticleStore()
const userCodes = useUserCodesStore()
const fileInput = ref<HTMLInputElement | null>(null)
const error = ref('')

function triggerImport() {
  error.value = ''
  fileInput.value?.click()
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const files = input.files
  if (!files || !files.length) return
  const f = files[0]
  if (!/\.(txt|md)$/i.test(f.name)) {
    error.value = '仅支持 .txt 或 .md 文件'
    input.value = ''
    return
  }
  if (f.size > 200 * 1024) {
    error.value = '文件过大（建议 < 200 KB）'
    input.value = ''
    return
  }
  try {
    const text = await f.text()
    const title = f.name.replace(/\.(txt|md)$/i, '')
    await store.add(title, text)
  } catch {
    error.value = '读取失败'
  }
  input.value = ''
}

function coverageLabel(body: string) {
  const c = coverageOf(body, userCodes.codes)
  if (c.total === 0) return '空'
  const pct = Math.round((c.known / c.total) * 100)
  return `${c.known}/${c.total} · ${pct}%`
}

function format(ts: number) {
  const d = new Date(ts)
  return `${d.getMonth() + 1}-${String(d.getDate()).padStart(2, '0')}`
}
</script>

<template>
  <div class="manager">
    <div class="header">
      <button class="link" @click="triggerImport">+ 导入 .txt / .md</button>
      <input
        ref="fileInput"
        type="file"
        accept=".txt,.md,text/plain,text/markdown"
        hidden
        @change="onFile"
      />
      <p v-if="error" class="error">{{ error }}</p>
    </div>

    <ul v-if="store.articles.length" class="list">
      <li
        v-for="a in store.articles"
        :key="a.id"
        class="row"
        :class="{ active: a.id === store.activeId }"
      >
        <button class="pick" @click="store.select(a.id)">
          <span class="title">{{ a.title }}</span>
          <span class="meta">
            <span>{{ coverageLabel(a.body) }}</span>
            <span class="sep">·</span>
            <span>{{ format(a.createdAt) }}</span>
          </span>
        </button>
        <button class="remove" title="删除" @click="store.remove(a.id)">×</button>
      </li>
    </ul>
    <p v-else class="empty">尚未导入任何文章。支持 .txt / .md，文件仅保存在本地。</p>

    <p class="tip">
      覆盖率反映字库对该文的收录程度。未收录的字会在练习中跳过；可点右侧
      "<strong>补码 →</strong>" 现场补充编码。</p>
  </div>
</template>

<style scoped>
.manager {
  padding: 4px 0 0;
}

.header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.error {
  color: var(--error);
  font-size: 12px;
  margin: 0;
}

.list {
  list-style: none;
  padding: 0;
  margin: 0 0 16px;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid var(--border);
}

.row.active .title {
  color: var(--accent);
}

.pick {
  flex: 1;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  background: none;
  border: none;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  padding: 0;
  font: inherit;
}

.pick:hover .title {
  color: var(--accent);
}

.title {
  font-size: 13px;
}

.meta {
  display: flex;
  gap: 6px;
  font-size: 11px;
  color: var(--text-muted);
}

.sep {
  color: var(--text-dim);
}

.remove {
  background: none;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  padding: 2px 6px;
}

.remove:hover {
  color: var(--error);
}

.empty {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0 0 16px;
}

.tip {
  font-size: 11px;
  color: var(--text-dim);
  line-height: 1.6;
  margin: 0;
}

.tip code {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 11px;
  color: var(--text-muted);
  padding: 0 4px;
  background: var(--active);
  border-radius: 2px;
}

.link {
  color: var(--accent);
  background: none;
  border: none;
  border-bottom: 1px solid transparent;
  cursor: pointer;
  font-size: 13px;
  padding: 2px 0;
}

.link:hover {
  border-bottom-color: var(--accent);
}
</style>
