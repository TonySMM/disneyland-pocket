import type { Land, Plan, RouteStop, UserState } from './model'
import { byId } from './places'
import { canRedeem, sessions, showById } from './trip'

export const officialId = 'official-19'
// id 沿用 official-19：旧存档里的同名方案原样保留，不覆盖用户改过的路线；全新用户默认 20 站（含派对恐龙对对乐）
export const officialName = '官方行程 · 含对对乐 (20 项)'
export function officialPlan(name = officialName): Plan {
  const ids = ['zoo','pooh','honey','mine','frozen','woody','rex','slinky','hamm','plinko','tron','buzz',
    'mickey-book','linabell','ropes','soaring','stunt','pirates','grotto','carousel']
  return { id: officialId, name, stops: ids.map(id => ({ kind: showById.has(id) ? 'show' : 'place', id })) }
}
export const activePlan = (state: UserState) => state.plans.find(p=>p.id===state.activeId)!
/** 旧存档的路线还没有对对乐：在当前方案的「火腿金币钓钓乐」后面顺路插入（没有钓钓乐就排到末尾），其余站点与数据不动 */
export function needsPlinko(state: UserState) {
  const { id, stops } = activePlan(state)
  return !stops.some(s=>s.kind==='place' && s.id==='plinko') && (id===officialId || stops.some(s=>s.kind==='place' && s.id==='hamm'))
}
export function addPlinko(state: UserState): UserState {
  if (!needsPlinko(state)) return state
  const { stops } = activePlan(state)
  const at = stops.findIndex(s=>s.kind==='place' && s.id==='hamm')
  const stop: RouteStop = { kind:'place', id:'plinko' }
  return withStops(state, at<0 ? [...stops, stop] : [...stops.slice(0,at+1), stop, ...stops.slice(at+1)])
}
export function withStops(state: UserState, stops: RouteStop[]): UserState {
  return { ...state, plans: state.plans.map(p=>p.id===state.activeId?{ ...p, stops }:p) }
}
export function toggle(state: UserState, stop: RouteStop) {
  const { stops } = activePlan(state)
  if (!allowed(stop)) return state
  const rest = stops.filter(s=>s.kind!==stop.kind || s.id!==stop.id)
  return withStops(state, rest.length===stops.length ? [...stops,stop] : rest)
}
export function allowed(stop: RouteStop) {
  if (stop?.kind==='show') return sessions.some(s=>s.id===stop.id)
  const place = stop?.kind==='place' && byId.get(stop.id)
  return !!place && !['maintenance','seasonal_closed'].includes(place.status)
}
export function savePlan(state: UserState, title: string, create: boolean): UserState {
  const name = title.trim()
  if (!name || name.length>24) throw Error('方案名称请填 1–24 个字')
  if (state.plans.some(p=>p.name===name && (create || p.id!==state.activeId))) throw Error('已有同名方案，请换个名字')
  if (!create) return { ...state, plans: state.plans.map(p=>p.id===state.activeId ? {...p,name} : p) }
  const id = 'plan-' + crypto.randomUUID()
  return { ...state, activeId:id, plans:[...state.plans,{id,name,stops:[]}] }
}
export function removePlan(state: UserState) {
  const plans = state.plans.filter(p=>p.id!==state.activeId)
  if (!plans.length) return state
  return { ...state, plans, activeId:plans[0].id,
    ...(state.activeId === officialId ? { officialRemoved: true as const } : {}) }
}

// 从入口出发，按示意图的外环方位排列。中央花园作为回程点，演出保留原有顺序和位置。
const ring: Land[] = ['avenue','tomorrow','toys','fantasy','zoo','cove','isle']
function zone(stop: RouteStop): Land {
  return stop.kind==='show' ? showById.get(stop.id)!.land : byId.get(stop.id)!.land
}
export function reorder(stops: RouteStop[], clockwise: boolean) {
  const order = clockwise ? ring : [ring[0], ...ring.slice(1).reverse()]
  const rank = (s: RouteStop) => zone(s)==='gardens' ? ring.length : order.indexOf(zone(s))
  const result: RouteStop[] = []
  let group: RouteStop[] = []
  function flush() {
    result.push(...group.sort((a,b)=>rank(a)-rank(b)))
    group=[]
  }
  for (const stop of stops) {
    if (stop.kind==='show') { flush(); result.push(stop) }
    else group.push(stop)
  }
  flush()
  return result
}

export function walking(stops: Plan['stops']) {
  let min=0, max=0, crossings=0
  for (let i=1; i<stops.length; i++) {
    const a=zone(stops[i-1]), b=zone(stops[i])
    const d=Math.abs(ring.indexOf(a)-ring.indexOf(b))
    const gap = a===b ? 0 : a==='gardens' || b==='gardens' ? 1 : Math.min(d, ring.length-d)
    if (gap) crossings++
    min += [2,5,10,15][gap]
    max += [5,10,20,30][gap]
  }
  return { min,max,crossings }
}
export function stats(state: UserState) {
  const { stops } = activePlan(state)
  const passes = stops.filter(s=>s.kind==='place' && canRedeem(s.id) && !state.redemptions.some(r=>r.placeId===s.id)).length
  return { ...walking(stops), count:stops.length, passes }
}

export const validTime = (v: unknown): v is string => typeof v==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
export const minutes = (at: string) => Number(at.slice(0,2))*60+Number(at.slice(3))
export function departure(at: string, lead: number) {
  const value=minutes(at)-lead, t=(value+1440)%1440
  return (value<0?'前一天 ':'') + String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
}
export function warnings(state: UserState) {
  const { stops } = activePlan(state)
  const events = sessions.flatMap(s=>{
    const choice=state.shows[s.id]
    const index=stops.findIndex(t=>t.kind==='show' && t.id===s.id)
    if (!validTime(choice.at) || (!choice.watch && index<0)) return []
    const start=minutes(choice.at)
    return [{name:s.name,index,start,leave:start-choice.lead,id:s.id}]
  }).sort((a,b)=>a.start-b.start)
  const messages:string[]=[]
  // 逐对检查，较晚场次有更长的提前量时也能覆盖非相邻冲突。
  for (const [i,a] of events.entries()) for (const b of events.slice(i+1)) {
    const pair='「'+a.name+'」与「'+b.name+'」'
    const both=a.index>=0 && b.index>=0
    if (both && a.index>b.index && a.start<b.start) {
      messages.push(pair+'的路线顺序与开场时间相反，请调整顺序。')
    } else if (a.start>=b.leave) {
      messages.push(pair+'的出发至开场时段重叠，请核对场次。')
    } else {
      const path:RouteStop[] = both ? stops.slice(a.index,b.index+1) :
        [{kind:'show',id:a.id},{kind:'show',id:b.id}]
      const allowance = walking(path).max + 15
      if (b.leave-a.start<=allowance)
        messages.push(pair+'赶场较紧，前一场开场到下次出发仅 '+(b.leave-a.start)+' 分钟。')
    }
  }
  return messages
}
