import type { Score, UserState, RouteStop } from './model'
import { retiredIds, rides } from './places'
import { allowed, validTime, officialId, officialName, officialPlan } from './planning'
import { canRedeem, sessions, trip } from './trip'
import { checkIds } from './checklist'

export const key = 'disneyland:' + trip.date
export const blank = (): UserState => ({
  schemaVersion: 2, scores: {}, redemptions: [], notes: [], draft: '', checked:[],
  activeId: officialId, plans: [officialPlan(), {id:'default', name:'我的路线', stops:[]}],
  shows: Object.fromEntries(sessions.map(s=>[s.id, {at:s.at ?? '',watch:false,lead:s.leadMinutes}])),
})
export const isScore = (n: unknown): n is Score => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5
const dateOk = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v))
// 只补缺失条目。旧备份与本机存档走同一迁移，导入校验仍会拒绝损坏的原记录。
function upgradeV2(saved: UserState) {
  if (saved.shows && typeof saved.shows === 'object') {
    for (const s of sessions) if (!Object.hasOwn(saved.shows, s.id))
      saved.shows[s.id] = { at: '', watch: false, lead: s.leadMinutes }
  }
  if (!Array.isArray(saved.plans) || !saved.plans.length || saved.officialRemoved === true
      || saved.plans.some(p => p?.id === officialId)) return
  const names = new Set(saved.plans.map(p => p?.name?.trim()))
  let name = officialName
  for (let n = 2; names.has(name); n++) name = officialName + ' · ' + n
  saved.plans.push(officialPlan(name))
}

export function parseState(raw: string | null) {
  const state = blank()
  if (!raw) return state
  const saved = JSON.parse(raw)
  if (saved?.schemaVersion !== 1 && saved?.schemaVersion !== 2) throw new Error('无法识别存档版本')
  for (const { id } of rides) {
    const score = saved.scores?.[id]
    if (isScore(score)) state.scores[id] = score
  }
  if (Array.isArray(saved.redemptions)) for (const r of saved.redemptions) {
    if (canRedeem(r?.placeId) && dateOk(r.redeemedAt) && !state.redemptions.some(v => v.placeId === r.placeId)) {
      state.redemptions.push({ placeId: r.placeId, redeemedAt: r.redeemedAt })
    }
  }
  if (Array.isArray(saved.notes)) for (const n of saved.notes) {
    if (n?.placeId === 'rapids' && dateOk(n.at) && typeof n.text === 'string' && n.text.trim())
      state.notes.push({ placeId: n.placeId, text: n.text, at: n.at })
  }
  if (typeof saved.draft === 'string') state.draft = saved.draft
  function readStops(input: unknown) {
    const stops: RouteStop[] = []
    if (Array.isArray(input)) for (const s of input) {
      if (allowed(s) && !stops.some(t=>t.kind===s.kind && t.id===s.id))
        stops.push({kind:s.kind,id:s.id})
    }
    return stops
  }
  if (saved.schemaVersion===1) {
    saved.plans = [{ id: 'default', name: '我的路线', stops: Array.isArray(saved.route) ? saved.route : [] }]
    saved.activeId = 'default'
    saved.shows ??= {}
  }
  upgradeV2(saved)
  if (saved.officialRemoved === true) state.officialRemoved = true
  if (!Array.isArray(saved.plans) || !saved.plans.length) throw Error('缺少路线方案')
  state.plans=[]
  const ids=new Set<string>(), names=new Set<string>()
  for (const plan of saved.plans) {
    if (typeof plan?.id!=='string' || !/^[a-z0-9-]{1,64}$/.test(plan.id) || ids.has(plan.id)
      || typeof plan.name!=='string' || !plan.name.trim() || plan.name.length>24
      || names.has(plan.name.trim()) || !Array.isArray(plan.stops)) throw Error('路线方案有误')
    state.plans.push({id:plan.id,name:plan.name.trim(),stops:readStops(plan.stops)})
    ids.add(plan.id)
    names.add(plan.name.trim())
  }
  if (!ids.has(saved.activeId)) throw Error('当前路线不存在')
  state.activeId=saved.activeId
  if (Array.isArray(saved.checked)) {
    state.checked=[...new Set<string>(saved.checked.filter((id:unknown)=>typeof id==='string' && checkIds.has(id)))]
  }
  for (const {id} of sessions) {
    const item=saved.shows?.[id]
    if (!item || (item.at!=='' && !validTime(item.at)) || typeof item.watch!=='boolean'
      || !Number.isInteger(item.lead) || item.lead<1 || item.lead>180) throw Error('活动时间或提前量有误')
    state.shows[id]={at:item.at,watch:item.watch,lead:item.lead}
  }
  return state
}

export function backup(state: UserState) {
  return JSON.stringify({ app:'disneyland-pocket', date:trip.date, state },null,2)
}

// 本机旧存档可容错迁移。导入文件涉及替换整份记录，任何数据损失均拒绝导入。
function same(a: unknown,b: unknown): boolean {
  if (a===b) return true
  if (!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b)) return false
  return Object.keys(a).length===Object.keys(b).length && Object.entries(a).every(([k,v])=>
    Object.hasOwn(b,k) && same(v,(b as Record<string,unknown>)[k]))
}
export function restore(raw: string): UserState {
  const data=JSON.parse(raw)
  if (data?.app!=='disneyland-pocket' || data.date!==trip.date || data.state?.schemaVersion!==2)
    throw Error('备份版本或行程日期不匹配')
  // 兼容阶段 3 的 v2 备份，旧文件没有随身清单字段。
  if (!Object.hasOwn(data.state,'checked')) data.state.checked=[]
  // 已下线的旧预填机位属于计划内迁移：先从路线里剔除，再做“零数据损失”比对，避免整份旧备份被拒
  if (Array.isArray(data.state.plans)) for (const plan of data.state.plans)
    if (Array.isArray(plan?.stops)) plan.stops=plan.stops.filter((s:RouteStop)=>!(s?.kind==='place' && retiredIds.has(s.id)))
  upgradeV2(data.state)
  const next=parseState(JSON.stringify(data.state))
  if (!same(data.state,next)) throw Error('备份中含无效记录')
  return next
}

export function redeem(state: UserState, id: string): UserState {
  if (!canRedeem(id)) return state
  const used = state.redemptions.some(r => r.placeId === id)
  return { ...state, redemptions: used ? state.redemptions.filter(r => r.placeId !== id)
    : [...state.redemptions, { placeId: id, redeemedAt: new Date().toISOString() }] }
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleString('zh-CN', { timeZone: trip.zone, month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false })
}
