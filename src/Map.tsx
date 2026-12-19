import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Camera, Check, Coffee, Crosshair, FerrisWheel, Gift, Minus, Plus, Wrench,
  Rocket, Ship, Castle, CarFront, Orbit, Mountain, Waves, Plane, Rabbit, Crosshair as Target,
  Wind, Star, Flag, Sailboat, Cookie, BookOpen, Puzzle, Dog, Tent, Zap, Clapperboard, Satellite, Gamepad2,
  Anchor, Droplets, Shield, Bot, Footprints } from 'lucide-react'
import { activePlan } from './planning'
import { Artwork, smooth, type P } from './Artwork'
import { byId, overview } from './places'
import { canRedeem, lands, passFor } from './trip'
import { landInk, landTone, scoreRamp, sparklePath } from './theme'
import type { Land, Place, Point, Score, UserState } from './model'

const icons: Record<string, typeof Star> = { zoo: CarFront, soaring: Plane, tron: Rocket, pirates: Ship, mine: Mountain,
  peter: Wind, pooh: Rabbit, buzz: Target, rapids: Waves, rex: Orbit, dumbo: FerrisWheel,
  carousel: Star, castle: Castle, trail: Footprints, rest: Coffee, photo: Camera, game: Gift,
  grotto: Sailboat, honey: Cookie, story: BookOpen, maze: Puzzle, woody: Star, slinky: Dog, ropes: Mountain, camp: Tent,
  jets: Zap, pixar: Clapperboard, stitch: Satellite, grid: Gamepad2, canoes: Sailboat, ship: Anchor, splash: Droplets,
  marvel: Shield, iron: Bot }
type View = Point & { scale: number }
const initial = { x: 0, y: 0, scale: 1 }
const limit = (v: number, bound: number) => Math.min(bound, Math.max(-bound, v))
const center = ([a,b]: Point[]) => b ? { x: (a.x+b.x)/2, y: (a.y+b.y)/2 } : a
const span = ([a,b]: Point[]) => b ? Math.hypot(a.x-b.x, a.y-b.y) || 1 : 1
export const effective = (p: Place, state: UserState) => p.kind === 'ride' ? state.scores[p.id] ?? p.defaultScore : 0
export const used = (p: Place, state: UserState) => state.redemptions.some(r => r.placeId === p.id)

// 园区标牌：每区 3 个候选锚点（世界坐标），按避让结果择优。丝带用于六区，云朵用于动物城与玩具总动员。
const signs: { land: Land; text: string; cloud?: boolean; at: P[] }[] = [
  { land: 'fantasy', text: '梦幻世界', at: [[178, 22], [232, 26], [150, 128]] },
  { land: 'zoo', text: '疯狂动物城', cloud: true, at: [[346, 144], [352, 162], [362, 104], [300, 104]] },
  { land: 'toys', text: '玩具总动员', cloud: true, at: [[66, 24], [40, 92], [62, 164]] },
  { land: 'tomorrow', text: '明日世界', at: [[58, 358], [44, 184], [30, 300]] },
  { land: 'cove', text: '宝藏湾', at: [[366, 172], [368, 318], [302, 322]] },
  { land: 'gardens', text: '奇想花园', at: [[216, 370], [258, 262], [150, 374]] },
  { land: 'isle', text: '探险岛', at: [[342, 482], [300, 494], [258, 470], [366, 340]] },
  { land: 'avenue', text: '米奇大街', at: [[150, 430], [128, 468], [236, 478], [190, 386]] },
]
type Rect = { x: number; y: number; w: number; h: number; owner?: string; core?: boolean }
const hit = (a: Rect, b: Rect) => Math.abs(a.x-b.x)*2 < a.w+b.w && Math.abs(a.y-b.y)*2 < a.h+b.h
const textWidth = (s: string, px: number) => [...s].reduce((w,c)=>w+(/[\u0000-ÿ]/.test(c)?px*.6:px),0)

interface Props {
  visible: Place[]
  state: UserState
  open: (p: Place) => void
  passes: boolean
  reveal: boolean
  linking: boolean
}
export function ParkMap({ visible, state, open, passes, reveal, linking }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 393, h: 540 })
  const [view, setView] = useState<View>(initial)
  const pointers = useRef(new Map<number, Point>())
  const moved = useRef(false)
  const last = useRef<Point & { t: number } | null>(null)
  const unit = Math.min(size.w / 400, size.h / 540)
  const scale = unit * view.scale
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([e]) => {
      setSize({ w: e.contentRect.width, h: e.contentRect.height })
      setView(initial)
    })
    observer.observe(area.current!)
    return () => observer.disconnect()
  }, [])
  function adjust(factor: number, from: Point = initial, to = from) {
    setView(old => {
      const z = Math.max(1, Math.min(5, old.scale * factor))
      const bound = (length: number, viewport: number) => Math.max(0, (length * unit * z - viewport) / 2 + (z > 1 ? 36 : 0))
      return { scale: z, x: limit((old.x - from.x) * z / old.scale + to.x, bound(400, size.w)),
        y: limit((old.y - from.y) * z / old.scale + to.y, bound(540, size.h)) }
    })
  }
  function point(e: PointerEvent) {
    const r = area.current!.getBoundingClientRect()
    return { x: e.clientX - r.left - r.width/2, y: e.clientY - r.top - r.height/2 }
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    if (!pointers.current.size) moved.current = false
    else moved.current = true
    pointers.current.set(e.pointerId, point(e))
    const target = (e.target as Element).closest('button') ?? e.currentTarget
    if (e.isTrusted) target.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    const pts = pointers.current
    if (!pts.has(e.pointerId)) return
    const before = [...pts.values()]
    const p = point(e), prev = pts.get(e.pointerId)!
    if (!moved.current && Math.hypot(p.x-prev.x, p.y-prev.y) < 5) return
    moved.current = true
    pts.set(e.pointerId, p)
    const after = [...pts.values()]
    adjust(span(after)/span(before), center(before), center(after))
  }
  function up(e: PointerEvent) {
    if (!pointers.current.delete(e.pointerId)) return
    if (moved.current || (e.target as Element).closest('button') || e.type === 'pointercancel') {
      last.current = null
      return
    }
    const p = point(e), t = performance.now(), prev = last.current
    if (prev && t-prev.t < 350 && Math.hypot(p.x-prev.x, p.y-prev.y)<24) {
      adjust(view.scale > 3.5 ? .5 : 2, p)
      last.current = null
    } else last.current = { ...p, t }
  }
  const route = activePlan(state).stops.flatMap((stop, i) => {
    const p = stop.kind === 'place' && byId.get(stop.id)
    return p ? [{ ...p, index: i+1 }] : []
  })
  const selected = route.filter(p=>!visible.some(v=>v.id===p.id))
  const pins = [...visible,...selected].filter(p => p.kind !== 'ride' || overview.has(p.id) || view.scale >= 1.65 ||
    route.some(r => r.id === p.id) || reveal || state.scores[p.id] !== undefined)
  const lod = view.scale < 1.65 ? 0 : view.scale < 2.4 ? 1 : 2

  // —— 避让布局（屏幕像素）：先登记图钉与角标，再放园区标牌，最后按优先级放项目名 ——
  const info = pins.map(p => {
    const main = overview.has(p.id)
    const compact = !main && p.kind === 'ride' && lod < 2
    const r = p.kind !== 'ride' ? 13 : compact ? 11 : 17
    const score = effective(p, state)
    const stop = route.find(s => s.id === p.id)
    const rank = p.id === 'zoo' ? 0 : passFor(p.id) ? 1 : stop ? 2 : p.kind === 'ride' ? 8 - score : 9
    return { p, main, compact, r, score, stop, rank, cx: p.x*scale, cy: p.y*scale }
  })
  const blocks: Rect[] = info.flatMap(({ cx, cy, r, p, stop }) => {
    const o = p.id
    const out: Rect[] = [{ x: cx, y: cy+3, w: r*2+4, h: r*2+10, owner: o, core: true }]
    if (p.id === 'zoo') out.push({ x: cx-r-1, y: cy-r+1, w: 26, h: 26, owner: o })
    if (passes && canRedeem(p.id)) out.push({ x: cx+r-2, y: cy-r+2, w: 22, h: 16, owner: o })
    if (stop) out.push({ x: cx-r+2, y: cy+r-2, w: 24, h: 24, owner: o })
    if (p.status === 'maintenance') out.push({ x: cx-r-14, y: cy+r-1, w: 46, h: 18, owner: o })
    if (p.kind === 'ride' && effective(p, state) === 5) out.push({ x: cx, y: cy-r-8, w: 14, h: 14, owner: o })
    return out
  })
  // 地图控件（缩放组、说明胶囊）在屏幕上的保留区，换算回世界坐标系参与避让
  const ox = size.w/2 + view.x - 200*scale, oy = size.h/2 + view.y - 270*scale
  for (const c of [{ x: size.w-10-66, y: size.h-12-20, w: 136, h: 44 }, { x: 10+68, y: size.h-12-11, w: 140, h: 26 }])
    blocks.push({ ...c, x: c.x-ox, y: c.y-oy })
  // 入口标签固定在下方正中，也登记为禁区
  const placed: Rect[] = [{ x: 190*scale, y: 530*scale, w: 74, h: 24 }]
  const signPos = signs.map(s => {
    const w = textWidth(s.text, 12) + (s.cloud ? 26 : 34), h = s.cloud ? 24 : 22
    let best = s.at[0], score = Infinity
    for (const [x, y] of s.at) {
      const rect = { x: x*scale, y: y*scale, w: w+6, h: h+6 }
      const cost = blocks.filter(b => hit(b, rect)).length*10 + placed.filter(b => hit(b, rect)).length*100
        + (x*scale < w/2 || x*scale > 400*scale - w/2 ? 50 : 0)
      if (cost < score) { score = cost; best = [x, y] }
      if (!cost) break
    }
    placed.push({ x: best[0]*scale, y: best[1]*scale, w: w+6, h: h+6 })
    return { ...s, x: best[0], y: best[1] }
  })
  const labels = new Map<string, { dx: number; dy: number }>()
  for (const item of [...info].sort((a, b) => a.rank - b.rank)) {
    if (item.compact) continue
    const w = textWidth(item.p.short, 11) + 12, h = 18, g = item.r + 3
    const tries: [number, number][] = [[0, g+h/2], [g+w/2, 0], [-g-w/2, 0], [0, -g-h/2],
      [g*.8+w/2, g*.8], [-g*.8-w/2, g*.8], [g*.8+w/2, -g*.8], [-g*.8-w/2, -g*.8]]
    const own = (b: Rect) => b.owner === item.p.id && b.core
    for (const [dx, dy] of tries) {
      const rect = { x: item.cx+dx, y: item.cy+dy, w: w+2, h: h+2 }
      if (rect.x - w/2 < 2 || rect.x + w/2 > 400*scale - 2) continue
      if (blocks.some(b => !own(b) && hit(b, rect)) || placed.some(b => hit(b, rect))) continue
      placed.push(rect)
      labels.set(item.p.id, { dx, dy })
      break
    }
  }

  const routePath = route.length > 1 ? smooth(route.map(p => [p.x, p.y] as P), false) : ''
  return <div className="mapBox" ref={area} data-lod={lod}>
    <div className="gestures" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onClickCapture={e => { if (moved.current && e.detail) { e.stopPropagation(); e.preventDefault() } }}>
      <div className="world" style={{ width: 400*scale, height: 540*scale,
        transform: `translate3d(${view.x-200*scale}px,${view.y-270*scale}px,0)` }}>
        <Artwork/>
        {routePath && <svg className="art routeLine" viewBox="0 0 400 540" aria-hidden="true">
          <path d={routePath} fill="none" stroke="#FFFBF3" strokeOpacity=".9" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d={routePath} fill="none" stroke="#8C6A24" strokeOpacity=".35" strokeWidth={4.6} strokeLinecap="round" strokeDasharray="0.1 8" vectorEffect="non-scaling-stroke"/>
          <path d={routePath} fill="none" stroke="#C9A55A" strokeWidth={3.4} strokeLinecap="round" strokeDasharray="0.1 8" vectorEffect="non-scaling-stroke"/>
          {route.slice(1).map((p,i)=>{
            const a=route[i], angle=Math.atan2(p.y-a.y,p.x-a.x)*180/Math.PI
            return <path key={p.id} d="M-4 -5L5 0L-4 5L-1.6 0Z" fill="#B8453A" stroke="#FFFBF3" strokeWidth={1.2} strokeLinejoin="round"
              transform={`translate(${(p.x+a.x)/2} ${(p.y+a.y)/2}) rotate(${angle}) scale(${1/scale})`}/>
          })}
        </svg>}
        {signPos.map(s => <span key={s.land} className={'landSign '+(s.cloud?'cloud':'ribbon')} aria-hidden="true"
          style={{ left: s.x*scale, top: s.y*scale, '--tone': landTone[s.land], '--ink': landInk[s.land] } as CSSProperties}>
          <span>{s.text}</span></span>)}
        <span className="landSign gate" aria-hidden="true" style={{ left: 190*scale, top: 530*scale }}>乐园入口</span>
        {info.map(({ p, compact, score, stop }) => {
          const done = used(p, state)
          const maintenance = p.status === 'maintenance'
          const tone = p.kind === 'ride' && score ? scoreRamp[score as Score] : undefined
          const Icon = maintenance ? Wrench : (p.kind === 'ride' ? icons[p.id] : icons[p.kind]) ?? Flag
          const label = labels.get(p.id)
          return <button key={p.id} aria-label={p.id==='zoo' ? p.name+' · 无快通 · 建议首冲' : p.name} aria-pressed={linking?!!stop:undefined} data-place={p.id} data-score={score}
            title={lands[p.land]+' · '+p.name}
            className={`pin ${p.kind} ${compact ? 'compact' : ''} ${done?'done':''} ${stop?'inRoute':''} ${maintenance?'closed':''} ${score===5?'top':''}`}
            style={{ left: p.x*scale, top: p.y*scale }}
            onClick={() => open(p)}>
            <span className="marker" style={tone && !maintenance ? { '--fill': tone.fill, '--fg': tone.fg, '--ring': tone.ring, '--ringW': tone.ringW+'px' } as CSSProperties : undefined}>
              <Icon size={compact?12:p.kind==='ride'?16:13} strokeWidth={2.2}/>
              {score===5 && !maintenance && <svg className="sparkle" viewBox="-6 -6 12 12" aria-hidden="true"><path d={sparklePath}/></svg>}
              {p.id === 'zoo' && <b className="rush" aria-hidden="true"><i>首冲</i></b>}
              {passes && canRedeem(p.id) && <b className={'ticket'+(done?' used':'')} aria-label={done?'已核销':'可用优速通'}>
                {done?<Check size={10} strokeWidth={3}/>:'快'}</b>}
              {maintenance && <b className="repair">维修中</b>}
              {stop && <b className="order">{stop.index}</b>}
            </span>
            {label && <span className="pinText" style={{ transform: `translate(-50%,-50%) translate(${label.dx}px,${label.dy}px)` }}>{p.short}</span>}
          </button>
        })}
      </div>
    </div>
    <div className="zoomGroup">
      <button aria-label="放大" disabled={view.scale>=5} onClick={()=>adjust(1.5)}><Plus size={20}/></button>
      <button aria-label="缩小" disabled={view.scale<=1} onClick={()=>adjust(1/1.5)}><Minus size={20}/></button>
      <button aria-label="重置全园" onClick={()=>setView(initial)}><Crosshair size={19}/></button>
    </div>
    <small className="mapCaption">{route.length > 1 ? '顺序连线 · 非步行导航' : view.scale < 1.65 ? '手绘示意 · 放大看全部' : '手绘示意 · 点图标看详情'}</small>
  </div>
}
