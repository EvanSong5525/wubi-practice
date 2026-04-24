/**
 * 词组练习数据。
 *
 * 98 版词组取码规则：
 *   2 字：每字前 2 码（共 4 码）
 *   3 字：前两字首码 + 末字前 2 码
 *   4 字+：前三字首码 + 末字首码
 *
 * 码从 chaizi98.ts 的单字全码导出，不再额外引入词组字典。
 */

import { chaizi98 } from './chaizi98'
import type { CharCode } from './simplified'

function phraseCode(phrase: string): string | null {
  const chars = Array.from(phrase)
  if (chars.length < 2) return null
  const codes = chars.map((c) => chaizi98[c]?.code)
  if (codes.some((c) => !c)) return null
  const c = codes as string[]
  const n = chars.length
  if (n === 2) return c[0].slice(0, 2) + c[1].slice(0, 2)
  if (n === 3) return c[0][0] + c[1][0] + c[2].slice(0, 2)
  return c[0][0] + c[1][0] + c[2][0] + c[n - 1][0]
}

function toPool(list: string[]): CharCode[] {
  const out: CharCode[] = []
  for (const p of list) {
    const code = phraseCode(p)
    if (code && code.length === 4) out.push({ char: p, code })
  }
  return out
}

// 常用 2 字词 —— 日常办公、沟通、生活场景高频
const COMMON_2 = [
  // 工作 / 沟通
  '工作', '学习', '时间', '问题', '朋友', '同事', '公司', '项目',
  '会议', '报告', '通知', '邮件', '文件', '系统', '数据', '信息',
  '方案', '计划', '分析', '设计', '开发', '测试', '部署', '服务',
  '客户', '合作', '交流', '沟通', '反馈', '建议', '讨论', '记录',
  // 时间
  '今天', '明天', '昨天', '上午', '下午', '晚上', '早上', '中午',
  '周末', '最近', '目前', '以前', '以后', '现在', '当时', '马上',
  // 生活
  '生活', '家人', '父母', '孩子', '学校', '老师', '同学', '医院',
  '银行', '商店', '饭店', '电影', '音乐', '新闻', '天气', '旅游',
  // 动词 / 认知
  '觉得', '认为', '知道', '了解', '发现', '注意', '记得', '需要',
  '应该', '可以', '必须', '能够', '喜欢', '希望', '打算', '继续',
  // 形容 / 程度
  '重要', '简单', '复杂', '真正', '一般', '特别', '非常', '比较',
  // 地名 / 国家
  '中国', '北京', '上海', '国家', '人民', '社会', '经济', '政府',
  '教育', '文化', '科技', '环境', '资源', '城市', '世界'
]

// 常用 3 字词 —— 生活 / 办公
const COMMON_3 = [
  '图书馆', '计算机', '互联网', '办公室', '数据库', '程序员', '幼儿园',
  '笔记本', '音乐会', '电影院', '自行车', '服务器', '信用卡', '显示器',
  '打印机', '照相机', '大学生', '中学生', '研究生', '工程师', '管理员',
  '出租车', '派出所', '游戏机', '录音笔',
  '一会儿', '一下子', '没关系', '对不起', '为什么', '怎么样', '差不多',
  '大多数', '这样的', '那样的', '想起来', '看起来', '听起来', '不一定',
  '实际上', '有意思', '了不起'
]

// 常用 4 字词 / 成语
const COMMON_4 = [
  '一心一意', '五光十色', '四面八方', '三心二意', '七上八下', '九牛一毛',
  '千方百计', '万水千山', '人山人海', '日新月异', '春暖花开', '风和日丽',
  '鸟语花香', '山清水秀', '风平浪静', '光阴似箭', '百花齐放', '一帆风顺',
  '水落石出', '画龙点睛', '风雨同舟', '取长补短', '循序渐进', '学以致用',
  '知行合一', '实事求是', '精益求精', '与时俱进', '自强不息', '厚德载物',
  '众志成城', '光明磊落', '安居乐业', '物美价廉', '名副其实', '实至名归',
  '一如既往', '与此同时', '总而言之', '综上所述', '无论如何', '由此可见',
  '一般来说', '换句话说', '也就是说', '日积月累', '理所当然', '兢兢业业',
  '前所未有', '继往开来', '脚踏实地', '人工智能', '社会主义', '改革开放',
  '知识产权', '科学技术', '经济发展', '精神文明'
]

// 长词 5+ 字
const COMMON_LONG = [
  '中华人民共和国', '可持续发展', '中国共产党', '科学发展观',
  '人民代表大会', '政治协商会议', '有中国特色', '毛泽东思想'
]

export const phrasePool2: CharCode[] = toPool(COMMON_2)
export const phrasePool3: CharCode[] = toPool(COMMON_3)
export const phrasePool4: CharCode[] = toPool(COMMON_4)
export const phrasePoolLong: CharCode[] = toPool(COMMON_LONG)

export function samplePhrases2(n: number, seed = Date.now()): CharCode[] {
  return sampleFromPool(phrasePool2, n, seed)
}

/**
 * 混合长度抽样：2/3/4/长 字比例约 40/25/30/5，用于无尽练习。
 */
export function samplePhrasesMixed(n: number, seed = Date.now()): CharCode[] {
  const weights: [CharCode[], number][] = [
    [phrasePool2, 0.4],
    [phrasePool3, 0.25],
    [phrasePool4, 0.3],
    [phrasePoolLong, 0.05]
  ]
  const active = weights.filter(([p]) => p.length > 0)
  const total = active.reduce((s, [, w]) => s + w, 0)

  let st = seed >>> 0
  const rand = (): number => {
    st = (st * 1664525 + 1013904223) >>> 0
    return st / 0x100000000
  }
  const shuffled = active.map(([pool]) => {
    const a = pool.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return { pool: a, cursor: 0 }
  })

  const out: CharCode[] = []
  while (out.length < n) {
    const r = rand() * total
    let acc = 0
    for (let i = 0; i < active.length; i++) {
      acc += active[i][1]
      if (r <= acc) {
        const s = shuffled[i]
        if (s.cursor >= s.pool.length) s.cursor = 0
        out.push(s.pool[s.cursor++])
        break
      }
    }
  }
  // 打乱最终序列避免同类扎堆
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function sampleFromPool(pool: CharCode[], n: number, seed: number): CharCode[] {
  if (pool.length === 0) return []
  const arr = pool.slice()
  let s = seed >>> 0
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  const out: CharCode[] = []
  let cursor = 0
  while (out.length < n) {
    if (cursor >= arr.length) cursor = 0
    out.push(arr[cursor++])
  }
  return out
}
