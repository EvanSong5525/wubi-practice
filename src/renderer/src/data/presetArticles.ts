/**
 * 内置素材：古诗文 + 新闻短文。
 *
 * 每篇 body 原样保留，练习时会由 compileText() 过滤标点 / 跳过字库外的字。
 * 想新增 / 改动，直接编辑本文件即可。
 */

export interface PresetArticle {
  id: string
  title: string
  author?: string
  body: string
}

/** 6.1 古诗文 */
export const classicPoems: PresetArticle[] = [
  {
    id: 'poem-1',
    title: '静夜思',
    author: '李白',
    body: '床前明月光，疑是地上霜。举头望明月，低头思故乡。'
  },
  {
    id: 'poem-2',
    title: '春晓',
    author: '孟浩然',
    body: '春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。'
  },
  {
    id: 'poem-3',
    title: '登鹳雀楼',
    author: '王之涣',
    body: '白日依山尽，黄河入海流。欲穷千里目，更上一层楼。'
  },
  {
    id: 'poem-4',
    title: '相思',
    author: '王维',
    body: '红豆生南国，春来发几枝。愿君多采撷，此物最相思。'
  },
  {
    id: 'poem-5',
    title: '江雪',
    author: '柳宗元',
    body: '千山鸟飞绝，万径人踪灭。孤舟蓑笠翁，独钓寒江雪。'
  },
  {
    id: 'poem-6',
    title: '悯农',
    author: '李绅',
    body: '锄禾日当午，汗滴禾下土。谁知盘中餐，粒粒皆辛苦。'
  },
  {
    id: 'poem-7',
    title: '咏鹅',
    author: '骆宾王',
    body: '鹅鹅鹅，曲项向天歌。白毛浮绿水，红掌拨清波。'
  }
]

/** 6.2 新闻范文（办公场景通用短文） */
export const newsSamples: PresetArticle[] = [
  {
    id: 'news-1',
    title: '会议通知',
    body:
      '本周五下午三点在二楼会议室召开季度工作总结会议。' +
      '请各部门负责人准时参加，并提前准备本部门的工作汇报材料。'
  },
  {
    id: 'news-2',
    title: '产品更新',
    body:
      '新版本已于本周发布，主要改进了用户界面的响应速度，' +
      '并修复了若干已知问题。建议各位同事尽快更新到最新版本。'
  },
  {
    id: 'news-3',
    title: '技术分享',
    body:
      '前端团队本周四将进行一次关于性能优化的实践分享，' +
      '内容涵盖首屏加载、懒加载与内存管理。欢迎感兴趣的同事报名参加。'
  },
  {
    id: 'news-4',
    title: '节日放假',
    body:
      '根据国家规定，下周一至周三放假三天，周四正常上班。' +
      '请各部门提前安排好值班人员，并做好节日期间的安全检查工作。'
  }
]
