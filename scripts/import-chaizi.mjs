// 从 98五笔拆分映射表/spelling3.txt 生成 chaizi98.ts
//
// 源格式（以 查 为例）：
//   查\t〔※󰄅※󰃋※󰂶※󰀘※☯※sjgf※☯※chá※zhā※〕
// 即：字 TAB 〔 字根1 字根2 字根3 字根4 ☯ 编码 ☯ 拼音1 拼音2 … 〕
// 分隔符 ※ 同时用于开头和结尾；☯ 用于分段（拆分 | 编码 | 拼音）。
//
// 字根用 PUA 码点（U+E400..U+F0170）表示，配合 wubi98-roots 字体渲染。

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SRC = resolve(__dirname, '../../98wubi-tables/98五笔拆分映射表/spelling3.txt')
const OUT = resolve(__dirname, '../src/renderer/src/data/chaizi98.ts')

const raw = readFileSync(SRC, 'utf8')

/** @type {Record<string, { roots: string; code: string; pinyin: string[] }>} */
const out = {}

function isCjk(cp) {
  return (cp >= 0x4e00 && cp <= 0x9fff) || (cp >= 0x3400 && cp <= 0x4dbf)
}

let skipped = 0
for (const line of raw.split(/\r?\n/)) {
  if (!line) continue
  const [char, body] = line.split('\t')
  if (!char || !body) continue
  if (char.length !== 1) continue
  if (!isCjk(char.codePointAt(0))) continue

  // 去掉外层 〔 〕
  const inner = body.replace(/^〔/, '').replace(/〕$/, '')
  // 分段
  const sections = inner.split('☯').map((s) => s.replace(/^※|※$/g, ''))
  if (sections.length < 2) continue
  const rootTokens = sections[0].split('※').filter(Boolean)
  const code = (sections[1] || '').trim().toLowerCase()
  const pinyin = (sections[2] || '')
    .split('※')
    .map((s) => s.trim())
    .filter(Boolean)

  if (!rootTokens.length || !code) {
    skipped++
    continue
  }

  out[char] = { roots: rootTokens.join(''), code, pinyin }
}

const entries = Object.entries(out).sort((a, b) =>
  a[0].codePointAt(0) - b[0].codePointAt(0)
)
const json = entries
  .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
  .join(',\n')

const content = `// 由 scripts/import-chaizi.mjs 生成，请勿手改。源：98五笔拆分映射表/spelling3.txt
// 字根用 PUA 码点保存，渲染时需配合 assets/fonts/wubi98-roots.woff2 字体。

export interface Chaizi {
  /** 拆分字根，4 个 PUA 字符串接而成 */
  roots: string
  /** 98 版全码 */
  code: string
  /** 拼音（可能多音） */
  pinyin: string[]
}

export const chaizi98: Record<string, Chaizi> = {
${json}
}

export function lookupChaizi(char: string): Chaizi | undefined {
  return chaizi98[char]
}
`

writeFileSync(OUT, content, 'utf8')
console.log(`wrote ${entries.length} entries to ${OUT} (skipped ${skipped})`)
