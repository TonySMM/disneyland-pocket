import { PhotoArtwork, photoKind } from './Artwork'
import { CardStack, PoseSlots, useSwipe } from './CardStack'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Check, Plus, RotateCcw, Route, X } from 'lucide-react'
import type { Asset, Place, Score, Source, UserState } from './model'
import { levels, statusName } from './places'
import { Name, scoreName, scoreRamp } from './theme'
import { lands, passFor } from './trip'
import { activePlan } from './planning'
import { effective, used } from './Map'
import { usePullToDismiss } from './dismiss'

export function Reference({ source }: { source?: Source }) {
  return source && <a className="ref" href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ArrowUpRight size={13}/></a>
}
export function Dialog({ close, children, label, fullscreen = false }: {
  close: () => void; children: ReactNode; label: string; fullscreen?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  // 抽屉：抓手 / 标题栏随时下拉，正文到顶后下拉；灯箱：任意位置下拉。右上角 X 保留为备用出口
  usePullToDismiss(dialog, close, fullscreen ? 'lightbox' : 'sheet')
  return <dialog ref={dialog} className={fullscreen?'lightbox':'sheet'} aria-label={label}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); close() }}
    onClick={e => { if (e.target === dialog.current) { e.stopPropagation(); close() } }}>
    {children}
  </dialog>
}

function Credit({asset:a}:{asset:Asset}) {
  return a.sourceUrl && <span className="photoCredit">
    <a href={a.sourcePage||a.sourceUrl} target="_blank" rel="noreferrer">{a.credit ?? '原始出处'} ↗</a>
    {a.license && <> · {a.licenseUrl ? <a href={a.licenseUrl} target="_blank" rel="noreferrer">{a.license}</a> : a.license}</>}
  </span>
}

// 项目本体 = 现场实景折叠卡片栈（原 subject + sample1–3 四张本地真图都在这里）；灯箱内同样右划下一张、左划上一张。
function Gallery({ assets, name }: { assets: Asset[]; name: string }) {
  const [index, setIndex] = useState<number | null>(null)
  const label = (i: number) => '现场实景 ' + (i + 1)
  const asset = index !== null ? assets[index] : undefined
  const step = (d: number) => setIndex(i => i === null ? i : (i + d + assets.length) % assets.length)
  const swipe = useSwipe(() => step(1), () => step(-1))
  return <>
    <CardStack assets={assets} name={name} open={setIndex}/>
    {assets.some(a=>a.sourceUrl) && <details className="photoSources">
      <summary>图片出处与许可 · 个人离线参考</summary>
      {assets.map((a,i)=>a.sourceUrl && <p key={a.id}>{label(i)} · {photoKind(a)} · <Credit asset={a}/></p>)}
      <p>照片已压缩适配屏幕，部分调整了方向；CC BY-ND 图仅等比缩放、不裁切。点作者可查看来源页。</p>
    </details>}
    {asset && index !== null && <Dialog fullscreen label="图片预览" close={()=>setIndex(null)}>
      <div className="lightContent">
        <div className="row"><b>{name} · {label(index)}</b><button className="close" aria-label="关闭预览" onClick={()=>setIndex(null)}><X/></button></div>
        <div className="lightStage" {...(assets.length>1 ? swipe.handlers : {})}
          style={{ transform: `translate3d(${swipe.dx}px,0,0)`, transition: swipe.dragging ? 'none' : undefined }}>
          <PhotoArtwork key={asset.id} asset={asset} label={name + label(index)}/>
        </div>
        <p>{asset.composition ?? '机位、构图与光线待核实'}</p>
        <Credit asset={asset}/>{photoKind(asset) && <small className="kindLine">{photoKind(asset)}{asset.license?.includes('ND')?' · 禁止演绎，原图等比显示':''}</small>}
        {assets.length>1 && <div className="row"><button onClick={()=>step(-1)}>上一张</button>
          {index+1} / {assets.length}<button onClick={()=>step(1)}>下一张</button></div>}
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
    <div className="sheetHead row">{p.kind==='ride' && <b className={'medal'+(score===5?' top':'')+(blocked?' closed':'')} aria-hidden="true"
      style={!blocked && score ? {background:scoreRamp[score as Score].fill,color:scoreRamp[score as Score].fg,boxShadow:`0 0 0 ${scoreRamp[score as Score].ringW}px ${scoreRamp[score as Score].ring}, 0 2px 6px #0f1b3d33`} : undefined}>{blocked?'修':score}</b>}
      <div className="grow"><small>{lands[p.land]} · {statusName[p.status]}</small><h2><Name text={p.name}/></h2>
      <div className="chips">{p.id==='zoo' && <i className="chip rush">首冲</i>}{pass && !blocked && <i className="chip gold">快通</i>}
        {blocked && <i className="chip grey">维修中</i>}{p.kind==='ride' && <i className="chip">{p.height==='all'?'不限身高':'≥ '+p.height+'cm'}</i>}
        {p.kind!=='ride' && <i className={'chip '+p.kind}>{p.kind==='rest'?'休息区':p.kind==='game'?'付费互动':'全园机位'}</i>}
        {p.kind!=='ride' && p.access && <i className="chip">{p.access==='anytime'?'随时可进':'按演出场次'}</i>}
        {p.kind!=='ride' && p.limited && <i className="chip gold">{p.limited}限定</i>}</div></div>
      <button className="close" onClick={close} aria-label="关闭详情"><X size={21}/></button></div>
    {p.kind === 'ride' && <>
      <div className="row"><strong>想玩程度 · {score} 分 · {scoreName[score as Score]}</strong>
        <button className="quiet" onClick={()=>setScore()}><RotateCcw size={14}/>恢复默认 {p.defaultScore} 分</button></div>
      <div className="levels">{levels.map(n=><button key={n} className={n===5?'top':''} style={{background: scoreRamp[n].fill, color:scoreRamp[n].fg}}
        aria-label={n+' 分'} aria-pressed={score===n} onClick={()=>setScore(n)}>{n}{score===n&&<Check size={15}/>}</button>)}</div>
      <p className="fine">{state.scores[p.id]?'已用我的偏好':'当前为默认分'} · {p.scoreBasis}</p>
      <div className="rules">
        {p.setting && <div><span>环境</span><b>{p.setting}</b></div>}
        <div><span>官网身高</span><b>{p.height==='all'?'所有身高':p.height+' 厘米或以上'}</b></div>
        {pass && <div><span>海报原文</span>{pass.posterHeight}</div>}
        <div><span>33VIP</span><b className={blocked || p.id==='zoo'?'warm':''}>{p.id==='zoo'?'无快通 · 推荐首冲':
          pass ? blocked ? '维修失效 · 请向购票方协商换退' : used(p,state) ? '优速通已核销' : '优速通可用 · 待核销' : '套餐未包含'}</b></div>
      </div>
    </>}
    {p.kind !== 'ride' && p.assets?.length && <><h3>{p.kind==='photo'?'机位样例':'现场实拍'} <small>点图放大</small></h3>
      <Gallery assets={p.assets.filter(a=>a.status==='verified')} name={p.short}/></>}
    {p.kind === 'game' && <p className="notice">{p.source?'官网有条目':'待核实'} · 额外付费 · {p.prize}<br/>地图标的是估计区域，具体摊位以现场为准。</p>}
    {p.note && <p className="notice">{p.note}</p>}
    <button className="primary" disabled={blocked} aria-pressed={inRoute} onClick={toggleRoute}><Route size={18}/>
      {blocked ? '停运期间不可加入路线' : inRoute ? '已加入路线 · 点击移除' : '加入我的路线'}{!inRoute && !blocked && <Plus size={16}/>}</button>
    {p.kind === 'ride' && <>
      <h3>项目本体 · 现场实景 <small>右划下一张 · 轻点放大</small></h3>
      <Gallery assets={p.assets.filter(a=>a.status==='verified')} name={p.short}/>
      <h3>拍法样例 <small>待主人整理 · 先留空</small></h3>
      <PoseSlots slots={p.poseSamples}/>
      <h3>现场实用攻略</h3>
      <p className="fine">{p.setting?'游记只代表当次体验。分流、座次请听现场安排。':
        '小红书 / 抖音笔记需登录无法直接引用；每条按出处标注：● 已核实 · ◐ 部分核实 · ○ 待现场确认。'}</p>
      <section className="mantra"><b className="mantraHead"><i aria-hidden="true">✦</i>现场口诀</b>
      {p.tips.map((t,i)=>{
        const level=t.status==='verified'?'verified':t.confidence==='partial'?'partial':'pending'
        return <div key={t.topic+i} className={'tip '+level+(i && p.tips[i-1].topic===t.topic?' cont':'')}>
          <b>{i && p.tips[i-1].topic===t.topic ? '' : t.topic}</b>
          <span>{t.text ? <>{level!=='verified' && <i className="unsure">{level==='partial'?'部分核实':'待现场确认'}</i>}{t.text}
            {t.source && <> <Reference source={t.source}/></>}</> : '待核 · 暂无可靠来源'}</span>
          <i className="dot" aria-label={level==='verified'?'已核实':level==='partial'?'部分核实':'待现场确认'}/></div>
      })}</section>
    </>}
    <div className="sources"><Reference source={p.source}/>{p.kind==='ride' && <Reference source={p.scoreSource}/>}</div>
  </article></Dialog>
}
