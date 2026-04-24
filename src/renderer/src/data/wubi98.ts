/**
 * 98 版王码码元数据（尽力版）
 *
 * 约定：
 * - keyName：该键的"键名字"（敲 4 下该键即可输出）
 * - codeElements：除键名字外的常见码元
 * - 数据基于 98 版通用规范整理，个别位置各版本略有差异
 *
 * 如果你在练习中发现某个码元归属可疑，请对照官方 98 版码表校正
 * 本文件，然后刷新即可生效。
 */

export interface WubiKey {
  key: string           // 'G', 'F', ...
  code: number          // 区位号 11,12,13,14,15 | 21.. | 51..
  zone: 1 | 2 | 3 | 4 | 5 // 横竖撇捺折
  position: 1 | 2 | 3 | 4 | 5
  keyName: string       // 键名字
  codeElements: string[] // 其他码元
}

export const zoneNames: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '横区',
  2: '竖区',
  3: '撇区',
  4: '捺区',
  5: '折区'
}

export const wubi98Keys: WubiKey[] = [
  // 横区 11-15
  { key: 'G', code: 11, zone: 1, position: 1, keyName: '王', codeElements: ['一', '五', '戋'] },
  { key: 'F', code: 12, zone: 1, position: 2, keyName: '土', codeElements: ['士', '二', '干', '寸', '雨'] },
  { key: 'D', code: 13, zone: 1, position: 3, keyName: '大', codeElements: ['犬', '三', '古', '石', '厂', '镸'] },
  { key: 'S', code: 14, zone: 1, position: 4, keyName: '木', codeElements: ['丁', '西', '覀'] },
  { key: 'A', code: 15, zone: 1, position: 5, keyName: '工', codeElements: ['戈', '弋', '廾', '匚', '七'] },

  // 竖区 21-25
  { key: 'H', code: 21, zone: 2, position: 1, keyName: '目', codeElements: ['丨', '卜', '上', '止'] },
  { key: 'J', code: 22, zone: 2, position: 2, keyName: '日', codeElements: ['曰', '早', '虫', '刂'] },
  { key: 'K', code: 23, zone: 2, position: 3, keyName: '口', codeElements: ['丬', '川'] },
  { key: 'L', code: 24, zone: 2, position: 4, keyName: '田', codeElements: ['甲', '四', '罒', '车', '力', '皿'] },
  { key: 'M', code: 25, zone: 2, position: 5, keyName: '山', codeElements: ['由', '几', '贝', '骨'] },

  // 撇区 31-35
  { key: 'T', code: 31, zone: 3, position: 1, keyName: '禾', codeElements: ['竹', '攵', '彳', '丿'] },
  { key: 'R', code: 32, zone: 3, position: 2, keyName: '白', codeElements: ['手', '扌', '斤', '爫'] },
  { key: 'E', code: 33, zone: 3, position: 3, keyName: '月', codeElements: ['彡', '乃', '用', '豕', '衣'] },
  { key: 'W', code: 34, zone: 3, position: 4, keyName: '人', codeElements: ['亻', '八', '癶'] },
  { key: 'Q', code: 35, zone: 3, position: 5, keyName: '金', codeElements: ['钅', '勹', '鱼', '犭', '儿'] },

  // 捺区 41-45
  { key: 'Y', code: 41, zone: 4, position: 1, keyName: '言', codeElements: ['讠', '文', '方', '亠', '丶'] },
  { key: 'U', code: 42, zone: 4, position: 2, keyName: '立', codeElements: ['辛', '六', '冫', '门', '疒'] },
  { key: 'I', code: 43, zone: 4, position: 3, keyName: '水', codeElements: ['氵', '小', '氺', '⺌'] },
  { key: 'O', code: 44, zone: 4, position: 4, keyName: '火', codeElements: ['灬', '业', '米'] },
  { key: 'P', code: 45, zone: 4, position: 5, keyName: '之', codeElements: ['辶', '廴', '冖', '宀', '礻', '衤'] },

  // 折区 51-55
  { key: 'N', code: 51, zone: 5, position: 1, keyName: '已', codeElements: ['巳', '乙', '心', '忄', '尸', '羽'] },
  { key: 'B', code: 52, zone: 5, position: 2, keyName: '子', codeElements: ['耳', '阝', '卩', '也', '了'] },
  { key: 'V', code: 53, zone: 5, position: 3, keyName: '女', codeElements: ['刀', '九', '臼', '彐', '巛'] },
  { key: 'C', code: 54, zone: 5, position: 4, keyName: '又', codeElements: ['厶', '巴', 'ム'] },
  { key: 'X', code: 55, zone: 5, position: 5, keyName: '幺', codeElements: ['弓', '纟', '匕'] }
]

export interface DrillItem {
  display: string    // 要显示的码元字符
  expected: string   // 正确按键（大写字母）
  keyName?: string   // 该按键的键名字（用于提示）
}

export function getKeysByZone(zone: 1 | 2 | 3 | 4 | 5): WubiKey[] {
  return wubi98Keys.filter((k) => k.zone === zone)
}

export function getKeyByLetter(letter: string): WubiKey | undefined {
  return wubi98Keys.find((k) => k.key === letter.toUpperCase())
}

export function expandToDrillItems(keys: WubiKey[], includeKeyName = true): DrillItem[] {
  const items: DrillItem[] = []
  for (const k of keys) {
    if (includeKeyName) {
      items.push({ display: k.keyName, expected: k.key, keyName: k.keyName })
    }
    for (const ce of k.codeElements) {
      items.push({ display: ce, expected: k.key, keyName: k.keyName })
    }
  }
  return items
}

export function keyNamesAsDrill(): DrillItem[] {
  return wubi98Keys.map((k) => ({ display: k.keyName, expected: k.key, keyName: k.keyName }))
}

/**
 * 成字码元：码元本身是独立汉字（非键名字）。
 * 手工整理自 wubi98Keys.codeElements，剔除偏旁/部首（如 扌、灬、辶、纟）。
 * 练习时显示该字，敲它所在的键即可。
 */
export const standaloneCodeElements: Array<{ char: string; key: string }> = [
  // 横区
  { char: '一', key: 'G' }, { char: '五', key: 'G' }, { char: '戋', key: 'G' },
  { char: '士', key: 'F' }, { char: '二', key: 'F' }, { char: '干', key: 'F' },
  { char: '寸', key: 'F' }, { char: '雨', key: 'F' },
  { char: '犬', key: 'D' }, { char: '三', key: 'D' }, { char: '古', key: 'D' },
  { char: '石', key: 'D' }, { char: '厂', key: 'D' },
  { char: '丁', key: 'S' }, { char: '西', key: 'S' },
  { char: '戈', key: 'A' }, { char: '弋', key: 'A' }, { char: '七', key: 'A' },
  // 竖区
  { char: '卜', key: 'H' }, { char: '上', key: 'H' }, { char: '止', key: 'H' },
  { char: '曰', key: 'J' }, { char: '早', key: 'J' }, { char: '虫', key: 'J' },
  { char: '川', key: 'K' },
  { char: '甲', key: 'L' }, { char: '四', key: 'L' }, { char: '车', key: 'L' },
  { char: '力', key: 'L' }, { char: '皿', key: 'L' },
  { char: '由', key: 'M' }, { char: '几', key: 'M' }, { char: '贝', key: 'M' },
  { char: '骨', key: 'M' },
  // 撇区
  { char: '竹', key: 'T' },
  { char: '手', key: 'R' }, { char: '斤', key: 'R' },
  { char: '乃', key: 'E' }, { char: '用', key: 'E' }, { char: '衣', key: 'E' },
  { char: '八', key: 'W' },
  { char: '鱼', key: 'Q' }, { char: '儿', key: 'Q' },
  // 捺区
  { char: '文', key: 'Y' }, { char: '方', key: 'Y' },
  { char: '辛', key: 'U' }, { char: '六', key: 'U' }, { char: '门', key: 'U' },
  { char: '小', key: 'I' },
  { char: '业', key: 'O' }, { char: '米', key: 'O' },
  // 折区
  { char: '巳', key: 'N' }, { char: '乙', key: 'N' }, { char: '心', key: 'N' },
  { char: '尸', key: 'N' }, { char: '羽', key: 'N' },
  { char: '耳', key: 'B' }, { char: '也', key: 'B' }, { char: '了', key: 'B' },
  { char: '刀', key: 'V' }, { char: '九', key: 'V' }, { char: '臼', key: 'V' },
  { char: '巴', key: 'C' },
  { char: '弓', key: 'X' }, { char: '匕', key: 'X' }
]

export function standaloneAsDrill(): DrillItem[] {
  return standaloneCodeElements.map(({ char, key }) => {
    const info = wubi98Keys.find((k) => k.key === key)
    return { display: char, expected: key, keyName: info?.keyName }
  })
}

/** 全部键名字 + 所有码元，用于 3.3 综合复习 */
export function allElementsAsDrill(): DrillItem[] {
  const out: DrillItem[] = []
  for (const k of wubi98Keys) {
    out.push({ display: k.keyName, expected: k.key, keyName: k.keyName })
    for (const ce of k.codeElements) {
      out.push({ display: ce, expected: k.key, keyName: k.keyName })
    }
  }
  return out
}

/** 用 Fisher-Yates 洗牌，可选种子（用于 retry 时复现） */
export function shuffle<T>(arr: T[], seed = Date.now()): T[] {
  const a = arr.slice()
  let s = seed >>> 0
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 从码元池按需取 n 项（不足时循环补足） */
export function pickDrill(pool: DrillItem[], n: number, seed?: number): DrillItem[] {
  if (pool.length === 0) return []
  const out: DrillItem[] = []
  let shuffled = shuffle(pool, seed)
  while (out.length < n) {
    if (shuffled.length === 0) shuffled = shuffle(pool, (seed ?? 0) + out.length)
    out.push(shuffled.shift()!)
  }
  return out
}
