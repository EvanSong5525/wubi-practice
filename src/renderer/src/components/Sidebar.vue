<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getGroupedLessons, type LessonMeta } from '../data/lessons'
import { useProgressStore } from '../stores/progress'

const route = useRoute()
const router = useRouter()
const progress = useProgressStore()

const groups = computed(() => getGroupedLessons())
const currentId = computed(() => route.params.id as string | undefined)

function open(item: LessonMeta) {
  if (progress.getStatus(item.id) === 'locked') return
  router.push(`/lesson/${item.id}`)
}

function marker(id: string) {
  const s = progress.getStatus(id)
  if (s === 'passed') return '✓'
  if (s === 'active') return '●'
  return '·'
}
</script>

<template>
  <aside class="sidebar">
    <div class="section-title">学习笔记</div>
    <div v-for="g in groups" :key="g.title" class="group">
      <div class="group-title">{{ g.title }}</div>
      <div
        v-for="it in g.items"
        :key="it.id"
        class="item"
        :class="{
          locked: progress.getStatus(it.id) === 'locked',
          active: currentId === it.id,
          passed: progress.getStatus(it.id) === 'passed'
        }"
        @click="open(it)"
      >
        <span class="marker">{{ marker(it.id) }}</span>
        <span class="title">{{ it.title }}</span>
      </div>
    </div>

    <div class="section-title mt">工具</div>
    <div
      class="item"
      :class="{ active: route.path === '/errors' }"
      @click="router.push('/errors')"
    >
      <span class="marker">·</span><span class="title">错题本</span>
    </div>
    <div
      class="item"
      :class="{ active: route.path === '/chaizi' }"
      @click="router.push('/chaizi')"
    >
      <span class="marker">·</span><span class="title">拆字查询</span>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 240px;
  flex-shrink: 0;
  border-right: 1px solid var(--border);
  background: var(--bg-sidebar);
  overflow-y: auto;
  padding: 12px 0;
  font-size: 13px;
}

.section-title {
  padding: 4px 16px 6px;
  color: var(--text-muted);
  font-size: 11px;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.section-title.mt {
  margin-top: 20px;
}

.group-title {
  padding: 8px 16px 4px;
  color: var(--text-muted);
  font-size: 12px;
}

.item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 16px 5px 24px;
  cursor: pointer;
  color: var(--text);
}

.item:hover:not(.locked) {
  background: var(--hover);
}

.item.active {
  background: var(--active);
}

.item.locked {
  color: var(--text-dim);
  cursor: default;
}

.item.passed .title {
  color: var(--text-muted);
}

.marker {
  width: 14px;
  font-size: 11px;
  color: var(--text-muted);
  text-align: center;
}

.item.locked .marker {
  color: var(--text-dim);
}

.item.passed .marker {
  color: #5a8a5a;
}

.title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
