export function isMotionEnabled(): boolean {
  if (document.body.classList.contains('reduce-motion')) return false
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  } catch {}
  return true
}

export function triggerClass(el: HTMLElement | null, cls: string, ms = 420): void {
  if (!el || !isMotionEnabled()) return
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
  window.setTimeout(() => el.classList.remove(cls), ms)
}

export function animateTabEnter(el: HTMLElement | null): void {
  triggerClass(el, 'motion-tab-enter', 200)
}

export function animateDetailSlide(bodyEl: HTMLElement | null, dir: 'in' | 'back'): void {
  if (!bodyEl || !isMotionEnabled()) return
  bodyEl.classList.remove('motion-slide-in', 'motion-slide-back')
  void bodyEl.offsetWidth
  const cls = dir === 'in' ? 'motion-slide-in' : 'motion-slide-back'
  bodyEl.classList.add(cls)
  window.setTimeout(() => bodyEl.classList.remove(cls), 220)
}

// Signature Moment 1: Tarot 3D Lift & Flip for Deities
export function animateDeityFlip(sourceEl: HTMLElement | null, imgUrl: string): void {
  if (!sourceEl || !imgUrl || !isMotionEnabled()) return
  const artEl = sourceEl.querySelector<HTMLElement>('.deity-art-wrap') || sourceEl
  const rect = artEl.getBoundingClientRect()
  if (!rect.width || !rect.height) return

  document.querySelectorAll('.tarot-flip-stage').forEach(n => n.remove())

  const stage = document.createElement('div')
  stage.className = 'tarot-flip-stage'
  stage.setAttribute('aria-hidden', 'true')

  const card = document.createElement('div')
  card.className = 'tarot-flip-card'
  card.style.left = rect.left + 'px'
  card.style.top = rect.top + 'px'
  card.style.width = rect.width + 'px'
  card.style.height = rect.height + 'px'

  const front = document.createElement('div')
  front.className = 'tarot-face tarot-front'
  const img = document.createElement('img')
  img.src = imgUrl
  img.alt = ''
  const glint = document.createElement('span')
  glint.className = 'tarot-glint'
  front.appendChild(img)
  front.appendChild(glint)

  const back = document.createElement('div')
  back.className = 'tarot-face tarot-back'
  back.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M24 6l4.8 13.2L42 24l-13.2 4.8L24 42l-4.8-13.2L6 24l13.2-4.8z"/><circle cx="24" cy="24" r="4"/></svg>`

  card.appendChild(front)
  card.appendChild(back)
  stage.appendChild(card)
  document.body.appendChild(stage)

  const targetW = Math.min(240, window.innerWidth * 0.56)
  const scale = targetW / rect.width
  const dx = window.innerWidth / 2 - (rect.left + rect.width / 2)
  const dy = window.innerHeight * 0.44 - (rect.top + rect.height / 2)

  requestAnimationFrame(() => {
    card.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale.toFixed(3)}) rotateY(180deg)`
    stage.classList.add('is-flipping')
  })

  window.setTimeout(() => stage.classList.add('is-fading'), 240)
  window.setTimeout(() => stage.remove(), 420)
}

// Signature Moment 2: Shared-Element FLIP fly-in to Art Lightbox + 180° Table Flip + Swipe-Down Dismiss
export function animateLightboxFlyIn(sourceEl: HTMLElement | null, targetImg: HTMLImageElement | null): void {
  if (!sourceEl || !targetImg || !isMotionEnabled()) return
  const srcImg = sourceEl.querySelector<HTMLElement>('img') || sourceEl
  const from = srcImg.getBoundingClientRect()
  if (!from.width || !from.height) return

  requestAnimationFrame(() => {
    const to = targetImg.getBoundingClientRect()
    if (!to.width || !to.height) return
    const dx = from.left + from.width / 2 - (to.left + to.width / 2)
    const dy = from.top + from.height / 2 - (to.top + to.height / 2)
    const sx = Math.max(0.2, Math.min(1.5, from.width / to.width))
    const sy = Math.max(0.2, Math.min(1.5, from.height / to.height))
    targetImg.style.transition = 'none'
    targetImg.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
    void targetImg.offsetWidth
    targetImg.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)'
    targetImg.style.transform = ''
    window.setTimeout(() => {
      targetImg.style.transition = ''
    }, 280)
  })
}

export function bindLightboxGestures(
  dialog: HTMLDialogElement,
  img: HTMLImageElement,
  rotateBtn: HTMLButtonElement | null
): void {
  let flipped = false
  const syncFlip = () => {
    img.classList.toggle('is-flipped-180', flipped)
    if (rotateBtn) {
      rotateBtn.setAttribute('aria-pressed', String(flipped))
    }
  }
  if (rotateBtn) {
    rotateBtn.onclick = () => {
      flipped = !flipped
      syncFlip()
    }
  }
  dialog.addEventListener('close', () => {
    flipped = false
    syncFlip()
    dialog.style.transform = ''
    dialog.style.opacity = ''
    dialog.style.transition = ''
  })

  // Swipe down to dismiss on touch devices
  let startY = 0
  let startX = 0
  let tracking = false
  let lastDy = 0

  dialog.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1 || dialog.scrollTop > 4) return
    startY = e.touches[0].clientY
    startX = e.touches[0].clientX
    lastDy = 0
    tracking = true
    dialog.style.transition = 'none'
  }, { passive: true })

  dialog.addEventListener('touchmove', (e: TouchEvent) => {
    if (!tracking || e.touches.length !== 1) return
    const dy = e.touches[0].clientY - startY
    const dx = Math.abs(e.touches[0].clientX - startX)
    if (dy <= 0 || dx > Math.max(32, dy * 0.8)) {
      if (lastDy > 0) {
        dialog.style.transform = ''
        dialog.style.opacity = ''
      }
      return
    }
    lastDy = dy
    if (isMotionEnabled()) {
      dialog.style.transform = `translate3d(0, ${Math.min(240, dy)}px, 0) scale(${Math.max(0.9, 1 - dy / 1400).toFixed(3)})`
      dialog.style.opacity = String(Math.max(0.35, 1 - dy / 420))
    }
  }, { passive: true })

  const finishSwipe = () => {
    if (!tracking) return
    tracking = false
    if (lastDy > 78) {
      dialog.close()
    } else {
      dialog.style.transition = isMotionEnabled() ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease' : ''
      dialog.style.transform = ''
      dialog.style.opacity = ''
    }
    lastDy = 0
  }
  dialog.addEventListener('touchend', finishSwipe, { passive: true })
  dialog.addEventListener('touchcancel', finishSwipe, { passive: true })
}

// Signature Moment 3: Condition SVG stroke draw + Trap lethality border pulse
export function animateConditionHero(detailBody: HTMLElement | null): void {
  if (!detailBody || !isMotionEnabled()) return
  const shapes = detailBody.querySelectorAll<SVGGeometryElement>('.cond-hero-ico path, .cond-hero-ico circle, .cond-hero-ico rect, .cond-hero-ico ellipse')
  shapes.forEach(s => {
    try {
      const len = Math.ceil(s.getTotalLength())
      if (len > 0) {
        s.style.strokeDasharray = String(len)
        s.style.strokeDashoffset = String(len)
        s.classList.add('cond-stroke-draw')
      }
    } catch {}
  })
  const chips = detailBody.querySelectorAll<HTMLElement>('.cond-chips .cond-chip')
  chips.forEach((ch, idx) => {
    ch.style.animationDelay = `${idx * 35}ms`
    ch.classList.add('cond-chip-in')
  })
}

export function animateTrapPulse(detailDialog: HTMLElement | null, lethality: string): void {
  if (!detailDialog || !isMotionEnabled()) return
  const safe = ['low', 'medium', 'high', 'deadly'].includes(lethality) ? lethality : 'medium'
  detailDialog.classList.remove('trap-pulse-low', 'trap-pulse-medium', 'trap-pulse-high', 'trap-pulse-deadly')
  void detailDialog.offsetWidth
  const cls = 'trap-pulse-' + safe
  detailDialog.classList.add(cls)
  window.setTimeout(() => detailDialog.classList.remove(cls), 520)
}

// Signature Moment 4: Live Dice Tumble & Crit/Fumble Reaction + Wild Magic Roulette
export function animateDiceResult(
  numEl: HTMLElement | null,
  containerEl: HTMLElement | null,
  finalTotal: number,
  opts: { sides?: number; count?: number; isCrit?: boolean; isFumble?: boolean } = {}
): void {
  if (!numEl || !isMotionEnabled()) return
  const sides = opts.sides || 6
  const count = opts.count || 1
  const minVal = Math.min(finalTotal, count)
  const maxVal = Math.max(finalTotal, count * sides)
  const span = Math.max(2, maxVal - minVal)
  const start = performance.now()
  const duration = 200
  let lastTick = 0

  containerEl?.classList.remove('is-roll-crit', 'is-roll-fumble')
  numEl.classList.remove('roll-num-pop')

  const step = (now: number) => {
    if (!numEl.isConnected) return
    const elapsed = now - start
    if (elapsed < duration) {
      if (now - lastTick >= 34) {
        lastTick = now
        numEl.textContent = String(minVal + Math.floor(Math.random() * (span + 1)))
      }
      requestAnimationFrame(step)
      return
    }
    numEl.textContent = String(finalTotal)
    triggerClass(numEl, 'roll-num-pop', 280)
    if (opts.isCrit && containerEl) triggerClass(containerEl, 'is-roll-crit', 520)
    else if (opts.isFumble && containerEl) triggerClass(containerEl, 'is-roll-fumble', 420)
  }
  requestAnimationFrame(step)
}

let wildRouletteSerial = 0
export function animateWildRoulette(finalRoll: number): void {
  const rows = [...document.querySelectorAll<HTMLElement>('.wild-row')]
  if (!rows.length || !isMotionEnabled()) return
  const serial = ++wildRouletteSerial
  const steps = 7
  const picks: number[] = []
  for (let i = 0; i < steps - 1; i++) {
    picks.push(Math.floor(Math.random() * rows.length) + 1)
  }
  picks.push(finalRoll)

  let delay = 0
  picks.forEach((roll, idx) => {
    delay += 35 + idx * 14
    window.setTimeout(() => {
      if (serial !== wildRouletteSerial) return
      for (const tr of rows) {
        const n = Number(tr.dataset.wildRow)
        tr.classList.toggle('is-roulette', idx < picks.length - 1 && n === roll)
        if (idx === picks.length - 1) tr.classList.toggle('is-rolled', n === finalRoll)
      }
    }, delay)
  })
}

// Signature Moment 5: Star Spark Burst + Badge Pop + Favorites FLIP Reorder + Ink Marker Wave
export function animateStarBurst(btnEl: HTMLElement | null, added: boolean): void {
  if (!btnEl || !isMotionEnabled()) return
  triggerClass(btnEl, added ? 'star-pop-on' : 'star-pop-off', 300)
  if (!added) return
  const rect = btnEl.getBoundingClientRect()
  if (!rect.width) return
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const burst = document.createElement('div')
  burst.className = 'star-burst'
  burst.setAttribute('aria-hidden', 'true')
  burst.style.left = cx + 'px'
  burst.style.top = cy + 'px'
  for (let i = 0; i < 6; i++) {
    const ray = document.createElement('span')
    ray.className = 'star-ray'
    ray.style.setProperty('--ang', `${i * 60}deg`)
    burst.appendChild(ray)
  }
  document.body.appendChild(burst)
  window.setTimeout(() => burst.remove(), 460)
}

export function animateFavBadge(badgeEl: HTMLElement | null): void {
  triggerClass(badgeEl, 'badge-pop', 320)
}

export function captureFlipPositions(container: HTMLElement | null): Map<string, DOMRect> {
  const map = new Map<string, DOMRect>()
  if (!container || !isMotionEnabled()) return map
  for (const card of container.querySelectorAll<HTMLElement>('[data-key]')) {
    const key = card.dataset.key
    if (key) map.set(key, card.getBoundingClientRect())
  }
  return map
}

export function playFlipAnimation(container: HTMLElement | null, before: Map<string, DOMRect>): void {
  if (!container || !before.size || !isMotionEnabled()) return
  for (const card of container.querySelectorAll<HTMLElement>('[data-key]')) {
    const key = card.dataset.key
    if (!key) continue
    const prev = before.get(key)
    if (!prev) continue
    const next = card.getBoundingClientRect()
    const dx = prev.left - next.left
    const dy = prev.top - next.top
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
    card.style.transition = 'none'
    card.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
    void card.offsetWidth
    card.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
    card.style.transform = ''
    window.setTimeout(() => { card.style.transition = '' }, 240)
  }
}

export function animateMarkerResetWave(container: HTMLElement | null): void {
  if (!container || !isMotionEnabled()) return
  const dots = container.querySelectorAll<HTMLElement>('.marker-dot')
  dots.forEach((dot, idx) => {
    dot.style.animationDelay = `${Math.min(260, idx * 24)}ms`
    dot.classList.remove('marker-wave')
    void dot.offsetWidth
    dot.classList.add('marker-wave')
    window.setTimeout(() => {
      dot.classList.remove('marker-wave')
      dot.style.animationDelay = ''
    }, 450 + Math.min(260, idx * 24))
  })
}
