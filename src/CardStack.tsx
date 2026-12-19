import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { PhotoArtwork, photoKind } from './Artwork'
import type { Asset } from './model'

// 横划手势：deltaX 明显大于 deltaY 才锁定横划（纵向交给抽屉滚动，touch-action: pan-y）。
// 方向按主人习惯：手指右划 → 下一张，左划 → 上一张，首尾循环。
export function useSwipe(next: () => void, prev: () => void) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const mode = useRef<'idle' | 'x' | 'y'>('idle')
  const swiped = useRef(false)
  const [dx, setDx] = useState(0)
  const reset = () => { start.current = null; mode.current = 'idle'; setDx(0) }
  return {
    dx,
    dragging: mode.current === 'x',
    /** 刚刚完成一次横划：用于吞掉随后的 click，避免划完误开灯箱 */
    consumed: () => { const v = swiped.current; swiped.current = false; return v },
    handlers: {
      onPointerDown(e: ReactPointerEvent) {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; mode.current = 'idle'; swiped.current = false
      },
      onPointerMove(e: ReactPointerEvent) {
        const s = start.current
        if (!s || s.id !== e.pointerId) return
        const x = e.clientX - s.x, y = e.clientY - s.y
        if (mode.current === 'idle') {
          if (Math.abs(x) > 8 && Math.abs(x) > Math.abs(y) * 1.2) {
            mode.current = 'x'; (e.currentTarget as Element).setPointerCapture?.(e.pointerId)
          } else if (Math.abs(y) > 8) { mode.current = 'y'; return }
        }
        if (mode.current === 'x') setDx(x)
      },
      onPointerUp(e: ReactPointerEvent) {
        const s = start.current
        if (!s || s.id !== e.pointerId) return
        const x = e.clientX - s.x
        if (mode.current === 'x') {
          swiped.current = true
          if (x > 48) next()
          else if (x < -48) prev()
        }
        reset()
      },
      onPointerCancel: reset,
    },
  }
}

/** 「项目本体」折叠卡片栈：主卡在前，后面露出两张微缩错位的叠卡；右划下一张，最后一张右划回第一张。 */
export function CardStack({ assets, name, open }: { assets: Asset[]; name: string; open: (i: number) => void }) {
  const [index, setIndex] = useState(0)
  const n = assets.length
  const go = (d: number) => setIndex(i => (i + d + n) % n)
  const swipe = useSwipe(() => go(1), () => go(-1))
  if (!n) return null
  const current = assets[index]
  return <div className="stackWrap">
    <div className={'cardStack' + (n > 1 ? ' multi' : '')} {...(n > 1 ? swipe.handlers : {})} data-index={index}>
      {assets.map((a, i) => {
        const k = (i - index + n) % n
        const front = k === 0
        const drag = front ? swipe.dx : 0
        const style = {
          transform: `translate3d(${drag}px, ${-k * 10}px, 0) scale(${1 - k * 0.06}) rotate(${front ? drag / 28 : 0}deg)`,
          zIndex: n - k,
          opacity: k > 2 ? 0 : 1,
          transition: front && swipe.dragging ? 'none' : undefined,
        }
        return <button key={a.id} type="button" className={'stackCard' + (front ? ' front' : '')} style={style}
          tabIndex={front ? 0 : -1} aria-hidden={!front} aria-label={front ? '放大' + name + '现场实景 ' + (i + 1) : undefined}
          onClick={() => { if (front && !swipe.consumed()) open(i) }}>
          <PhotoArtwork asset={a} label={name + '现场实景 ' + (i + 1)}/>
          {front && <>
            {n > 1 && <b className="pageTag">{i + 1} / {n}</b>}
            <Maximize2 className="zoomHint" size={14}/>
            {photoKind(a) && <i className={'kindTag' + (a.license?.startsWith('©') ? ' official' : '')}>{photoKind(a)}</i>}
          </>}
        </button>
      })}
    </div>
    {n > 1 && <div className="stackNav">
      <button type="button" aria-label="上一张" onClick={() => go(-1)}><ChevronLeft size={18}/></button>
      <span className="dots" aria-label={'第 ' + (index + 1) + ' 张，共 ' + n + ' 张'}>
        {assets.map((a, i) => <button type="button" key={a.id} aria-label={'第 ' + (i + 1) + ' 张'} aria-pressed={i === index}
          onClick={() => setIndex(i)}/>)}
      </span>
      <button type="button" aria-label="下一张" onClick={() => go(1)}><ChevronRight size={18}/></button>
    </div>}
    <small className="stackCredit">{current.credit ?? '来源待补'}{current.license ? ' · ' + current.license : ''}</small>
  </div>
}

/** 拍法样例 1–3：预留给主人后续整理的“别人拍好的美图”，目前全部留空。 */
export function PoseSlots({ slots }: { slots: Asset[] }) {
  return <div className="poseSlots">{slots.map((s, i) => <div key={s.id} className="poseSlot" data-slot={i + 1}>
    <b>拍法样例 {i + 1}</b>
    <span>待主人整理美图</span>
    <small>待整理 · 后续放入别人拍好的美图模仿构图光线</small>
  </div>)}</div>
}
