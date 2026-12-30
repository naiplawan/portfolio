import { createLab } from './scene'
import { degrees, elevation, interpolate, shots, type Shot } from './shots'

type Transition = { start: number; from: Shot; to: Shot }
type Drag = { id: number; x: number; y: number; angle: number; tilt: number; moved: boolean }

/** One renderer follows the canvas between the hero and the enlarged native dialog. */
export function startViewer(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  initialView: number,
  choose: (index: number) => void,
) {
  const lab = createLab(canvas, gl)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let view = initialView
  const scrollLab = document.documentElement.hasAttribute('data-scroll-lab')
  let shot = shots[view]
  let transition: Transition | undefined
  let drag: Drag | undefined
  let hoverX = 0
  let hoverY = 0
  let pan = 0
  let tilt = 0
  let frame = 0
  let last = 0
  let elapsed = 0
  let slowFrames = 0
  let economical = false
  let greeting = -Infinity
  let reset: number | undefined
  let active = true
  let paused = false
  let dirty = true

  const still = () => reduced.matches || paused
  const visible = () => active && !document.hidden
  function request() {
    if (!frame && visible()) frame = requestAnimationFrame(draw)
  }
  function invalidate() {
    dirty = true
    request()
  }
  function draw(now: number) {
    frame = 0
    if (!visible()) return
    const interval = last ? now - last : 0
    const dt = Math.min(interval / 1000, 0.08)
    const tracking = Math.abs(pan - hoverX) + Math.abs(tilt - hoverY) > 0.001
    // Direct manipulation gets the full refresh rate. Idle movement is capped at 24 fps.
    if (!dirty && !transition && !tracking && dt < 1 / 24) {
      request()
      return
    }
    // Ignore first paint, resizes and one-off stalls. Keep antialiasing on slow devices.
    if (!economical && !dirty && !still()) {
      slowFrames = interval > 70 ? slowFrames + 1 : 0
      if (slowFrames >= 5) {
        economical = true
        resize()
      }
    }
    last = now
    dirty = false
    if (!still()) elapsed += dt
    if (transition) {
      const progress = still() ? 1 : (now - transition.start) / 540
      shot = interpolate(transition.from, transition.to, progress)
      if (progress >= 1) transition = undefined
    }
    const follow = still() || drag ? 1 : 1 - Math.exp(-dt * 13)
    pan += (hoverX - pan) * follow
    tilt += (hoverY - tilt) * follow
    const progress = Math.max(0, Math.min(1, (now - greeting) / 1580))
    const travel = scrollLab && !still() && !drag && !canvas.closest('dialog')
      ? Math.min(1, Math.max(0, window.scrollY / window.innerHeight)) : 0
    lab.draw({ ...shot, yaw: shot.yaw + pan + travel * 0.65, pitch: elevation(shot.pitch + tilt) }, elapsed,
      still() && progress < 1 ? 0.55 : progress)
    if (!canvas.hasAttribute('data-ready')) canvas.setAttribute('data-ready', '')
    if (!still() && !drag) request()
  }

  function announce(yaw: number) {
    const angle = degrees(shots[view].yaw - yaw)
    canvas.setAttribute('aria-valuenow', String(angle))
    canvas.setAttribute('aria-valuetext', angle + '°')
  }
  function select(index: number, target = shots[index]) {
    view = index
    greeting = -Infinity
    transition = { from: shot, to: target, start: performance.now() }
    announce(target.yaw)
    invalidate()
  }

  function rotate(amount: number) {
    const target = transition?.to ?? shot
    select(view, { ...target, yaw: target.yaw - amount * Math.PI / 180 })
  }
  function resetHover() {
    hoverX = hoverY = 0
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame)
    frame = last = 0
  }
  function visibility() {
    if (visible()) invalidate()
    else stop()
  }
  function motion() {
    resetHover()
    resize()
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    // Cap the drawing buffer, in particular on high-density phones and large displays.
    const budget = economical && !still() ? Math.min(600, Math.max(380, w)) : 1280
    lab.resize(w, h, Math.min(Math.max(devicePixelRatio, 1.35), 2, budget / w))
    invalidate()
  }
  function theme() {
    lab.theme(document.documentElement.classList.contains('dark'))
    invalidate()
  }

  function down(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    if (transition) {
      shot = transition.to
      transition = undefined
    }
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      angle: shot.yaw + pan, tilt: shot.pitch + tilt, moved: false,
    }
    canvas.setPointerCapture(event.pointerId)
    resetHover()
  }
  function move(event: PointerEvent) {
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.x
      const dy = event.clientY - drag.y
      if (!drag.moved && (Math.hypot(dx, dy) < 5 || (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)))) return
      drag.moved = true
      const yaw = drag.angle - dx * 5.7 / canvas.clientWidth
      const pitch = elevation(drag.tilt + dy / canvas.clientHeight)
      shot = { ...shot, yaw, pitch }
      announce(yaw)
      invalidate()
    } else if (event.pointerType === 'mouse' && !still()) {
      hoverX = (event.offsetX / canvas.clientWidth - 0.5) * 0.32
      hoverY = (0.5 - event.offsetY / canvas.clientHeight) * 0.13
    }
  }
  function greet() {
    greeting = performance.now()
    // In reduced motion the greeting is a single pose, with no idle loop.
    clearTimeout(reset)
    reset = window.setTimeout(() => {
      greeting = -Infinity
      invalidate()
    }, 1600)
    invalidate()
  }
  function release(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const tap = event.type === 'pointerup' && !drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5
    drag = undefined
    if (tap) {
      const bounds = canvas.getBoundingClientRect()
      const item = lab.pick(2 * (event.clientX - bounds.left) / bounds.width - 1, 1 - 2 * (event.clientY - bounds.top) / bounds.height)
      if (view !== 0) choose(0)
      else if (item === 0) greet()
      else if (item) choose(item)
    }
    invalidate()
  }
  function key(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const step = event.shiftKey ? 45 : 15
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        rotate(step)
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        rotate(-step)
        break
      case 'Enter':
      case ' ':
        if (view) choose(0)
        else greet()
        break
      case 'Home':
        select(view)
        break
      case 'End':
        select(view, { ...shots[view], yaw: shots[view].yaw - Math.PI * 359 / 180 })
        break
      default: return
    }
    event.preventDefault()
  }

  const size = new ResizeObserver(resize)
  const viewport = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting
    visibility()
  })
  const palette = new MutationObserver(theme)
  size.observe(canvas)
  viewport.observe(canvas)
  palette.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  document.addEventListener('visibilitychange', visibility)
  reduced.addEventListener('change', motion)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', resetHover)
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('keydown', key)
  theme()
  resize()

  function dispose() {
    stop()
    active = false
    clearTimeout(reset)
    size.disconnect()
    viewport.disconnect()
    palette.disconnect()
    document.removeEventListener('visibilitychange', visibility)
    reduced.removeEventListener('change', motion)
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerleave', resetHover)
    canvas.removeEventListener('pointerup', release)
    canvas.removeEventListener('lostpointercapture', release)
    canvas.removeEventListener('keydown', key)
    lab.dispose()
  }

  return {
    canvas, select, rotate, dispose,
    pause(value: boolean) {
      paused = value
      motion()
    },
  }
}
export type Viewer = ReturnType<typeof startViewer>
