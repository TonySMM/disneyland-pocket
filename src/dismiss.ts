import { useEffect, useRef, type RefObject } from 'react'

// 下拉关闭（仿 Apple 地图抽屉）：
// - 抽屉顶部抓手条 / 标题栏：随时可以向下拖；
// - 正文区：只有已滚到顶（scrollTop ≤ 0）时继续下拉才拖动整张抽屉，否则交给原生滚动，绝不误关；
// - 只有 dy > 8 且 dy > |dx| × 1.2 才锁定为下拉，横向手势留给卡片栈 / 灯箱左右切图；
// - 松手：dy > 95px，或速度 > 0.55px/ms 且 dy > 45px → 滑出关闭；否则弹簧回弹。
// 触屏走 touch 事件（非被动监听，可阻止 iOS 回弹）；鼠标走 pointer 事件，便于桌面与 WebKit 自动化验证。
export const PULL = { lock: 8, ratio: 1.2, distance: 95, flickSpeed: 0.55, flickDistance: 45 }

type Drag = { x: number; y: number; head: boolean; mode: 'idle' | 'drag' | 'off'; samples: [number, number][] }

export function usePullToDismiss(ref: RefObject<HTMLDialogElement | null>, close: () => void, kind: 'sheet' | 'lightbox') {
  const latest = useRef(close)
  latest.current = close
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const panel = () => (kind === 'sheet' ? dialog : dialog.querySelector<HTMLElement>('.lightContent')) ?? dialog
    let drag: Drag | null = null
    let swallow = false, leaving = false, settleTimer = 0
    // 嵌套在抽屉 DOM 里的灯箱 dialog：事件会冒泡上来，抽屉自己忽略
    const mine = (target: EventTarget | null) => target instanceof Element && target.closest('dialog') === dialog
    const scroller = () => (kind === 'sheet' ? dialog.scrollTop : 0)

    function begin(x: number, y: number, target: EventTarget | null) {
      drag = null
      if (leaving || !mine(target)) return
      swallow = false
      const r = dialog!.getBoundingClientRect()
      if (kind === 'sheet' && (y < r.top || x < r.left || x > r.right)) return // 点在遮罩上：交给点遮罩关闭
      const head = kind === 'lightbox' || y <= (dialog!.querySelector('.sheetHead')?.getBoundingClientRect().bottom ?? r.top + 56)
      drag = { x, y, head, mode: 'idle', samples: [[performance.now(), 0]] }
    }
    function apply(dy: number) {
      const el = panel()
      const h = kind === 'sheet' ? el.offsetHeight : innerHeight * 0.6
      el.style.transition = 'none'
      el.style.transform = `translate3d(0,${dy}px,0)`
      dialog!.style.setProperty('--fade', String(Math.max(0, 1 - dy / Math.max(1, h)).toFixed(3)))
      dialog!.classList.add('dragging')
    }
    function move(x: number, y: number, e: Event) {
      if (!drag || drag.mode === 'off') return
      const dx = x - drag.x, dy = y - drag.y
      if (drag.mode === 'idle') {
        if (!drag.head && scroller() > 0) { drag.mode = 'off'; return }
        if (dy > PULL.lock && dy > Math.abs(dx) * PULL.ratio) drag.mode = 'drag'
        else if (Math.abs(dx) > PULL.lock || dy < -PULL.lock) { drag.mode = 'off'; return }
        else {
          // 方向未定、已在顶部且往下：先挡住 iOS 的回弹 / 整页下拉，不影响向上滚动与横划
          if (dy > 2 && dy > Math.abs(dx) && e.cancelable) e.preventDefault()
          return
        }
      }
      if (e.cancelable) e.preventDefault()
      const t = Math.max(0, dy), now = performance.now()
      drag.samples.push([now, t])
      while (drag.samples.length > 2 && now - drag.samples[0][0] > 100) drag.samples.shift()
      apply(t)
    }
    function settle() {
      const el = panel()
      el.style.transition = 'transform .42s cubic-bezier(.34,1.56,.64,1)'
      el.style.transform = 'translate3d(0,0,0)'
      dialog!.classList.remove('dragging')
      dialog!.style.setProperty('--fade', '1')
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => { el.style.transition = ''; el.style.transform = ''; dialog!.style.removeProperty('--fade') }, 450)
    }
    function leave() {
      leaving = true
      const el = panel()
      const h = kind === 'sheet' ? el.offsetHeight : innerHeight
      el.style.transition = 'transform .24s cubic-bezier(.3,.7,.4,1)'
      el.style.transform = `translate3d(0,${h + 24}px,0)`
      dialog!.classList.remove('dragging')
      dialog!.classList.add('leaving')
      dialog!.style.setProperty('--fade', '0')
      window.setTimeout(() => latest.current(), 230)
    }
    function end(cancel = false) {
      const d = drag
      drag = null
      if (!d || d.mode !== 'drag') return
      swallow = true // 吞掉随后的 click：不误开灯箱、不误点按钮
      if (cancel) { settle(); return }
      const [t1, y1] = d.samples[d.samples.length - 1]
      const [t0, y0] = d.samples[0]
      const v = (y1 - y0) / Math.max(1, t1 - t0)
      dialog!.dataset.release = JSON.stringify({ dy: Math.round(y1), v: +v.toFixed(3) })
      if (y1 > PULL.distance || (v > PULL.flickSpeed && y1 > PULL.flickDistance)) leave()
      else settle()
    }

    const touchStart = (e: TouchEvent) => { if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY, e.target); else if (drag?.mode === 'drag') end(true); else drag = null }
    const touchMove = (e: TouchEvent) => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }
    const touchEnd = (e: TouchEvent) => { if (!e.touches.length) end(e.type === 'touchcancel') }
    const pointerDown = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0) begin(e.clientX, e.clientY, e.target) }
    const pointerMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') move(e.clientX, e.clientY, e) }
    const pointerUp = (e: PointerEvent) => { if (e.pointerType === 'mouse') end() }
    const click = (e: MouseEvent) => { if (swallow && mine(e.target)) { swallow = false; e.stopPropagation(); e.preventDefault() } }

    dialog.addEventListener('touchstart', touchStart, { passive: true })
    dialog.addEventListener('touchmove', touchMove, { passive: false })
    dialog.addEventListener('touchend', touchEnd)
    dialog.addEventListener('touchcancel', touchEnd)
    dialog.addEventListener('pointerdown', pointerDown)
    window.addEventListener('pointermove', pointerMove)
    window.addEventListener('pointerup', pointerUp)
    dialog.addEventListener('click', click, true)
    return () => {
      clearTimeout(settleTimer)
      dialog.removeEventListener('touchstart', touchStart)
      dialog.removeEventListener('touchmove', touchMove)
      dialog.removeEventListener('touchend', touchEnd)
      dialog.removeEventListener('touchcancel', touchEnd)
      dialog.removeEventListener('pointerdown', pointerDown)
      window.removeEventListener('pointermove', pointerMove)
      window.removeEventListener('pointerup', pointerUp)
      dialog.removeEventListener('click', click, true)
    }
  }, [ref, kind])
}
