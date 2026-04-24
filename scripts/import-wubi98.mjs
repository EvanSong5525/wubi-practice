#!/usr/bin/env node
/**
 * 从 RIME 98 版码表（wubi98_U.dict.yaml）抽取单字编码，生成：
 *   - chars98Full.ts        —— 单字全码底座（文章模式用）
 *   - simplified98.ts       —— L1/L2/L3 简码池（4.1/5.1/5.2 drill 用）
 *
 * 运行：
 *   node scripts/import-wubi98.mjs [path/to/wubi98_U.dict.yaml]
 *
 * 规则：
 *   - 行格式：汉字\t编码\t权重\t词干（stem）
 *   - 全码：code === stem 的行
 *   - 简码：length(code) === 1/2/3 的行，同 code 取 weight 最大者（即默认上屏字）
 *   - 范围：基本区 CJK 统一汉字 U+4E00..U+9FFF，跳过 z 前缀（辅助/学习码）
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(__dirname, '..')

const yamlPath = resolve(
  projectRoot,
  process.argv[2] ?? '../98wubi-tables/wubi98_U.dict.yaml'
)
const outFullPath = resolve(projectRoot, 'src/renderer/src/data/chars98Full.ts')
const outSimpPath = resolve(projectRoot, 'src/renderer/src/data/simplified98.ts')

const raw = readFileSync(yamlPath, 'utf8')
const lines = raw.split(/\r?\n/)

function isBasicCjk(ch) {
  if ([...ch].length !== 1) return false
  const cp = ch.codePointAt(0)
  return cp >= 0x4e00 && cp <= 0x9fff
}

const bestFull = new Map() // char -> { code, weight }
const bestByCode1 = new Map() // code -> { char, weight }
const bestByCode2 = new Map()
const bestByCode3 = new Map()
let fullRows = 0

for (const line of lines) {
  if (!line || line.startsWith('#') || line.startsWith('---')) continue
  const parts = line.split('\t')
  if (parts.length < 4) continue
  const [char, codeLower, weightStr, stem] = parts
  if (!isBasicCjk(char)) continue
  if (/[^a-y]/.test(codeLower)) continue // 跳过 z 前缀（辅助/学习码）
  const weight = Number(weightStr) || 0
  const code = codeLower.toUpperCase()

  if (codeLower === stem) {
    fullRows++
    const prev = bestFull.get(char)
    if (!prev || weight > prev.weight) bestFull.set(char, { code, weight })
  }

  const map =
    code.length === 1 ? bestByCode1 :
    code.length === 2 ? bestByCode2 :
    code.length === 3 ? bestByCode3 : null
  if (map) {
    const prev = map.get(code)
    if (!prev || weight > prev.weight) map.set(code, { char, weight })
  }
}

// ---------- 1) chars98Full.ts ----------
const sortedFull = [...bestFull.entries()].sort((a, b) => a[0].localeCompare(b[0], 'zh'))
const fullBanner = `/**
 * 98 版五笔 单字全码表（由 scripts/import-wubi98.mjs 自动生成）
 *
 * 来源：98wubi-tables/wubi98_U.dict.yaml（RIME 格式官方码表）
 * 范围：基本区 CJK 统一汉字 U+4E00..U+9FFF
 * 规则：取 code === stem 的"全码"规范形，同字多码按 weight 取大
 *
 * ⚠ 请勿手工编辑。如需修订：
 *   - 单字临时补/改：用应用内"补码"对话框（M5.5）
 *   - 批量重建：运行 \`node scripts/import-wubi98.mjs\`
 */

export const fullCodes: Record<string, string> = {
`
const fullBody = sortedFull.map(([ch, { code }]) => `  '${ch}': '${code}',`).join('\n')
writeFileSync(outFullPath, fullBanner + fullBody + '\n}\n', 'utf8')

// ---------- 2) simplified98.ts ----------
// 分级定义：某字只归入其"最短 canonical 码"所在层级，避免
// L1 字（如 工=A）又以 3-键备份形式（工=AAA）混进 L3 池。
//
// 注意：RIME 的 weight 其实是表内行号排序（BASE - line_index），
// 并非使用频率，所以不能靠 weight 筛"最常用字"。
//   - L2 完整收 613 条（体积小）
//   - L3 完整收 ~7500 条（drill 采样会摸到生僻字，后续若有频表再精修）
const level1Pool = [...bestByCode1.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([code, { char }]) => ({ char, code }))

const takenChars = new Set(level1Pool.map((it) => it.char))

const level2Pool = [...bestByCode2.entries()]
  .filter(([, { char }]) => !takenChars.has(char))
  .map(([code, { char }]) => ({ char, code }))
  .sort((a, b) => a.code.localeCompare(b.code))

for (const it of level2Pool) takenChars.add(it.char)

const level3Pool = [...bestByCode3.entries()]
  .filter(([, { char }]) => !takenChars.has(char))
  .map(([code, { char }]) => ({ char, code }))
  .sort((a, b) => a.code.localeCompare(b.code))

function fmtPool(name, items) {
  const body = items.map((it) => `  { char: '${it.char}', code: '${it.code}' },`).join('\n')
  return `export const ${name}: CharCode[] = [\n${body}\n]`
}

const simpBanner = `/**
 * 98 版五笔 简码池（由 scripts/import-wubi98.mjs 自动生成）
 *
 * 来源：98wubi-tables/wubi98_U.dict.yaml（RIME 格式官方码表）
 * 规则：按 code 长度分组，每 code 取默认上屏字；只归入"最短 canonical 码"
 *       所在层级（避免 L1 字以 3-键备份形式混进 L3）
 *
 *   - level1Codes98 ：一级简码 全 ${level1Pool.length} 键
 *   - level2Codes98 ：二级简码 全量 ${level2Pool.length} 条
 *   - level3Codes98 ：三级简码 全量 ${level3Pool.length} 条（drill 随机采样会摸到生僻字，正常）
 *
 * ⚠ 请勿手工编辑。批量重建运行 \`node scripts/import-wubi98.mjs\`
 */

import type { CharCode } from './simplified'

${fmtPool('level1Codes98', level1Pool)}

${fmtPool('level2Codes98', level2Pool)}

${fmtPool('level3Codes98', level3Pool)}
`
writeFileSync(outSimpPath, simpBanner, 'utf8')

console.log(`[import-wubi98] yaml: ${yamlPath}`)
console.log(`[import-wubi98] lines scanned: ${lines.length}`)
console.log(`[import-wubi98] full codes: ${sortedFull.length} chars (${fullRows} rows)`)
console.log(`[import-wubi98] pools: L1=${level1Pool.length} L2=${level2Pool.length} (of ${bestByCode2.size} codes) L3=${level3Pool.length} (of ${bestByCode3.size} codes)`)
console.log(`[import-wubi98] wrote: ${outFullPath}`)
console.log(`[import-wubi98] wrote: ${outSimpPath}`)
