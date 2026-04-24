/**
 * 简码 + 造句材料
 *
 * L1/L2/L3 简码池由 `simplified98.ts` 生成（98 版 RIME 官方码表），
 * 本文件聚焦造句、采样、展开等渲染层逻辑。
 */

import { level1Codes98, level2Codes98, level3Codes98 } from './simplified98'

export interface CharCode {
  char: string
  code: string   // 大写字母序列，如 'G'、'WQS'、'IITY'
}

/** 一级简码（98 版，25 键完整） */
export const level1Codes: CharCode[] = level1Codes98

/** 二级简码池（98 版，按 weight 取前 200，详见 simplified98.ts） */
export const level2Codes: CharCode[] = level2Codes98

/** 三级简码池（98 版，按 weight 取前 300） */
export const level3Codes: CharCode[] = level3Codes98

const codeByChar = new Map<string, string>(level1Codes.map((c) => [c.char, c.code]))

/**
 * 简码造句：一行=一句，每句中的每个汉字必须在 level1Codes 里。
 * 这样可在只会一级简码的情况下就能完成整句输入。
 */
export const level1Sentences: string[] = [
  '我是中国人',
  '有的不是',
  '我有一人',
  '中国人民',
  '是我的',
  '这是中国',
  '不要这的',
  '一是一',
  '我和你在一',
  '工人有国'
]

/** 把一串汉字展开为 {char, code}[]，用于 CharInputEngine 的 prompts */
export function expandSentence(text: string): CharCode[] {
  const out: CharCode[] = []
  for (const ch of text) {
    const code = codeByChar.get(ch)
    if (!code) continue // 跳过未登录的字（也避开标点/空格）
    out.push({ char: ch, code })
  }
  return out
}

/** 所有句子展开后拼成一条序列（用于 4.2 一轮练习） */
export function buildSentenceDrill(sentences: string[]): CharCode[] {
  return sentences.flatMap(expandSentence)
}

/** 洗牌后取 N 个单字（用于 4.1 一轮） */
export function sampleLevel1(n: number, seed = Date.now()): CharCode[] {
  return sampleFromPool(level1Codes, n, seed)
}

export function sampleLevel2(n: number, seed = Date.now()): CharCode[] {
  return sampleFromPool(level2Codes, n, seed)
}

export function sampleLevel3(n: number, seed = Date.now()): CharCode[] {
  return sampleFromPool(level3Codes, n, seed)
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
