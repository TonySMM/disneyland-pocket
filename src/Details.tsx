import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Check, Image as ImageIcon, Maximize2, Plus, RotateCcw, Route, X } from 'lucide-react'
import type { Asset, Place, Score, Source, UserState } from './model'
import { colors, levels, statusName } from './places'
import { lands, passFor } from './trip'
import { activePlan } from './planning'
import { effective, used } from './Map'

export function Reference({ source }: { source?: Source }) {
  return source && <a className="ref" href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ArrowUpRight size={13}/></a>
}
function Dialog({ close, children, label, fullscreen = false }: {
  close: () => void; children: ReactNode; label: string; fullscreen?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  return <dialog ref={dialog} className={fullscreen?'lightbox':'sheet'} aria-label={label}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); close() }}
    onClick={e => { if (e.target === dialog.current) { e.stopPropagation(); close() } }}>
    {children}
  </dialog>
}

function Picture({ asset, label }: { asset: Asset; label: string }) {
  const [attempt,setAttempt]=useState(0)
  const urls=[...new Set([asset.localPath,asset.sourceUrl].filter((url): url is string=>!!url))]
  const src=urls[attempt]
  if (asset.status==='verified' && src)
    return <img key={src} src={src} alt={label} referrerPolicy="no-referrer"
      onError={e=>{e.currentTarget.hidden=true;setAttempt(attempt+1)}}/>
  return <span className="emptyPic"><ImageIcon size={23}/>{attempt || asset.status==='broken' ?
    '待补齐实拍图 · 图片暂不可用' : '待补齐实拍图（阶段 4 填入）'}</span>
}

function Gallery({ assets, name }: { assets: Asset[]; name: string }) {
  const [index, setIndex] = useState<number | null>(null)
  const label = (i: number) => i ? '实拍样例 ' + i : '项目本体'
  const asset = index !== null ? assets[index] : undefined
  return <>
    <div className="gallery">{assets.map((item,i)=>
      <button key={item.id} aria-label={'放大'+label(i)} onClick={()=>setIndex(i)}>
        <b>{label(i)}</b><Maximize2 size={13}/><Picture asset={item} label={name + label(i)}/>
      </button>)}</div>
    {assets.some(a=>a.sourceUrl) && <div className="sources">{assets.map((a,i)=>a.sourceUrl &&
      <a key={a.id} className="ref" href={a.sourceUrl} target="_blank" rel="noreferrer">{label(i)} · {a.credit ?? '原始出处'} ↗</a>)}</div>}
    {asset && index !== null && <Dialog fullscreen label="图片预览" close={()=>setIndex(null)}>
      <div className="lightContent">
        <div className="row"><b>{name} · {label(index)}</b><button className="close" aria-label="关闭预览" onClick={()=>setIndex(null)}><X/></button></div>
        <Picture key={asset.id} asset={asset} label={name + label(index)}/>
        <p>{asset.composition ?? '机位、构图与光线待核实'}</p>
        {asset.sourceUrl && <a href={asset.sourceUrl} target="_blank" rel="noreferrer">{asset.credit ?? '原始出处'} ↗</a>}
        <div className="row"><button onClick={()=>setIndex((index+3)%4)}>上一张</button>
          {index+1} / 4<button onClick={()=>setIndex((index+1)%4)}>下一张</button></div>
      </div>
    </Dialog>}
  </>
}

export function Details({ p, state, change, close, toggleRoute }: {
  p: Place; state: UserState; change: (s: UserState) => void; close: () => void; toggleRoute: () => void
}) {
  const pass = passFor(p.id)
  const blocked = p.status === 'maintenance' || p.status === 'seasonal_closed'
  const inRoute = activePlan(state).stops.some(s => s.kind === 'place' && s.id === p.id)
  const score = effective(p, state)
  function setScore(value?: Score) {
    const scores = { ...state.scores }
    if (value) scores[p.id] = value
    else delete scores[p.id]
    change({ ...state, scores })
  }
  return <Dialog label="项目详情" close={close}><article>
    <div className="sheetHead row"><div><small>{lands[p.land]} · {statusName[p.status]}</small><h2>{p.name}</h2></div>
      <button className="close" onClick={close} aria-label="关闭详情"><X size={21}/></button></div>
    {p.kind === 'ride' && <>
      <div className="row"><strong>想玩程度 · {score} 分</strong>
        <button className="quiet" onClick={()=>setScore()}><RotateCcw size={14}/>恢复默认 {p.defaultScore} 分</button></div>
      <div className="levels">{levels.map(n=><button key={n} style={{background: colors[n], color:n<3?'#103d6a':'white'}}
        aria-label={n+' 分'} aria-pressed={score===n} onClick={()=>setScore(n)}>{n}{score===n&&<Check size={15}/>}</button>)}</div>
      <p className="fine">{state.scores[p.id]?'已用我的偏好':'当前为默认分'} · {p.scoreBasis}</p>
      <div className="rules">
        <div><span>官网身高</span><b>{p.height==='all'?'所有身高':p.height+' 厘米或以上'}</b></div>
        {pass && <div><span>海报原文</span>{pass.posterHeight}</div>}
        <div><span>33VIP</span><b className={blocked || p.id==='zoo'?'warm':''}>{p.id==='zoo'?'无快通 · 推荐首冲':
          pass ? blocked ? '维修失效 · 请向购票方协商换退' : used(p,state) ? '优速通已核销' : '优速通可用 · 待核销' : '套餐未包含'}</b></div>
      </div>
    </>}
    {p.kind === 'game' && <p className="notice">{p.source?'官网有条目':'待核实'} · 额外付费 · {p.prize}</p>}
    {p.note && <p className="notice">{p.note}</p>}
    <button className="primary" disabled={blocked} aria-pressed={inRoute} onClick={toggleRoute}><Route size={18}/>
      {blocked ? '停运期间不可加入路线' : inRoute ? '已加入路线 · 点击移除' : '加入我的路线'}{!inRoute && !blocked && <Plus size={16}/>}</button>
    {p.kind === 'ride' && <>
      <h3>现场取景参考</h3><Gallery assets={p.assets} name={p.short}/>
      <h3>小红书 / 抖音实操攻略</h3>
      {p.tips.map(t=><div key={t.topic} className="tip"><b>{t.topic}</b>
        <span>{t.status==='verified' && t.text && t.source ? <>{t.text} <Reference source={t.source}/></>:'待补齐 · 尚未核实'}</span></div>)}
    </>}
    <div className="sources"><Reference source={p.source}/>{p.kind==='ride' && <Reference source={p.scoreSource}/>}</div>
  </article></Dialog>
}
