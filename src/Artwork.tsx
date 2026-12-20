import layout from '../data-research/geo-layout.json'
import { projectRing, northAngle } from './geo'
import { memo, useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import type { Asset, Land } from './model'
import { withBase } from './base'
import { sessions } from './trip'
import { places } from './places'
import { landTone } from './theme'

// 原创手绘水彩风底图，坐标系与 places.ts 一致：400 × 540，按入口到城堡轴朝上，罗盘指示真北。
export type P = [number, number]
export function smooth(points: P[], closed = true) {
  const n = points.length
  const at = (i: number) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`
  }
  return closed ? d + 'Z' : d
}
const regions = Object.fromEntries(Object.entries(layout.regions).map(([k,v])=>[k,projectRing(v)])) as Record<Land, P[]>
const park = projectRing(layout.visitorOutline)
const waters = layout.water.map(group => projectRing(group[0].path))
// OSM 水体保留内环，主路及建筑使用原折点和圆角笔触，避免平滑算法切穿岸线。
const path = (way: {path: number[][]}) => 'M' + projectRing(way.path).join('L')
const boundary = path(layout.park)+'Z'
const waterPaths = layout.water.map(group => group.map(w=>path(w)+'Z').join(''))
const roads = layout.roads.map(path).join('')
const parade = layout.roads.filter(w=>[403969018,494346594].includes(w.id)).map(path).join('')
const buildings = layout.buildings.map(w=>path(w)+'Z').join('')
const rapids = layout.rapids.map(path).join('')

const insidePoly = ([x, y]: P, poly: P[]) => {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const anchors = [...places, ...sessions]
const nearPlace = (x: number, y: number, d: number) => anchors.some(p => Math.hypot(p.x - x, p.y - y) < d)
const pines = (() => {
  const rand = seeded(20261223), out: [number, number, number][] = []
  for (let i = 0; i < 900 && out.length < 64; i++) {
    const x = 10 + rand() * 382, y = 20 + rand() * 490
    if (!insidePoly([x, y], park) || nearPlace(x, y, 11)) continue
    if (waters.some(l => insidePoly([x, y], l))) continue
    if (Math.abs(x - 190) < 13 && y > 243) continue
    if (Math.hypot(x-190,y-221) < 23 || Math.hypot(x-317,y-352) < 24) continue
    if (out.some(([a,b])=>Math.hypot(a-x,b-y)<9)) continue
    out.push([x, y, .43 + rand() * .38])
  }
  return out
})()
const snow = (() => {
  const rand = seeded(1223)
  return Array.from({ length: 70 }, () => [8 + rand() * 384, 14 + rand() * 500, .5 + rand() * .8] as const)
})()

function Castle() {
  const towers: [number, number, number, number, number][] = [
    // x, 塔身底, 塔身顶, 宽, 尖顶高
    [154, 222, 204, 7, 13], [244, 222, 204, 7, 13], [166, 214, 190, 9, 17], [232, 214, 190, 9, 17],
    [183, 200, 172, 10, 20], [215, 200, 172, 10, 20], [199, 196, 160, 14, 28],
  ]
  return <g strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="199" cy="229" rx="52" ry="6" fill="#16264F" opacity=".12"/>
    <path d="M146 222H252L246 230H152Z" fill="#E8D6B3" stroke="#16264F" strokeWidth=".8"/>
    <path d="M158 222V206H174V222M224 222V206H240V222" fill="#FFF6E4" stroke="#16264F" strokeWidth=".8"/>
    <path d="M172 222V188H226V222Z" fill="#FFF6E4" stroke="#16264F" strokeWidth=".9"/>
    {towers.map(([x, b, t, w, h]) => <g key={x + '-' + t}>
      <rect x={x - w / 2} y={t} width={w} height={b - t} fill="#FFFBF3" stroke="#16264F" strokeWidth=".8"/>
      <path d={`M${x - w / 2} ${t + 3}H${x + w / 2}`} stroke="#C9A55A" strokeWidth="1.1"/>
      <path d={`M${x - w / 2 - 1.6} ${t}L${x} ${t - h}L${x + w / 2 + 1.6} ${t}Z`} fill="#1A2B5C" stroke="#0F1B3D" strokeWidth=".7"/>
      <path d={`M${x} ${t - h}L${x + w / 2 + 1.6} ${t}H${x + 1}Z`} fill="#3F63A9"/>
      <path d={`M${x - w / 2 - 1.6} ${t}Q${x - w / 4} ${t - 2.2} ${x} ${t - .6}T${x + w / 2 + 1.6} ${t}`} fill="#FFFFFF" opacity=".95"/>
      <path d={`M${x} ${t - h}V${t - h - 5}`} stroke="#A9853A" strokeWidth=".8"/>
      <circle cx={x} cy={t - h - .6} r="1.3" fill="#E6CD8E" stroke="#A9853A" strokeWidth=".5"/>
      <path d={`M${x} ${t - h - 5}l4 1.3l-4 1.3Z`} fill="#C9A55A"/>
      <path d={`M${x - 1.3} ${t + 9}v-2.2a1.3 1.3 0 0 1 2.6 0v2.2Z`} fill="#16264F" opacity=".75"/>
    </g>)}
    <path d="M190 222v-9a9 9 0 0 1 18 0v9Z" fill="#1A2B5C"/>
    <path d="M192 222v-8.5a7 7 0 0 1 14 0v8.5" fill="none" stroke="#C9A55A" strokeWidth=".9"/>
    <circle cx="199" cy="181" r="5.2" fill="#16264F" stroke="#C9A55A" strokeWidth="1"/>
    <text x="199" y="183.2" textAnchor="middle" fontSize="6" fontWeight="700" fill="#E6CD8E"
      fontFamily='"Cormorant Garamond","Times New Roman",serif'>10</text>
    <path d="M199 132l1 2.4l2.6.2l-2 1.7l.7 2.5l-2.3-1.4l-2.3 1.4l.7-2.5l-2-1.7l2.6-.2Z" fill="#E6CD8E" stroke="#A9853A" strokeWidth=".4"/>
  </g>
}

function House({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return <g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`} strokeLinejoin="round">
    <rect x="-8" y="-4" width="16" height="11" fill="#FFF6E4" stroke="#7A3E36" strokeWidth=".6"/>
    <path d="M-10 -3L-6 -11H6L10 -3Z" fill="#C8645A" stroke="#7A3E36" strokeWidth=".6"/>
    <path d="M-6 -11H6" stroke="#FFFFFF" strokeWidth="1.2" opacity=".9"/>
    <rect x="3" y="-14" width="2.6" height="5" fill="#9A3F37"/>
    <path d="M-5 0h3v3h-3zM2 0h3v3h-3z" fill="#E6CD8E" stroke="#7A3E36" strokeWidth=".4"/>
  </g>
}

function Pine({ x, y, s }: { x: number; y: number; s: number }) {
  return <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`}>
    <ellipse cy="5.5" rx="5" ry="1.6" fill="#16264F" opacity=".1"/>
    <path d="M0 5.5V2" stroke="#7E5F43" strokeWidth="1.3"/>
    <path d="M0 -9L-3.8 -3H-2.2L-5.2 2.6Q0 4.4 5.2 2.6L2.2 -3H3.8Z" fill="#5F8A64" stroke="#3F6A4C" strokeWidth=".5"/>
    <path d="M0 -9L-3.8 -3H-2.2L-5.2 2.6L0 1.6Z" fill="#7FA77C"/>
    <path d="M-2.4 -5L0 -9L2.4 -5Q0 -6 -2.4 -5Z" fill="#FFFFFF"/>
  </g>
}

const sketch = { fill: 'none', stroke: '#16264F', strokeWidth: 1.1, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

export const Artwork = memo(function Artwork() {
  return <svg viewBox="0 0 400 540" preserveAspectRatio="none" className="art" aria-hidden="true">
    <defs>
      {(Object.keys(regions) as Land[]).map(l => <pattern key={l} id={'hatch-' + l} width="5" height="5"
        patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V5" stroke={landTone[l]} strokeWidth=".55" opacity=".32"/>
      </pattern>)}
      <radialGradient id="paperGlow" cx=".5" cy=".45" r=".7">
        <stop offset="0" stopColor="#FFFBF3"/><stop offset="1" stopColor="#F3E7CF"/>
      </radialGradient>
      <linearGradient id="lake" x2="0" y2="1"><stop stopColor="#D6E8EF"/><stop offset="1" stopColor="#B4D3DF"/></linearGradient>
      <linearGradient id="peak" x2="0" y2="1"><stop stopColor="#C98B5E"/><stop offset="1" stopColor="#A0623C"/></linearGradient>
      <linearGradient id="canopy" x1="0" x2="1"><stop stopColor="#E2F0F9"/><stop offset=".5" stopColor="#96C8E6"/><stop offset="1" stopColor="#6F98C2"/></linearGradient>
    </defs>

    {/* 园界以外是纸面装饰，不参与投影和点位计算。 */}
    <g opacity=".7" fill="none" strokeLinecap="round">
      {[[103,62,28],[196,38,34],[271,52,18]].map(([x,y,r],j)=>
        <g key={x} transform={`translate(${x} ${y})`} stroke={j===1?'#BB8838':'#9D7350'}>
          {Array.from({length:16},(_,i)=><g key={i} transform={`rotate(${i*22.5})`}>
            <path d={`M0 ${r*.22}q${r*.06} ${r*.35} 0 ${r*(i%2?.45:.62)}`} strokeWidth=".8"/>
            <circle cy={r*(i%2?.78:1)} r=".85" fill="#FFFFFF" strokeWidth=".4"/>
          </g>)}
        </g>)}
      {[[77,36],[141,45],[163,74],[241,32],[312,77],[64,99],[108,422],[230,444]].map(([x,y])=>
        <path key={x} transform={`translate(${x} ${y})`} d="M0 -5Q.4 -.4 3.5 0Q.4 .4 0 5Q-.4 .4 -3.5 0Q-.4 -.4 0 -5Z" fill="#FFFBF3" stroke="#B88535" strokeWidth=".7"/>)}
    </g>
    <path d={boundary} {...sketch} stroke="#B09A66" strokeWidth=".6" strokeDasharray="2 3" opacity=".45"/>
    {/* 游客区概括线。外侧金色虚线是 OSM 园界，包含后台。 */}
    <path d={smooth(park)} fill="url(#paperGlow)"/>
    <path d={smooth(park)} {...sketch} strokeWidth={1.4}/>
    <path d={smooth(park)} {...sketch} strokeWidth={.5} opacity=".35" transform="translate(1.2 .8)"/>

    {/* 园区水彩色块 + 斜线铅笔纹 */}
    {(Object.entries(regions) as [Land, P[]][]).map(([l, pts]) => <g key={l}>
      <path d={smooth(pts)} fill={landTone[l]} opacity=".2"/>
      <path d={smooth(pts)} fill={`url(#hatch-${l})`}/>
      <path d={smooth(pts)} fill="none" stroke={landTone[l]} strokeWidth="1" strokeDasharray="3 2.5" opacity=".55"/>
    </g>)}

    <path d={buildings} fill="#E1BE91" fillOpacity=".38" stroke="#B28251" strokeWidth=".45" strokeLinejoin="round" opacity=".75"/>
    {waterPaths.map((d,i)=><g key={i} fillRule="evenodd">
      <path d={d} fill="url(#lake)" stroke="#709DAA" strokeWidth=".85" strokeLinejoin="round"/>
      <path d={d} fill="none" stroke="#FFF" strokeWidth=".5" opacity=".76" transform="translate(.5 .65)"/>
    </g>)}
    <path d={rapids} fill="none" stroke="#86B9CD" strokeWidth="3" strokeLinejoin="round"/>
    <path d={rapids} fill="none" stroke="#E7F7FE" strokeWidth=".8" strokeDasharray="6 2"/>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={roads} stroke="#AA8F64" strokeWidth="3.6" opacity=".7"/>
      <path d={roads} stroke="#FFFBF3" strokeWidth="2.65"/>
      <path d={parade} stroke="#DDB770" strokeWidth="1.15" strokeDasharray="1 2"/>
      {[[279,284],[297,306],[172,194],[181,316],[215,266],[164,200]].map(([x,y])=>
        <path key={x} d={`M${x} ${y}q2 -1.6 4 0t4 0t4 0`} stroke="white" strokeWidth=".9"/>)}
    </g>
    {/* 松树（自动避开所有项目点位） */}
    {pines.map(([x, y, s], i) => <Pine key={i} x={x} y={y} s={s}/>)}
    <g transform="translate(93 176) scale(.62) translate(-25 -120)">
    {/* 玩具总动员：暖黄积木 */}
    <g strokeLinejoin="round" stroke="#7A5A10" strokeWidth=".7">
      {[[18, 120, '#E2B54F', 'A'], [30, 120, '#D98B4E', 'B'], [24, 109, '#6F98C2', 'C']].map(([x, y, c, t]) =>
        <g key={t as string} transform={`translate(${x} ${y})`}>
          <path d="M0 0h11v11h-11z" fill={c as string}/>
          <path d="M0 0l3 -3h11l-3 3zM11 0l3 -3v11l-3 3z" fill="#FFF6E4" opacity=".75"/>
          <text x="5.5" y="8.5" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#FFFBF3" stroke="none"
            fontFamily='"Cormorant Garamond",serif'>{t}</text>
        </g>)}
    </g>
    </g>
    <g transform="translate(45 221) scale(.63) translate(-63 -216)">
    {/* 明日世界：流线金属天篷与光带 */}
    <g strokeLinecap="round">
      <path d="M16 236C40 196 82 184 114 194C88 200 52 214 16 236Z" fill="url(#canopy)" stroke="#2F5A86" strokeWidth=".8" opacity=".9"/>
      <path d="M22 228C52 206 88 204 118 214C86 214 54 222 22 228Z" fill="url(#canopy)" stroke="#2F5A86" strokeWidth=".7" opacity=".75"/>
      <path d="M18 238C40 220 76 222 104 232" fill="none" stroke="#96C8E6" strokeWidth="1.4"/>
      <path d="M24 232C48 214 80 212 112 220" fill="none" stroke="#FFFFFF" strokeWidth=".7" opacity=".9"/>
      <g transform="translate(106 322)">
        <path d="M-13 4A13 13 0 0 1 13 4Z" fill="#DDE8F2" stroke="#2F5A86" strokeWidth=".8"/>
        <path d="M-8 4A8 13 0 0 1 8 4M0 -9V4" fill="none" stroke="#6F98C2" strokeWidth=".6"/>
        <circle cy="-10" r="1.3" fill="#C9A55A"/>
      </g>
    </g>
    </g>
    <g transform="translate(250 194) scale(.56) translate(-268 -120)">
    {/* 梦幻世界：玫瑰粉山丘、矿山、飞翔小船 */}
    <g strokeLinejoin="round">
      {[[150, 58, 22], [262, 60, 18], [140, 186, 14]].map(([x, y, r]) =>
        <path key={x} d={`M${x - r} ${y}Q${x} ${y - r * .9} ${x + r} ${y}Z`} fill="#D9A0AE" opacity=".45" stroke="#8F4A5C" strokeWidth=".5"/>)}
      <path d="M244 130L258 96L266 106L276 88L290 130Z" fill="url(#peak)" opacity=".85" stroke="#7E4A27" strokeWidth=".7"/>
      <path d="M258 96L262 104L266 106L270 98L276 88L280 99L274 96L268 106" fill="#FFFFFF" stroke="none"/>
      <path d="M246 128Q262 118 276 124T290 120" fill="none" stroke="#5E3C22" strokeWidth=".7" strokeDasharray="1.5 1.2"/>
      <g transform="translate(123 118) rotate(-8)">
        <path d="M-8 2H8L5 6H-5Z" fill="#7E4A27"/><path d="M0 2V-9" stroke="#5E3C22" strokeWidth=".7"/>
        <path d="M.5 -8L7 0H.5Z" fill="#FFF6E4" stroke="#8F4A5C" strokeWidth=".4"/>
        <path d="M-10 9q4 -2 8 0" fill="none" stroke="#C9A55A" strokeWidth=".6" strokeDasharray="1 1.5"/>
      </g>
      {[[132, 120], [160, 170], [236, 210], [270, 176], [226, 40], [180, 30]].map(([x, y]) =>
        <g key={x + '' + y} fill="#E8A9B8"><circle cx={x} cy={y} r="1.3"/><circle cx={x + 3} cy={y + 1.5} r="1"/><circle cx={x - 2.5} cy={y + 2} r="1"/></g>)}
    </g>
    </g>
    <g transform="translate(276 154) scale(.53) translate(-338 -64)">
    {/* 疯狂动物城：都市橘阶梯天际线 */}
    <g strokeLinejoin="round" stroke="#94531F" strokeWidth=".6">
      {[[290, 30, 12], [304, 44, 12], [318, 22, 14], [334, 38, 11], [347, 16, 13], [362, 34, 12], [376, 26, 12]].map(([x, h, w], i) =>
        <g key={x}>
          <rect x={x} y={64 - h} width={w} height={h} rx="1.2" fill={i % 2 ? '#E9B07D' : '#D98B4E'}/>
          {Array.from({ length: Math.floor(h / 7) }, (_, k) =>
            <path key={k} d={`M${x + 2.5} ${64 - h + 4 + k * 7}h${w - 5}`} stroke="#FFF6E4" strokeWidth="1.1" strokeDasharray="1.6 1.4"/>)}
        </g>)}
      <rect x="306" y="12" width="13" height="7" rx="1" fill="#C3E1F2"/>
      <rect x="350" y="6" width="12" height="6" rx="1" fill="#E6CD8E"/>
      <path d="M284 64H392" stroke="#94531F" strokeWidth=".8"/>
    </g>
    </g>
    <g transform="translate(303 291) scale(.66) translate(-326 -280)">
    {/* 宝藏湾：海盗帆船与木栈道 */}
    <g strokeLinejoin="round">

      <g transform="translate(326 280)">
        <path d="M-17 2H17L11 10H-11Z" fill="#7E4A27" stroke="#4E2E18" strokeWidth=".6"/>
        <path d="M-6 2V-19M4 2V-23M12 2V-12" stroke="#4E2E18" strokeWidth=".8"/>
        <path d="M-5.5 -17Q2 -12 -5.5 -2ZM4.5 -21Q13 -14 4.5 -1ZM12.5 -11Q17 -7 12.5 -1Z" fill="#FFF6E4" stroke="#7E4A27" strokeWidth=".4"/>
        <path d="M4 -23l6 1.6l-6 1.6Z" fill="#B8453A"/>
        <path d="M-20 12q5 -2.4 10 0t10 0t10 0t10 0" fill="none" stroke="#FFFFFF" strokeWidth=".7"/>
      </g>

    </g>
    </g>
    <g transform="translate(316 377) scale(.53) translate(-338 -470)">
    {/* 探险岛：赤陶雷鸣山 + 瀑布 */}
    <g strokeLinejoin="round">
      <path d="M282 470L304 424L314 432L338 386L352 404L362 396L388 470Z" fill="url(#peak)" stroke="#7E4A27" strokeWidth=".8"/>
      <path d="M338 386L330 410L340 404L346 416L352 404Z" fill="#E7C6A6" opacity=".8"/>
      <path d="M338 386L343 394L348 392L352 404L345 399L340 402Z" fill="#FFFFFF"/>
      <path d="M318 440Q322 452 316 466" fill="none" stroke="#C3E1F2" strokeWidth="2.2" strokeLinecap="round"/>
      <path d="M318 440Q322 452 316 466" fill="none" stroke="#FFFFFF" strokeWidth=".7" strokeLinecap="round"/>
      <path d="M296 474q6 -2 12 0t12 0t12 0" fill="none" stroke="#93BCCD" strokeWidth=".8"/>
      <path d="M362 430h20M364 430l3 6M370 430l2 6M376 430l2 6" stroke="#5E3C22" strokeWidth=".6" fill="none"/>
    </g>
    </g>
    <g transform="translate(199 312) scale(.66) translate(-201 -356)">
    {/* 奇想花园：花坛 + 冬日圣诞树 */}
    <g>
      {[[166, 296], [232, 324], [176, 352], [224, 272]].map(([x, y]) => <g key={x + '-' + y}>
        <circle cx={x} cy={y} r="5" fill="#A9C9A4" stroke="#3F6A3D" strokeWidth=".5"/>
        <circle cx={x - 1.6} cy={y - 1} r="1" fill="#D9A0AE"/><circle cx={x + 1.8} cy={y + .6} r="1" fill="#E6CD8E"/>
        <circle cx={x} cy={y + 2} r=".9" fill="#FFFBF3"/>
      </g>)}
      <g transform="translate(201 356)">
        <path d="M0 -15L-5 -7H-3L-7 -1H-4L-8 5H8L4 -1H7L3 -7H5Z" fill="#3F6A4C" stroke="#2C4D37" strokeWidth=".5"/>
        <path d="M-4 -3l8 -2M-6 3l12 -2" stroke="#C9A55A" strokeWidth=".6"/>
        {[[-2, -6, '#B8453A'], [3, -2, '#E6CD8E'], [-4, 1, '#E6CD8E'], [4, 3, '#B8453A']].map(([x, y, c]) =>
          <circle key={x + '' + y} cx={x} cy={y} r=".9" fill={c as string}/>)}
        <path d="M-1 5h2v2.5h-2z" fill="#7E5F43"/>
        <path d="M0 -19l.9 2.2l2.4.2l-1.8 1.5l.6 2.3l-2.1-1.3l-2.1 1.3l.6-2.3l-1.8-1.5l2.4-.2Z" fill="#E6CD8E" stroke="#A9853A" strokeWidth=".3"/>
      </g>
    </g>
    </g>
    <g transform="translate(190 387) scale(.44) translate(-190 -508)">
    {/* 米奇大街：暖砖红欧式屋顶轴线 */}
    {[400, 422, 444, 466].map((y, i) => <g key={y}>
      <House x={175 - i * .6} y={y}/><House x={211 + i * .8} y={y} flip/>
    </g>)}
    <g transform="translate(190 508)" strokeLinejoin="round">
      <path d="M-20 6V-6H-14V6M14 6V-6H20V6" fill="#FFF6E4" stroke="#16264F" strokeWidth=".8"/>
      <path d="M-22 -6Q0 -22 22 -6" fill="none" stroke="#16264F" strokeWidth="2.4"/>
      <path d="M-22 -6Q0 -22 22 -6" fill="none" stroke="#C9A55A" strokeWidth=".9"/>
      <circle cy="-14" r="2.2" fill="#C9A55A"/>
    </g>
    </g>
    <g transform="translate(202 299) scale(.43) translate(-230 -310)">
    {/* 十二朋友园的生肖墙、M 大街购物廊与甜心糖果以地标入图，不占用可核销项目或机位。 */}
    <g stroke="#956835" strokeWidth=".65" fill="#FFF6E4">
      {Array.from({length:12},(_,i)=><rect key={i} x={214+i*3} y={310+Math.sin(i/4)*5} width="2.6" height="5" rx=".7"/>)}
      <path d="M160 441h16v20h-16zM158 441l10-7 10 7zM210 456h15v12h-15zM208 456l9-8 10 8z"/>
      <path d="M164 455v-9l4 5 4-5v9" fill="none" strokeWidth="1.3"/>
      <circle cx="217" cy="461" r="3" fill="#D9A0AE"/>
    </g>
    </g>
    <g transform="translate(190 249) scale(.56) translate(-199 -222)"><Castle/></g>
    <g opacity=".55">
      <path d="M27 447Q51 439 78 449T125 451M254 459Q271 451 299 457T374 452" stroke="#BF9C5B" fill="none" strokeWidth=".7"/>
      {[[49,441,.85],[64,440,1.35],[73,446,.9],[91,447,1.2],[271,450,.88],[294,450,1.45],[307,453,1],[346,451,.76]].map(([x,y,s])=>
        <Pine key={x} x={x} y={y} s={s}/>)}
    </g>
    {/* 冬日雪粒 */}
    <g fill="#FFFFFF">{snow.map(([x, y, r], i) => <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(2)} opacity=".85"/>)}</g>

    {/* 罗盘：放在园区外左下角空白，避开左下角说明胶囊 */}
    <g id="compass" transform={`translate(50 385) rotate(${northAngle})`}>
      <circle r="11" fill="#FFFBF3" stroke="#C9A55A" strokeWidth=".8"/>
      <path d="M0 -9L2.2 0L0 9L-2.2 0Z" fill="#16264F"/><path d="M0 -9L2.2 0H-2.2Z" fill="#C9A55A"/>
      <text y="-13" textAnchor="middle" fontSize="6" fontWeight="700" fill="#8C6A24" fontFamily='"Cormorant Garamond",serif'>N</text>
    </g>
  </svg>
})

// 地图和详情共用游玩目录。图片组件只在用户打开详情时挂载：先读离线缓存，失败再回退原始图源。
export function PhotoArtwork({ asset, label, small = false }: { asset: Asset; label: string; small?: boolean }) {
  const [attempt,setAttempt]=useState(0)
  const local=asset.localPath && withBase(asset.localPath)
  const urls=[...new Set([local,asset.sourceUrl].filter((url): url is string=>!!url))]
  const src=urls[attempt]
  if (asset.status==='verified' && src)
    // CC BY-ND（禁止演绎）只等比缩放展示，不裁切
    return <img key={src} src={src} alt={label} loading="lazy" decoding="async" referrerPolicy="no-referrer"
      className={asset.license?.includes('ND') ? 'noCrop' : undefined}
      onError={e=>{e.currentTarget.hidden=true;setAttempt(attempt+1)}}/>
  return <span className="emptyPic"><ImageIcon size={small?20:23}/>{attempt || asset.status==='broken' ?
    small ? '暂不可用' : '待补齐实拍图 · 图片暂不可用' : small ? '待补齐' : '待补齐实拍图'}</span>
}

export const photoKind = (a: Asset) => a.promo ? '官方宣传图' : a.license?.startsWith('©') ? '官方图' : a.sourceUrl ? '游客实拍' : ''
