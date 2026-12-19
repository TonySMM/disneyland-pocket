import { memo, useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import type { Asset } from './model'

const roads = [
  'M191 521 Q182 443 195 357 C99 345 82 221 151 196 Q187 167 241 204 C302 243 295 344 195 357',
  'M191 366 Q128 380 91 320 Q-2 260 68 163 C99 135 102 211 139 209',
  'M68 163 Q14 85 91 66 Q126 50 151 78 Q237 2 272 86 Q334 15 363 87 Q362 141 305 154 L258 207',
  'M151 78 Q98 126 144 164 L151 196 M272 86 Q286 164 242 204',
  'M305 154 C390 151 397 286 341 311 Q273 331 273 281 M341 311 C386 355 370 449 300 455 Q241 450 241 344',
  'M191 482 Q143 470 151 418 Q154 390 191 391 Q228 387 231 421 Q233 474 191 482',
  'M195 357 L196 233 M133 301 Q193 328 270 309 M117 268 Q196 298 278 266',
]
const groves = [[15,151],[110,50],[241,31],[277,47],[363,124],[298,177],[129,177],[22,286],[112,328],[95,366],[248,387],[257,461],[364,335],[334,464],[110,415],[236,484],[140,492],[308,310],[379,235],[21,195],[95,206],[197,119],[315,30],[148,18],[80,44],[142,377],[53,347],[345,148],[374,185],[277,108],[104,274],[367,443]]
const houses = [[139,406],[147,428],[148,450],[162,467],[229,405],[229,428],[228,451],[218,466],[164,399],[208,399],[296,193],[315,174],[367,202],[121,120],[252,91],[137,60],[81,117],[63,71]]
const trees = [[0,0,1],[-8,7,.8],[9,6,.85],[2,12,.92],[-11,-2,.65],[12,-5,.65]]
const Castle = () => <g transform="translate(197 225)" strokeLinejoin="round">
  <ellipse rx="48" ry="13" fill="#689bb3" opacity=".18"/>
  <path d="M-46 4H46L37 11H-36Z" fill="#d9aaa3"/>
  <path d="M-31 3V-26H-12V-42H11V-26H30V3Z" fill="#fff7da" stroke="#c58786"/>
  {[[0,-42,1.18],[-12,-27,.83],[13,-31,.91],[-25,-13,.78],[25,-16,.83],[-35,-3,.64],[35,-3,.64]].map(([x,y,s])=>
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M-6 0V${(3-y)/s}H6V0`} fill="#f3bba3" stroke="#c37e7a" strokeWidth=".7"/>
      <path d={`M-5 0V${(2-y)/s}H1V0`} fill="#fff0cf"/>
      <path d="M-8 1L-5 -5L0 -24L5 -5L8 1Z" fill="#4660a3" stroke="#394777" strokeWidth=".8"/>
      <path d="M-6 0L0 -22L-1 -2Z" fill="#7cabe5"/>
      <path d="M0 -23V-29L7 -27L0 -25" stroke="#d49932" strokeWidth="1" fill="#ffc748"/>
      <path d="M-2 9V5Q0 1 2 5V9Z" fill="#715594"/>
    </g>)}
  <path d="M-15 3V-12L0 -26L15 -12V3" fill="#f8c39a" stroke="#ba7d7d"/>
  <path d="M-17 -10L0 -27L17 -10" stroke="#425999" strokeWidth="3" fill="none"/>
  <circle cy="-14" r="3.5" fill="#fff4c2" stroke="#cf9245"/>
  <path d="M-5 4V-3Q0 -13 5 -3V4" fill="#705284"/>
</g>

export const Artwork = memo(function Artwork() {
  return <svg viewBox="0 0 400 540" className="art" aria-hidden="true">
    <defs>
      <linearGradient id="water" x2=".4" y2="1"><stop stopColor="#aee8f6"/><stop offset="1" stopColor="#78c9eb"/></linearGradient>
      <linearGradient id="park" x2=".25" y2="1"><stop stopColor="#dff4d8"/><stop offset="1" stopColor="#b1dfc4"/></linearGradient>
      <pattern id="wave" width="31" height="24" patternUnits="userSpaceOnUse"><path d="M3 5q4 2 8 0m7 11q4 2 8 0" fill="none" stroke="#fff" opacity=".45" strokeWidth="1.6"/></pattern>
      <g id="pine"><ellipse cy="5" rx="6" ry="3" fill="#439480" opacity=".28"/><path d="M0 6V0" stroke="#957e66" strokeWidth="1.8"/><path d="M0 -10L-5 -2H-3L-7 4Q0 7 7 4L3 -2H5Z" fill="#53ac91"/><path d="M0 -10L-5 -2H-3L-7 4L0 2Z" fill="#81cba0"/><path d="M-3 -5L0 -10L3 -5L0 -6Z" fill="white"/></g>
      <g id="home"><path d="M-7 -4H7V6H-7Z" fill="#fff1ca" stroke="#c78c71" strokeWidth=".8"/><path d="M-9 -3L-6 -10H5L9 -3Z" fill="currentColor"/><path d="M-5 -10H5" stroke="white" strokeWidth="1.6"/><path d="M-4 1H-2V5H-4ZM2 0H5V3H2Z" fill="#99788a"/></g>
    </defs>
    <path d="M-10 171Q-9 64 65 40Q116 18 186 19Q253 -13 305 25Q373 6 400 72V439Q369 486 284 476Q251 466 233 494Q188 540 125 485Q91 439 93 392Q98 367 50 349Q-5 331 -10 288Z" fill="url(#park)" stroke="#99d6b6" strokeWidth="5"/>
    <g stroke="#fff" strokeWidth="2.7" strokeOpacity=".67">
      <path d="M27 145Q4 85 74 55L113 62L97 141L66 166Z" fill="#ffe29c"/>
      <path d="M102 144L118 63Q218 -4 273 60Q291 158 242 202L199 228L137 198Z" fill="#fadce8"/>
      <path d="M269 79Q307 2 368 49Q403 125 305 155L279 130Z" fill="#d9d5f9"/>
      <path d="M308 155Q405 146 389 254Q388 309 335 319L275 282L254 210Z" fill="#f8dfb1"/>
      <path d="M266 311L348 306Q394 346 352 435Q296 498 240 435L243 354Z" fill="#c1df98"/>
      <path d="M92 320Q-6 304 29 203L71 157L132 204L115 286Z" fill="#b9defa"/>
      <path d="M123 243Q165 179 252 226Q325 313 212 363Q113 362 123 243Z" fill="#b3e7bf"/>
      <path d="M149 364Q189 348 231 365L242 449Q194 520 138 461Z" fill="#ffd4be"/>
    </g>
    <g fill="url(#water)" stroke="#fff8da" strokeWidth="3">
      <path id="bay" d="M286 225Q300 203 324 226Q372 219 373 258Q367 290 322 285Q285 302 287 268Q311 254 286 225Z"/>
      <path d="M124 191Q149 148 174 169L208 156Q246 151 248 186Q246 215 201 224T124 191Z"/>
      <path d="M290 376Q344 335 355 370Q366 395 337 417T270 412Q323 415 328 388Q335 372 290 376Z"/>
      <ellipse cx="203" cy="333" rx="22" ry="13"/>
    </g>
    <use href="#bay" fill="url(#wave)"/>
    {['#d2bd9c','#fff7e3'].map((c,i)=><g key={c} stroke={c} strokeWidth={i?7:9} strokeLinecap="round" fill="none">
      {roads.map(d=><path key={d} d={d}/>)}
      <circle cx="195" cy="274" r="20"/><circle cx="191" cy="451" r="12"/>
    </g>)}
    <g fill="#a9dcf5" stroke="white" strokeWidth="1.5"><circle cx="195" cy="274" r="10"/><circle cx="191" cy="451" r="7"/></g>
    {groves.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
      {trees.map(([tx,ty,s],j)=><use key={j} href="#pine" transform={`translate(${tx} ${ty}) scale(${s})`}/>)}
    </g>)}
    {houses.map(([x,y],i)=><use key={i} href="#home" color={['#ce7271','#638adb','#f3a247'][i%3]} transform={`translate(${x} ${y}) rotate(${i%2?9:-8})`}/>)}
    <g transform="translate(65 244) rotate(-27)" fill="none" strokeWidth="4">
      <ellipse rx="37" ry="16" stroke="#6489ce"/><ellipse rx="32" ry="12" stroke="white"/>
      <ellipse rx="19" ry="29" stroke="#79aff0" transform="rotate(-25)"/>
    </g>
    <g transform="translate(332 266) rotate(10)"><path d="M-19 1H19L12 9H-11Z" fill="#925444"/><path d="M0 -24V4M-10 -14V1" stroke="#7b493b" strokeWidth="2"/><path d="M2 -21L15 -3H2ZM-2 -17L-13 -3H-2Z" fill="#fff5da"/><path d="M0 -24L9 -21L0 -19Z" fill="#e35743"/></g>
    <g transform="translate(337 403)"><path d="M-32 12L-19 -15L-10 -4L6 -39L31 11Z" fill="#b38361"/><path d="M6 -39L-5 -9L6 -16L12 -6L22 -1Z" fill="#eac094"/><path d="M2 -29L6 -39L12 -27Z" fill="white"/></g>
    <g fill="#8793d3" stroke="#faf6ff" strokeWidth="1.5">{[18,31,24,37,16].map((h,i)=><rect key={i} x={299+i*12} y={113-h} width="11" height={h} rx="3"/>)}</g>
    <Castle/>
    <g transform="translate(190 489)" fill="#f9be68" stroke="#bb7753"><path d="M-23 2V-8H23V2H18V-4H-18V2Z"/><path d="M-27 -8L-19 -14L-12 -8L0 -17L12 -8L19 -14L27 -8Z" fill="#7492c8"/></g>
    <g className="areaNames" textAnchor="middle">
      {[[158,39,'梦幻世界'],[333,42,'疯狂动物城'],[65,165,'玩具总动员'],[53,187,'明日世界'],[344,163,'宝藏湾'],[194,257,'奇想花园'],[321,327,'探险岛'],[190,384,'米奇大街'],[190,509,'乐园入口']].map(([x,y,label])=>
        <text key={label} x={x} y={y}>{label}</text>)}
    </g>
  </svg>
})

// 地图和详情共用游玩目录。图片组件只在用户打开详情时挂载。
export function PhotoArtwork({ asset, label }: { asset: Asset; label: string }) {
  const [attempt,setAttempt]=useState(0)
  const local=asset.localPath && import.meta.env.BASE_URL+asset.localPath.replace(/^\//,'')
  const urls=[...new Set([local,asset.sourceUrl].filter((url): url is string=>!!url))]
  const src=urls[attempt]
  if (asset.status==='verified' && src)
    return <img key={src} src={src} alt={label} referrerPolicy="no-referrer"
      onError={e=>{e.currentTarget.hidden=true;setAttempt(attempt+1)}}/>
  return <span className="emptyPic"><ImageIcon size={23}/>{attempt || asset.status==='broken' ?
    '待补齐实拍图 · 图片暂不可用' : '待补齐实拍图（阶段 4 填入）'}</span>
}
