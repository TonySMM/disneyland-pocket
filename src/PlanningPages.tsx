import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronRight, Clock3, Map as MapIcon, Plus, Route, RotateCcw, RotateCw, Trash2, X, Copy, Theater } from 'lucide-react'
import { activePlan, addPlinko, departure, needsPlinko, officialId, removePlan, reorder, savePlan, stats, toggle, warnings, withStops } from './planning'
import { canRedeem, lands, sessions, sources, showById, trip } from './trip'
import { byId } from './places'
import type { FireworkSpot, MapPoint, ShowSession, ShowChoice, UserState } from './model'
import { Dialog, Pointers, Reference } from './Details'
import { bearing } from './fireworks'
import { FileLink } from './Backup'
import { calendar } from './calendar'
import { Name } from './theme'

interface Props { state: UserState; change:(state:UserState)=>void }

export function Summary({state}:{state:UserState}) {
  const {count,passes,crossings,min,max}=stats(state)
  return <div className="summary" aria-live="polite">
    <span><b>{count}</b> 站</span><span>可用快通 <b>{passes}</b></span>
    <span>跨区 <b>{crossings}</b> 次</span><span>步行 <b>{max?min+'–'+max:'0'}</b> 分</span>
  </div>
}
function Conflicts({state}:{state:UserState}) {
  const messages=warnings(state)
  if (!messages.length) return null
  return <section role="status" className="notice conflicts">
    <b>留意赶场时间 · {messages.length} 处</b>
    <p>{messages[0]}</p>
    {messages.length>1 && <details><summary>另有 {messages.length-1} 处提醒</summary>
      {messages.slice(1).map(message=><p key={message}>{message}</p>)}</details>}
    <small>按当前路线和“我要看”检查。临近判断预留估算步行加 15 分钟缓冲，未计算演出时长、排队及游玩时间。</small>
  </section>
}

export function RoutePage({state,change,map,list,open,shows}:Props & {
  map:()=>void;list:()=>void;open:(p:MapPoint)=>void;shows:()=>void
}) {
  const {name,stops}=activePlan(state)
  const [mode,edit]=useState<'new'|'copy'|'rename'|'remove'|'clear'>()
  const [title,setTitle]=useState('')
  const [message,setMessage]=useState('')
  function move(index:number,delta:number) {
    const next=[...stops]
    next.splice(index+delta,0,...next.splice(index,1))
    change(withStops(state,next))
  }
  function sort(clockwise:boolean) {
    change(withStops(state,reorder(stops,clockwise)))
    setMessage('已按'+(clockwise?'顺时针':'逆时针')+'建议排序，活动位置保留。')
  }
  return <>
    <div className="row"><select aria-label="切换路线方案" value={state.activeId} onChange={e=>{
      change({...state,activeId:e.target.value});edit(undefined);setMessage('')
    }}>{state.plans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <button className="quiet shrink-0" onClick={map}><MapIcon size={17}/>地图连线</button></div>
    <div className="hours"><b>12.23 · {trip.hours.open}–{trip.hours.close}</b><small>{trip.hours.source}</small></div>
    {state.activeId===officialId && !stops.some(s=>s.id==='peter') && <div className="notice peterNote">33VIP 的「小飞侠天空奇遇」快通未在这 19 项内，可顺路插到梦幻世界
      <button onClick={()=>open(byId.get('peter')!)}>查看项目 ›</button></div>}
    {needsPlinko(state) && <div className="notice plinkoNote"><span><b>派对恐龙对对乐</b> 就在钓钓乐旁边 · 约 35 元/次</span>
      <button onClick={()=>{change(addPlinko(state));setMessage('已把「派对恐龙对对乐」插在钓钓乐后面。')}}><Plus size={15}/>顺路加上「派对恐龙对对乐」</button></div>}
    <div className="planTools">
      <button onClick={()=>{edit('new');setTitle('');setMessage('')}}><Plus size={14}/>新建方案</button>
      <button onClick={()=>{edit('copy');setTitle(name.slice(0,20)+' 副本');setMessage('')}}><Copy size={14}/>复制</button>
      <button onClick={()=>{edit('rename');setTitle(name);setMessage('')}}>重命名</button>
      <button disabled={state.plans.length===1} onClick={()=>{edit('remove');setMessage('')}}>删除方案</button>
      <button disabled={!stops.length} onClick={()=>{edit('clear');setMessage('')}}>清空站点</button>
    </div>
    {mode && <form className="panel" onSubmit={e=>{
      e.preventDefault()
      try {
        if (mode==='clear') change(withStops(state,[]))
        else if (mode==='remove') change(removePlan(state))
        else if (mode==='copy') change(withStops(savePlan(state,title,true),stops.map(s=>({...s}))))
        else change(savePlan(state,title,mode==='new'))
        edit(undefined);setMessage('')
      } catch (error) {setMessage((error as Error).message)}
    }}>
      {mode==='new'||mode==='copy'||mode==='rename'?<input autoFocus aria-label="方案名称" placeholder="输入方案名称" maxLength={24} value={title}
        onChange={e=>setTitle(e.target.value)}/>:<p>确认{mode==='clear'?'清空此方案所有站点':'删除整套方案'}「{name}」？</p>}
      <div className="actions mt-2"><button type="button" onClick={()=>{edit(undefined);setMessage('')}}>取消</button>
        <button type="submit">{mode==='clear'?'确认清空':mode==='remove'?'确认删除':'保存方案'}</button></div>
    </form>}
    {message && <p role="status" className="fine">{message}</p>}
    <Summary state={state}/>
    <p className="fine">按园区方位估算各站间步行，不含入园、游玩和排队。活动按建议观看区域估算。重排从入口出发，保留活动位置及同区顺序。</p>
    <div className="actions">
      <button disabled={stops.length<2} onClick={()=>sort(true)}><RotateCw size={16}/>顺时针重排</button>
      <button disabled={stops.length<2} onClick={()=>sort(false)}><RotateCcw size={16}/>逆时针重排</button>
    </div>
    <Conflicts state={state}/>
    {!stops.length && <div className="panel empty"><Route size={36}/><h3>从热力追踪开始？</h3>
      <p>无快通 · 建议首冲，也可以打开地图依次点选。</p>
      <button className="primary" onClick={()=>change(toggle(state,{kind:'place',id:'zoo'}))}><Plus size={17}/>设为第一站</button></div>}
    {stops.map((stop,i)=>{
      const p=stop.kind==='place'?byId.get(stop.id):undefined
      const s=showById.get(stop.id)
      const choice=state.shows[stop.id]
      const used=state.redemptions.some(r=>r.placeId===stop.id)
      return <div className="panel stop" key={stop.kind+stop.id}>
        <b className={'num'+(p?.id==='zoo'?' rush':'')}>{i+1}</b>
        <button className="grow text-left" onClick={()=>open(p ?? s!)}><b>{p ? p.id==='pirates' ? p.short : p.name : s?.name}</b>
          {p?.id==='pirates' && <small className="fullRideName"><Name text={p.name}/></small>}
          <small>{p ? lands[p.land]+(canRedeem(p.id)?used?' · 已核销':' · 优速通':p.id==='zoo'?' · 无快通首冲':'') :
            lands[s!.land]+' · '+(choice.at?choice.at+' 开场 · '+departure(choice.at,choice.lead)+' 出发':'场次待核对')}</small></button>
        <button disabled={!i} aria-label="上移" onClick={()=>move(i,-1)}><ArrowUp size={17}/></button>
        <button disabled={i===stops.length-1} aria-label="下移" onClick={()=>move(i,1)}><ArrowDown size={17}/></button>
        <button aria-label="移除" onClick={()=>change(toggle(state,stop))}><Trash2 size={16}/></button>
      </div>
    })}
    <div className="row"><button className="quiet" onClick={list}><Plus size={16}/>从列表添加项目</button>
      <button className="quiet" onClick={shows}><Clock3 size={16}/>添加活动</button></div>
  </>
}

export function Activities({state,change}:Props) {
  const selected=Object.values(state.shows).filter(v=>v.watch)
  const ready=selected.filter(v=>v.at).length
  return <>
    <div className="row"><h2>12 月 23 日 · 周三</h2><b className="text-xs">我要看 {selected.length} 场</b></div>
    <p className="fine">请按官方 App 当日日历填写上海时间。冬日烟花可能调整或取消，周年尾声与幻影秀请一并核对。</p>
    <section className="notice winterNote" role="note">
      <b>迪士尼小镇圣诞树亮灯礼 · 12.23 周三不举行</b>
      <p>亮灯礼与圣诞集市只在每周五至周日及 12.24、12.31 举行。小镇地标圣诞树（10 周年装扮）12.1–2027.1.3 都能拍，离园顺路打卡即可，别专程等。
        <a className="ref" href="https://www.sohu.com/a/1109789246_391486" target="_blank" rel="noopener noreferrer">出处 · 搜狐汇总</a></p>
      <p>当日在园内：奇想花园「米奇魔法圣诞树亮灯礼」、米奇大街飞雪、雪宝城堡舞台演出照常列在官方冬日季节目中，场次以 App 为准。</p>
    </section>
    <section className="panel planPanel">
      <FileLink name="ics" type="text/calendar" text={calendar(state)}>导出日历提醒 .ics · {ready} 场</FileLink>
      <p className="fine">仅导出勾选且已填时间的活动{selected.length>ready?'，还有 '+(selected.length-ready)+' 场待补时间':''}。导入 iPhone 日历后，请检查事件提醒和日历通知权限。修改后需重新导入，注意移除旧条目。</p>
    </section>
    <Conflicts state={state}/>
    {sessions.map(s=><ShowCard key={s.id} state={state} change={change} s={s}/>)}
    <Reference source={sources.shows}/><Reference source={sources.winter}/>
  </>
}

function ShowCard({state,change,s,drawer}:Props & {s:ShowSession;drawer?:boolean}) {
  const stops=activePlan(state).stops
  function update(id:string,values:Partial<ShowChoice>) {
    change({...state,shows:{...state.shows,[id]:{...state.shows[id],...values}}})
  }
  const added=stops.some(v=>v.kind==='show' && v.id===s.id)
  const {watch,lead,at}=state.shows[s.id]
  return <section className="panel show" data-show={s.id}>
    <div className="row"><b>{drawer?'当日场次':s.name}</b>
      <label className="watch"><input type="checkbox" checked={watch} onChange={()=>update(s.id,{watch:!watch})}/>我要看</label></div>
    <p>{lands[s.land]} · {s.venue}</p>
    <div className="timeRow">
      <label>自填开场时间<input type="time" aria-label={s.name+'开场时间'} value={at} onChange={e=>update(s.id,{at:e.target.value})}/></label>
      <label>提前出发 / 占位<select aria-label={s.name+'提前量'} value={lead} onChange={e=>update(s.id,{lead:Number(e.target.value)})}>
        {[...new Set([5,10,15,20,25,30,35,40,45,50,60,75,90,120,lead])].sort((a,b)=>a-b).map(m=><option key={m} value={m}>{m} 分钟</option>)}
      </select></label>
    </div>
    <div className="row">
      {at?<div><strong className="depart">{departure(at,lead)} 前出发</strong>
        <button className="quiet ml-2" onClick={()=>update(s.id,{at:''})}>清除</button></div>:<small>以当日官方 App 为准</small>}
      <button aria-pressed={added} className="quiet shrink-0" onClick={()=>change(toggle(state,{kind:'show',id:s.id}))}>
        {added?<Check size={15}/>:<Plus size={15}/>}{added?'移出路线':'加入路线'}</button>
    </div>
  </section>
}

export function ShowDetails({s,state,change,close}:Props & {s:ShowSession;close:()=>void}) {
  return <Dialog label="活动详情" close={close}><article>
    <div className="sheetHead row">
      <b className="medal showMedal"><Theater size={22}/></b>
      <div className="grow"><small>{lands[s.land]} · 12 月 23 日</small><h2>{s.name}</h2></div>
      <button className="close" onClick={close} aria-label="关闭详情"><X size={21}/></button>
    </div>
    <p className="fine">建议提前 {s.leadMinutes} 分钟出发或占位。请按当日官方 App 填写上海时间，开放区域和入场要求以现场为准。</p>
    <Pointers id={s.id}/>
    <ShowCard state={state} change={change} s={s} drawer/>
    <Reference source={s.source}/>
  </article></Dialog>
}

// 烟花位抽屉：名称、方位、拍摄优势各一句；可把当晚奇梦之光幻影秀加入路线，或直接看幻影秀场次
export function FireworkDetails({f,state,change,close,show}:Props & {f:FireworkSpot;close:()=>void;show:(s:ShowSession)=>void}) {
  const night=showById.get('night')!
  const added=activePlan(state).stops.some(v=>v.kind==='show' && v.id===night.id)
  const {metres,side}=bearing(f)
  return <Dialog label="烟花位详情" close={close}><article>
    <div className="sheetHead row">
      <b className="medal fwMedal" aria-hidden="true">烟{f.n}</b>
      <div className="grow"><small>{lands[f.land]} · 看烟花位置 {f.n}</small><h2>{f.name}</h2></div>
      <button className="close" onClick={close} aria-label="关闭详情"><X size={21}/></button>
    </div>
    <ul className="fwFacts">
      <li><i className="tag">方位</i><span>{side} · 距城堡直线约 <b>{metres} m</b></span></li>
      <li><i className="tag">优势</i><span>{f.tip}</span></li>
    </ul>
    <button className="primary" aria-pressed={added} onClick={()=>change(toggle(state,{kind:'show',id:night.id}))}>
      <Route size={18}/>{added?'幻影秀已在路线 · 点击移除':'把「奇梦之光幻影秀」加入路线'}{!added && <Plus size={16}/>}</button>
    <button className="quiet fwShow" onClick={()=>show(night)}><Theater size={16}/>查看奇梦之光幻影秀 · 填开场时间<ChevronRight size={16}/></button>
    <p className="fine">烟花视当日安排，时间以官方 App 为准。点位按 OSM 真实坐标落在地图上。</p>
  </article></Dialog>
}
