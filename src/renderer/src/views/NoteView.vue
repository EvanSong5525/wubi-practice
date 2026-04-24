<script setup lang="ts">
import { ref } from 'vue'

const content = ref(`# 工作备忘

- 周一例会记录
- 本周任务安排
- 接口联调问题跟进

---

下周计划：
1. 整理需求文档
2. 与产品确认细节
3. 提交阶段性小结
`)
</script>

<template>
  <div class="note">
    <textarea v-model="content" spellcheck="false" />
  </div>
</template>

<style scoped>
.note {
  flex: 1;
  display: flex;
  padding: 40px 60px;
}

textarea {
  flex: 1;
  width: 100%;
  font-size: 15px;
  line-height: 1.8;
  color: var(--text);
}
</style>
