import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, CalendarDays, Camera, Check, ChevronRight, Images,
  Gamepad2, Theater, List, LockKeyhole, Map as MapIcon, Route, Snowflake, Star, Ticket,
  Armchair, RotateCcw, Sparkles, type LucideIcon } from 'lucide-react'
import { byId, levels, places, statusName } from './places'
import { Name, scoreRamp, scoreName } from './theme'
import { canRedeem, lands, sources, sessions, trip, validPasses } from './trip'
import { blank, formatTime, key, parseState, redeem } from './storage'
import { ParkMap, effective, used } from './Map'
import { Details, Reference, Rich } from './Details'
import type { MapPoint, UserState } from './model'
import { Activities, FireworkDetails, RoutePage, ShowDetails, Summary } from './PlanningPages'
import { fireworks } from './fireworks'
import { eggs } from './pointers'
import { PosesPage } from './Poses'
import { Backup } from './Backup'
import { GuideChecklist } from './GuideChecklist'
import { QuickCard } from './QuickCard'
import { activePlan, allowed, toggle } from './planning'
import './styles.css'
import './planning.css'
import './disney-theme.css'

// 第 5 个 Tab：默认「姿势模板」，原攻略内容全部收进「攻略清单」分段
const tabs = ['地图', '优速通', '路线', '活动', '拍照'] as const
type Tab = typeof tabs[number]
const tabIcons = [MapIcon, Ticket, Route, CalendarDays, Camera]
const filters = [
  ['show', '活动', Theater], ['firework', '烟花位', Sparkles], ['rest', '休息区', Armchair], ['game', '付费互动', Gamepad2], ['passes', '优速通', Ticket],
  ['photo', '全园机位', Camera], ['high', '仅高分', Star],
] as const
// 烟花位默认开启：一进地图就能看到 4 个看烟花位置，点胶囊即可隐藏
const initialFilters = { show: false, firework: true, rest: false, game: false, passes: true, photo: false, high: false }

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
  const [category,setCategory]=useState('')
  const [linking,setLinking]=useState(false)
  const [photoView,setPhotoView]=useState<'poses'|'guide'>('poses')
  const [hint,setHint]=useState('')
  const protectedData=useRef(init.protected)
  const [detail, open] = useState<MapPoint>()
  const main = useRef<HTMLElement>(null)
  useEffect(()=>{ main.current?.scrollTo(0,0) },[tab, list])
  function change(next: UserState) {
    update(next)
    if (protectedData.current) return
    try { localStorage.setItem(key, JSON.stringify(next)); warn(false) }
    catch { warn(true) }
  }
  function commit(next:UserState) {
    try { localStorage.setItem(key,JSON.stringify(next)) }
    catch { return false }
    protectedData.current=false
    update(next);warn(false)
    return true
  }
  function pick(p:MapPoint) {
    if (!linking || p.kind==='firework') { open(p);return }
    const stop = p.kind==='show' ? {kind:'show' as const,id:p.id} : {kind:'place' as const,id:p.id}
    if (!allowed(stop)) { setHint(p.short+'暂停开放，先选其他项目吧');return }
    const next=toggle(state,stop)
    change(next)
    const added=activePlan(next).stops.length>activePlan(state).stops.length
    setHint(added ? '已加入 '+p.short+(p.id==='zoo'?' · 无快通 · 建议首冲':'') : '已移除 '+p.short)
  }
  function navigate(next: Tab) {
    select(next);setHint('');setLinking(false)
    if (next === '地图') setList(false)
  }
  const remaining = validPasses.length-state.redemptions.length
  // 全园机位暂时清空：筛选胶囊保留为空入口，打开时只给一句轻提示
  const photoEmpty = filter.photo && !places.some(p=>p.kind==='photo')
  const visible = [...places,...sessions,...fireworks].filter(p=>{
    if (p.kind==='show') return filter.show && (!category || p.category===category)
    if (p.kind==='firework') return filter.firework
    return p.kind==='ride' ? !filter.high || effective(p,state)>=4 : filter[p.kind]
  })
  const passesPage = <>
    <div className="passSummary ticketCard">
      <div className="ticketMain"><small>✦ {trip.packageName} · 尊享游园</small>
        <strong className="ticketTitle">{trip.date.replaceAll('-', '.')} <em>{trip.weekday}</em></strong>
        <ul>{trip.privileges.map(v=><li key={v}><Check size={12} strokeWidth={3}/>{v}</li>)}</ul>
        <p>已核销 {state.redemptions.length} 张 · 维修失效 1 张</p></div>
      <div className="ticketStub"><h2 aria-label={'剩余 '+remaining+' / '+validPasses.length+' 张可用'}><b>{remaining}</b><span>/ {validPasses.length}</span></h2><small>张可用</small></div>
    </div>
    <p className="fine">点右侧勾选记录使用情况，再点可撤销。仅供本机记录，不会向园方核销。</p>
    <button className="notice rushNotice row w-full text-left" onClick={()=>open(byId.get('zoo'))}><i className="seal" aria-hidden="true">首冲</i><b className="grow">热力追踪 · 无快通 · 推荐首冲</b><ChevronRight size={16}/></button>
    <section className="panel">{[...validPasses, ...trip.passes.filter(p=>p.entitlement==='maintenance')].map(pass=>{
      const p = byId.get(pass.placeId)!
      const record = state.redemptions.find(r=>r.placeId===p.id)
      const lock = !canRedeem(p.id)
      return <div className={'passRow'+(lock?' locked':record?' used':'')} key={p.id}>
        <button className="text-left grow" onClick={()=>open(p)}><b><Name text={p.name}/></b>
          <small>{lands[p.land]} · {lock?'维修失效 · 禁核销':record?'已核销 '+formatTime(record.redeemedAt):'待核销'}</small></button>
        <button className="tick" role="checkbox" aria-checked={!!record} aria-label={p.name+'核销'} disabled={lock}
          onClick={()=>change(redeem(state,p.id))}>{lock ? <LockKeyhole size={18}/> : record && <Check size={18}/>}</button>
        {record && <i className="stamp" aria-hidden="true">已核销</i>}{lock && <i className="stamp lockStamp" aria-hidden="true">停运</i>}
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
  const routePage = <RoutePage state={state} change={change} open={open}
    map={()=>{navigate('地图');setLinking(true)}} list={()=>{navigate('地图');setList(true)}}
    shows={()=>navigate('活动')}/>
  const activities = <Activities state={state} change={change}/>
  const guides = <>
    <QuickCard/>
    <section className="panel eggs" aria-labelledby="eggs-title">
      <b id="eggs-title" className="eggsHead"><i aria-hidden="true">✦</i>隐藏小彩蛋与近道</b>
      <ul>{eggs.map(([k,v])=><li key={k}><i className="tag">{k}</i><span><Rich text={v}/></span></li>)}</ul>
    </section>
    <GuideChecklist state={state} change={change}/>
    <Backup state={state} commit={commit}/>
    {[
      ['入园与快通', '33VIP 包含免排队入园，具体入口、集合与核销方式请向购票方确认。不要据此推断可以提前入园。热力追踪不在套餐内。'],
      ['买玩偶前先看规则', '官方 App 没有可依赖的常态“首次入园选区域抽奖打折买娃娃”福利。特选商品抽签通常是购买资格，优惠中心和套票券另有门槛。节庆活动需看当期公告，热门达菲款不预设有折扣，年卡优惠另看适用范围。'],
      ['冬日保暖与饮水', '备好防风外套、手套和充电宝。等夜秀前先安排室内休息。免费直饮水点可查官方 App，餐厅能否提供免费冰水请现场询问。'],
      ['如何读地图', '单指拖动平移，双指捏合或右上角按钮缩放。全园视角聚焦主要项目，切换列表可查看全部。优速通开关控制票角标，仅高分显示 4–5 分项目。烟花位默认显示 4 个看烟花位置，点胶囊可隐藏；活动、休息区、付费互动可单独打开，当前路线各站始终保留。密集处的圆点会错开，放大查看位置。全园机位暂时留空，等你提供机位与样例图后再加入。详情抽屉向下滑即可关闭。'],
      ['默认分从哪里来', '18 个乘坐项目参考 Disney Park Nerds 的推荐层级，从“必玩”到“排队短再玩”映射 5 至 1 分。其余 13 项结合公开体验评述和冬日适宜程度给出建议。每项出处见详情底部，分值不代表游客平均分或海报星级。'],
    ].map(([title,body])=><section className="panel guide" key={title}><b><i aria-hidden="true">✦</i>{title}</b><p>{body}</p></section>)}
    <h3>资料出处 · 2026-12-19 至 12-20 核对</h3>
    <div className="sources">{Object.values(sources).map(source=><Reference source={source} key={source.url}/>)}</div>
    <p className="fine">个人游园手册 · 非官方服务。点位为示意，开放情况与排队入口以现场为准。</p>
  </>
  const mapPage = <>
    <div className="filters">{filters.map(([id,label,Icon])=>
      <button key={id} data-filter={id} title={id==='passes'?'显示或隐藏优速通角标':label} aria-pressed={filter[id]}
        onClick={()=>{if(id==='show') setCategory('');setFilter({...filter,[id]:!filter[id]})}}><Icon size={13} strokeWidth={2.3}/>{label}</button>)}</div>
    {linking && !list && <div className="linkSummary">
      <Summary state={state}/>
      <small role="status">{hint || activePlan(state).name+' · 点选加站，再点移除'} · 园区方位估算</small>
    </div>}
    {list ? <main className="list" ref={main}>
      <div className="row"><b>{visible.length} 个地点</b><button className="quiet" onClick={()=>change({...state,scores:{}})}><RotateCcw size={14}/>全部恢复默认分</button></div>
      {visible.map(p=>{
        const n = effective(p,state)
        const locked = p.status==='maintenance'
        const tone=n && !locked ? scoreRamp[n as keyof typeof scoreRamp] : undefined
        return <button className={'placeCard'+(locked?' locked':'')+(p.kind!=='ride'?' '+p.kind:'')} key={p.id} data-place={p.id} data-score={n} onClick={()=>open(p)}>
          <b className={'grade'+(n===5?' top':'')} style={tone?{background:tone.fill,color:tone.fg,boxShadow:`0 0 0 ${tone.ringW}px ${tone.ring}`}:undefined}>{locked?'修':n||(p.kind==='firework'?'烟'+p.n:<FlagIcon kind={p.kind}/>)}</b>
          <span className="grow text-left"><b>{p.name}</b><small>{lands[p.land]} · {p.id==='zoo'?'无快通 · 推荐首冲':locked?'停运维修':
            filter.passes && canRedeem(p.id) ? used(p,state)?'✓ 已核销':'优速通可用' : p.kind==='show' ? state.shows[p.id].at || '场次待核对' : p.kind==='firework' ? '看烟花位置 '+p.n+' · '+p.tip : p.kind==='game'?'额外付费 · '+(p.source?'当日待核':'项目待核'):statusName[p.status]}</small></span>
          <ChevronRight size={18}/>
        </button>
      })}
      {!visible.length && <p>当前没有符合条件的地点，请调整筛选。</p>}
      {photoEmpty && <p className="fine emptyPhoto">暂无全园机位 · 待你提供机位与样例图</p>}
    </main> : <ParkMap visible={visible} open={pick} linking={linking} passes={filter.passes} reveal={filter.high} state={state} frozen={!!detail}/>}
    <div className="legend">
      {!list && <button className="linkToggle" aria-pressed={linking} onClick={()=>{setLinking(!linking);setHint('')}}><Route size={16}/>{linking?'结束连线':'连线模式'}</button>}
      {/* 全园机位为空时，图例位置换成一句轻提示：不压地图上任何图钉 / 标牌，也不改变地图高度 */}
      {photoEmpty && !list ? <small className="legendNotice" role="status"><span>暂无全园机位 · </span><span>待你提供机位与样例图</span></small> : filter.show ?
        <select className="activityFilter" aria-label="筛选活动类别" value={category} onChange={e=>setCategory(e.target.value)}>
          <option value="">全部活动 · {sessions.length}</option>
          <option value="theatre">剧场与舞台</option><option value="parade">花车巡游</option>
          <option value="night">灯光与烟花</option><option value="meet">见面会</option><option value="street">街头演出</option>
        </select> : <>
      <b>{list?'想玩程度':'评分'}</b><div className="swatches" title="分越高颜色越深">{levels.map(n=><span key={n} title={scoreName[n]} className={n===5?'top':''} style={{background:scoreRamp[n].fill,color:scoreRamp[n].fg}}>{n}</span>)}</div></>}
      <button className="switch" onClick={()=>setList(!list)}>{list?<MapIcon size={16}/>:<List size={17}/>}{list?'地图':'列表'} · {visible.length}</button>
    </div>
  </>
  return <div className="app" data-tab={tab}>
    <header><div className="logo" aria-hidden="true"><b>10</b><small>WINTER</small><Snowflake size={10}/></div>
      <div className="grow title"><h1>{tab==='地图'?'上海迪士尼 · 冬日导览':tab==='拍照'?(photoView==='poses'?'拍照姿势模板':'攻略清单'):tab}</h1><small>10 周年 · {trip.date.slice(5).replace('-', '.')} {trip.weekday} · 奇幻冬日季</small></div>
      <button className="wallet" onClick={()=>navigate(tab==='优速通'?'地图':'优速通')}>
        {tab==='优速通'?<><MapIcon size={17}/>地图</>:<><Ticket size={16}/>剩余 <b>{remaining}</b> 张</>}</button>
      <span className="flakes" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i}/>)}</span>
    </header>
    {warning && <div role="alert" className="notice">存档无法读取或保存。本次修改仅暂存于当前页面。</div>}
    {tab==='地图' ? mapPage : <main ref={main} className="content">
      {tab==='优速通'?passesPage:tab==='路线'?routePage:tab==='活动'?activities:<>
        <div className="segCtl photoSeg" role="tablist" aria-label="拍照与攻略">
          <button role="tab" aria-selected={photoView==='poses'} onClick={()=>{setPhotoView('poses');main.current?.scrollTo(0,0)}}><Images size={15}/>姿势模板</button>
          <button role="tab" aria-selected={photoView==='guide'} onClick={()=>{setPhotoView('guide');main.current?.scrollTo(0,0)}}><BookOpen size={15}/>攻略清单</button>
        </div>
        {photoView==='poses' ? <PosesPage/> : guides}
      </>}
    </main>}
    <nav>{tabs.map((name,i)=>{
      const Icon = tabIcons[i]
      return <button key={name} aria-current={tab===name?'page':undefined} onClick={()=>navigate(name)}><span className="tabIcon"><Icon size={21} strokeWidth={tab===name?2.3:1.7}/></span>{name}</button>
    })}</nav>
    {detail?.kind==='show' ? <ShowDetails s={detail} state={state} change={change} close={()=>open(undefined)}/> :
      detail?.kind==='firework' ? <FireworkDetails key={detail.id} f={detail} state={state} change={change} close={()=>open(undefined)} show={open}/> : detail && <Details p={detail} state={state} close={()=>open(undefined)} change={change}
      toggleRoute={()=>change(toggle(state,{ kind:'place',id:detail.id }))}/>}
  </div>
}
function FlagIcon({kind}:{kind:MapPoint['kind']}) {
  const Icon: LucideIcon = kind==='show'?Theater:kind==='firework'?Sparkles:kind==='rest'?Armchair:kind==='game'?Gamepad2:Camera
  return <Icon size={16}/>
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js', { scope: import.meta.env.BASE_URL }).catch(()=> {
    const notice=document.createElement('p')
    notice.className='offlineError'
    notice.textContent='离线准备失败，请联网刷新后再试。'
    document.body.appendChild(notice)
  })
}
// iOS 主屏幕独立模式 + 半透明状态栏时，WebKit 的 100vh/100dvh 会少算状态栏高度（≈59pt），
// 整个 App 提前结束、底部露出一条空白。仅在 iOS standalone 下按整块屏幕高度修正。
function fitHeight() {
  const root = document.documentElement.style
  if ((navigator as Navigator & { standalone?: boolean }).standalone !== true) { root.removeProperty('--app-h'); return }
  const portrait = innerHeight >= innerWidth
  const full = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
  root.setProperty('--app-h', Math.max(innerHeight, full) + 'px')
}
fitHeight()
addEventListener('resize', fitHeight)
addEventListener('orientationchange', fitHeight)
createRoot(document.getElementById('root')!).render(<App/>)
