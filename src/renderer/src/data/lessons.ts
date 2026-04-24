import type { DrillItem } from './wubi98'
import {
  allElementsAsDrill,
  expandToDrillItems,
  getKeysByZone,
  keyNamesAsDrill,
  pickDrill,
  standaloneAsDrill
} from './wubi98'
import type { CharCode } from './simplified'
import {
  buildSentenceDrill,
  level1Sentences,
  sampleLevel1,
  sampleLevel2,
  sampleLevel3
} from './simplified'
import { samplePhrases2, samplePhrasesMixed } from './phrases'

export type LessonMode = 'text' | 'keydrill' | 'charinput'

export interface LessonMeta {
  id: string
  title: string
  group: string
  groupOrder: number
  order: number
  mode: LessonMode
  passAccuracy: number
  prerequisite?: string
  intro?: string
  // text 模式
  passages?: string[]
  // keydrill 模式
  keydrillZone?: 1 | 2 | 3 | 4 | 5
  keydrillType?: 'keyNames' | 'zoneAll' | 'standalone' | 'allElements'
  drillLength?: number
  // charinput 模式
  charinputType?:
    | 'level1Random'
    | 'level1Sentences'
    | 'level2Random'
    | 'level3Random'
    | 'poems'
    | 'news'
    | 'user'
    | 'phrases2Random'
    | 'phrasesMixed'
  /** 无尽模式：通关结算后自动续下一轮，不显示结果面板 */
  endless?: boolean
}

export const lessons: LessonMeta[] = [
  {
    id: '1.1',
    title: '1.1 基准键位',
    group: '基础',
    groupOrder: 1,
    order: 1,
    mode: 'text',
    passAccuracy: 0.95,
    intro: '双手食指轻放 F 与 J（凸起触点）。其余手指自然落在 A S D / K L ;。眼睛看屏幕，不看键盘。',
    passages: [
      'fff jjj ddd kkk sss lll aaa ;;;',
      'fj fj dk dk sl sl a; a;',
      'asdf jkl; asdf jkl; asdf jkl;',
      'a sad lad; all fall; jail dash',
      'dad asks a lass; fall fad; jaks said'
    ]
  },
  {
    id: '1.2',
    title: '1.2 全键盘盲打',
    group: '基础',
    groupOrder: 1,
    order: 2,
    mode: 'text',
    passAccuracy: 0.95,
    prerequisite: '1.1',
    intro: '练习所有 26 个字母键。保持手腕放松，用对应手指回归基准键。',
    passages: [
      'the quick brown fox jumps over the lazy dog',
      'pack my box with five dozen liquor jugs',
      'sphinx of black quartz judge my vow',
      'how vexingly quick daft zebras jump',
      'bright vixens jump dozy fowl quack'
    ]
  },
  {
    id: '2.1',
    title: '2.1 横区码元',
    group: '码元（98 版）',
    groupOrder: 2,
    order: 1,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '1.2',
    intro: '横区 11-15：G 王 / F 土 / D 大 / S 木 / A 工。看到码元，按对应的键。',
    keydrillZone: 1,
    drillLength: 20
  },
  {
    id: '2.2',
    title: '2.2 竖区码元',
    group: '码元（98 版）',
    groupOrder: 2,
    order: 2,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '2.1',
    intro: '竖区 21-25：H 目 / J 日 / K 口 / L 田 / M 山。',
    keydrillZone: 2,
    drillLength: 20
  },
  {
    id: '2.3',
    title: '2.3 撇区码元',
    group: '码元（98 版）',
    groupOrder: 2,
    order: 3,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '2.2',
    intro: '撇区 31-35：T 禾 / R 白 / E 月 / W 人 / Q 金。',
    keydrillZone: 3,
    drillLength: 20
  },
  {
    id: '2.4',
    title: '2.4 捺区码元',
    group: '码元（98 版）',
    groupOrder: 2,
    order: 4,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '2.3',
    intro: '捺区 41-45：Y 言 / U 立 / I 水 / O 火 / P 之。',
    keydrillZone: 4,
    drillLength: 20
  },
  {
    id: '2.5',
    title: '2.5 折区码元',
    group: '码元（98 版）',
    groupOrder: 2,
    order: 5,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '2.4',
    intro: '折区 51-55：N 已 / B 子 / V 女 / C 又 / X 幺。',
    keydrillZone: 5,
    drillLength: 20
  },
  {
    id: '3.1',
    title: '3.1 键名字',
    group: '键名与成字',
    groupOrder: 3,
    order: 1,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '2.5',
    intro: '25 个键名字综合练习。每个键连敲 4 下该键即可输出其键名字。',
    keydrillType: 'keyNames',
    drillLength: 25
  },
  {
    id: '3.2',
    title: '3.2 成字码元',
    group: '键名与成字',
    groupOrder: 3,
    order: 2,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '3.1',
    intro: '成字码元：码元本身就是独立汉字（如"二、古、雨、鱼"）。看到后敲它所在的键。',
    keydrillType: 'standalone',
    drillLength: 30
  },
  {
    id: '3.3',
    title: '3.3 综合',
    group: '键名与成字',
    groupOrder: 3,
    order: 3,
    mode: 'keydrill',
    passAccuracy: 0.95,
    prerequisite: '3.2',
    intro: '键名字 + 所有码元大混打。巩固整张键位表。',
    keydrillType: 'allElements',
    drillLength: 40
  },
  {
    id: '4.1',
    title: '4.1 一级简码',
    group: '简码',
    groupOrder: 4,
    order: 1,
    mode: 'charinput',
    passAccuracy: 0.95,
    prerequisite: '3.1', // 跳过 3.2/3.3 的占位，直接从 3.1 开放
    intro: '25 个一级简码：每字只需敲一个键。真实打字时还需按空格上屏，此处默认自动推进。',
    charinputType: 'level1Random',
    drillLength: 25
  },
  {
    id: '4.2',
    title: '4.2 简码造句',
    group: '简码',
    groupOrder: 4,
    order: 2,
    mode: 'charinput',
    passAccuracy: 0.9,
    prerequisite: '4.1',
    intro: '用一级简码组成的短句。按键序列一字一字连敲，自动推进到下一字。',
    charinputType: 'level1Sentences'
  },
  {
    id: '5.1',
    title: '5.1 二级简码',
    group: '二三级简码',
    groupOrder: 5,
    order: 1,
    mode: 'charinput',
    passAccuracy: 0.9,
    prerequisite: '4.2',
    intro:
      '二级简码：每字敲 2 键（真实打字时再按空格上屏）。起步集 20 字；可在 simplified.ts 按 98 版码表扩充。',
    charinputType: 'level2Random',
    drillLength: 20
  },
  {
    id: '5.2',
    title: '5.2 三级简码',
    group: '二三级简码',
    groupOrder: 5,
    order: 2,
    mode: 'charinput',
    passAccuracy: 0.9,
    prerequisite: '5.1',
    intro: '三级简码：每字敲 3 键。起步集仅示范几字，需按官方码表扩充。',
    charinputType: 'level3Random',
    drillLength: 15
  },
  {
    id: '6.1',
    title: '6.1 常用词语（2 字）',
    group: '词语',
    groupOrder: 6,
    order: 1,
    mode: 'charinput',
    passAccuracy: 0.9,
    prerequisite: '5.1',
    intro:
      '2 字词组取码规则：每字前 2 码（共 4 码）。如"学习"= ip + nu = ipnu。从常用词池随机抽 20 个。',
    charinputType: 'phrases2Random',
    drillLength: 20
  },
  {
    id: '6.2',
    title: '6.2 词语无尽（混合）',
    group: '词语',
    groupOrder: 6,
    order: 2,
    mode: 'charinput',
    passAccuracy: 0.9, // 占位：无尽模式不结算
    endless: true,
    prerequisite: '6.1',
    intro:
      '混合 2/3/4+ 字词语持续练习。3 字取码：首+首+末前 2；4+ 字取码：首+首+首+末首。打完一批自动续下一批，累计统计看底栏。',
    charinputType: 'phrasesMixed',
    drillLength: 200
  },
  {
    id: '7.1',
    title: '7.1 古诗文',
    group: '文章',
    groupOrder: 7,
    order: 1,
    mode: 'charinput',
    passAccuracy: 0.9,
    prerequisite: '4.2',
    intro: '内置 7 首短诗。未收录字库的字会灰显并跳过——去 chars98.ts 的 extraCodes 里补充即可。',
    charinputType: 'poems'
  },
  {
    id: '7.2',
    title: '7.2 新闻范文',
    group: '文章',
    groupOrder: 7,
    order: 2,
    mode: 'charinput',
    passAccuracy: 0.9,
    prerequisite: '4.2',
    intro: '办公场景常见短文。',
    charinputType: 'news'
  },
  {
    id: '7.3',
    title: '7.3 我的文章',
    group: '文章',
    groupOrder: 7,
    order: 3,
    mode: 'charinput',
    passAccuracy: 0.9,
    prerequisite: '4.2',
    intro: '导入自己的 .txt / .md 文章。文件仅保存在本地浏览器。',
    charinputType: 'user'
  }
]

export function getLesson(id: string): LessonMeta | undefined {
  return lessons.find((l) => l.id === id)
}

export function getGroupedLessons(): Array<{ title: string; items: LessonMeta[] }> {
  const map = new Map<string, { order: number; items: LessonMeta[] }>()
  for (const l of lessons) {
    if (!map.has(l.group)) map.set(l.group, { order: l.groupOrder, items: [] })
    map.get(l.group)!.items.push(l)
  }
  return Array.from(map.entries())
    .sort((a, b) => a[1].order - b[1].order)
    .map(([title, v]) => ({
      title,
      items: v.items.sort((a, b) => a.order - b.order)
    }))
}

export function getNextLessonId(id: string): string | undefined {
  const idx = lessons.findIndex((l) => l.id === id)
  if (idx < 0 || idx >= lessons.length - 1) return undefined
  return lessons[idx + 1].id
}

/** 找出所有以 id 为前置的课时 id */
export function getDependents(id: string): string[] {
  return lessons.filter((l) => l.prerequisite === id).map((l) => l.id)
}

export const firstLessonId = lessons[0].id

export function lessonHasContent(lesson: LessonMeta): boolean {
  if (lesson.mode === 'text') return !!lesson.passages?.length
  if (lesson.mode === 'keydrill') return !!(lesson.keydrillZone || lesson.keydrillType)
  if (lesson.mode === 'charinput') return !!lesson.charinputType
  return false
}

export function buildDrill(lesson: LessonMeta, seed?: number): DrillItem[] {
  if (lesson.mode !== 'keydrill') return []
  const len = lesson.drillLength ?? 20
  let pool: DrillItem[] = []
  if (lesson.keydrillZone) {
    pool = expandToDrillItems(getKeysByZone(lesson.keydrillZone), true)
  } else if (lesson.keydrillType === 'keyNames') {
    pool = keyNamesAsDrill()
  } else if (lesson.keydrillType === 'standalone') {
    pool = standaloneAsDrill()
  } else if (lesson.keydrillType === 'allElements') {
    pool = allElementsAsDrill()
  }
  return pickDrill(pool, len, seed)
}

export function buildCharInput(lesson: LessonMeta, seed?: number): CharCode[] {
  if (lesson.mode !== 'charinput') return []
  if (lesson.charinputType === 'level1Random') {
    return sampleLevel1(lesson.drillLength ?? 25, seed)
  }
  if (lesson.charinputType === 'level1Sentences') {
    return buildSentenceDrill(level1Sentences)
  }
  if (lesson.charinputType === 'level2Random') {
    return sampleLevel2(lesson.drillLength ?? 20, seed)
  }
  if (lesson.charinputType === 'level3Random') {
    return sampleLevel3(lesson.drillLength ?? 15, seed)
  }
  if (lesson.charinputType === 'phrases2Random') {
    return samplePhrases2(lesson.drillLength ?? 20, seed)
  }
  if (lesson.charinputType === 'phrasesMixed') {
    return samplePhrasesMixed(lesson.drillLength ?? 200, seed)
  }
  // 'poems' | 'news' | 'user' 的 prompts 在 LessonView 里按 roundIndex 组装
  return []
}
