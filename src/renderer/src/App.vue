<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Sidebar from './components/Sidebar.vue'
import StatusBar from './components/StatusBar.vue'

const router = useRouter()
const isBossMode = ref(false)
const savedRoute = ref<string | null>(null)
let unsubscribe: (() => void) | null = null
let unsubscribeChaizi: (() => void) | null = null

function toggleBoss() {
  if (!isBossMode.value) {
    // 进入老板模式前记住当前路径，退出时回到这里
    savedRoute.value = router.currentRoute.value.fullPath
    isBossMode.value = true
    router.replace('/note')
  } else {
    const dest = savedRoute.value || '/lesson'
    savedRoute.value = null
    isBossMode.value = false
    router.replace(dest)
  }
}

function openChaizi() {
  if (isBossMode.value) {
    // 从老板模式跳拆字：不丢返回路径
    isBossMode.value = false
  }
  if (router.currentRoute.value.path !== '/chaizi') {
    router.push('/chaizi')
  }
  // 通知 ChaiziView 聚焦输入框（无论是否刚跳过来）
  window.dispatchEvent(new CustomEvent('chaizi:focus'))
}

// 窗口内 fallback：globalShortcut 被占用时，至少在窗口聚焦时仍可触发
function onKeydown(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || !e.shiftKey) return
  const k = e.key.toLowerCase()
  if (k === 'k') {
    e.preventDefault()
    openChaizi()
  } else if (k === 'h') {
    e.preventDefault()
    toggleBoss()
  }
}

onMounted(() => {
  unsubscribe = window.api.onBossKeyToggle(toggleBoss)
  unsubscribeChaizi = window.api.onChaiziOpen(openChaizi)
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  unsubscribe?.()
  unsubscribeChaizi?.()
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="app">
    <div class="titlebar">Notes</div>
    <div class="main">
      <Sidebar v-if="!isBossMode" />
      <div class="content">
        <router-view />
      </div>
    </div>
    <StatusBar />
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.titlebar {
  height: 32px;
  line-height: 32px;
  padding: 0 12px;
  font-size: 12px;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border);
  background: var(--bg-sidebar);
  -webkit-app-region: drag;
}

.main {
  flex: 1;
  display: flex;
  min-height: 0;
}

.content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
</style>
