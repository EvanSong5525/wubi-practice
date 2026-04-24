<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useErrorsStore } from '../stores/errors'
import { getLesson } from '../data/lessons'

const store = useErrorsStore()
const loading = ref(true)

onMounted(async () => {
  await store.refresh(200)
  loading.value = false
})

const grouped = computed(() => {
  const byLesson = new Map<string, typeof store.rows>()
  for (const r of store.rows) {
    const list = byLesson.get(r.lessonId) ?? []
    list.push(r)
    byLesson.set(r.lessonId, list)
  }
  return Array.from(byLesson.entries()).map(([lessonId, rows]) => ({
    lessonId,
    title: getLesson(lessonId)?.title ?? lessonId,
    rows: rows.sort((a, b) => b.mistakes - a.mistakes)
  }))
})

function format(ts: number) {
  const d = new Date(ts)
  return `${d.getMonth() + 1}-${String(d.getDate()).padStart(2, '0')}`
}

async function removeRow(lessonId: string, display: string) {
  await store.remove(lessonId, display)
}

async function clearAll() {
  if (!confirm('清空所有错题记录？此操作不可撤销。')) return
  await store.clear()
}
</script>

<template>
  <article class="errors-view">
    <header>
      <h1>错题本</h1>
      <p class="intro">每次练习中敲错的字/码元会累计在这里；建议回到对应课时重新巩固。</p>
    </header>

    <p v-if="loading" class="muted">加载中…</p>
    <p v-else-if="!store.rows.length" class="muted">尚无错题记录。多打一会儿就会慢慢积累。</p>

    <template v-else>
      <div v-for="g in grouped" :key="g.lessonId" class="group">
        <h3>{{ g.title }}</h3>
        <ul>
          <li v-for="r in g.rows" :key="g.lessonId + ':' + r.itemDisplay" class="row">
            <span class="ch">{{ r.itemDisplay }}</span>
            <code class="exp">{{ r.itemExpected }}</code>
            <span class="count">错 {{ r.mistakes }} 次</span>
            <span class="date">{{ format(r.lastSeenAt) }}</span>
            <button class="x" title="移除" @click="removeRow(g.lessonId, r.itemDisplay)">
              ×
            </button>
          </li>
        </ul>
      </div>

      <footer class="foot">
        <button class="link" @click="clearAll">清空全部</button>
      </footer>
    </template>
  </article>
</template>

<style scoped>
.errors-view {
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

header {
  margin-bottom: 28px;
}

.intro {
  color: var(--text);
  margin: 0;
}

.muted {
  color: var(--text-muted);
  font-size: 13px;
}

.group {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px dashed var(--border);
}

.group h3 {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-muted);
  margin: 0 0 10px;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
  font-size: 13px;
}

.ch {
  width: 36px;
  font-size: 18px;
  color: var(--text);
  text-align: center;
}

.exp {
  font-family: 'Menlo', 'Consolas', monospace;
  color: var(--text-muted);
  font-size: 12px;
  padding: 1px 6px;
  background: var(--active);
  border-radius: 2px;
}

.count {
  color: var(--text);
}

.date {
  color: var(--text-dim);
  font-size: 11px;
  margin-left: auto;
}

.x {
  background: none;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  padding: 0 6px;
}

.x:hover {
  color: var(--error);
}

.foot {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.link {
  color: var(--accent);
  background: none;
  border: none;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  padding: 4px 0;
  border-bottom: 1px solid transparent;
}

.link:hover {
  border-bottom-color: var(--accent);
}
</style>
