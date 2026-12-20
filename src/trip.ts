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
  shows: { ...source('官方娱乐演出目录', official + '?group=entertainment'), checkedOn: '2026-12-20' },
  characters: { ...source('官方迪士尼朋友目录', official + '?group=characters'), checkedOn: '2026-12-20' },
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
  map: { ...source('园区位置参考 · 官方地图', 'https://static.shanghaidisneyresort.com/web-img-gallery/park-map-260227.pdf'), checkedOn: '2026-12-20' },
}
function ticket(placeId: string, posterHeight: string, entitlement: Pass['entitlement'] = 'valid'): Pass {
  return { placeId, posterHeight, entitlement }
}
export const trip: Trip = {
  date: '2026-12-23', zone: 'Asia/Shanghai', weekday: '周三',
  hours: { open: '08:30', close: '21:30', source: '主人 12-20 官方 App 截图，实际以入园当日 App 为准' },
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

// 位置见 docs/MAP_LAYOUT_AUDIT.md。巡游与城堡同场节目选取不同的观赏锚点，提前量仅作建议。
function show(id: string, name: string, short: string, land: Land, x: number, y: number,
  venue: string, category: ShowSession['category'], leadMinutes = 15,
  ref = category === 'meet' ? sources.characters : sources.shows): ShowSession {
  return { kind: 'show', id, name, short, land, x, y, category, date: trip.date, at: null,
    venue, leadMinutes, status: 'pending', source: ref }
}
export const sessions = [
  show('parade', '米奇童话专列', '童话专列', 'gardens', 128, 368, '花园西侧巡游路旁，留意现场围绳', 'parade', 30),
  show('winter', '迪士尼奇幻冬日巡游', '冬日巡游', 'gardens', 249, 326, '花园东侧巡游路旁，留意现场围绳', 'parade', 30, sources.winter),
  show('snow', '米奇的奇妙飞雪时刻', '飞雪时刻', 'avenue', 194, 443, '米奇大街主街，面向城堡', 'street', 15, sources.winter),
  show('olaf', '“奇妙有你”欢庆团：雪宝的冬日温暖', '雪宝欢庆团', 'gardens', 200, 256, '城堡舞台前观赏区', 'theatre', 20, sources.winter),
  show('tree', '米奇魔法圣诞树亮灯礼', '圣诞树亮灯', 'gardens', 201, 356, '花园圣诞树附近', 'street', 20, sources.winter),
  show('frozen', '冰雪奇缘：欢唱盛会', '冰雪奇缘', 'fantasy', 155, 64, '林间剧场，靠玩具总动员一侧', 'theatre', 20),
  show('stunt', '风暴来临：杰克船长之惊天特技大冒险', '风暴来临', 'cove', 369, 297, '凡迭戈剧院，宝藏湾东岸', 'theatre', 20),
  show('winter-night', '欢庆迪士尼奇幻冬日季', '冬日夜秀', 'gardens', 218, 292, '面向城堡的花园观赏区，留意当日烟花安排', 'night', 30, sources.winter),
  show('night', '奇梦之光幻影秀', '幻影秀', 'gardens', 190, 308, '城堡正面观赏区，烟花视当日安排', 'night', 45),
  show('birthday', '奇妙在身边：10岁生日特别欢庆', '周年尾声', 'gardens', 171, 279, '城堡前观赏区，与幻影秀一并核对', 'night', 45),
  show('mickey-book', '米奇妙游童话书', '米奇童话书', 'avenue', 139, 412, '华特迪士尼大剧院 · 米奇大街左侧乐园入口，先核对预约等候卡', 'theatre', 30),
  show('linabell', '萌友小站见面会 - 与玲娜贝儿见面', '玲娜贝儿', 'isle', 270, 367, '萌友小站，探险岛靠奇想花园一侧，留意排队截止提示', 'meet', 30),
  show('heart', '“奇妙之心”城堡秀', '奇妙之心', 'gardens', 179, 258, '城堡舞台前', 'theatre', 20),
  show('friendship', '“友谊号”：达菲和朋友们的特别巡游', '友谊号', 'tomorrow', 108, 232, '明日世界一侧巡游路旁', 'parade', 25),
  show('pirate-life', '海盗大人生', '海盗大人生', 'cove', 362, 280, '东岸海盗街区', 'street'),
  show('hundred', '百亩森林里的欢庆会', '百亩森林欢庆', 'fantasy', 204, 76, '百亩森林一带', 'street'),
  show('clock', '玲娜贝儿的钟楼欢庆“十”光', '钟楼欢庆', 'avenue', 195, 481, '乐园入口钟楼前', 'street'),
  show('swing', '圣诞摇摆舞', '圣诞摇摆舞', 'avenue', 185, 431, '主街广场附近', 'street'),
  show('club', 'E空间聚乐部', 'E空间', 'tomorrow', 79, 211, '创极速光轮东侧舞台区', 'street'),
  show('bin', '迪士尼小推：神奇回收箱', '神奇回收箱', 'tomorrow', 71, 255, '明日世界广场，流动互动', 'street'),
  show('zoo-life', '迪士尼疯狂动物城生活秀', '动物城生活秀', 'zoo', 301, 97, '动物城街区', 'street'),
  show('festival', '梦幻节', '梦幻节', 'fantasy', 205, 103, '梦幻世界北侧街区', 'street'),
  show('tales', '梦幻故事会', '故事会', 'fantasy', 198, 84, '城堡后方北侧街区', 'theatre'),
  show('holiday', '点亮奇妙节日', '点亮节日', 'gardens', 220, 253, '奇幻童话城堡正面', 'night'),
  show('roaming', '海盗氛围', '海盗氛围', 'cove', 360, 248, '东岸海盗街区，流动演出', 'street'),
  show('carols', '上海迪士尼度假区圣诞欢唱团', '圣诞欢唱团', 'avenue', 191, 460, '米奇大街主街', 'street'),
  show('band', '上海迪士尼乐团', '迪士尼乐团', 'avenue', 189, 447, '米奇大街主街', 'street'),
  show('stitch-live', '太空对话史迪奇 – 与史迪奇互动', '史迪奇互动', 'tomorrow', 77, 309, '太空对话史迪奇场内', 'theatre'),
  show('swabbie', '水手打斗', '水手打斗', 'cove', 362, 269, '东岸海盗街区', 'street'),
  show('taichi', '唐式太极', '唐式太极', 'gardens', 157, 359, '奇想花园西南侧', 'street'),
  show('jam', '分类回收杂物打', '杂物打', 'tomorrow', 104, 270, '喷气背包附近广场', 'street'),
  show('soldiers', '绿色奇兵:欢乐玩具桶', '绿色奇兵', 'toys', 59, 148, '抱抱龙附近广场', 'street'),
  show('troupe', '吟游剧团', '吟游剧团', 'fantasy', 209, 112, '梦幻世界北侧街区', 'street'),
  show('voodoo', '巫毒巷打斗', '巫毒巷', 'cove', 337, 229, '巫毒巷', 'street'),
  show('mickey', '奇想花园见面会 - 与米奇见面', '见米奇', 'gardens', 128, 284, '小飞象西侧的见面点', 'meet'),
  show('royalty', '奇幻童话城堡见面会 - 与迪士尼王室见面', '王室见面', 'fantasy', 178, 210, '城堡迎宾阁', 'meet'),
  show('patrol', '复仇者联盟巡逻', '复仇者巡逻', 'tomorrow', 77, 215, '明日世界舞台一带，流动互动', 'meet'),
  show('kevin', '偶遇凯文', '偶遇凯文', 'isle', 327, 358, '探索营附近，流动互动', 'meet'),
  show('avengers', '漫威英雄总部见面会 - 与复仇者联盟见面', '复仇者联盟', 'gardens', 115, 253, '漫威英雄总部内', 'meet'),
  show('chip-meet', '奇奇蒂蒂淘淘铺 – 与奇奇蒂蒂见面', '奇奇蒂蒂', 'isle', 302, 398, '奇奇蒂蒂淘淘铺', 'meet'),
  show('donald', '梦幻世界见面会 - 与唐老鸭和朋友们见面', '唐老鸭', 'fantasy', 132, 177, '晶彩奇航西侧街区', 'meet'),
  show('duffy', '米奇大街见面会 - 与达菲和朋友们见面', '达菲和朋友', 'avenue', 241, 386, '米奇大街东北侧', 'meet'),
  show('goofy', '米奇大街见面会 - 与高飞和朋友们见面', '高飞', 'avenue', 177, 429, '主街西侧', 'meet'),
  show('jack', '史派罗秘密基地见面会 - 与杰克船长见面', '杰克船长', 'cove', 343, 253, '史派罗秘密基地', 'meet'),
  show('judy', '动物城警局招募中心 - 与朱迪和尼克见面', '警局招募', 'zoo', 299, 48, '动物城警局招募中心', 'meet'),
  show('minnie', '梦幻世界见面会 - 与米妮和朋友们见面', '见米妮', 'fantasy', 141, 123, '小飞侠北侧的梦幻世界街区', 'meet'),
  show('pixar-meet', '明日世界见面会 - 和皮克斯朋友们见面', '皮克斯朋友', 'tomorrow', 46, 261, '皮克斯奇旅附近', 'meet'),
  show('santa-goofy', '米奇大街见面会 - 圣诞高飞见面', '圣诞高飞', 'avenue', 168, 424, '主街西侧', 'meet'),
  show('spider', '漫威英雄总部见面会 - 与蜘蛛侠见面', '蜘蛛侠', 'gardens', 121, 251, '漫威英雄总部内', 'meet'),
  show('portal', '太空传送门见面会 - 与《星际宝贝》中的朋友见面', '太空传送门', 'tomorrow', 79, 295, '太空传送门', 'meet'),
  show('up', '欢笑聚友会见面会 - 与《飞屋环游记》中的朋友见面', '欢笑聚友会', 'isle', 354, 370, '欢笑聚友会', 'meet'),
  show('pooh-meet', '百亩森林见面会', '百亩森林', 'fantasy', 252, 78, '百亩森林', 'meet'),
  show('toy-meet', '友情驿站见面会 - 与您喜爱的玩具朋友见面', '友情驿站', 'toys', 81, 80, '友情驿站', 'meet'),
  show('annual', '年卡专享 - 在欢笑聚友会与迪士尼朋友见面', '年卡见面会', 'isle', 353, 376, '欢笑聚友会，仅限符合条件的年卡游客', 'meet'),
]
export const showById = new Map(sessions.map(s => [s.id, s]))
