import { gatePoint } from './geo'
import type { P } from './Artwork'
import type { Land, MapPoint } from './model'
import { canRedeem } from './trip'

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
// 依距离枚举候选位移，布局时复用，保持同一视图的布局确定。
const offsets: P[] = []
for (let x=-156;x<=156;x+=4) for (let y=-156;y<=156;y+=4) offsets.push([x,y])
offsets.sort(([x,y],[a,b])=>x*x+y*y-a*a-b*b)
type Rect = { x: number; y: number; w: number; h: number }
const textWidth = (s: string, px: number) => [...s].reduce((w,c)=>w+(/[\u0000-ÿ]/.test(c)?px*.6:px),0)


export type PinInput = { p:MapPoint; stop?:{index:number}; score:number; main:boolean; from:number }
type Label = { dx:number; dy:number; tight:boolean; from:number; w:number }
export const maxZoom = 5

// 位置 = 世界锚点 × 倍率 + 固定屏幕偏移。求两个矩形在整个缩放区间内
// 最后一次相交的倍率，避免每次移动手指都重新选择避让方向。
type Box = Rect & { ax:number; ay:number; from:number }
function lastOverlap(a:Box,b:Box,until=maxZoom) {
  let low=Math.max(a.from,b.from), high=until
  const dx=a.x-b.x, dy=a.y-b.y, vx=a.ax-b.ax, vy=a.ay-b.ay
  const w=(a.w+b.w)/2, h=(a.h+b.h)/2
  if ((vx*low+dx>=w && vx>=0) || (vx*low+dx<=-w && vx<=0) ||
      (vy*low+dy>=h && vy>=0) || (vy*low+dy<=-h && vy<=0)) return 0
  if (vx) {
    const t1=(-w-dx)/vx, t2=(w-dx)/vx
    low=Math.max(low,Math.min(t1,t2))
    high=Math.min(high,Math.max(t1,t2))
    if (low>=high) return 0
  }
  if (vy) {
    const t1=(-h-dy)/vy, t2=(h-dy)/vy
    low=Math.max(low,Math.min(t1,t2))
    high=Math.min(high,Math.max(t1,t2))
  }
  return low<high ? high : 0
}

export function layoutMap(pins:PinInput[],size:{w:number;h:number},unit:number,passes:boolean) {
  const dense=pins.filter(i=>i.from===1).length>40
  const ss=Math.max(.74,Math.min(.87,unit))
  const gate={ax:gatePoint.x*unit,ay:(gatePoint.y+33)*unit,x:0,y:0,w:74*ss,h:24,from:1}
  const blocks:Box[]=[gate]
  const middleX=size.w/2-200*unit, middleY=size.h/2-270*unit
  // 全园总览预留控件位置。放大或平移时控件是独立的覆盖层，不能推着地图标记走。
  function outside(b:Box) {
    if (b.from>1) return false
    const x=b.ax+b.x+middleX, y=b.ay+b.y+middleY
    const coversKey=size.h>unit*498 && Math.abs(x-size.w/2)<110+b.w/2 && Math.abs(y-size.h+71)<11+b.h/2
    return coversKey || x-b.w/2<0 || x+b.w/2>size.w || y-b.h/2<3 || y+b.h/2>size.h-39 ||
      (x+b.w/2>size.w-51 && y-b.h/2<132)
  }
  function free(b:Box,until=maxZoom) {
    if (outside(b)) return false
    for (const placed of blocks) if (lastOverlap(b,placed,until)) return false
    return true
  }
  // 底图城堡周围的留白也按地图比例缩放。
  function onCastle(b:Box) {
    const z=b.from
    return Math.abs((b.ax-190*unit)*z+b.x)<31*unit*z+b.w/2 &&
      Math.abs((b.ay-225*unit)*z+b.y)<30*unit*z+b.h/2
  }
  const priority=['pooh','honey','hamm','slinky','rex','woody']
  const info=pins.map(i=>{
    const {p,stop,main,from}=i
    const compact=!stop && p.kind!=='firework' && dense
    const r=p.kind==='firework'?10:compact?8:from>1?13:11
    const rank=stop ? stop.index : main || p.id==='hamm' ? 100 : p.kind==='show' ? 110 : 120
    return {...i,rank,compact,r,ax:p.x*unit,ay:p.y*unit,dx:0,dy:0,label:undefined as Label|undefined}
  }).sort((a,b)=>a.rank-b.rank)
  type Pin=typeof info[number]
  const weight=(i:Pin)=>priority.includes(i.p.id)?priority.indexOf(i.p.id)-10:i.rank
  const primary=info.filter(i=>i.from===1 && i.rank<=100 && i.p.kind!=='firework')
  const pair=primary.filter(i=>i.p.id==='pooh'||i.p.id==='honey')
  if(pair.length===2){
    const [a,b]=pair, x=a.ax-b.ax, y=a.ay-b.ay, d=Math.hypot(x,y)
    const pad=Math.max(0,(a.r+b.r+12-d)/2)
    a.dx=pad*x/d; a.dy=pad*y/d; b.dx=-a.dx; b.dy=-a.dy
  }
  function placePin(i:Pin){
    const {p,stop,r,ax,ay,from}=i
    const shapes:Rect[]=[{x:0,y:0,w:r*2+(i.compact?2:4),h:r*2+(i.compact?2:4)}]
    if(stop) shapes.push({x:p.id==='pooh'?r:-r,y:r,w:20,h:20})
    if(passes && canRedeem(p.id)) shapes.push({x:r,y:-r,w:22,h:16})
    if(p.id==='zoo') shapes.push({x:-r,y:-r,w:32,h:32})
    if(p.status==='maintenance') shapes.push({x:-r-8,y:r,w:47,h:20})
    const boxes=shapes.map(b=>({...b,ax,ay,from}))
    if(i.score===5 && p.status!=='maintenance'){
      const star={x:0,y:-r-9,w:14,h:14}
      shapes.push(star)
      boxes.push({...star,ax,ay,from:1.65})
    }
    // 极密的自定义路线若无法全程留白，优先保证初次出现时每个点仍能点到。
    for(const until of [maxZoom, from+.01]) for(const [dx,dy] of offsets){
      let ok=true
      for(let j=0;j<boxes.length;j++){
        const b=boxes[j]
        b.x=i.dx+dx+shapes[j].x; b.y=i.dy+dy+shapes[j].y
        if(!free(b,until) || (p.kind==='firework' && onCastle(b))){ok=false;break}
      }
      if(ok){
        i.dx+=dx; i.dy+=dy
        blocks.push(...boxes)
        return
      }
    }
  }
  primary.sort((a,b)=>weight(a)-weight(b)).forEach(placePin)
  for (const n of [3,4,1,2]) {
    const spot=info.find(i=>i.p.kind==='firework'&&i.p.n===n)
    if(spot) placePin(spot)
  }
  const placeSign=(s:typeof signs[number])=>{
    const w=(textWidth(s.text,12)*1.12+(s.cloud?28:42))*ss+3, h=(s.cloud?32:25)*ss+2
    for(const [dx,dy] of offsets){
      if(dx*dx+dy*dy>78**2) break
      for(const [x,y] of s.at){
        const b={ax:x*unit+dx,ay:y*unit+dy,x:0,y:0,w,h,from:1}
        if(!free(b)||onCastle(b))continue
        blocks.push(b)
        return [{...s,...b}]
      }
    }
    return []
  }
  // 中心的奇想花园先留位，外围七区可以向外侧避让。
  const signPos=signs.filter(s=>s.land==='gardens').flatMap(placeSign)
  info.filter(i=>i.p.kind!=='firework' && i.rank>100 && i.from===1).forEach(placePin)
  signPos.push(...signs.filter(s=>s.land!=='gardens').flatMap(placeSign))
  info.filter(i=>i.from>1).forEach(placePin)
  // 同一文字只选一次方向。空间不足就等到可连续显示的倍率再渐显。
  for(const i of [...info].sort((a,b)=>weight(a)-weight(b))){
    const {p,r,ax,ay}=i
    let best:Label|undefined
    for(const tight of [false,true]){
      const w=textWidth(p.short,tight?10:11)+(tight?14:18),h=21,g=r+3
      const tries:P[]=[[0,g+h/2],[g+w/2,0],[-g-w/2,0],[0,-g-h/2],
        [g+w/2,g],[-g-w/2,-g],[g+w/2,-g],[-g-w/2,g],[0,g+h/2+10],[0,-g-h/2-10]]
      if(priority.includes(p.id))for(const y of [-1,1])for(const x of [-1,1])
        tries.push([x*(w/2-3),y*(g+h/2+4)],[x*(g+w/2),y*19])
      for(const [dx,dy] of tries){
        const b={ax,ay,x:i.dx+dx,y:i.dy+dy,w,h,from:i.from}
        if(outside(b)) b.from=1.3
        if(onCastle(b)&&p.id!=='castle')continue
        let from=b.from
        for(const placed of blocks){
          from=Math.max(from,lastOverlap(b,placed))
          if(from>=(best?.from??maxZoom))break
        }
        if(from<(best?.from??maxZoom))best={dx,dy,tight,from,w}
        if(best?.from===i.from)break
      }
      if(best?.from===i.from)break
    }
    if(best){
      blocks.push({ax,ay,x:i.dx+best.dx,y:i.dy+best.dy,w:best.w,h:21,from:best.from})
      i.label=best
    }
  }
  return {info,signPos,ss,gate}
}
