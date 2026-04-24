<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useProgressStore } from '../stores/progress'
import { useSettingsStore } from '../stores/settings'

const progress = useProgressStore()
const { sessionCorrect, sessionTotal, sessionAccuracy, savedHint } = storeToRefs(progress)

const settings = useSettingsStore()
const { blindMode, blindRevealAfter } = storeToRefs(settings)

function onRevealAfter(e: Event) {
  const n = parseInt((e.target as HTMLInputElement).value, 10)
  settings.setRevealAfter(isNaN(n) ? 3 : n)
}
</script>

<template>
  <div class="statusbar">
    <span>{{ sessionCorrect }} 字</span>
    <span class="sep" v-if="sessionTotal > 0">·</span>
    <span v-if="sessionTotal > 0">正确率 {{ (sessionAccuracy * 100).toFixed(0) }}%</span>
    <span class="spacer" />
    <label class="blind" :class="{ on: blindMode }">
      <input type="checkbox" :checked="blindMode" @change="settings.toggleBlind()" />
      <span>盲打</span>
    </label>
    <span v-if="blindMode" class="reveal">
      错
      <input
        type="number"
        min="1"
        max="99"
        :value="blindRevealAfter"
        @change="onRevealAfter"
      />
      次揭示
    </span>
    <span class="sep">·</span>
    <span class="saved">{{ savedHint }}</span>
  </div>
</template>

<style scoped>
.statusbar {
  height: 24px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  gap: 8px;
  font-size: 11px;
  color: var(--text-muted);
  border-top: 1px solid var(--border);
  background: var(--bg-sidebar);
}

.sep {
  color: var(--text-dim);
}

.spacer {
  flex: 1;
}

.saved {
  color: var(--text-dim);
}

.blind {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  user-select: none;
}

.blind input {
  margin: 0;
  cursor: pointer;
}

.blind.on {
  color: var(--accent);
}

.reveal {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.reveal input {
  width: 36px;
  height: 18px;
  font-size: 11px;
  padding: 0 4px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  border-radius: 3px;
  font-family: inherit;
  text-align: center;
}
</style>
