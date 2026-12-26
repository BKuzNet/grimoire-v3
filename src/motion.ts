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

// Signature Moment 1: In-dialog 3D Tarot Flip for Deities (renders inside Top Layer with zero backdrop artifacts)
export function animateDeityFlip(detailBody: HTMLElement | null): void {
  if (!detailBody || !isMotionEnabled()) return
  const tarotBtn = detailBody.querySelector<HTMLElement>('.detail-art-btn.is-tarot')
  if (!tarotBtn) return
  triggerClass(tarotBtn, 'tarot-3d-enter', 460)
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

export function animateLightboxStep(
  img: HTMLImageElement,
  dir: 1 | -1,
  onSwap: () => void,
  onDone?: () => void
): void {
  const flipped = img.classList.contains('is-flipped-180')
  const rotBase = flipped ? 180 : 0
  const baseTf = flipped ? 'perspective(1100px) rotateZ(180deg)' : 'perspective(1100px)'
  const outX = dir > 0 ? -260 : 260
  const outRY = dir > 0 ? 36 : -36
  const outRZ = rotBase + (dir > 0 ? -8 : 8)
  const inX = dir > 0 ? 230 : -230
  const inRY = dir > 0 ? -42 : 42
  const inRZ = rotBase + (dir > 0 ? 7 : -7)

  const curTransform = img.style.transform || baseTf
  const curOpacity = Number(img.style.opacity || '1')
  img.style.transition = ''
  img.style.transform = ''
  img.style.opacity = ''

  const outAnim = img.animate(
    [
      { transform: curTransform, opacity: curOpacity },
      { transform: `perspective(1100px) translate3d(${outX}px, 0, 0) rotateY(${outRY}deg) rotateZ(${outRZ}deg) scale(0.84)`, opacity: 0 }
    ],
    { duration: 175, easing: 'cubic-bezier(0.4, 0, 0.9, 1)', fill: 'forwards' }
  )

  void outAnim.finished.catch(() => {}).then(async () => {
    onSwap()
    if (typeof img.decode === 'function') {
      await Promise.race([img.decode().catch(() => {}), new Promise<void>(r => window.setTimeout(r, 120))])
    }
    outAnim.cancel()
    const inAnim = img.animate(
      [
        { transform: `perspective(1100px) translate3d(${inX}px, 0, 0) rotateY(${inRY}deg) rotateZ(${inRZ}deg) scale(0.86)`, opacity: 0 },
        { transform: baseTf, opacity: 1 }
      ],
      { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    )
    await inAnim.finished.catch(() => {})
    onDone?.()
  })
}

export function animateDeityDossierTurn(
  body: HTMLElement,
  dir: 1 | -1,
  onSwap: () => Promise<void> | void,
  onDone?: () => void
): void {
  const outX = dir > 0 ? -130 : 130
  const outRY = dir > 0 ? 22 : -22
  const inX = dir > 0 ? 140 : -140
  const inRY = dir > 0 ? -24 : 24

  const curTransform = body.style.transform || 'perspective(1200px)'
  const curOpacity = Number(body.style.opacity || '1')
  body.style.transition = ''
  body.style.transform = ''
  body.style.opacity = ''

  const outAnim = body.animate(
    [
      { transform: curTransform, opacity: curOpacity },
      { transform: `perspective(1200px) translate3d(${outX}px, 0, 0) rotateY(${outRY}deg) scale(0.94)`, opacity: 0 }
    ],
    { duration: 145, easing: 'cubic-bezier(0.4, 0, 0.9, 1)', fill: 'forwards' }
  )

  void outAnim.finished.catch(() => {}).then(async () => {
    await onSwap()
    outAnim.cancel()
    const inAnim = body.animate(
      [
        { transform: `perspective(1200px) translate3d(${inX}px, 0, 0) rotateY(${inRY}deg) scale(0.94)`, opacity: 0 },
        { transform: 'perspective(1200px) translate3d(0, 0, 0) rotateY(0deg) scale(1)', opacity: 1 }
      ],
      { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    )
    await inAnim.finished.catch(() => {})
    onDone?.()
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
  })
}

// Signature Moment 3: Condition SVG stroke draw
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
