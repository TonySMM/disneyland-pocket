import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Columns2, Minus, Plus, RectangleVertical, X } from 'lucide-react'
import { poses } from './poseData'
import { withBase } from './base'

// 「拍照」Tab 默认视图：9 张姿势模板，单列大图（默认）/ 双列总览，点任意一张进全屏查看器。
export function PosesPage() {
  const [cols, setCols] = useState<1 | 2>(1)
  const [open, setOpen] = useState<number | null>(null)
  return <section className="poses" data-cols={cols}>
    <div className="row poseBar">
      <p className="fine">照着摆 · 点图全屏，双指放大看小格动作</p>
      <div className="segCtl small" role="group" aria-label="排版">
        <button aria-pressed={cols === 1} onClick={() => setCols(1)}><RectangleVertical size={14}/>单列大图</button>
        <button aria-pressed={cols === 2} onClick={() => setCols(2)}><Columns2 size={14}/>双列总览</button>
      </div>
    </div>
    <div className="poseGrid">
      {poses.map((p, i) => <button key={p.id} className="poseCard" data-pose={p.id} onClick={() => setOpen(i)}
        aria-label={'查看姿势模板 ' + (i + 1) + ' · ' + p.grid}>
        <img src={withBase(p.src)} width={p.w} height={p.h} alt={'姿势模板 ' + (i + 1) + ' · ' + p.hint} loading={i < 2 ? 'eager' : 'lazy'} decoding="async"/>
        <span className="poseCap"><b>{i + 1} / {poses.length}</b><i>{p.grid}</i><small>{p.hint}</small></span>
      </button>)}
    </div>
    {open !== null && <PoseViewer start={open} close={() => setOpen(null)}/>}
  </section>
}

type Pt = { x: number; y: number }
type View = { s: number; x: number; y: number }
const MIN = 1, MAX = 4, DOUBLE = 2.2
const ident: View = { s: 1, x: 0, y: 0 }

/**
 * 全屏查看器（深蓝底）：
 * - 双指捏合 1×–4×，以两指中点为锚；双击 2.2× / 还原；放大后单指拖动看细节（不越界）
 * - 1× 时：横划切上一张 / 下一张（右划下一张，与项目卡片栈一致），向下拖动退出
 * - 右上 X、底部上一张 / 下一张 / 圆点、右下 + / − / 1× 按钮兜底
 * - touch-action: none；pointercancel / lostpointercapture / blur / 切后台都会清掉残留指针
 */
export function PoseViewer({ start, close }: { start: number; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const [index, setIndex] = useState(start)
  const [view, setView] = useState<View>(ident)
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null)
  const [animate, setAnimate] = useState(false)
  const pointers = useRef(new Map<number, Pt>())
  const gesture = useRef<{ mode: 'idle' | 'pan' | 'pinch' | 'swipe' | 'pull'; start: Pt; view: View; dist: number; mid: Pt } | null>(null)
  const lastTap = useRef<{ t: number; p: Pt } | null>(null)
  const viewRef = useRef(view)
  // 视图同时写进 ref：同一帧里连续到达的指针事件（快速捏合 / 松手）读到的永远是最新缩放，不会被旧值还原
  const put = (v: View) => { viewRef.current = v; setView(v) }
  const n = poses.length
  const p = poses[index]

  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    const reset = () => { pointers.current.clear(); gesture.current = null; setDrag(null) }
    const hidden = () => { if (document.visibilityState !== 'visible') reset() }
    addEventListener('blur', reset)
    document.addEventListener('visibilitychange', hidden)
    return () => { removeEventListener('blur', reset); document.removeEventListener('visibilitychange', hidden); d.close() }
  }, [])
  // 换图时回到 1×
  useLayoutEffect(() => { put(ident) }, [index])

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = stage.current!.getBoundingClientRect()
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }
  }
  // 放大后的图片不能拖出舞台：每个方向最多露到图片边缘
  function clamp(v: View): View {
    const s = Math.min(MAX, Math.max(MIN, v.s))
    const el = img.current, st = stage.current
    if (!el || !st) return { s, x: 0, y: 0 }
    const bx = Math.max(0, (el.offsetWidth * s - st.clientWidth) / 2), by = Math.max(0, (el.offsetHeight * s - st.clientHeight) / 2)
    return { s, x: Math.min(bx, Math.max(-bx, v.x)), y: Math.min(by, Math.max(-by, v.y)) }
  }
  // 以舞台内某点为锚缩放
  function zoomAt(s: number, at: Pt = { x: 0, y: 0 }, from = viewRef.current) {
    const k = Math.min(MAX, Math.max(MIN, s)) / from.s
    return clamp({ s: from.s * k, x: at.x - (at.x - from.x) * k, y: at.y - (at.y - from.y) * k })
  }
  // 正向到第九张、反向到第一张时停在边界，避免回绕或误退。
  function go(direction: 1 | -1) {
    lastTap.current = null
    const next = index + direction
    if (next < 0 || next >= n) return
    setAnimate(false)
    setIndex(next)
  }
  const zoomBy = (f: number) => { setAnimate(true); put(zoomAt(viewRef.current.s * f)) }

  function down(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.isPrimary) { pointers.current.clear(); gesture.current = null }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 指针已结束：忽略 */ }
    const pt = local(e)
    pointers.current.set(e.pointerId, pt)
    setAnimate(false)
    const pts = [...pointers.current.values()]
    if (pts.length === 2) {
      const [a, b] = pts
      lastTap.current = null
      setDrag(null)
      gesture.current = { mode: 'pinch', start: pt, view: viewRef.current, dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
    } else if (pts.length === 1) {
      gesture.current = { mode: 'idle', start: pt, view: viewRef.current, dist: 1, mid: pt }
    }
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return
    const pt = local(e)
    pointers.current.set(e.pointerId, pt)
    const g = gesture.current
    if (!g) return
    const pts = [...pointers.current.values()]
    if (g.mode === 'pinch' && pts.length >= 2) {
      const [a, b] = pts
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const s = g.view.s * Math.hypot(a.x - b.x, a.y - b.y) / g.dist
      const k = Math.min(MAX, Math.max(MIN, s)) / g.view.s
      // 起始中点下的图片点跟随当前中点：缩放与双指平移同时生效
      put(clamp({ s: g.view.s * k, x: mid.x - (g.mid.x - g.view.x) * k, y: mid.y - (g.mid.y - g.view.y) * k }))
      return
    }
    if (pts.length !== 1) return
    const dx = pt.x - g.start.x, dy = pt.y - g.start.y
    if (g.mode === 'idle') {
      if (Math.hypot(dx, dy) < 8) return
      g.mode = viewRef.current.s > 1.01 ? 'pan' : Math.abs(dx) > Math.abs(dy) * 1.2 ? 'swipe' : dy > 0 ? 'pull' : 'pan'
    }
    if (g.mode === 'pan') put(clamp({ ...g.view, x: g.view.x + dx, y: g.view.y + dy }))
    else if (g.mode === 'swipe') {
      const atEdge = (index === n - 1 && dx > 0) || (index === 0 && dx < 0)
      setDrag({ dx: atEdge ? dx * .15 : dx, dy: 0 })
    }
    else if (g.mode === 'pull') setDrag({ dx: 0, dy: Math.max(0, dy) })
  }
  function up(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return
    const pt = local(e)
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    if (!g) return
    if (g.mode === 'pinch') {
      // 松开一根手指：剩下那根继续平移，不跳
      const rest = [...pointers.current.values()]
      gesture.current = rest.length ? { mode: 'pan', start: rest[0], view: viewRef.current, dist: 1, mid: rest[0] } : null
      if (viewRef.current.s < 1.02) { setAnimate(true); put(ident) }
      return
    }
    if (pointers.current.size) return
    gesture.current = null
    const dx = pt.x - g.start.x, dy = pt.y - g.start.y
    setAnimate(true)
    if (g.mode === 'swipe' || (g.mode === 'idle' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2)) {
      setDrag(null)
      if (dx > 60) go(1)
      else if (dx < -60) go(-1)
      return
    }
    if (g.mode === 'pull') { setDrag(null); if (dy > 110) close(); return }
    if (g.mode === 'idle') {
      // 轻点：300 ms 内同一处再点一次 = 双击放大 2.2× / 还原
      const now = performance.now(), last = lastTap.current
      if (last && now - last.t < 300 && Math.hypot(pt.x - last.p.x, pt.y - last.p.y) < 30) {
        lastTap.current = null
        put(viewRef.current.s > 1.01 ? ident : zoomAt(DOUBLE, pt, ident))
      } else lastTap.current = { t: now, p: pt }
    }
  }
  function cancel(e: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size) return
    gesture.current = null
    setAnimate(true)
    setDrag(null)
    put(clamp(viewRef.current))
  }

  const fade = drag?.dy ? Math.max(.25, 1 - drag.dy / 420) : 1
  return <dialog ref={dialog} className="poseViewer" aria-label="姿势模板大图" style={{ '--fade': fade } as React.CSSProperties}
    onCancel={e => { e.preventDefault(); close() }}>
    <div className="pvTop">
      <b>{index + 1} / {n}<small>{p.grid} · {p.hint}</small></b>
      <button className="close" aria-label="关闭大图" onClick={close}><X size={22}/></button>
    </div>
    <div ref={stage} className="pvStage" data-scale={view.s.toFixed(2)} onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerCancel={cancel} onLostPointerCapture={cancel}>
      <img ref={img} key={p.id} src={withBase(p.src)} width={p.w} height={p.h} alt={'姿势模板 ' + (index + 1)} draggable={false}
        style={{
          transform: `translate3d(${view.x + (drag?.dx ?? 0)}px,${view.y + (drag?.dy ?? 0)}px,0) scale(${view.s * (drag?.dy ? 1 - drag.dy / 1600 : 1)})`,
          transition: animate && !drag ? 'transform .26s cubic-bezier(.22,1,.36,1)' : 'none',
        }}/>
    </div>
    <div className="pvBottom">
      <button aria-label="上一张" disabled={index===0} onClick={() => go(-1)}><ChevronLeft size={20}/></button>
      <span className="dots">{poses.map((v, i) => <button key={v.id} aria-label={'第 ' + (i + 1) + ' 张'} aria-pressed={i === index} onClick={() => { lastTap.current = null; setAnimate(false); setIndex(i) }}/>)}</span>
      <button aria-label="下一张" disabled={index===n-1} onClick={() => go(1)}><ChevronRight size={20}/></button>
      <span className="pvZoom">
        <button aria-label="缩小" disabled={view.s <= MIN + .01} onClick={() => zoomBy(1 / 1.5)}><Minus size={17}/></button>
        <button aria-label="还原 1×" className="one" onClick={() => { setAnimate(true); put(ident) }}>1×</button>
        <button aria-label="放大" disabled={view.s >= MAX - .01} onClick={() => zoomBy(1.5)}><Plus size={17}/></button>
      </span>
    </div>
  </dialog>
}
