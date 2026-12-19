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
  { id: 'marvel-rest', name: '漫威英雄总部 · 室内暖气休息', short: '漫威总部歇脚', land: 'gardens', x: 118, y: 256, kind: 'rest',
    access: 'anytime', source: official('官网 · 漫威英雄总部', 'attraction/marvel-universe'), status: 'unverified',
    note: '随时可进 · 室内展厅，适合等夜秀前暖和一下。12-19 官网当日开放 09:30–20:45，12-23 以官方 App 为准。' },
  { id: 'storybook', name: '米奇大街剧场 · Mickey\'s Storybook Adventure', short: '大街剧场', land: 'avenue', x: 210, y: 405, kind: 'rest',
    access: 'showtime', source: media('官网娱乐目录（英文）', 'https://www.shanghaidisneyresort.com/en/entertainment/'), status: 'unverified',
    note: '按演出场次 · 室内剧场演出，官网列表带预约等候卡标签，可能要先在 App 领卡。中文正式名待 App 核实。' },
  { id: 'forest', name: '林间剧场', short: '林间剧场', land: 'fantasy', x: 136, y: 151, kind: 'rest', access: 'showtime',
    source: sources.rest, status: 'unverified', note: '按演出场次 · 室内有座，观看《冰雪奇缘：欢唱盛会》时休息。' },
  { id: 'theatre', name: '凡迭戈剧院', short: '凡迭戈剧院', land: 'cove', x: 280, y: 216, kind: 'rest', access: 'showtime',
    source: sources.rest, status: 'unverified', note: '按演出场次 · 室内有座，观看《风暴来临》时休息。' },
  { id: 'stitch-rest', name: '太空对话史迪奇 · 室内候场', short: '史迪奇候场', land: 'tomorrow', x: 30, y: 300, kind: 'rest', access: 'showtime',
    source: media('官网游乐项目目录（英文）', 'https://www.shanghaidisneyresort.com/en/attractions/'), status: 'unverified',
    note: '按场次 · 室内互动演出，候场与观看都在室内。' },
  { id: 'pirates-queue', name: '加勒比海盗室内排队区', short: '海盗室内排队', land: 'cove', x: 302, y: 184, kind: 'rest', access: 'anytime',
    source: media('官网游乐项目目录（Indoor 标签）', 'https://www.shanghaidisneyresort.com/en/attractions/'), status: 'unverified',
    note: '随项目排队进入 · 排队区在室内，冬天比室外排队暖和。走快通时室内停留会变短。' },
  // —— 付费互动摊位 ——
  { id: 'plinko', name: '派对恐龙对对乐', short: '对对乐', land: 'toys', x: 32, y: 62, kind: 'game',
    status: 'unverified', source: sources.games, prize: '奖品以现场展示为准',
    note: '官网标注“可能收取额外费用”，具体金额官网未写；参考价约 30 元/局（约 3 年前视频，待现场核）。投牌类：5 枚里要有 4 枚进有效洞。' },
  { id: 'hamm', name: '火腿金币钓钓乐', short: '钓钓乐', land: 'toys', x: 89, y: 81, kind: 'game',
    status: 'unverified', source: sources.hamm, prize: '神秘奖品，款式以现场为准',
    note: '官网摘要：需先领预约等候卡，每张卡最多买 5 张游戏券；参考价约 30 元/局（待现场核）。玩过 100+ 局的作者说攻略基本没用、出大奖看机器，每人最多 3 局。' },
  { id: 'rocket', name: '三眼仔冲冲火箭（页面现为巴斯光年主题）', short: '冲冲火箭', land: 'toys', x: 60, y: 72, kind: 'game',
    status: 'unverified', source: official('官网 · 三眼仔冲冲火箭', 'event/alien-rocket-launch'), prize: '奖品以实际情况为准',
    note: '疑似更名待现场核实：页面标题仍是“三眼仔冲冲火箭”，正文标题已显示“巴斯光年冲冲冲”，配图日期 2026-06-02。官网摘要：游戏券 30 元/张，先领预约等候卡，每卡限购 5 张。' },
  { id: 'chip', name: '奇奇蒂蒂弹弹乐', short: '弹弹乐', land: 'isle', x: 262, y: 345, kind: 'game',
    status: 'unverified', source: sources.games, prize: '奖品以现场展示为准', note: '弹珠台式；需先领预约等候卡。所在园区待 App 核实。' },
  { id: 'toss', name: '史迪奇星球投投乐', short: '投投乐', land: 'tomorrow', x: 41, y: 271, kind: 'game',
    status: 'unverified', source: official('官网 · 史迪奇星球投投乐', 'event/stitch-planet-toss'), prize: '媒体报道大奖为史迪仔大玩偶，以现场为准',
    note: '原名在营：12-19 官网页面仍以原名上线，未改名。价格媒体口径不一（35 元/次或约 30 元 4 个沙包）。所在园区与当日是否开放待 App 核实。' },
  // —— 全园 9 个经典出片机位（含 10 周年 / 冬日季限定） ——
  { id: 'castle-photo', name: '城堡正面 × 10 周年庆典标志', short: '城堡正面', land: 'gardens', x: 197, y: 279,
    kind: 'photo', source: media('腾讯新闻 · 10 周年标志亮相城堡', 'https://news.qq.com/rain/a/20260101A01QOQ00?media_id=&suid='), status: 'unverified',
    limited: '10 周年', note: '奇想花园中轴退后竖拍 0.5x，人站在中轴下方 1/4；蓝调时刻城堡亮灯最好看。庆典标志 12 月是否仍在请现场确认。' },
  { id: 'snow-photo', name: '米奇大街飞雪', short: '大街飞雪', land: 'avenue', x: 186, y: 437,
    kind: 'photo', source: sources.winter, status: 'unverified', limited: '冬日季',
    note: '飞雪前 5 分钟站到街道中段，1/250s 冻住雪片或 1/30s 拍雪丝，街灯作侧逆光。飞雪时间先在官方 App 确认。' },
  { id: 'tree-photo', name: '奇想花园米奇魔法圣诞树', short: '魔法圣诞树', land: 'gardens', x: 222, y: 346,
    kind: 'photo', source: media('MICECN · 冬日季发布', 'https://www.micecn.com/articles/show/12290'), status: 'unverified', limited: '冬日季',
    note: '全度假区最高的圣诞树。退远竖拍，人在树下偏一侧；亮灯后用夜景人像让灯串虚化成光斑。' },
  { id: 'zoo-photo', name: '疯狂动物城角色雪人', short: '动物城雪人', land: 'zoo', x: 300, y: 110,
    kind: 'photo', source: media('ETtoday · 冬日季报道', 'https://travel.ettoday.net/article/3266204.htm'), status: 'unverified', limited: '冬日季',
    note: '2026 冬日季新增角色雪人造景。蹲低与雪人齐高并排站，暖色滤镜；具体位置以现场为准。' },
  { id: 'tron-photo', name: '创极速光轮蓝调天篷', short: '光轮天篷', land: 'tomorrow', x: 26, y: 200,
    kind: 'photo', source: media('Commons 实拍', 'https://commons.wikimedia.org/wiki/File:Tron_Lightcycle_Power_Run_at_Night.jpg'), status: 'unverified',
    note: '日落后 15–25 分钟低机位仰拍，天篷占画面上 2/3，人站在下方三分线。' },
  { id: 'cove-photo', name: '宝藏湾隔湖望城堡', short: '隔湖望城堡', land: 'cove', x: 284, y: 290,
    kind: 'photo', source: media('Commons 实拍', 'https://commons.wikimedia.org/wiki/File:Enchanted_Storybook_Castle_from_Shipwreck_Shore_(29586820036).jpg'), status: 'unverified',
    note: '从宝藏湾水边隔湖拍城堡，人站栏杆前侧身，城堡放在肩膀上方。' },
  { id: 'toys-photo', name: '玩具总动员园区入口', short: '玩具入口', land: 'toys', x: 114, y: 112,
    kind: 'photo', source: media('Commons 实拍', 'https://commons.wikimedia.org/wiki/File:Shanghai_Toy_Story_Land.jpg'), status: 'unverified',
    note: '超大比例玩具场景，用 0.5x 让人显得“变小”，人站画面下方中间。' },
  { id: 'entry-photo', name: '入园处 10 周年玲娜贝儿打卡', short: '入口打卡', land: 'avenue', x: 228, y: 494,
    kind: 'photo', source: media('官网娱乐目录（英文）', 'https://www.shanghaidisneyresort.com/en/entertainment/'), status: 'unverified', limited: '10 周年',
    note: '官网列表有 Celebrate the 10th Birthday with LinaBell at the Entry Portal，场次待核。入园后先拍，早上人少。' },
  { id: 'town-photo', name: '迪士尼小镇 10 周年地标圣诞树（园外）', short: '小镇圣诞树', land: 'avenue', x: 62, y: 468,
    kind: 'photo', source: media('搜狐 · 2026 上海圣诞活动汇总', 'https://www.sohu.com/a/1109789246_391486'), status: 'unverified', limited: '冬日季 · 园外',
    note: '离园顺路拍：打卡 12.1–2027.1.3。亮灯礼与集市只在周五至周日及 12.24、12.31 举行——12.23 周三不举行，别专程等。' },
] satisfies Extra[]).map(withPhoto)
export const places: Place[] = [...rides, ...extras]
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
