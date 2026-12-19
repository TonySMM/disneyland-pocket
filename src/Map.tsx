import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Armchair, Camera, Check, Crosshair, FerrisWheel, Gamepad2, Minus, Plus, Ticket, Wrench,
  Rocket, Ship, Castle, CarFront, TreePine, Orbit, Mountain, Waves, Plane, Rabbit, Crosshair as Target,
  Wind, Star, Flag } from 'lucide-react'
import { activePlan } from './planning'
import { Artwork } from './Artwork'
import { byId, colors, overview } from './places'
import { canRedeem } from './trip'
import type { Place, Point, UserState } from './model'

const icons: Record<string, typeof Star> = { zoo: CarFront, soaring: Plane, tron: Rocket, pirates: Ship, mine: Mountain,
  peter: Wind, pooh: Rabbit, buzz: Target, rapids: Waves, rex: Orbit, dumbo: FerrisWheel,
  carousel: Star, castle: Castle, trail: TreePine, rest: Armchair, photo: Camera, game: Gamepad2 }
type View = Point & { scale: number }
const initial = { x: 0, y: 0, scale: 1 }
const limit = (v: number, bound: number) => Math.min(bound, Math.max(-bound, v))
const center = ([a,b]: Point[]) => b ? { x: (a.x+b.x)/2, y: (a.y+b.y)/2 } : a
const span = ([a,b]: Point[]) => b ? Math.hypot(a.x-b.x, a.y-b.y) || 1 : 1
export const effective = (p: Place, state: UserState) => p.kind === 'ride' ? state.scores[p.id] ?? p.defaultScore : 0
export const used = (p: Place, state: UserState) => state.redemptions.some(r => r.placeId === p.id)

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
  return <div className="mapBox" ref={area}>
    <div className="gestures" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onClickCapture={e => { if (moved.current && e.detail) { e.stopPropagation(); e.preventDefault() } }}>
      <div className="world" style={{ width: 400*scale, height: 540*scale,
        transform: `translate3d(${view.x-200*scale}px,${view.y-270*scale}px,0)` }}>
        <Artwork/>
        {route.length > 1 && <svg className="art routeLine" viewBox="0 0 400 540" aria-hidden="true">
          {['#fff','#e74368'].map((color,i)=><polyline key={color} fill="none" stroke={color} strokeWidth={i?3:6}
            strokeLinejoin="round" strokeDasharray={i?'7 4':undefined} vectorEffect="non-scaling-stroke"
            points={route.map(p => p.x+','+p.y).join(' ')}/>)}
          {route.slice(1).map((p,i)=>{
            const a=route[i], angle=Math.atan2(p.y-a.y,p.x-a.x)*180/Math.PI
            return <path key={p.id} d="M-7 -6L7 0L-7 6L-4 0Z" fill="#db335c" stroke="#fff" strokeWidth={1.2}
              transform={`translate(${(p.x+a.x)/2} ${(p.y+a.y)/2}) rotate(${angle}) scale(${1/scale})`}/>
          })}
        </svg>}
        {pins.map(p => {
          const score = effective(p, state), done = used(p, state)
          const maintenance = p.status === 'maintenance'
          const main = overview.has(p.id)
          const compact = !main && p.kind === 'ride' && view.scale < 3.3
          const Icon = maintenance ? Wrench : icons[p.kind] ?? icons[p.id] ?? Flag
          const stop = route.find(r => r.id === p.id)
          return <button key={p.id} aria-label={p.id==='zoo' ? p.name+' · 无快通 · 建议首冲' : p.name} aria-pressed={linking?!!stop:undefined} data-place={p.id} data-score={score}
            className={`pin ${p.kind} ${compact ? 'compact' : ''} ${done?'done':''} ${stop?'inRoute':''}`}
            style={{ left: p.x*scale, top: p.y*scale }}
            onClick={() => open(p)}>
            <span className="marker" style={{background: maintenance ? '#707984' : score ? colors[score] : undefined,
              color: !maintenance && score && score < 3 ? '#103d6a' : 'white'}}>
              <Icon size={compact?13:17} strokeWidth={2.4}/>
              {p.id === 'zoo' && <b className="rush">首冲</b>}
              {passes && canRedeem(p.id) && <b className="ticket" aria-label={done?'已核销':'可用优速通'}>
                {done?<Check size={12}/>:<Ticket size={12}/>}</b>}
              {maintenance && <b className="repair">维修</b>}
              {stop && <b className="order">{stop.index}</b>}
            </span>
            {!compact && <span className="pinText">{p.short}</span>}
          </button>
        })}
      </div>
    </div>
    <div className="zoomGroup">
      <button aria-label="放大" disabled={view.scale>=5} onClick={()=>adjust(1.5)}><Plus/></button>
      <button aria-label="缩小" disabled={view.scale<=1} onClick={()=>adjust(1/1.5)}><Minus/></button>
      <button aria-label="重置全园" onClick={()=>setView(initial)}><Crosshair size={20}/></button>
    </div>
    <small className="mapCaption">{route.length > 1 ? '顺序连线 · 非步行导航' : view.scale < 1.65 ? '园区示意 · 放大看全部项目' : '园区示意 · 点图标看详情'}</small>
  </div>
}
