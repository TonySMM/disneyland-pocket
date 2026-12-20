import research from '../data-research/remaining-22.json'
import core from '../data-research/core-9.json'
import gap from '../data-research/gap-fill-22.json'
import playbook from '../data-research/playbook-tips.json'
import type { Asset, Extra, Land, Place, Ride, Score, Source, Tip } from './model'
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
interface RawAsset { role: string; status: string; localPath: string | null; sourceUrl: string | null
  author?: string; sourcePage?: string; license?: string; licenseUrl?: string; composition?: string; isOfficialPromo?: boolean }
const toAsset = (id: string, i: number, a?: RawAsset): Asset => ({
  id: id + '-' + i, role: i ? 'sample' : 'subject',
  localPath: a?.localPath ?? null, sourceUrl: a?.sourceUrl ?? null,
  status: a?.status === 'verified' ? 'verified' : 'pending',
  credit: a?.author, sourcePage: a?.sourcePage, license: a?.license, licenseUrl: a?.licenseUrl || undefined,
  composition: a?.composition,
  promo: a?.isOfficialPromo || undefined,
})
// gap-fill-22.json 补齐其余 22 项的 31 个空样例图位：partial 归属推定在构图说明后标注
const fillFor = (id: string, role: string): RawAsset | undefined => {
  const f = gap.fills.find(v => v.placeId === id && v.role === role)
  return f && { role, status: 'verified', localPath: f.suggestedLocalPath, sourceUrl: f.sourceUrl, author: f.author,
    sourcePage: f.sourcePage, license: f.license, licenseUrl: f.licenseUrl,
    composition: f.note + (f.verificationStatus === 'partial' ? '（归属推定）' : ''), isOfficialPromo: f.isOfficialPromo }
}
const topicOrder: Tip['topic'][] = ['入口与路口', '左右选择', '第一排与前排', '单人通道与储物', '避坑提醒', '机位与光线']
// 速查手册（POSE_AND_QUEUE_PLAYBOOK.md）的社区要点并入对应项目，按话题排序；同话题已有“待核”空条时被替换
function withPlaybook(id: string, tips: Tip[]) {
  const extra = playbook.tips.filter(t => t.placeId === id).map(({ placeId: _, ...t }) => t as Tip)
  if (!extra.length) return tips
  const filled = new Set(extra.map(t => t.topic))
  return [...tips.filter(t => t.text || !filled.has(t.topic)), ...extra]
    .map((t, i) => [t, i] as const)
    .sort(([a, i], [b, j]) => topicOrder.indexOf(a.topic) - topicOrder.indexOf(b.topic) || i - j)
    .map(([t]) => t)
}
// 核心 9 项（33VIP 8 项 + 热力追踪）来自 core-9.json，由 core-verified.json 派生；其余 22 项来自 remaining-22.json。
export const coreIds = new Set(core.places.map(p => p.id))
function ride(id: string, name: string, short: string, land: Land, x: number, y: number,
  height: Ride['height'], rank?: Score, note?: string): Ride {
  const [defaultScore, scoreSource, scoreBasis] = rank
    ? [rank, sources.ranking, '参考乘坐项目公开推荐排序'] as const : review[id]
  const local = research.places.find(p=>p.id===id)
  const verified = core.places.find(p=>p.id===id)
  const raw = (local ?? verified) as { assets: RawAsset[]; tips: Tip[] } | undefined
  return {
    id, name, short, land, x, y, height, kind: 'ride', note,
    status: id === 'rapids' ? 'maintenance' : 'unverified',
    source: id === 'rapids' ? sources.rapids : sources.rides,
    defaultScore, scoreSource, scoreBasis:local?.scoreBasis ?? scoreBasis, setting:local?.setting,
    assets: Array.from({ length: 4 }, (_, i) => {
      const a = raw?.assets[i]
      return toAsset(id, i, a?.status === 'verified' ? a : fillFor(id, i ? 'sample' + i : 'subject') ?? a)
    }),
    // 拍法样例槽：主人之后发来美图时，把 localPath / sourceUrl / credit / license 填进来并把 status 改为 verified
    poseSamples: [1, 2, 3].map(n => ({ id: id + '-pose-' + n, role: 'sample' as const, localPath: null, sourceUrl: null, status: 'pending' as const })),
    tips: withPlaybook(id, raw ? raw.tips : topics.map(topic => ({ topic, status: 'pending' }))),
  }
}

// 坐标基于原创 400 × 540 示意图。分数是游玩建议，非官方星级或游客均分。
export const rides: Ride[] = [
  ride('zoo', '疯狂动物城：热力追踪', '热力追踪', 'zoo', 317, 77, 81, 4),
  ride('soaring', '翱翔·飞越地平线', '飞越地平线', 'isle', 365, 437, 102, 4),
  ride('tron', '创极速光轮 - 雪佛兰呈献', '创极速光轮', 'tomorrow', 54, 202, 122, 5),
  ride('pirates', '加勒比海盗——沉落宝藏之战', '加勒比海盗', 'cove', 318, 197, 81, 5),
  ride('mine', '七个小矮人矿山车', '矿山车', 'fantasy', 274, 141, 97, 4),
  ride('peter', '小飞侠天空奇遇', '小飞侠', 'fantasy', 126, 146, 81, 3),
  ride('pooh', '小熊维尼历险记', '小熊维尼', 'fantasy', 244, 60, 'all', 3),
  ride('buzz', '巴斯光年星际营救', '巴斯光年', 'tomorrow', 61, 285, 'all', 3),
  ride('rapids', '雷鸣山漂流', '雷鸣山漂流', 'isle', 281, 444, 107, 4),
  ride('rex', '抱抱龙冲天赛车', '抱抱龙', 'toys', 38, 94, 120, 3),
  ride('dumbo', '小飞象', '小飞象', 'gardens', 151, 312, 'all', 2),
  ride('carousel', '幻想曲旋转木马', '旋转木马', 'gardens', 229, 355, 'all', 2),
  ride('grotto', '晶彩奇航', '晶彩奇航', 'fantasy', 157, 183, 'all', 3),
  ride('honey', '旋转疯蜜罐', '旋转疯蜜罐', 'fantasy', 213, 106, 'all', 2),
  ride('castle', '奇幻童话城堡', '童话城堡', 'fantasy', 199, 217, 'all'),
  ride('story', '漫游童话时光', '漫游童话时光', 'fantasy', 186, 199, 'all'),
  ride('maze', '爱丽丝梦游仙境迷宫', '爱丽丝迷宫', 'fantasy', 241, 177, 'all'),
  ride('woody', '胡迪牛仔嘉年华', '胡迪牛仔', 'toys', 102, 73, 81, 2),
  ride('slinky', '弹簧狗团团转', '弹簧狗', 'toys', 73, 138, 'all', 2),
  ride('ropes', '古迹探索营的绳索挑战道', '绳索挑战道', 'isle', 332, 394, 106),
  ride('trail', '古迹探索营的探索步行道', '探索步行道', 'isle', 350, 389, 'all'),
  ride('camp', '小勇者营地', '小勇者营地', 'isle', 308, 408, 'all'),
  ride('jets', '喷气背包飞行器', '喷气背包', 'tomorrow', 99, 302, 112, 1),
  ride('pixar', '皮克斯奇旅', '皮克斯奇旅', 'tomorrow', 29, 278, 'all'),
  ride('stitch', '太空对话史迪奇', '太空对话', 'tomorrow', 77, 309, 'all'),
  ride('grid', '创界：雪佛兰数字挑战', '创界', 'tomorrow', 33, 228, 'all'),
  ride('canoes', '探险家独木舟', '独木舟', 'cove', 274, 307, 'all', 2, '乘坐时双脚须能触及船底，请以现场要求为准。'),
  ride('ship', '探秘海妖复仇号', '海妖复仇号', 'cove', 356, 252, 'all'),
  ride('splash', '船奇戏水滩', '船奇戏水滩', 'cove', 314, 226, 'all'),
  ride('marvel', '漫威英雄总部', '漫威总部', 'gardens', 115, 253, 'all'),
  ride('iron', '漫威英雄总部 – 变身钢铁侠', '变身钢铁侠', 'gardens', 109, 242, 'all'),
]

const official = (title: string, slug: string): Source =>
  ({ title, url: 'https://www.shanghaidisneyresort.com/zh-cn/experience/' + slug, checkedOn: '2026-12-19', status: 'verified' })
const media = (title: string, url: string): Source => ({ title, url, checkedOn: '2026-12-19', status: 'verified' })
const extraAssets = new Map<string, Asset[]>(core.extras.map(e => [e.id, 'reuse' in e && e.reuse
  ? [{ ...rides.flatMap(r => r.assets).find(a => a.localPath === e.reuse)!, id: e.id + '-0', role: 'subject' as const }]
  : ((e as { assets?: RawAsset[] }).assets ?? []).map((a, i) => toAsset(e.id, i, a))]))
const withPhoto = (e: Extra): Extra => {
  const assets = extraAssets.get(e.id) ?? (e.id === 'marvel-rest' ? rides.find(r => r.id === 'marvel')!.assets.slice(0, 1) : undefined)
  return assets ? { ...e, assets } : e
}

export const extras: Extra[] = ([
  // —— 免费休息 / 冬日避风暖气点：access 区分“随时可进”与“按演出场次” ——
  { id: 'marvel-rest', name: '漫威英雄总部 · 室内暖气休息', short: '漫威总部歇脚', land: 'gardens', x: 115, y: 253, kind: 'rest',
    access: 'anytime', source: official('官网 · 漫威英雄总部', 'attraction/marvel-universe'), status: 'unverified',
    note: '随时可进 · 室内展厅，适合等夜秀前暖和一下。12-19 官网当日开放 09:30–20:45，12-23 以官方 App 为准。' },
  { id: 'storybook', name: '华特迪士尼大剧院 · 米奇妙游童话书', short: '华特大剧院', land: 'avenue', x: 139, y: 412, kind: 'rest',
    access: 'showtime', source: media('官网娱乐目录（英文）', 'https://www.shanghaidisneyresort.com/en/entertainment/'), status: 'unverified',
    note: '按演出场次 · 室内剧场演出，官网列表带预约等候卡标签，可能要先在 App 领卡。从米奇大街左侧的乐园入口进场。' },
  { id: 'forest', name: '林间剧场', short: '林间剧场', land: 'fantasy', x: 155, y: 64, kind: 'rest', access: 'showtime',
    source: sources.rest, status: 'unverified', note: '按演出场次 · 室内有座，观看《冰雪奇缘：欢唱盛会》时休息。' },
  { id: 'theatre', name: '凡迭戈剧院', short: '凡迭戈剧院', land: 'cove', x: 369, y: 297, kind: 'rest', access: 'showtime',
    source: sources.rest, status: 'unverified', note: '按演出场次 · 室内有座，观看《风暴来临》时休息。' },
  { id: 'stitch-rest', name: '太空对话史迪奇 · 室内候场', short: '史迪奇候场', land: 'tomorrow', x: 77, y: 309, kind: 'rest', access: 'showtime',
    source: media('官网游乐项目目录（英文）', 'https://www.shanghaidisneyresort.com/en/attractions/'), status: 'unverified',
    note: '按场次 · 室内互动演出，候场与观看都在室内。' },
  { id: 'pirates-queue', name: '加勒比海盗室内排队区', short: '海盗室内排队', land: 'cove', x: 318, y: 197, kind: 'rest', access: 'anytime',
    source: media('官网游乐项目目录（Indoor 标签）', 'https://www.shanghaidisneyresort.com/en/attractions/'), status: 'unverified',
    note: '随项目排队进入 · 排队区在室内，冬天比室外排队暖和。走快通时室内停留会变短。' },
  // —— 付费互动摊位 ——
  { id: 'plinko', name: '派对恐龙对对乐 - 安迪玩具盒游戏', short: '对对乐', land: 'toys', x: 55, y: 64, kind: 'game',
    status: 'unverified', source: sources.games, prize: '奖品以现场展示为准',
    note: '官网标注“可能收取额外费用”，具体金额官网未写；参考价约 30 元/局（约 3 年前视频，待现场核）。投牌类：5 枚里要有 4 枚进有效洞。' },
  { id: 'hamm', name: '火腿金币钓钓乐 - 安迪玩具盒游戏', short: '钓钓乐', land: 'toys', x: 78, y: 67, kind: 'game',
    status: 'unverified', source: sources.hamm, prize: '神秘奖品，款式以现场为准',
    note: '官网摘要：需先领预约等候卡，每张卡最多买 5 张游戏券；参考价约 30 元/局（待现场核）。玩过 100+ 局的作者说攻略基本没用、出大奖看机器，每人最多 3 局。' },
  { id: 'rocket', name: '三眼仔冲冲火箭（页面现为巴斯光年主题）', short: '冲冲火箭', land: 'toys', x: 67, y: 58, kind: 'game',
    status: 'unverified', source: official('官网 · 三眼仔冲冲火箭', 'event/alien-rocket-launch'), prize: '奖品以实际情况为准',
    note: '疑似更名待现场核实：页面标题仍是“三眼仔冲冲火箭”，正文标题已显示“巴斯光年冲冲冲”，配图日期 2026-06-02。官网摘要：游戏券 30 元/张，先领预约等候卡，每卡限购 5 张。' },
  { id: 'chip', name: '奇奇蒂蒂弹弹乐', short: '弹弹乐', land: 'isle', x: 300, y: 388, kind: 'game',
    status: 'unverified', source: sources.games, prize: '奖品以现场展示为准', note: '弹珠台式；需先领预约等候卡。所在园区待 App 核实。' },
  { id: 'toss', name: '史迪奇星球投投乐', short: '投投乐', land: 'tomorrow', x: 91, y: 267, kind: 'game',
    status: 'unverified', source: official('官网 · 史迪奇星球投投乐', 'event/stitch-planet-toss'), prize: '媒体报道大奖为史迪仔大玩偶，以现场为准',
    note: '原名在营：12-19 官网页面仍以原名上线，未改名。价格媒体口径不一（35 元/次或约 30 元 4 个沙包）。所在园区与当日是否开放待 App 核实。' },
  // —— 全园机位：暂时清空，等主人提供机位与样例图后按 kind: 'photo' 原格式直接追加（地图 / 列表 / 详情无需改动） ——
] satisfies Extra[]).map(withPhoto)
export const places: Place[] = [...rides, ...extras]
// 已下线的旧预填机位：旧存档 / 旧备份里的路线站点若引用它们，读取时安全忽略，其余数据原样保留
export const retiredIds = new Set(['castle-photo', 'snow-photo', 'tree-photo', 'zoo-photo', 'tron-photo', 'cove-photo', 'toys-photo', 'entry-photo', 'town-photo'])
export const byId = new Map(places.map(p => [p.id, p]))
export const overview = new Set(['zoo', 'soaring', 'tron', 'pirates', 'mine', 'peter', 'pooh', 'buzz', 'rapids', 'rex', 'dumbo', 'carousel'])
export const statusName = {
  open: '开放', maintenance: '停运维修', seasonal_closed: '季节性关闭', unverified: '当日开放待核',
}
// 与 theme.tsx scoreRamp 同一口径（DISNEY_DESIGN_SPEC §1.2）：分越高越深的皇家蓝五档
export const colors: Record<Score, string> = {
  1: '#E6EDF7', 2: '#B9CCE9', 3: '#7FA0D2', 4: '#3F63A9', 5: '#1A2B5C',
}
export const levels = [1, 2, 3, 4, 5] as const
