import type { Land, Pass, ShowSession, Source, Trip } from './model'

export const lands: Record<Land, string> = {
  avenue: '米奇大街', gardens: '奇想花园', fantasy: '梦幻世界', cove: '宝藏湾',
  isle: '探险岛', tomorrow: '明日世界', toys: '迪士尼·皮克斯玩具总动员', zoo: '疯狂动物城',
}

const official = 'https://www.shanghaidisneyresort.com/zh-cn/experience'
function source(title: string, url: string): Source {
  return { title, url, status: 'verified', checkedOn: '2026-12-19' }
}
export const sources = {
  rides: source('官方游乐项目目录与身高要求', official + '/?group=attraction'),
  rapids: source('雷鸣山漂流维修公告', official + '/attraction/roaring-rapids/'),
  games: source('官方互动游戏目录', official + '?group=activities'),
  hamm: source('火腿金币钓钓乐', official + '/event/hamms-coin-catcher-event'),
  shows: source('官方娱乐演出目录', official + '?group=entertainment'),
  rest: source('官方三代同游攻略 · 室内观演休息', 'https://www.shanghaidisneyresort.com/gonglve/post/first-timer/3-generation'),
  winter: source('奇幻冬日季官方新闻稿', 'https://shcorporate.shanghaidisneyresort.com/wp-content/uploads/2026/11/Press-Release-Shanghai-Disney-Resort-Invites-Guests-into-a-World-of-Fairytale-Enchantment-at-Disney-Winter-Frostival.pdf'),
  ranking: source('Disney Park Nerds · 18 项游玩顺序建议', 'https://disneyparknerds.com/list-of-all-the-rides-at-shanghai-disneyland/'),
  specialist: source('The Disney Specialist · 体验分级', 'https://thedisneyspecialist.com/shanghai-disneyland-attractions-and-entertainment-guide-with-ratings/'),
  parkReview: source('MouseLists · 园区体验评述', 'https://www.mouselists.com/disney-vs-disney-ranking-every-land-at-shanghai-disneyland/'),
  trail: source('ThemeParkGuide · 探索步行道', 'https://themeparkguide.com/theme-parks/shanghai-disney-resort/attractions/vista-trail-at-camp-discovery/'),
  grid: source('ThemeParkGuide · 创界', 'https://themeparkguide.com/theme-parks/shanghai-disney-resort/attractions/tron-realm-chevrolet-digital-challenge/'),
  stitch: source('ThemeParkGuide · 太空对话', 'https://themeparkguide.com/theme-parks/shanghai-disney-resort/attractions/space-chat-with-stitch/'),
  splash: source('ThemeParkGuide · 船奇戏水滩', 'https://themeparkguide.com/theme-parks/shanghai-disney-resort/attractions/shipwreck-shore/'),
  hero: source('Sunday & Wonder · 漫威互动与展厅', 'https://sundayandwonder.com/international/shanghai-disney/guides/shanghai-disneyland-become-iron-man-or-hall-of-armor'),
  kids: source('上海本地宝 · 亲子路线推荐', 'https://sh.bendibao.com/xiuxian/2025710/299168.shtm'),
  map: source('园区位置参考 · 官方地图', 'https://static.shanghaidisneyresort.com/web-img-gallery/park-map-260227.pdf'),
}
function ticket(placeId: string, posterHeight: string, entitlement: Pass['entitlement'] = 'valid'): Pass {
  return { placeId, posterHeight, entitlement }
}
export const trip: Trip = {
  date: '2026-12-23', zone: 'Asia/Shanghai', weekday: '周三',
  seasons: ['10 周年庆典年', '奇幻冬日季'], packageName: '33VIP',
  privileges: ['门票', '免排队入园', '8 项快通'],
  passes: [
    ticket('soaring', '高于 102 cm'), ticket('rapids', '高于 107 cm', 'maintenance'),
    ticket('tron', '高于 122 cm'), ticket('mine', '高于 97 cm'),
    ticket('pirates', '不限身高'), ticket('pooh', '不限身高'),
    ticket('peter', '不限身高'), ticket('buzz', '不限身高'),
  ],
}
export const validPasses = trip.passes.filter(p => p.entitlement === 'valid')
export const passFor = (id: string) => trip.passes.find(p => p.placeId === id)
export const canRedeem = (id: string) => validPasses.some(p => p.placeId === id)

function show(id: string, name: string, venue: string, leadMinutes: number, ref = sources.shows): ShowSession {
  return { id, name, date: trip.date, at: null, venue, leadMinutes, status: 'pending', source: ref }
}
export const sessions = [
  show('parade', '米奇童话专列', '奇想花园附近的开放巡游路段', 30),
  show('winter', '迪士尼奇幻冬日巡游', '奇想花园附近的开放巡游路段', 30, sources.winter),
  show('snow', '米奇的奇妙飞雪时刻', '米奇大街', 15, sources.winter),
  show('olaf', '“奇妙有你”欢庆团：雪宝的冬日温暖', '城堡舞台观赏区域', 20, sources.winter),
  show('tree', '米奇魔法圣诞树亮灯礼', '奇想花园', 20, sources.winter),
  show('frozen', '冰雪奇缘：欢唱盛会', '梦幻世界 · 林间剧场', 20),
  show('stunt', '风暴来临：杰克船长之惊天特技大冒险', '宝藏湾 · 凡迭戈剧院', 20),
  show('winter-night', '欢庆迪士尼奇幻冬日季', '城堡与奇想花园', 30, sources.winter),
  show('night', '奇梦之光幻影秀', '奇想花园 · 城堡正面', 45),
  show('birthday', '奇妙在身边：10岁生日特别欢庆', '奇想花园 · 幻影秀周年尾声', 45),
]
