<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useUserCodesStore, isValidCode } from '../stores/userCodes'

interface Props {
  open: boolean
  missingChars: string[]
}

const props = defineProps<Props>()
const emit = defineEmits<{ close: [] }>()

const store = useUserCodesStore()

const drafts = ref<Record<string, string>>({})
const manualChar = ref('')
const manualCode = ref('')
const manualError = ref('')
const firstInputRef = ref<HTMLInputElement | null>(null)

// 打开时以当前缺字重置草稿
watch(
  () => [props.open, props.missingChars],
  ([open]) => {
    if (!open) return
    const d: Record<string, string> = {}
    for (const ch of props.missingChars) {
      d[ch] = store.codes[ch] ?? ''
    }
    drafts.value = d
    manualChar.value = ''
    manualCode.value = ''
    manualError.value = ''
    nextTick(() => firstInputRef.value?.focus())
  },
  { immediate: true }
)

function draftValid(ch: string): boolean {
  const v = drafts.value[ch]?.trim().toLowerCase() ?? ''
  return isValidCode(v)
}

function saveDraft(ch: string) {
  const v = drafts.value[ch]?.trim().toLowerCase() ?? ''
  if (!isValidCode(v)) return
  store.set(ch, v)
}

function removeChar(ch: string) {
  store.remove(ch)
  if (ch in drafts.value) drafts.value[ch] = ''
}

function manualAdd() {
  manualError.value = ''
  const ch = manualChar.value
  const code = manualCode.value.trim().toLowerCase()
  if (!ch || [...ch].length !== 1) {
    manualError.value = '字：请输入 1 个汉字'
    return
  }
  if (!isValidCode(code)) {
    manualError.value = '码：小写 a-z，1-4 位'
    return
  }
  store.set(ch, code)
  manualChar.value = ''
  manualCode.value = ''
}

const alreadySet = computed(() => {
  const miss = new Set(props.missingChars)
  return Object.entries(store.codes)
    .filter(([ch]) => !miss.has(ch))
    .sort(([a], [b]) => a.localeCompare(b, 'zh'))
})

const savedMissingCount = computed(
  () => props.missingChars.filter((ch) => !!store.codes[ch]).length
)

function onEscape(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}
</script>

<template>
  <div v-if="open" class="backdrop" @click.self="emit('close')" @keydown="onEscape">
    <div class="modal" tabindex="-1">
      <header class="modal-head">
        <h2>字库补充</h2>
        <button class="x" title="关闭 (Esc)" @click="emit('close')">×</button>
      </header>

      <div class="body">
        <section v-if="missingChars.length" class="block">
          <h3>
            本段缺字
            <span class="count">{{ savedMissingCount }} / {{ missingChars.length }}</span>
          </h3>
          <ul class="list">
            <li v-for="(ch, i) in missingChars" :key="ch" class="row">
              <span class="ch">{{ ch }}</span>
              <input
                :ref="(el) => { if (i === 0) firstInputRef = el as HTMLInputElement }"
                v-model="drafts[ch]"
                class="code-input"
                placeholder="如 dwjf"
                maxlength="4"
                spellcheck="false"
                autocomplete="off"
                @keydown.enter.prevent="saveDraft(ch)"
              />
              <button
                class="link"
                :disabled="!draftValid(ch)"
                @click="saveDraft(ch)"
              >
                {{ store.codes[ch] ? '更新' : '保存' }}
              </button>
              <span v-if="store.codes[ch]" class="saved-tag">
                已录 {{ store.codes[ch] }}
              </span>
            </li>
          </ul>
        </section>

        <section v-else class="block">
          <p class="muted">本段没有缺字。你可以在下方手动添加或管理已补字库。</p>
        </section>

        <section class="block">
          <h3>手动添加</h3>
          <div class="manual">
            <input
              v-model="manualChar"
              class="char-input"
              maxlength="1"
              placeholder="字"
              spellcheck="false"
              autocomplete="off"
            />
            <input
              v-model="manualCode"
              class="code-input"
              maxlength="4"
              placeholder="码 a-z 1-4 位"
              spellcheck="false"
              autocomplete="off"
              @keydown.enter.prevent="manualAdd"
            />
            <button class="link" @click="manualAdd">添加</button>
            <span v-if="manualError" class="err">{{ manualError }}</span>
          </div>
        </section>

        <section v-if="alreadySet.length" class="block">
          <h3>
            已补字
            <span class="count">{{ alreadySet.length }}</span>
          </h3>
          <ul class="grid">
            <li v-for="[ch, code] in alreadySet" :key="ch" class="chip">
              <span class="chip-ch">{{ ch }}</span>
              <code class="chip-code">{{ code }}</code>
              <button class="chip-x" title="删除" @click="removeChar(ch)">×</button>
            </li>
          </ul>
        </section>
      </div>

      <footer class="modal-foot">
        <p class="tip">小写 a-z，1-4 位。保存后立刻生效。</p>
        <button class="link primary" @click="emit('close')">关闭</button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  width: min(560px, 92vw);
  max-height: 82vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
  outline: none;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
}

.modal-head h2 {
  font-size: 15px;
  font-weight: 500;
  color: var(--text);
  margin: 0;
}

.x {
  background: none;
  border: none;
  font-size: 20px;
  line-height: 1;
  color: var(--text-dim);
  cursor: pointer;
  padding: 2px 8px;
}

.x:hover {
  color: var(--text);
}

.body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 20px 20px;
}

.block {
  padding: 12px 0;
  border-bottom: 1px dashed var(--border);
}

.block:last-child {
  border-bottom: none;
}

.block h3 {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  margin: 0 0 10px;
  letter-spacing: 0.05em;
}

.count {
  margin-left: 6px;
  color: var(--text-dim);
  font-weight: 400;
}

.muted {
  color: var(--text-muted);
  font-size: 13px;
  margin: 0;
}

.list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}

.ch {
  width: 32px;
  font-size: 18px;
  color: var(--text);
  text-align: center;
}

.code-input,
.char-input {
  flex: 0 0 auto;
  width: 140px;
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 3px;
  background: var(--bg);
  color: var(--text);
  font: inherit;
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 13px;
}

.char-input {
  width: 60px;
  font-family: inherit;
  text-align: center;
}

.code-input:focus,
.char-input:focus {
  outline: none;
  border-color: var(--accent);
}

.manual {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.err {
  color: var(--error);
  font-size: 12px;
}

.saved-tag {
  color: var(--text-dim);
  font-size: 11px;
  margin-left: auto;
}

.grid {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 6px 3px 8px;
  background: var(--active);
  border-radius: 3px;
  border: 1px solid var(--border);
}

.chip-ch {
  color: var(--text);
  font-size: 13px;
}

.chip-code {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 11px;
  color: var(--text-muted);
}

.chip-x {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-dim);
  font-size: 14px;
  line-height: 1;
  padding: 0 2px;
}

.chip-x:hover {
  color: var(--error);
}

.modal-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-top: 1px solid var(--border);
}

.tip {
  color: var(--text-dim);
  font-size: 11px;
  margin: 0;
}

.link {
  color: var(--accent);
  background: none;
  border: none;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  padding: 2px 0;
  border-bottom: 1px solid transparent;
}

.link:hover:not(:disabled) {
  border-bottom-color: var(--accent);
}

.link:disabled {
  color: var(--text-dim);
  cursor: not-allowed;
}

.link.primary {
  padding: 4px 12px;
}
</style>
