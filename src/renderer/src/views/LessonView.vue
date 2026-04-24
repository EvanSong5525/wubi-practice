<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PracticeEngine from '../components/PracticeEngine.vue'
import KeyDrillEngine from '../components/KeyDrillEngine.vue'
import CharInputEngine from '../components/CharInputEngine.vue'
import ArticleManager from '../components/ArticleManager.vue'
import CharCodeDialog from '../components/CharCodeDialog.vue'
import {
  buildCharInput,
  buildDrill,
  firstLessonId,
  getLesson,
  getNextLessonId,
  lessonHasContent
} from '../data/lessons'
import type { CharCode } from '../data/simplified'
import { compileToPrompts, coverageOf, splitArticle } from '../data/chars98'
import { classicPoems, newsSamples } from '../data/presetArticles'
import { useArticleStore } from '../stores/articles'
import { useProgressStore } from '../stores/progress'
import { useUserCodesStore } from '../stores/userCodes'
import { useErrorsStore } from '../stores/errors'

const route = useRoute()
const router = useRouter()
const progress = useProgressStore()
const articleStore = useArticleStore()
const userCodes = useUserCodesStore()
const errorsStore = useErrorsStore()

const codeDialogOpen = ref(false)

function onError(item: { display: string; expected: string }) {
  if (!lesson.value) return
  void errorsStore.record(lesson.value.id, item.display, item.expected)
}

const id = computed(() => (route.params.id as string) || '')
const lesson = computed(() => (id.value ? getLesson(id.value) : undefined))
const status = computed(() => (id.value ? progress.getStatus(id.value) : 'locked'))
const lessonProgress = computed(() =>
  id.value ? progress.getProgress(id.value) : undefined
)

const roundIndex = ref(0)
const retryToken = ref(0)
const lastResult = ref<{ accuracy: number; cpm: number; passed: boolean } | null>(null)

const hasContent = computed(() => (lesson.value ? lessonHasContent(lesson.value) : false))
const isText = computed(() => lesson.value?.mode === 'text')
const isKeydrill = computed(() => lesson.value?.mode === 'keydrill')
const isCharInput = computed(() => lesson.value?.mode === 'charinput')
const isEndless = computed(() => lesson.value?.endless === true)
const isArticle = computed(() => {
  const t = lesson.value?.charinputType
  return t === 'poems' || t === 'news' || t === 'user'
})
const isUserArticle = computed(() => lesson.value?.charinputType === 'user')

interface ArticleEntry {
  id: string
  title: string
  author?: string
  body: string
}

const articleEntries = computed<ArticleEntry[]>(() => {
  const t = lesson.value?.charinputType
  if (t === 'poems') return classicPoems
  if (t === 'news') return newsSamples
  if (t === 'user') {
    const a = articleStore.active
    if (!a) return []
    const chunks = splitArticle(a.body, 60)
    return chunks.map((body, i) => ({
      id: `${a.id}-${i}`,
      title: a.title,
      body
    }))
  }
  return []
})

const currentArticle = computed<ArticleEntry | null>(() => {
  const list = articleEntries.value
  if (!list.length) return null
  return list[roundIndex.value % list.length]
})

const currentPassage = computed(() => {
  if (!lesson.value?.passages) return ''
  const idx = roundIndex.value % lesson.value.passages.length
  return lesson.value.passages[idx] ?? ''
})

const currentPrompts = computed(() => {
  if (!lesson.value) return []
  return buildDrill(lesson.value, roundIndex.value * 1000 + retryToken.value)
})

const currentCharInput = computed<CharCode[]>(() => {
  if (!lesson.value) return []
  const t = lesson.value.charinputType
  if (
    t === 'level1Random' ||
    t === 'level1Sentences' ||
    t === 'level2Random' ||
    t === 'level3Random' ||
    t === 'phrases2Random' ||
    t === 'phrasesMixed'
  ) {
    return buildCharInput(lesson.value, roundIndex.value * 1000 + retryToken.value)
  }
  if (isArticle.value) {
    return currentArticle.value
      ? compileToPrompts(currentArticle.value.body, userCodes.codes)
      : []
  }
  return []
})

const currentCoverage = computed(() => {
  if (!isArticle.value || !currentArticle.value) return null
  return coverageOf(currentArticle.value.body, userCodes.codes)
})

function openCodeDialog() {
  codeDialogOpen.value = true
}
function closeCodeDialog() {
  codeDialogOpen.value = false
}

const hasPrompts = computed(() => {
  if (isText.value) return !!currentPassage.value
  if (isKeydrill.value) return currentPrompts.value.length > 0
  if (isCharInput.value) return currentCharInput.value.length > 0
  return false
})

const engineKey = computed(
  () =>
    `${lesson.value?.id}-${articleStore.activeId ?? ''}-${roundIndex.value}-${retryToken.value}`
)

function onComplete(stats: {
  accuracy: number
  cpm: number
  correct: number
  mistakes: number
  elapsedMs: number
}) {
  if (!lesson.value) return
  if (isEndless.value) {
    // 无尽模式：静默续一批，不弹结果、不清累计
    roundIndex.value += 1
    retryToken.value = 0
    lastResult.value = null
    return
  }
  const passed = stats.accuracy >= lesson.value.passAccuracy
  lastResult.value = { accuracy: stats.accuracy, cpm: stats.cpm, passed }
  progress.completePassage(lesson.value.id, {
    accuracy: stats.accuracy,
    charsPerMinute: stats.cpm
  })
}

function nextRound() {
  roundIndex.value += 1
  retryToken.value = 0
  lastResult.value = null
  progress.resetSession()
}

function retry() {
  retryToken.value += 1
  lastResult.value = null
  progress.resetSession()
}

function goToNextLesson() {
  if (!lesson.value) return
  const nextId = getNextLessonId(lesson.value.id)
  if (nextId) router.push(`/lesson/${nextId}`)
}

function openFirst() {
  router.push(`/lesson/${firstLessonId}`)
}

function onResultKey(e: KeyboardEvent) {
  if (!lastResult.value) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const passed = lastResult.value.passed
  if (e.key === 'Enter') {
    e.preventDefault()
    passed ? nextRound() : retry()
  } else if (e.key === 'Tab') {
    e.preventDefault()
    passed ? retry() : nextRound()
  } else if (e.key === 'ArrowRight' && status.value === 'passed') {
    const nextId = lesson.value ? getNextLessonId(lesson.value.id) : undefined
    if (!nextId) return
    e.preventDefault()
    goToNextLesson()
  }
}

watch(
  () => id.value,
  () => {
    roundIndex.value = 0
    retryToken.value = 0
    lastResult.value = null
    progress.resetSession()
  }
)

watch(
  () => articleStore.activeId,
  () => {
    if (lesson.value?.charinputType !== 'user') return
    roundIndex.value = 0
    retryToken.value = 0
    lastResult.value = null
    progress.resetSession()
  }
)

onMounted(() => window.addEventListener('keydown', onResultKey))
onUnmounted(() => window.removeEventListener('keydown', onResultKey))
</script>

<template>
  <article class="lesson">
    <template v-if="!id">
      <h1>学习笔记</h1>
      <p class="intro">在左侧选择一节课开始练习。</p>
      <p class="intro">建议从"1.1 基准键位"开始。</p>
      <button class="link" @click="openFirst">打开 1.1 基准键位 →</button>
    </template>

    <template v-else-if="!lesson">
      <h1>未找到该课时</h1>
      <p class="intro">课时 "{{ id }}" 不存在。</p>
    </template>

    <template v-else-if="status === 'locked'">
      <h1>{{ lesson.title }}</h1>
      <p class="intro muted">尚未解锁。完成前一课时后自动开放。</p>
    </template>

    <template v-else-if="!hasContent">
      <h1>{{ lesson.title }}</h1>
      <p class="intro muted">
        此课时的内容将在下一阶段开放。
      </p>
      <p class="intro muted">
        目前可先在前置课时巩固基础。
      </p>
    </template>

    <template v-else>
      <header>
        <h1>{{ lesson.title }}</h1>
        <p v-if="lesson.intro" class="intro">{{ lesson.intro }}</p>
        <p class="meta">
          <template v-if="isText">
            段落 {{ (roundIndex % (lesson.passages?.length || 1)) + 1 }} /
            {{ lesson.passages!.length }}
          </template>
          <template v-else-if="isArticle && currentArticle">
            第 {{ (roundIndex % articleEntries.length) + 1 }} /
            {{ articleEntries.length }}
            {{ isUserArticle ? '段' : '篇' }}
            <span class="sep">·</span>
            {{ currentArticle.title }}
            <template v-if="currentArticle.author">
              （{{ currentArticle.author }}）
            </template>
            <template v-if="currentCoverage">
              <span class="sep">·</span>
              收录 {{ currentCoverage.known }}/{{ currentCoverage.total }}
              <template v-if="currentCoverage.total - currentCoverage.known > 0">
                （跳过 {{ currentCoverage.total - currentCoverage.known }}）
                <button class="link-inline" @click="openCodeDialog">补码 →</button>
              </template>
            </template>
          </template>
          <template v-else-if="isEndless">
            无尽练习 · 第 {{ roundIndex + 1 }} 批
          </template>
          <template v-else-if="isKeydrill || (isCharInput && !isArticle)">
            第 {{ roundIndex + 1 }} 轮
          </template>
          <template v-if="!isEndless">
            <span class="sep">·</span>
            通过标准 正确率 ≥ {{ (lesson.passAccuracy * 100).toFixed(0) }}%
            <template v-if="lessonProgress && lessonProgress.attempts > 0">
              <span class="sep">·</span>
              历史最佳 {{ (lessonProgress.bestAccuracy * 100).toFixed(0) }}%
              <template v-if="isText || isArticle">
                / {{ lessonProgress.bestSpeed.toFixed(0) }} 字/分
              </template>
            </template>
          </template>
          <template v-else>
            <span class="sep">·</span>
            累计看底栏 · 盲打/提示在底栏开关
          </template>
        </p>
      </header>

      <section v-if="isUserArticle" class="article-panel">
        <ArticleManager />
      </section>

      <section v-if="hasPrompts" class="practice">
        <PracticeEngine
          v-if="isText"
          :key="engineKey"
          :passage="currentPassage"
          @complete="onComplete"
          @error="onError"
        />
        <KeyDrillEngine
          v-else-if="isKeydrill"
          :key="engineKey"
          :prompts="currentPrompts"
          @complete="onComplete"
          @error="onError"
        />
        <CharInputEngine
          v-else-if="isCharInput"
          :key="engineKey"
          :prompts="currentCharInput"
          @complete="onComplete"
          @error="onError"
        />
      </section>

      <p v-else-if="isUserArticle && !articleStore.active" class="empty-hint">
        ↑ 导入一篇文章，或从已有列表中点选后开始练习。
      </p>
      <p v-else-if="isArticle && currentCharInput.length === 0" class="empty-hint">
        本段没有字库内的可练字符。
        <button class="link" style="margin-left: 8px" @click="openCodeDialog">补码 →</button>
        <button class="link" style="margin-left: 12px" @click="nextRound">跳过本段 →</button>
      </p>

      <footer v-if="lastResult" class="result">
        <p v-if="lastResult.passed" class="pass">
          达标 · 正确率 {{ (lastResult.accuracy * 100).toFixed(0) }}%
          <template v-if="isText || isArticle">
            · {{ lastResult.cpm.toFixed(0) }} 字/分
          </template>
        </p>
        <p v-else class="fail">
          未达标 · 正确率 {{ (lastResult.accuracy * 100).toFixed(0) }}%
          （需 ≥ {{ (lesson.passAccuracy * 100).toFixed(0) }}%）
        </p>
        <div class="actions">
          <template v-if="lastResult.passed">
            <button class="link" @click="nextRound">
              {{ isText ? '下一段' : isArticle ? (isUserArticle ? '下一段' : '下一篇') : '换一轮' }}
              <span class="hint">Enter</span>
            </button>
            <button class="link" @click="retry">
              再来一遍 <span class="hint">Tab</span>
            </button>
          </template>
          <template v-else>
            <button class="link" @click="retry">
              再来一遍 <span class="hint">Enter</span>
            </button>
            <button class="link" @click="nextRound">
              {{ isText ? '跳过本段' : isArticle ? '跳过' : '换一轮' }}
              <span class="hint">Tab</span>
            </button>
          </template>
          <button
            v-if="status === 'passed'"
            class="link"
            @click="goToNextLesson"
          >
            进入下一课 <span class="hint">→</span>
          </button>
        </div>
      </footer>
    </template>

    <CharCodeDialog
      :open="codeDialogOpen"
      :missing-chars="currentCoverage?.missing ?? []"
      @close="closeCodeDialog"
    />
  </article>
</template>

<style scoped>
.lesson {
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
  margin-bottom: 8px;
}

.intro.muted {
  color: var(--text-muted);
}

.meta {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 8px;
}

.sep {
  color: var(--text-dim);
  margin: 0 6px;
}

.article-panel {
  padding: 0 0 20px;
  margin-bottom: 12px;
  border-bottom: 1px dashed var(--border);
}

.practice {
  padding: 24px 0;
}

.empty-hint {
  padding: 40px 0;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.8;
}

.empty-hint code {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  padding: 1px 5px;
  background: var(--active);
  border-radius: 2px;
  color: var(--text);
}

.result {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px dashed var(--border);
}

.result .pass {
  color: var(--text);
  margin-bottom: 12px;
}

.result .fail {
  color: var(--error);
  margin-bottom: 12px;
}

.actions {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.link {
  color: var(--accent);
  font-size: 13px;
  padding: 4px 0;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  background: none;
  border-top: none;
  border-left: none;
  border-right: none;
  cursor: pointer;
  font-family: inherit;
}

.link:hover {
  border-bottom-color: var(--accent);
}

.link-inline {
  background: none;
  border: none;
  color: var(--accent);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  padding: 0 0 0 4px;
  border-bottom: 1px solid transparent;
}

.link-inline:hover {
  border-bottom-color: var(--accent);
}

.hint {
  display: inline-block;
  margin-left: 6px;
  padding: 0 6px;
  font-size: 10px;
  line-height: 16px;
  color: var(--text-muted);
  background: var(--active);
  border-radius: 3px;
  border: 1px solid var(--border);
}
</style>
