export type Score = 1 | 2 | 3 | 4 | 5
export type Status = 'open' | 'maintenance' | 'seasonal_closed' | 'unverified'
export type Verification = 'verified' | 'pending' | 'broken'
export interface Source {
  title: string
  url: string
  checkedOn: string
  status: Verification
}
export interface Trip {
  date: string
  zone: 'Asia/Shanghai'
  weekday: string
  hours: { open: string; close: string; source: string }
  seasons: string[]
  packageName: string
  privileges: string[]
  passes: Pass[]
}
export interface Pass {
  placeId: string
  posterHeight: string
  entitlement: 'valid' | 'maintenance' | 'replaced' | 'refunded'
  replacementPlaceId?: string
}
export interface Redemption { placeId: string; redeemedAt: string }
export interface Asset {
  id: string
  role: 'subject' | 'sample'
  localPath: string | null
  sourceUrl: string | null
  status: Verification
  credit?: string
  sourcePage?: string
  license?: string
  licenseUrl?: string
  composition?: string
  /** 官方宣传图（摆拍），区别于游客实拍 */
  promo?: boolean
}
/** 现场要点：1 个短标签 + 1 句话。**加粗** 段落在界面上高亮，一眼扫完 */
export interface Pointer {
  tag: '选道' | '座位' | '近道' | '储物' | '单人' | '避坑' | '出片'
  text: string
  /** shot = 主人 8 张小红书截图归纳；kept = 旧攻略里已核实、非排队选座类的实用提醒（官网 / 公开游记） */
  from: 'shot' | 'kept'
}
export type Land = 'avenue' | 'gardens' | 'fantasy' | 'cove' | 'isle' | 'tomorrow' | 'toys' | 'zoo'
export interface Point { x: number; y: number }
interface BasePlace extends Point {
  id: string
  name: string
  short: string
  land: Land
  status: Status
  source?: Source
  note?: string
}
export interface Ride extends BasePlace {
  kind: 'ride'
  height: number | 'all'
  defaultScore: Score
  scoreSource: Source
  scoreBasis: string
  /** 项目本体 · 现场实景图集（subject + sample1–3 四个本地文件槽，全部在折叠卡片栈中展示） */
  assets: Asset[]
  /** 拍法样例 1–3：预留给主人整理的“别人拍好的美图”，目前全部 pending、无文件 */
  poseSamples: Asset[]
  setting?: string
}
export interface Extra extends BasePlace {
  kind: 'rest' | 'game' | 'photo'
  prize?: string
  /** 休息区：随时可进 vs 按演出场次 */
  access?: 'anytime' | 'showtime'
  /** 季节或周年限定提醒 */
  limited?: string
  assets?: Asset[]
}
export type Place = Ride | Extra
/** 看烟花位置（主人截图图 1）：独立「烟花位」图层，不属于全园机位，也不进入路线存档 */
export interface FireworkSpot extends Point {
  kind: 'firework'
  id: string
  n: 1 | 2 | 3 | 4
  name: string
  short: string
  land: Land
  status: Verification
  tip: string
  ref: string
  lat: number
  lng: number
}
export type MapPoint = Place | ShowSession | FireworkSpot
export interface ShowSession extends Point {
  kind: 'show'
  category: 'theatre' | 'parade' | 'night' | 'meet' | 'street'
  short: string
  land: Land
  id: string
  name: string
  date: string
  at: string | null
  venue: string
  leadMinutes: number
  status: Verification
  source: Source
}
export type RouteStop = { kind: 'place'; id: string } | { kind: 'show'; id: string }
export interface Plan { id: string; name: string; stops: RouteStop[] }
export interface ShowChoice { at: string; watch: boolean; lead: number }
export interface UserState {
  schemaVersion: 2
  scores: Record<string, Score>
  redemptions: Redemption[]
  notes: { placeId: string; at: string; text: string }[]
  draft: string
  plans: Plan[]
  activeId: string
  officialRemoved?: true
  shows: Record<string, ShowChoice>
  checked: string[]
}
