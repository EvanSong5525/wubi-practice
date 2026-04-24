/**
 * 98 版五笔 汉字 → 编码 查表
 *
 * 字典分层（由低到高优先级）：
 *   1. fullCodes   ：2 万字全码底座（`chars98Full.ts`，由 RIME 官方码表导入）
 *   2. keyNames    ：25 键名字（同键 ×4，与 fullCodes 同值，保留作显式声明）
 *   3. extraCodes  ：本文件内的手动覆盖（个别字想改全码时用）
 *   4. level1Codes ：25 一级简码（一=G 等，最短优先）
 *   5. 用户 SQLite 补码（运行时由 `userCodes` store 注入 `extra` 参数）
 *
 * 文章模式（6.x）会查这张表。查不到的字在展示时会以灰色淡出、自动跳过；
 * 用户可在应用内"补码"对话框（M5.5）为个别字手工补全，写入 SQLite。
 */

import type { CharCode } from './simplified'
import { level1Codes } from './simplified'
import { fullCodes } from './chars98Full'

/** 25 键名字编码：同键 ×4 */
const keyNames: Record<string, string> = {
  '王': 'GGGG', '土': 'FFFF', '大': 'DDDD', '木': 'SSSS', '工': 'AAAA',
  '目': 'HHHH', '日': 'JJJJ', '口': 'KKKK', '田': 'LLLL', '山': 'MMMM',
  '禾': 'TTTT', '白': 'RRRR', '月': 'EEEE', '人': 'WWWW', '金': 'QQQQ',
  '言': 'YYYY', '立': 'UUUU', '水': 'IIII', '火': 'OOOO', '之': 'PPPP',
  '已': 'NNNN', '子': 'BBBB', '女': 'VVVV', '又': 'CCCC', '幺': 'XXXX'
}

/**
 * 手动覆盖：当某字的全码你认为 `fullCodes` 里不对或不合口味时写在这里。
 * 例：'春': 'DWJF'。日常无需填写。
 */
export const extraCodes: Record<string, string> = {
  // 暂为空
}

/** 合并字典（见文件头分层说明） */
export const wubiCodes: Record<string, string> = (() => {
  const m: Record<string, string> = { ...fullCodes, ...keyNames, ...extraCodes }
  for (const c of level1Codes) m[c.char] = c.code
  return m
})()

export function lookupCode(char: string, extra?: Record<string, string>): string | undefined {
  return extra?.[char] ?? wubiCodes[char]
}

export interface CompiledChar {
  char: string
  code?: string
}

/** 标点：文章里跳过不练 */
const PUNCT_RE = /[\s，。！？；：、""''（）《》「」【】……—·．,.!?;:()<>\-"'_]/

/** 逐字编译，保留未登录字（code === undefined）供上层判断是否跳过 */
export function compileText(text: string, extra?: Record<string, string>): CompiledChar[] {
  const out: CompiledChar[] = []
  for (const ch of text) {
    if (PUNCT_RE.test(ch)) continue
    out.push({ char: ch, code: extra?.[ch] ?? wubiCodes[ch] })
  }
  return out
}

/** 只保留有码的，用作 CharInputEngine 的 prompts */
export function compileToPrompts(text: string, extra?: Record<string, string>): CharCode[] {
  return compileText(text, extra)
    .filter((c): c is { char: string; code: string } => !!c.code)
    .map((c) => ({ char: c.char, code: c.code }))
}

export interface Coverage {
  total: number  // 非标点字符总数
  known: number  // 字库内字符数
  missing: string[] // 字库外字符（去重）
}

export function coverageOf(text: string, extra?: Record<string, string>): Coverage {
  let total = 0
  let known = 0
  const miss = new Set<string>()
  for (const ch of text) {
    if (PUNCT_RE.test(ch)) continue
    total++
    if (extra?.[ch] || wubiCodes[ch]) known++
    else miss.add(ch)
  }
  return { total, known, missing: Array.from(miss) }
}

/**
 * 把长文按"段"切分：先按空行分段，段过长再按句号/问号/叹号切，
 * 最终每段 <= maxLen 字符。
 */
export function splitArticle(body: string, maxLen = 60): string[] {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  const out: string[] = []
  for (const p of paragraphs) {
    if (p.length <= maxLen) {
      out.push(p)
      continue
    }
    const sentences = p.split(/(?<=[。！？!?.])/).map((s) => s.trim()).filter(Boolean)
    let buf = ''
    for (const s of sentences) {
      if (buf.length + s.length > maxLen && buf) {
        out.push(buf)
        buf = s
      } else {
        buf += s
      }
    }
    if (buf) out.push(buf)
  }
  return out
}
