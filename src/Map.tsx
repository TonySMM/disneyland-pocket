import { pixelsPerMetre } from './geo'
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Camera, Check, Coffee, Crosshair, FerrisWheel, Gift, Minus, Plus, Wrench,
  Rocket, Ship, Castle, CarFront, Orbit, Mountain, Waves, Plane, Rabbit, Crosshair as Target,
  Wind, Star, Flag, Sailboat, Cookie, BookOpen, Puzzle, Dog, Tent, Zap, Clapperboard, Satellite, Gamepad2,
  Anchor, Droplets, Shield, Bot, Footprints, Theater, Sparkles, Users, Music, PartyPopper } from 'lucide-react'
import { activePlan } from './planning'
import { Artwork } from './Artwork'
import { layoutMap, maxZoom } from './mapLayout'
import { byId, overview } from './places'
import { canRedeem, lands, showById } from './trip'
import { landInk, landTone, scoreRamp, sparklePath } from './theme'
import type { MapPoint, Point, Score, UserState } from './model'

const icons: Record<string, typeof Star> = { zoo: CarFront, soaring: Plane, tron: Rocket, pirates: Ship, mine: Mountain,
  peter: Wind, pooh: Rabbit, buzz: Target, rapids: Waves, rex: Orbit, dumbo: FerrisWheel,
  carousel: Star, castle: Castle, trail: Footprints, rest: Coffee, photo: Camera, game: Gift,
  grotto: Sailboat, honey: Cookie, story: BookOpen, maze: Puzzle, woody: Star, slinky: Dog, ropes: Mountain, camp: Tent,
  jets: Zap, pixar: Clapperboard, stitch: Satellite, grid: Gamepad2, canoes: Sailboat, ship: Anchor, splash: Droplets,
  marvel: Shield, iron: Bot, theatre: Theater, parade: PartyPopper, night: Sparkles, meet: Users, street: Music }
type View = Point & { scale: number }
const initial = { x: 0, y: 0, scale: 1 }
const limit = (v: number, bound: number) => Math.min(bound, Math.max(-bound, v))
const center = ([a,b]: Point[]) => b ? { x: (a.x+b.x)/2, y: (a.y+b.y)/2 } : a
const span = ([a,b]: Point[]) => b ? Math.hypot(a.x-b.x, a.y-b.y) || 1 : 1
export const effective = (p: MapPoint, state: UserState) => p.kind === 'ride' ? state.scores[p.id] ?? p.defaultScore : 0
export const used = (p: MapPoint, state: UserState) => state.redemptions.some(r => r.placeId === p.id)

interface Props {
  visible: MapPoint[]
  state: UserState
  open: (p: MapPoint) => void
  passes: boolean
  reveal: boolean
  linking: boolean
  /** 详情抽屉打开期间冻结地图尺寸：iOS 工具栏 / 视口在弹层开合时抖 1px 也不再触发整图重排 */
  frozen?: boolean
}
// 贴齐设备像素（iPhone 15 Pro = 3x）：图层位移与图钉坐标不落在 1/3 像素之间，合成层切换时不再重新取整“抖”半像素
const snap = (v: number) => { const d = globalThis.devicePixelRatio || 1; return Math.round(v * d) / d }
export function ParkMap({ visible, state, open, passes, reveal, linking, frozen = false }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 393, h: 540 })
  const [view, setView] = useState<View>(initial)
  const pointers = useRef(new Map<number, Point>())
  const moved = useRef(false)
  const unit = Math.min(size.w / 400, size.h / 410)
  const scale = unit * view.scale
  const current=useRef(initial)
  const pinch=useRef<{view:View;mid:Point;span:number} | null>(null)
  const freeze = useRef(frozen)
  const measured = useRef<{ w: number; h: number } | null>(null)
  const apply = () => { const m = measured.current; if (m) setSize(old => old.w === m.w && old.h === m.h ? old : m) }
  useLayoutEffect(() => {
    freeze.current = frozen
    if (!frozen) apply()
  }, [frozen])
  useLayoutEffect(() => {
    // 只在尺寸真的变化时更新；不再因摘要栏/工具栏高度抖动把用户的缩放重置（Bug 2）
    const observer = new ResizeObserver(([e]) => {
      measured.current = { w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }
      if (!freeze.current) apply()
    })
    const el = area.current!
    observer.observe(el)
    // iOS Safari 私有手势事件：地图区域内禁止整页捏合缩放 / 双击放大
    const stop = (e: Event) => e.preventDefault()
    el.addEventListener('gesturestart', stop)
    el.addEventListener('gesturechange', stop)
    el.addEventListener('dblclick', stop)
    // 切 tab、切后台、失焦时清掉所有正在跟踪的指针，杜绝“幽灵手指”（Bug 1 / 2）
    const reset = () => { pointers.current.clear(); pinch.current=null; moved.current = false }
    const hidden = () => { if (document.visibilityState !== 'visible') reset() }
    window.addEventListener('blur', reset)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      observer.disconnect()
      el.removeEventListener('gesturestart', stop)
      el.removeEventListener('gesturechange', stop)
      el.removeEventListener('dblclick', stop)
      window.removeEventListener('blur', reset)
      document.removeEventListener('visibilitychange', hidden)
      reset()
    }
  }, [])
  function put(v:View) {
    current.current=v
    setView(v)
  }
  function clampView(v: View): View {
    const bound = (length: number, viewport: number) => Math.max(0, (length * unit * v.scale - viewport) / 2 + Math.min(36,(v.scale-1)*100))
    return { scale: v.scale, x: limit(v.x, bound(400, size.w)), y: limit(v.y, bound(540, size.h)) }
  }
  function adjust(factor:number, from:Point=initial, to=from, base=current.current) {
    const z = Math.max(1,Math.min(maxZoom,base.scale*factor))
    put(clampView({scale:z,x:(base.x-from.x)*z/base.scale+to.x,y:(base.y-from.y)*z/base.scale+to.y}))
  }
  function point(e: PointerEvent) {
    const r = area.current!.getBoundingClientRect()
    return { x: e.clientX - r.left - r.width/2, y: e.clientY - r.top - r.height/2 }
  }
  const TAP = 7 // ±7px 以内算轻点，超过算拖动
  const start = useRef<Point>(initial)
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    // 每次新手势的第一根手指（isPrimary）到来时，之前残留的指针一定已经结束：清空，防止单指被当成双指
    if (e.isPrimary) { pointers.current.clear(); pinch.current=null; moved.current = false }
    else moved.current = true
    const p = point(e)
    pointers.current.set(e.pointerId, p)
    if (pointers.current.size === 1) start.current = p
    else beginPinch(e.currentTarget)
  }
  // 以两指落下时的视图为基准。两枚指针交错上报，不能让前一枚的舍入和边界钳制累积到下一枚。
  function beginPinch(el:HTMLDivElement) {
    const pts=[...pointers.current.values()]
    pinch.current={view:current.current,mid:center(pts),span:span(pts)}
    for(const id of pointers.current.keys()) {
      try { el.setPointerCapture(id) } catch { /* 浏览器已取消触点 */ }
    }
  }
  function move(e: PointerEvent) {
    const pts = pointers.current
    const prev = pts.get(e.pointerId)
    if (!prev) return
    const p = point(e)
    if (!moved.current) {
      if (Math.hypot(p.x - start.current.x, p.y - start.current.y) < TAP) return
      moved.current = true
    }
    pts.set(e.pointerId, p)
    if (pts.size === 1) {
      // 单指：只平移，绝不缩放
      const old=current.current
      put(clampView({ ...old, x: old.x + p.x - prev.x, y: old.y + p.y - prev.y }))
    } else if (pts.size === 2 && pinch.current) {
      // 真实双指：按两指间距缩放，以两指中点为锚
      const after = [...pts.values()]
      const base=pinch.current
      adjust(span(after)/base.span,base.mid,center(after),base.view)
    }
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    // 子图钉将隐式捕获移交给地图时，也会冒泡一次 lostpointercapture。
    if(e.type==='lostpointercapture' && e.target!==e.currentTarget) return
    if(!pointers.current.delete(e.pointerId))return
    if(pointers.current.size===2)beginPinch(e.currentTarget)
    else pinch.current=null
  }

  const plan=activePlan(state)
  const layout=useMemo(()=>{
    const route=plan.stops.flatMap((stop,i)=>{
      const p=stop.kind==='place'?byId.get(stop.id):showById.get(stop.id)
      return p?[{...p,index:i+1}]:[]
    })
    const selected=route.filter(p=>!visible.some(v=>v.id===p.id))
    return layoutMap([...visible,...selected].map(p=>{
      const stop=route.find(r=>r.id===p.id)
      const main=overview.has(p.id)
      const from=p.kind==='ride' && !main && !stop && !reveal && state.scores[p.id]===undefined ? 1.65 : 1
      return {p,stop,main,score:effective(p,state),from}
    }),size,unit,passes)
  },[plan,visible,reveal,state,size,unit,passes])
  const {ss,gate,signPos}=layout
  const z=view.scale
  const ox=snap(size.w/2)+snap(view.x-200*scale),oy=snap(size.h/2)+snap(view.y-270*scale)
  const fade=(from:number)=>from===1?1:Math.max(0,Math.min(1,(z-from)/.14))
  const info=layout.info.filter(i=>i.from<=z).map(i=>{
    const geoX=i.p.x*scale,geoY=i.p.y*scale
    return {...i,geoX,geoY,cx:snap(geoX+i.dx),cy:snap(geoY+i.dy)}
  })
  const showKey=z===1 && size.h>unit*498
  // 44px 热区在密集处会相交，命中多个按钮时以最近的圆心为准。键盘点击仍按焦点处理。
  type Pin=typeof info[number]
  function tap(target: Pin, e: React.MouseEvent) {
    if (!e.detail) return open(target.p)
    const rect = area.current!.getBoundingClientRect()
    const x = e.clientX - rect.left - ox, y = e.clientY - rect.top - oy
    const distance = (i: Pin) => (i.cx-x)**2+(i.cy-y)**2
    open(info.reduce((best,i)=>distance(i)<distance(best)?i:best,target).p)
  }
  const line = info.filter(i=>i.stop).map(i=>({p:i.p,cx:i.geoX,cy:i.geoY}))
  const routePath = line.length>1 ? 'M'+line.map(i=>i.cx+' '+i.cy).join('L') : ''
  return <div className="mapBox" ref={area} data-lod={z<1.65?0:z<2.4?1:2}>
    {showKey && <div className="anchorKey" aria-hidden="true">
      <span/> 虚线指向原位 · 放大看相邻项目
    </div>}
    <div className="gestures" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onLostPointerCapture={up} onPointerLeave={e => { if (e.pointerType === 'mouse') up(e) }}
      onClickCapture={e => { if (moved.current && e.detail) { e.stopPropagation(); e.preventDefault() } }}>
      {/* 以“已测量尺寸”的中心定位（而非 CSS 50%）：抽屉打开期间尺寸冻结时，视口抖动也不会把整张图推上推下 */}
      <div className="world" style={{ width: 400*scale, height: 540*scale, left: snap(size.w/2), top: snap(size.h/2),
        transform: `translate3d(${snap(view.x-200*scale)}px,${snap(view.y-270*scale)}px,0)` }}>
        <Artwork/>
        <svg className="art leaders" aria-hidden="true">
          {info.map(({p,cx,cy,geoX,geoY,r,dx,dy,from})=>Math.hypot(dx,dy)>r && (p.kind==='firework' ?
            // 烟花位真实落点：深紫红虚线 + 暖金星芒，徽章被挤开时也能一眼看到 OSM 原位
            <g key={p.id} className="fwAnchor" opacity={fade(from)}>
              <line x1={geoX} y1={geoY} x2={cx} y2={cy} stroke="#561743" strokeOpacity=".8" strokeWidth="1.2" strokeDasharray="2.5 2"/>
              <path d={sparklePath} transform={`translate(${geoX} ${geoY}) scale(.9)`} fill="#E6CD8E" stroke="#561743" strokeWidth=".9"/>
            </g> :
            <g key={p.id} opacity={.72*fade(from)}>
              <line x1={geoX} y1={geoY} x2={cx} y2={cy} stroke="#624720" strokeDasharray="2 2"/>
              <circle cx={geoX} cy={geoY} r="2.4" fill="#755722" stroke="#FFFBF3"/>
            </g>))}
        </svg>
        {routePath && <svg className="art routeLine" aria-hidden="true">
          <path d={routePath} fill="none" stroke="#FFFBF3" strokeOpacity=".9" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d={routePath} fill="none" stroke="#8C6A24" strokeOpacity=".35" strokeWidth={4.6} strokeLinecap="round" strokeDasharray="0.1 8" vectorEffect="non-scaling-stroke"/>
          <path d={routePath} fill="none" stroke="#C9A55A" strokeWidth={3.4} strokeLinecap="round" strokeDasharray="0.1 8" vectorEffect="non-scaling-stroke"/>
          {line.slice(1).map((p,i)=>{
            const a=line[i], angle=Math.atan2(p.cy-a.cy,p.cx-a.cx)*180/Math.PI
            return <path key={p.p.id} d="M-4 -5L5 0L-4 5L-1.6 0Z" fill="#B8453A" stroke="#FFFBF3" strokeWidth={1.2} strokeLinejoin="round"
              transform={`translate(${(p.cx+a.cx)/2} ${(p.cy+a.cy)/2}) rotate(${angle})`}/>
          })}
        </svg>}
        {signPos.map(s => <span key={s.land} className={'landSign '+(s.cloud?'cloud':'ribbon')} aria-hidden="true"
          style={{ left: snap(s.ax*z), top: snap(s.ay*z), '--tone': landTone[s.land], '--ink': landInk[s.land], '--s': ss } as CSSProperties}>
          <span>{s.text}</span></span>)}
        <span className="landSign gate" aria-hidden="true" style={{ left: snap(gate.ax*z), top: snap(gate.ay*z), '--s': ss } as CSSProperties}>乐园入口</span>
        {info.map(item => {
          const {p, compact, score, stop, cx, cy, r} = item
          const done = used(p, state)
          const maintenance = p.status === 'maintenance'
          const tone = p.kind === 'ride' && score ? scoreRamp[score as Score] : undefined
          const Icon = maintenance ? Wrench : (p.kind === 'ride' ? icons[p.id] : icons[p.kind==='show' ? p.category : p.kind]) ?? Flag
          const firework = p.kind === 'firework'
          const label = item.label && item.label.from<=z ? item.label : undefined
          return <button key={p.id} aria-label={p.id==='zoo' ? p.name+' · 无快通 · 建议首冲' : firework ? '看烟花位置 '+p.n+' · '+p.name : p.name} aria-pressed={linking?!!stop:undefined} data-place={p.id} data-geo-x={item.geoX} data-geo-y={item.geoY} data-activity={p.kind==='show'?p.category:undefined} data-score={score}
            title={lands[p.land]+' · '+p.name}
            className={`pin ${p.kind} ${compact ? 'compact' : ''} ${done?'done':''} ${stop?'inRoute':''} ${maintenance?'closed':''} ${score===5?'top':''}`}
            style={{ left: cx, top: cy, opacity:fade(item.from), '--diameter': r*2+'px' } as CSSProperties}
            onClick={e=>tap(item,e)}>
            <span className="marker" style={tone && !maintenance ? { '--fill': tone.fill, '--fg': tone.fg, '--ring': tone.ring, '--ringW': tone.ringW+'px' } as CSSProperties : undefined}>
              {firework ? <b className="fw">烟{p.n}</b> : <Icon size={compact?12:r>13?16:13} strokeWidth={2.2}/>}
              {score===5 && z>=1.65 && !maintenance && <svg className="sparkle" style={{ fillOpacity:fade(1.65), strokeOpacity:fade(1.65) }} viewBox="-6 -6 12 12" aria-hidden="true"><path d={sparklePath}/></svg>}
              {p.id === 'zoo' && <b className="rush" aria-hidden="true"><i>首冲</i></b>}
              {passes && canRedeem(p.id) && <b className={'ticket'+(done?' used':'')} aria-label={done?'已核销':'可用优速通'}>
                {done?<Check size={10} strokeWidth={3}/>:'快'}</b>}
              {maintenance && <b className="repair">维修中</b>}
              {stop && <b className="order">{stop.index}</b>}
            </span>
            {label && <span className={'pinText'+(label.tight?' tight':'')} style={{ opacity:fade(label.from), transform: `translate(-50%,-50%) translate(${label.dx}px,${label.dy}px)` }}>{p.short}</span>}
          </button>
        })}
      </div>
    </div>
    <div className="zoomGroup">
      <button aria-label="放大" disabled={view.scale>=maxZoom} onClick={()=>adjust(1.5)}><Plus size={18}/></button>
      <button aria-label="缩小" disabled={view.scale<=1} onClick={()=>adjust(1/1.5)}><Minus size={18}/></button>
      <button aria-label="重置全园" onClick={()=>put(initial)}><Crosshair size={17}/></button>
    </div>
    <a className="osmCredit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
    <small className="mapCaption"><span style={{width:pixelsPerMetre * scale * (view.scale>2 ? 20 : 50)}}/>{view.scale>2 ? 20 : 50} m · {line.length > 1 ? '连线非导航' : view.scale < 1.65 ? '手绘示意 · 放大看全部' : '手绘示意 · 点图标看详情'}</small>
  </div>
}
