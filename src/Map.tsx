import { gatePoint, pixelsPerMetre } from './geo'
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Camera, Check, Coffee, Crosshair, FerrisWheel, Gift, Minus, Plus, Wrench,
  Rocket, Ship, Castle, CarFront, Orbit, Mountain, Waves, Plane, Rabbit, Crosshair as Target,
  Wind, Star, Flag, Sailboat, Cookie, BookOpen, Puzzle, Dog, Tent, Zap, Clapperboard, Satellite, Gamepad2,
  Anchor, Droplets, Shield, Bot, Footprints, Theater, Sparkles, Users, Music, PartyPopper } from 'lucide-react'
import { activePlan } from './planning'
import { Artwork, type P } from './Artwork'
import { byId, overview } from './places'
import { canRedeem, lands, showById } from './trip'
import { landInk, landTone, scoreRamp, sparklePath } from './theme'
import type { Land, MapPoint, Point, Score, UserState } from './model'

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

// 园区标牌：每区两个候选锚点（世界坐标），按避让结果择优。丝带用于六区，云朵用于动物城与玩具总动员。
const signs: { land: Land; text: string; cloud?: boolean; at: P[] }[] = [
  { land: 'fantasy', text: '梦幻世界', at: [[187, 99], [211, 140]] },
  { land: 'zoo', text: '疯狂动物城', cloud: true, at: [[292, 95], [279, 120]] },
  { land: 'toys', text: '玩具总动员', cloud: true, at: [[85, 126], [117, 152]] },
  { land: 'tomorrow', text: '明日世界', at: [[62, 323], [64, 301]] },
  { land: 'cove', text: '宝藏湾', at: [[343, 197], [324, 234]] },
  { land: 'gardens', text: '奇想花园', at: [[168, 313], [229, 283]] },
  { land: 'isle', text: '探险岛', at: [[325, 429], [335, 396]] },
  { land: 'avenue', text: '米奇大街', at: [[140, 384], [201, 361]] },
]
// 依距离枚举候选位移，页面重绘时复用，保持同一视图的布局确定。
const offsets: P[] = []
for (let x=-312;x<=312;x+=4) for (let y=-312;y<=312;y+=4) offsets.push([x,y])
offsets.sort(([x,y],[a,b])=>x*x+y*y-a*a-b*b)
type Rect = { x: number; y: number; w: number; h: number }
const hit = (a: Rect, b: Rect) => Math.abs(a.x-b.x)*2 < a.w+b.w && Math.abs(a.y-b.y)*2 < a.h+b.h
const textWidth = (s: string, px: number) => [...s].reduce((w,c)=>w+(/[\u0000-ÿ]/.test(c)?px*.6:px),0)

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
    const reset = () => { pointers.current.clear(); moved.current = false }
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
  function clampView(v: View): View {
    const bound = (length: number, viewport: number) => Math.max(0, (length * unit * v.scale - viewport) / 2 + (v.scale > 1 ? 36 : 0))
    return { scale: v.scale, x: limit(v.x, bound(400, size.w)), y: limit(v.y, bound(540, size.h)) }
  }
  function adjust(factor: number, from: Point = initial, to = from) {
    setView(old => {
      const z = Math.max(1, Math.min(5, old.scale * factor))
      return clampView({ scale: z, x: (old.x - from.x) * z / old.scale + to.x, y: (old.y - from.y) * z / old.scale + to.y })
    })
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
    if (e.isPrimary) { pointers.current.clear(); moved.current = false }
    else moved.current = true
    const p = point(e)
    pointers.current.set(e.pointerId, p)
    if (pointers.current.size === 1) start.current = p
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
    const before = [...pts.values()]
    pts.set(e.pointerId, p)
    if (pts.size === 1) {
      // 单指：只平移，绝不缩放
      setView(old => clampView({ ...old, x: old.x + p.x - prev.x, y: old.y + p.y - prev.y }))
    } else if (pts.size === 2) {
      // 真实双指：按两指间距缩放，以两指中点为锚
      const after = [...pts.values()]
      adjust(span(after)/span(before), center(before), center(after))
    }
  }
  function up(e: PointerEvent) {
    pointers.current.delete(e.pointerId)
  }
  const route = activePlan(state).stops.flatMap((stop, i) => {
    const p = stop.kind === 'place' ? byId.get(stop.id) : showById.get(stop.id)
    return p ? [{ ...p, index: i+1 }] : []
  })
  const selected = route.filter(p=>!visible.some(v=>v.id===p.id))
  const pins = [...visible,...selected].filter(p => p.kind !== 'ride' || overview.has(p.id) || view.scale >= 1.65 ||
    route.some(r => r.id === p.id) || reveal || state.scores[p.id] !== undefined)
  const lod = view.scale < 1.65 ? 0 : view.scale < 2.4 ? 1 : 2

  // 屏幕像素避让。先放路线和主项目，再放园区牌、其余图钉与文字。
  // 同场活动共用地理锚点，错开时以细线指回原地，路线始终连接投影锚点。
  const ox = snap(size.w/2) + snap(view.x-200*scale), oy = snap(size.h/2) + snap(view.y-270*scale)
  const small = lod === 0
  const dense = pins.length > 40 && small
  const showKey = view.scale===1 && size.h > unit*498
  const ss = Math.max(.74, Math.min(.87, unit))
  const controls: Rect[] = [
    {x:size.w-27-ox,y:67-oy,w:48,h:129},
    {x:96-ox,y:size.h-24-oy,w:188,h:30},
    {x:size.w-87-ox,y:size.h-23-oy,w:174,h:34},
    ...(showKey ? [{x:size.w/2-ox,y:size.h-71-oy,w:226,h:32}] : []),
    {x:50*scale,y:385*scale,w:38*scale,h:38*scale},
  ]
  const gate = {x:gatePoint.x*scale,y:(gatePoint.y+33)*scale,w:74*ss,h:24}
  const blocks: Rect[] = [gate,...controls]
  const free = (r: Rect) => r.x-r.w/2 >= -2 && r.x+r.w/2 <= 400*scale+2 &&
    r.y-r.h/2 >= (view.scale===1 ? -oy+3 : 0) && r.y+r.h/2 <= (view.scale===1 ? size.h-oy-3 : 540*scale) && !blocks.some(b => hit(r,b))
  const info = pins.map(p => {
    const stop = route.find(s => s.id === p.id)
    const main = overview.has(p.id)
    const score = effective(p, state)
    const compact = !stop && p.kind!=='firework' && ((!main && p.kind==='ride' && lod<2) || dense)
    const r = p.kind==='firework' ? (small ? 10 : 13) : compact ? (dense ? 9 : 11) : small ? 11 : p.kind==='ride' ? 15 : 13
    const rank = stop ? stop.index : main || p.id==='hamm' || p.kind==='firework' ? 100 : p.kind==='show' ? 110 : 120
    const geoX = p.x*scale, geoY = p.y*scale
    return {p,stop,score,compact,r,rank,geoX,geoY,cx:snap(geoX),cy:snap(geoY)}
  }).sort((a,b)=>a.rank-b.rank)
  type Pin = typeof info[number]
  function placePin(item: Pin) {
    const {p,stop,r,cx,cy} = item
    const shapes: Rect[] = [{x:0,y:0,w:r*2+6,h:r*2+6}]
    if (item.score===5 && !small) shapes.push({x:0,y:-r-9,w:14,h:14})
    if (stop) shapes.push({x:p.id==='pooh' ? r : -r,y:r,w:21,h:21})
    if (passes && canRedeem(p.id)) shapes.push({x:r,y:-r,w:23,h:19})
    if (p.id==='zoo') shapes.push({x:-r,y:-r,w:32,h:32})
    if (p.status==='maintenance') shapes.push({x:-r-8,y:r,w:47,h:20})
    const [x,y] = offsets.find(([dx,dy]) => shapes.every(b => free({...b,x:cx+dx+b.x,y:cy+dy+b.y}))) ?? [0,0]
    item.cx += x
    item.cy += y
    for (const b of shapes) blocks.push({...b,x:item.cx+b.x,y:item.cy+b.y})
  }
  // 近邻沿原连线对称让开，避免先落下的角标把另一个点挤到相邻园区。
  // 烟花位：主项目落位、城堡塔楼留白之后再放，保证不压城堡 / 小飞象 / 木马，偏离原位时以虚线指回 OSM 锚点
  // 最受挤的中轴两点先落位（正对面 → 北面 → 桥左 → 桥右），每个徽章都尽量贴近自己的真实锚点
  const spots = info.filter(i=>i.p.kind==='firework').sort((a,b)=>[3,4,1,2].indexOf((a.p as {n:number}).n)-[3,4,1,2].indexOf((b.p as {n:number}).n))
  const primary = info.filter(i=>i.rank<=100 && i.p.kind!=='firework')
  const pair = primary.filter(i=>i.p.id==='pooh' || i.p.id==='honey')
  if (pair.length===2) {
    const [a,b] = pair
    const dx=a.geoX-b.geoX, dy=a.geoY-b.geoY, d=Math.hypot(dx,dy)
    const padding=Math.max(0, (a.r+b.r+12-d)/2)
    for (const [i,sign] of [[a,1],[b,-1]] as const) {
      i.cx=snap(i.geoX+sign*padding*dx/d)
      i.cy=snap(i.geoY+sign*padding*dy/d)
    }
  }
  const priority = ['pooh','honey','hamm','slinky','rex','woody']
  const weight = (i: Pin) => priority.includes(i.p.id) ? priority.indexOf(i.p.id)-10 : i.rank
  primary.sort((a,b)=>weight(a)-weight(b)).forEach(placePin)
  blocks.push({x:190*scale,y:230*scale,w:30*scale,h:33*scale})
  // 城堡插画（塔尖至基座）只对烟花位临时占位：烟花徽章绝不压城堡，其余图钉与标牌的既有布局不受影响
  const art={x:190*scale,y:225*scale,w:62*scale,h:60*scale}
  blocks.push(art)
  spots.forEach(placePin)
  blocks.splice(blocks.indexOf(art),1)
  const signPos = signs.flatMap(s => {
    const w = (textWidth(s.text, 12)*1.12 + (s.cloud ? 28 : 42))*ss+3
    const h = (s.cloud ? 32 : 25)*ss+2
    for (const [dx,dy] of offsets) {
      if (dx*dx+dy*dy>78**2) break
      for (const [x,y] of lod===2 ? [s.at[1],s.at[0]] : s.at) {
        const rect = {x:snap(x*scale+dx),y:snap(y*scale+dy),w,h}
        if (!free(rect)) continue
        blocks.push(rect)
        return [{...s,...rect}]
      }
    }
    return []
  })
  info.filter(p=>p.rank>100).forEach(placePin)
  // 城堡正面留白。图钉名称不遮挡塔楼。
  blocks.push({x:190*scale,y:222*scale,w:48*scale,h:53*scale})
  const labels = new Map<string, {dx:number;dy:number;tight:boolean}>()
  for (const item of [...info].sort((a,b)=>weight(a)-weight(b))) {
    const {p,cx,cy,r} = item
    if (item.compact && !overview.has(p.id)) continue
    for (const tight of [false,true]) {
      const w = textWidth(p.short,tight?10:11)+(tight?14:18), h = 21, g = r+3
      const tries: P[] = [[0,g+h/2],[g+w/2,0],[-g-w/2,0],[0,-g-h/2],
        [g+w/2,g],[-g-w/2,-g],[g+w/2,-g],[-g-w/2,g],[0,g+h/2+10],[0,-g-h/2-10]]
      if (priority.includes(p.id)) {
        for (const y of [-1,1]) for (const x of [-1,1]) tries.push([x*(w/2-3),y*(g+h/2+4)],[x*(g+w/2),y*19])
      }
      const found = tries.find(([dx,dy]) => {
        const rect = {x:cx+dx,y:cy+dy,w,h}
        if (!free(rect)) return false
        // 放大漫游时，尽量在图标朝向视口的一侧完整排字。
        if (cx+ox>=0 && cx+ox<size.w && cy+oy>=0 && cy+oy<size.h &&
          (rect.x+ox-w/2<1 || rect.x+ox+w/2>size.w-1 || rect.y+oy-h/2<0 || rect.y+oy+h/2>size.h)) return false
        blocks.push(rect)
        return true
      })
      if (found) { labels.set(p.id,{dx:found[0],dy:found[1],tight}); break }
    }
  }
  // 44px 热区在密集处会相交，命中多个按钮时以最近的圆心为准。键盘点击仍按焦点处理。
  function tap(target: Pin, e: React.MouseEvent) {
    if (!e.detail) return open(target.p)
    const rect = area.current!.getBoundingClientRect()
    const x = e.clientX - rect.left - ox, y = e.clientY - rect.top - oy
    const distance = (i: Pin) => (i.cx-x)**2+(i.cy-y)**2
    open(info.reduce((best,i)=>distance(i)<distance(best)?i:best,target).p)
  }
  const line = info.filter(i=>i.stop).map(i=>({p:i.p,cx:i.geoX,cy:i.geoY}))
  const routePath = line.length>1 ? 'M'+line.map(i=>i.cx+' '+i.cy).join('L') : ''
  return <div className="mapBox" ref={area} data-lod={lod}>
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
          {info.map(({p,cx,cy,geoX,geoY,r})=>Math.hypot(cx-geoX,cy-geoY)>r && (p.kind==='firework' ?
            // 烟花位真实落点：深紫红虚线 + 暖金星芒，徽章被挤开时也能一眼看到 OSM 原位
            <g key={p.id} className="fwAnchor">
              <line x1={geoX} y1={geoY} x2={cx} y2={cy} stroke="#561743" strokeOpacity=".8" strokeWidth="1.2" strokeDasharray="2.5 2"/>
              <path d={sparklePath} transform={`translate(${geoX} ${geoY}) scale(.9)`} fill="#E6CD8E" stroke="#561743" strokeWidth=".9"/>
            </g> :
            <g key={p.id} opacity=".72">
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
          style={{ left: s.x, top: s.y, '--tone': landTone[s.land], '--ink': landInk[s.land], '--s': ss } as CSSProperties}>
          <span>{s.text}</span></span>)}
        {!controls.some(c=>hit(c,gate)) && <span className="landSign gate" aria-hidden="true" style={{ left: snap(gate.x), top: snap(gate.y), '--s': ss } as CSSProperties}>乐园入口</span>}
        {info.map(item => {
          const {p, compact, score, stop, cx, cy, r} = item
          const done = used(p, state)
          const maintenance = p.status === 'maintenance'
          const tone = p.kind === 'ride' && score ? scoreRamp[score as Score] : undefined
          const Icon = maintenance ? Wrench : (p.kind === 'ride' ? icons[p.id] : icons[p.kind==='show' ? p.category : p.kind]) ?? Flag
          const firework = p.kind === 'firework'
          const label = labels.get(p.id)
          return <button key={p.id} aria-label={p.id==='zoo' ? p.name+' · 无快通 · 建议首冲' : firework ? '看烟花位置 '+p.n+' · '+p.name : p.name} aria-pressed={linking?!!stop:undefined} data-place={p.id} data-geo-x={item.geoX} data-geo-y={item.geoY} data-activity={p.kind==='show'?p.category:undefined} data-score={score}
            title={lands[p.land]+' · '+p.name}
            className={`pin ${p.kind} ${compact ? 'compact' : ''} ${done?'done':''} ${stop?'inRoute':''} ${maintenance?'closed':''} ${score===5?'top':''}`}
            style={{ left: snap(cx), top: snap(cy), '--diameter': r*2+'px' } as CSSProperties}
            onClick={e=>tap(item,e)}>
            <span className="marker" style={tone && !maintenance ? { '--fill': tone.fill, '--fg': tone.fg, '--ring': tone.ring, '--ringW': tone.ringW+'px' } as CSSProperties : undefined}>
              {firework ? <b className="fw">烟{p.n}</b> : <Icon size={compact?12:r>13?16:13} strokeWidth={2.2}/>}
              {score===5 && !small && !maintenance && <svg className="sparkle" viewBox="-6 -6 12 12" aria-hidden="true"><path d={sparklePath}/></svg>}
              {p.id === 'zoo' && <b className="rush" aria-hidden="true"><i>首冲</i></b>}
              {passes && canRedeem(p.id) && <b className={'ticket'+(done?' used':'')} aria-label={done?'已核销':'可用优速通'}>
                {done?<Check size={10} strokeWidth={3}/>:'快'}</b>}
              {maintenance && <b className="repair">维修中</b>}
              {stop && <b className="order">{stop.index}</b>}
            </span>
            {label && <span className={'pinText'+(label.tight?' tight':'')} style={{ transform: `translate(-50%,-50%) translate(${label.dx}px,${label.dy}px)` }}>{p.short}</span>}
          </button>
        })}
      </div>
    </div>
    <div className="zoomGroup">
      <button aria-label="放大" disabled={view.scale>=5} onClick={()=>adjust(1.5)}><Plus size={18}/></button>
      <button aria-label="缩小" disabled={view.scale<=1} onClick={()=>adjust(1/1.5)}><Minus size={18}/></button>
      <button aria-label="重置全园" onClick={()=>setView(initial)}><Crosshair size={17}/></button>
    </div>
    <a className="osmCredit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
    <small className="mapCaption"><span style={{width:pixelsPerMetre * scale * (view.scale>2 ? 20 : 50)}}/>{view.scale>2 ? 20 : 50} m · {route.length > 1 ? '连线非导航' : view.scale < 1.65 ? '手绘示意 · 放大看全部' : '手绘示意 · 点图标看详情'}</small>
  </div>
}
