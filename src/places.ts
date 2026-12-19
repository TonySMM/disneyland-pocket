import research from '../data-research/remaining-22.json'
import type { Extra, Land, Place, Ride, Score, Source, Tip } from './model'
import { sources } from './trip'

const topics: Tip['topic'][] = ['入口与路口', '左右选择', '第一排与前排', '避坑提醒', '机位与光线']
const review: Record<string, [Score, Source, string]> = {
  castle: [5, sources.parkReview, '评论特别推荐的园区地标'],
  story: [3, sources.specialist, '作者评为 B+'],
  maze: [3, sources.specialist, '作者评为 B'],
  ropes: [4, sources.specialist, '作者评为 A'],
  trail: [3, sources.trail, '适合轻松散步看景'],
  camp: [2, sources.kids, '偏亲子玩沙体验'],
  pixar: [3, sources.specialist, '作者评为 B'],
  stitch: [3, sources.stitch, '室内互动，适合穿插休息'],
  grid: [2, sources.grid, '适合等候同行者时顺访'],
  marvel: [2, sources.hero, '偏好漫威展品可调高'],
  iron: [3, sources.hero, '偏好动手互动可优先'],
  ship: [4, sources.parkReview, '评论推荐登船探索'],
  splash: [1, sources.splash, '亲子戏水为主，冬日优先级低'],
}
function ride(id: string, name: string, short: string, land: Land, x: number, y: number,
  height: Ride['height'], rank?: Score, note?: string): Ride {
  const [defaultScore, scoreSource, scoreBasis] = rank
    ? [rank, sources.ranking, '参考乘坐项目公开推荐排序'] as const : review[id]
  const local = research.places.find(p=>p.id===id)
  return {
    id, name, short, land, x, y, height, kind: 'ride', note,
    status: id === 'rapids' ? 'maintenance' : 'unverified',
    source: id === 'rapids' ? sources.rapids : sources.rides,
    defaultScore, scoreSource, scoreBasis:local?.scoreBasis ?? scoreBasis, setting:local?.setting,
    assets: Array.from({ length: 4 }, (_, i) => {
      const a=local?.assets[i]
      return {
        id: id + '-' + i, role: i ? 'sample' : 'subject',
        localPath:a?.localPath ?? null, sourceUrl:a?.sourceUrl ?? null,
        status:a?.status==='verified'?'verified':'pending',
        credit:a?.author, sourcePage:a?.sourcePage, license:a?.license, licenseUrl:a && 'licenseUrl' in a ? a.licenseUrl : undefined,
        composition:a && 'composition' in a ? a.composition : undefined,
      }
    }),
    tips: local ? local.tips as Tip[] : topics.map(topic => ({ topic, status: 'pending' })),
  }
}

// 坐标基于原创 400 × 540 示意图。分数是游玩建议，非官方星级或游客均分。
export const rides: Ride[] = [
  ride('zoo', '疯狂动物城：热力追踪', '热力追踪', 'zoo', 326, 78, 81, 4),
  ride('soaring', '翱翔·飞越地平线', '飞越地平线', 'isle', 321, 366, 102, 4),
  ride('tron', '创极速光轮', '创极速光轮', 'tomorrow', 54, 219, 122, 5),
  ride('pirates', '加勒比海盗——沉落宝藏之战', '加勒比海盗', 'cove', 340, 207, 81, 5),
  ride('mine', '七个小矮人矿山车', '矿山车', 'fantasy', 246, 127, 97, 4),
  ride('peter', '小飞侠天空奇遇', '小飞侠', 'fantasy', 140, 96, 81, 3),
  ride('pooh', '小熊维尼历险记', '小熊维尼', 'fantasy', 212, 59, 'all', 3),
  ride('buzz', '巴斯光年星际营救', '巴斯光年', 'tomorrow', 90, 293, 'all', 3),
  ride('rapids', '雷鸣山漂流', '雷鸣山漂流', 'isle', 291, 429, 107, 4),
  ride('rex', '抱抱龙冲天赛车', '抱抱龙', 'toys', 54, 113, 120, 3),
  ride('dumbo', '小飞象', '小飞象', 'gardens', 235, 302, 'all', 2),
  ride('carousel', '幻想曲旋转木马', '旋转木马', 'gardens', 157, 337, 'all', 2),
  ride('grotto', '晶彩奇航', '晶彩奇航', 'fantasy', 171, 160, 'all', 3),
  ride('honey', '旋转疯蜜罐', '旋转疯蜜罐', 'fantasy', 175, 73, 'all', 2),
  ride('castle', '奇幻童话城堡', '童话城堡', 'fantasy', 199, 217, 'all'),
  ride('story', '漫游童话时光', '漫游童话时光', 'fantasy', 177, 202, 'all'),
  ride('maze', '爱丽丝梦游仙境迷宫', '爱丽丝迷宫', 'fantasy', 233, 180, 'all'),
  ride('woody', '胡迪牛仔嘉年华', '胡迪牛仔', 'toys', 86, 85, 81, 2),
  ride('slinky', '弹簧狗团团转', '弹簧狗', 'toys', 88, 142, 'all', 2),
  ride('ropes', '古迹探索营的绳索挑战道', '绳索挑战道', 'isle', 354, 401, 106),
  ride('trail', '古迹探索营的探索步行道', '探索步行道', 'isle', 323, 410, 'all'),
  ride('camp', '小勇者营地', '小勇者营地', 'isle', 278, 369, 'all'),
  ride('jets', '喷气背包飞行器', '喷气背包', 'tomorrow', 102, 241, 112, 1),
  ride('pixar', '皮克斯奇旅', '皮克斯奇旅', 'tomorrow', 46, 275, 'all'),
  ride('stitch', '太空对话史迪奇', '太空对话', 'tomorrow', 61, 316, 'all'),
  ride('grid', '创界：雪佛兰数字挑战', '创界', 'tomorrow', 34, 245, 'all'),
  ride('canoes', '探险家独木舟', '独木舟', 'cove', 296, 266, 'all', 2, '乘坐时双脚须能触及船底，请以现场要求为准。'),
  ride('ship', '探秘海妖复仇号', '海妖复仇号', 'cove', 350, 245, 'all'),
  ride('splash', '船奇戏水滩', '船奇戏水滩', 'cove', 361, 283, 'all'),
  ride('marvel', '漫威英雄总部', '漫威总部', 'gardens', 139, 242, 'all'),
  ride('iron', '漫威英雄总部 – 变身钢铁侠', '变身钢铁侠', 'gardens', 149, 268, 'all'),
]

export const extras: Extra[] = [
  { id: 'forest', name: '林间剧场', short: '林间剧场', land: 'fantasy', x: 136, y: 151, kind: 'rest',
    source: sources.rest, status: 'unverified', note: '室内有座 · 观看《冰雪奇缘：欢唱盛会》时休息，需按场次入场。' },
  { id: 'theatre', name: '凡迭戈剧院', short: '凡迭戈剧院', land: 'cove', x: 280, y: 216, kind: 'rest',
    source: sources.rest, status: 'unverified', note: '室内有座 · 观看《风暴来临》时休息，需按场次入场。' },
  { id: 'plinko', name: '派对恐龙对对乐', short: '对对乐', land: 'toys', x: 32, y: 62, kind: 'game',
    status: 'unverified', source: sources.games, prize: '奖品以现场展示为准' },
  { id: 'hamm', name: '火腿金币钓钓乐', short: '钓钓乐', land: 'toys', x: 89, y: 81, kind: 'game',
    status: 'unverified', source: sources.hamm, prize: '神秘奖品，款式以现场为准' },
  { id: 'chip', name: '奇奇蒂蒂弹弹乐', short: '弹弹乐', land: 'isle', x: 262, y: 345, kind: 'game',
    status: 'unverified', source: sources.games, prize: '奖品以现场展示为准' },
  { id: 'toss', name: '史迪奇投投乐', short: '投投乐待核', land: 'tomorrow', x: 41, y: 271, kind: 'game',
    status: 'unverified', note: '名称、位置和是否在营仍待核实，仅作园区线索。', prize: '奖品待核' },
  { id: 'castle-photo', name: '城堡正面与周年灯光', short: '城堡正面', land: 'gardens', x: 197, y: 279,
    kind: 'photo', source: sources.shows, status: 'unverified', note: '从奇想花园望向城堡，留出塔尖和夜空。周年演出效果以当日为准。' },
  { id: 'snow-photo', name: '米奇大街飞雪', short: '大街飞雪', land: 'avenue', x: 186, y: 437,
    kind: 'photo', source: sources.winter, status: 'unverified', note: '冬日季限定，建议用街灯作侧逆光。先在官方 App 确认飞雪时间。' },
  { id: 'zoo-photo', name: '疯狂动物城雪人', short: '动物城雪人', land: 'zoo', x: 305, y: 121,
    kind: 'photo', source: sources.winter, status: 'unverified', note: '冬日季限定，雪人装饰的具体位置以现场为准。' },
]
export const places: Place[] = [...rides, ...extras]
export const byId = new Map(places.map(p => [p.id, p]))
export const overview = new Set(['zoo', 'soaring', 'tron', 'pirates', 'mine', 'peter', 'pooh', 'buzz', 'rapids', 'rex', 'dumbo', 'carousel'])
export const statusName = {
  open: '开放', maintenance: '停运维修', seasonal_closed: '季节性关闭', unverified: '当日开放待核',
}
export const colors: Record<Score, string> = {
  1: '#d8f3ff', 2: '#8ed7ff', 3: '#237db8', 4: '#1556b8', 5: '#142e78',
}
export const levels = [1, 2, 3, 4, 5] as const
