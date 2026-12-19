import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, CalendarDays, Camera, Castle, Check, ChevronDown, ChevronRight, ChevronUp,
  Clock3, Gamepad2, List, LockKeyhole, Map as MapIcon, Route, Snowflake, Star, Ticket, Trash2,
  Armchair, RotateCcw, Plus, type LucideIcon } from 'lucide-react'
import { byId, colors, levels, places, statusName } from './places'
import { canRedeem, lands, sessions, sources, trip, validPasses } from './trip'
import { blank, formatTime, key, parseState, redeem } from './storage'
import { ParkMap, effective, used } from './Map'
import { Details, Reference } from './Details'
import type { Place, RouteStop, UserState } from './model'
import './styles.css'

const tabs = ['地图', '优速通', '路线', '活动', '攻略'] as const
type Tab = typeof tabs[number]
const tabIcons = [MapIcon, Ticket, Route, CalendarDays, BookOpen]
const filters = [
  ['rest', '休息区', Armchair], ['game', '付费互动', Gamepad2], ['passes', '优速通', Ticket],
  ['photo', '全园机位', Camera], ['high', '仅高分', Star],
] as const
const initialFilters = { rest: false, game: false, passes: true, photo: false, high: false }

function load() {
  try { return { state: parseState(localStorage.getItem(key)), protected: false } }
  catch { return { state: blank(), protected: true } }
}
function App() {
  const [init] = useState(load)
  const [state, update] = useState(init.state)
  const [warning, warn] = useState(init.protected)
  const [tab, select] = useState<Tab>('地图')
  const [list, setList] = useState(false)
  const [filter, setFilter] = useState(initialFilters)
  const [detail, open] = useState<Place>()
  const main = useRef<HTMLElement>(null)
  useEffect(()=>{ main.current?.scrollTo(0,0) },[tab, list])
  function change(next: UserState) {
    update(next)
    if (init.protected) return
    try { localStorage.setItem(key, JSON.stringify(next)); warn(false) }
    catch { warn(true) }
  }
  function toggleStop(stop: RouteStop) {
    const route = state.route.some(s => s.id===stop.id && s.kind===stop.kind) ?
      state.route.filter(s => s.id!==stop.id || s.kind!==stop.kind) : [...state.route, stop]
    change({ ...state, route })
  }
  function move(i: number, delta: number) {
    const route = [...state.route]
    const [stop] = route.splice(i,1)
    route.splice(i+delta,0,stop)
    change({ ...state, route })
  }
  function navigate(next: Tab) {
    select(next)
    if (next === '地图') setList(false)
  }
  const remaining = validPasses.length-state.redemptions.length
  const visible = places.filter(p=>p.kind==='ride' ? !filter.high || effective(p,state)>=4 : filter[p.kind])
  const passesPage = <>
    <div className="passSummary"><Ticket size={32}/><div><small>{trip.packageName} · {trip.privileges.join(' + ')}</small>
      <h2>剩余 {remaining} / {validPasses.length} 张可用</h2><p>已核销 {state.redemptions.length} 张　·　维修失效 1 张</p></div></div>
    <p className="fine">点右侧勾选记录使用情况，再点可撤销。仅供本机记录，不会向园方核销。</p>
    <button className="notice row w-full text-left" onClick={()=>open(byId.get('zoo'))}><b>热力追踪 · 无快通 · 推荐首冲</b><ChevronRight size={16}/></button>
    <section className="panel">{[...validPasses, ...trip.passes.filter(p=>p.entitlement==='maintenance')].map(pass=>{
      const p = byId.get(pass.placeId)!
      const record = state.redemptions.find(r=>r.placeId===p.id)
      const lock = !canRedeem(p.id)
      return <div className="passRow" key={p.id}>
        <button className="text-left grow" onClick={()=>open(p)}><b>{p.name}</b>
          <small>{lands[p.land]} · {lock?'维修失效 · 禁核销':record?'已核销 '+formatTime(record.redeemedAt):'待核销'}</small></button>
        <button className="tick" role="checkbox" aria-checked={!!record} aria-label={p.name+'核销'} disabled={lock}
          onClick={()=>change(redeem(state,p.id))}>{lock ? <LockKeyhole size={18}/> : record && <Check size={18}/>}</button>
      </div>
    })}</section>
    <h3>雷鸣山漂流 · 协商替换 / 退差备注</h3>
    <p className="fine">向购票方确认是否可以换项目或退差。保存记录不会自动改变权益。</p>
    <textarea aria-label="协商备注" value={state.draft} maxLength={800} placeholder="记录沟通时间、客服答复及替换项目"
      onChange={e=>change({ ...state, draft: e.target.value })}/>
    <button className="primary" disabled={!state.draft.trim()} onClick={()=>change({ ...state, draft:'',
      notes:[{placeId:'rapids',text:state.draft.trim(),at:new Date().toISOString()},...state.notes] })}>保存协商记录</button>
    {state.notes.map(n=><div className="panel note" key={n.at}><small>{formatTime(n.at)} · 上海时间</small><p>{n.text}</p></div>)}
  </>
  const routePage = <>
    <div className="row"><h2>我的路线 · {state.route.length} 站</h2><button className="quiet" onClick={()=>navigate('地图')}><MapIcon size={17}/>看连线</button></div>
    <p className="fine">在项目详情或活动页加入行程，上下调整顺序。地图只连接地点，连线不代表实际步道。</p>
    {!state.route.length && <div className="panel empty"><Route size={40}/><h3>从热力追踪开始？</h3>
      <p>这项不含快通，入园后可优先考虑。</p>
      <button className="primary" onClick={()=>toggleStop({kind:'place',id:'zoo'})}><Plus size={17}/>设为第一站</button></div>}
    {state.route.map((stop,i)=>{
      const p = stop.kind==='place' ? byId.get(stop.id) : undefined
      const show = sessions.find(s=>s.id===stop.id)
      return <div className="panel stop" key={stop.kind+stop.id}>
        <b className="num">{i+1}</b>
        <button className="grow text-left" onClick={()=>p ? open(p) : navigate('活动')}><b>{p?.name ?? show?.name}</b>
          <small>{p ? lands[p.land]+(canRedeem(p.id)?used(p,state)?' · 已核销':' · 优速通':p.id==='zoo'?' · 无快通首冲':'') : '待核时间 · 建议提前 '+show?.leadMinutes+' 分钟'}</small></button>
        <button disabled={!i} aria-label="上移" onClick={()=>move(i,-1)}><ChevronUp size={18}/></button>
        <button disabled={i===state.route.length-1} aria-label="下移" onClick={()=>move(i,1)}><ChevronDown size={18}/></button>
        <button aria-label="移除" onClick={()=>toggleStop(stop)}><Trash2 size={16}/></button>
      </div>
    })}
    <button className="quiet" onClick={()=>{setList(true); select('地图')}}><Plus size={17}/>从列表添加项目</button>
  </>
  const activities = <>
    <h2>12 月 23 日 · 周三</h2>
    <p className="notice">请以当日官方 App 实时场次为准。冬日烟花可能调整或取消，周年尾声与幻影秀请一并核对。</p>
    <p className="fine">下面是候选活动，按主题排列。提前量为个人占位建议，未包含步行时间。</p>
    {sessions.map(s=>{
      const added = state.route.some(v=>v.kind==='show' && v.id===s.id)
      return <section key={s.id} className="panel show">
        <div className="row"><b>{s.name}</b><button aria-pressed={added} className="quiet shrink-0" onClick={()=>toggleStop({kind:'show',id:s.id})}>{added?<Check size={16}/>:<Plus size={16}/>}{added?'已加入':'路线'}</button></div>
        <p>{s.venue} · 建议提前 {s.leadMinutes} 分钟</p><small className="flex items-center gap-1"><Clock3 size={13}/>{s.at ?? '待按官方 App 当日日历核对'}</small>
      </section>
    })}<Reference source={sources.shows}/><Reference source={sources.winter}/>
  </>
  const guides = <>
    <h2>行前与现场清单</h2>
    {[
      ['入园与快通', '33VIP 包含免排队入园，具体入口、集合与核销方式请向购票方确认。不要据此推断可以提前入园。热力追踪不在套餐内。'],
      ['买玩偶前先看规则', '官方 App 没有可依赖的常态“首次入园选区域抽奖打折买娃娃”福利。特选商品抽签通常是购买资格，优惠中心和套票券另有门槛。节庆活动需看当期公告，热门达菲款不预设有折扣，年卡优惠另看适用范围。'],
      ['冬日保暖与饮水', '备好防风外套、手套和充电宝。等夜秀前先安排室内休息。免费直饮水点可查官方 App，餐厅能否提供免费冰水请现场询问。'],
      ['如何读地图', '双指捏合、双击空白或使用按钮缩放。全园视角聚焦主要项目，切换列表可查看全部。优速通开关控制票角标，仅高分显示 4–5 分项目。休息、互动和机位独立显示。'],
      ['默认分从哪里来', '18 个乘坐项目参考 Disney Park Nerds 的推荐层级，从“必玩”到“排队短再玩”映射 5 至 1 分。其余 13 项结合公开体验评述和冬日适宜程度给出建议。每项出处见详情底部，分值不代表游客平均分或海报星级。'],
    ].map(([title,body])=><section className="panel guide" key={title}><b>{title}</b><p>{body}</p></section>)}
    <h3>资料出处 · 2026-12-19 核对</h3>
    <div className="sources">{Object.values(sources).map(source=><Reference source={source} key={source.url}/>)}</div>
    <p className="fine">个人游园手册 · 非官方服务。点位为示意，开放情况与排队入口以现场为准。</p>
  </>
  const mapPage = <>
    <div className="filters">{filters.map(([id,label,Icon])=>
      <button key={id} title={id==='passes'?'显示或隐藏优速通角标':label} aria-pressed={filter[id]}
        onClick={()=>setFilter({...filter,[id]:!filter[id]})}><Icon size={13} strokeWidth={2.3}/>{label}</button>)}</div>
    {list ? <main className="list" ref={main}>
      <div className="row"><b>{visible.length} 个地点</b><button className="quiet" onClick={()=>change({...state,scores:{}})}><RotateCcw size={14}/>全部恢复默认分</button></div>
      {visible.map(p=>{
        const n = effective(p,state)
        const locked = p.status==='maintenance'
        return <button className="placeCard" key={p.id} data-place={p.id} data-score={n} onClick={()=>open(p)}
          style={{background:locked?'#e5e9ec':n?colors[n]:'#fff',color:!locked && n>=3?'white':'#153157'}}>
          <b className="grade">{locked?'修':n||<FlagIcon kind={p.kind}/>}</b>
          <span className="grow text-left"><b>{p.name}</b><small>{lands[p.land]} · {p.id==='zoo'?'无快通 · 推荐首冲':locked?'停运维修':
            filter.passes && canRedeem(p.id) ? used(p,state)?'✓ 已核销':'优速通可用' : p.kind==='game'?'额外付费 · '+(p.source?'当日待核':'项目待核'):statusName[p.status]}</small></span>
          <ChevronRight size={18}/>
        </button>
      })}
      {!visible.length && <p>当前没有符合条件的地点，请调整筛选。</p>}
    </main> : <ParkMap visible={visible} open={open} passes={filter.passes} reveal={filter.high} state={state}/>}
    <div className="legend"><b>想玩程度</b><div className="swatches">{levels.map(n=><span key={n} style={{background:colors[n],color:n<3?'#14375f':'white'}}>{n}</span>)}</div>
      <button className="switch" onClick={()=>setList(!list)}>{list?<MapIcon size={16}/>:<List size={17}/>}{list?'地图':'列表'} · {visible.filter(p=>p.kind==='ride').length}</button>
    </div>
  </>
  return <div className="app">
    <header><div className="logo"><Castle size={26}/><Snowflake size={12}/></div>
      <div className="grow"><h1>{tab==='地图'?'上海迪士尼':tab}</h1><small>{trip.date.replaceAll('-', '.')} {trip.weekday} · 十周年冬日季</small></div>
      <button className="wallet" onClick={()=>navigate(tab==='优速通'?'地图':'优速通')}>
        {tab==='优速通'?<><MapIcon size={17}/>地图</>:<><Ticket size={18}/>剩余 {remaining} 张</>}</button>
    </header>
    {warning && <div role="alert" className="notice">存档无法读取或保存。本次修改仅暂存于当前页面。</div>}
    {tab==='地图' ? mapPage : <main ref={main} className="content">
      {tab==='优速通'?passesPage:tab==='路线'?routePage:tab==='活动'?activities:guides}
    </main>}
    <nav>{tabs.map((name,i)=>{
      const Icon = tabIcons[i]
      return <button key={name} aria-current={tab===name?'page':undefined} onClick={()=>navigate(name)}><Icon size={22} strokeWidth={tab===name?2.5:1.9}/>{name}</button>
    })}</nav>
    {detail && <Details p={detail} state={state} close={()=>open(undefined)} change={change}
      toggleRoute={()=>toggleStop({ kind:'place',id:detail.id })}/>}
  </div>
}
function FlagIcon({kind}:{kind:Place['kind']}) {
  const Icon: LucideIcon = kind==='rest'?Armchair:kind==='game'?Gamepad2:Camera
  return <Icon size={16}/>
}
createRoot(document.getElementById('root')!).render(<App/>)
