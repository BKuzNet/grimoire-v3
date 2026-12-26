import { animateTabEnter, isMotionEnabled } from './motion'
import type { ReaderContext } from './readerContext'
import type { GrimoireState } from './state'

const MAIN_TABS: readonly GrimoireState['tab'][] = ['catalog', 'equipment', 'reference', 'favorites']
const REF_TABS: readonly GrimoireState['refTab'][] = ['conditions', 'deities', 'monsters', 'combat', 'map']

let multiTouchUntil = 0

function trackMultiTouch(): void {
  const markMulti = (e: TouchEvent) => {
    if (e.touches.length > 1) {
      multiTouchUntil = performance.now() + 360
    }
  }
  const onEnd = (e: TouchEvent) => {
    if (e.touches.length > 0 && multiTouchUntil > performance.now()) {
      multiTouchUntil = performance.now() + 260
    }
  }
  window.addEventListener('touchstart', markMulti, { passive: true, capture: true })
  window.addEventListener('touchmove', markMulti, { passive: true, capture: true })
  window.addEventListener('touchend', onEnd, { passive: true, capture: true })
}

function isPageZoomed(): boolean {
  const vv = window.visualViewport
  return !!vv && vv.scale > 1.04
}

function isGestureBlocked(): boolean {
  return isPageZoomed() || performance.now() < multiTouchUntil
}

function isInteractiveSwipeZone(target: EventTarget | null): boolean {
  const el = target instanceof HTMLElement ? target : null
  if (!el) return false
  if (el.closest('.map-stage, .dg-stage, .results-wrap, input, textarea, select, [data-no-swipe]')) return true
  let cur: HTMLElement | null = el
  while (cur && cur !== document.body) {
    if (cur.scrollWidth > cur.clientWidth + 6) {
      const ov = getComputedStyle(cur).overflowX
      if (ov === 'auto' || ov === 'scroll') return true
    }
    cur = cur.parentElement
  }
  return false
}

function visibleRefTabs(): GrimoireState['refTab'][] {
  return REF_TABS.filter(name => {
    const btn = document.querySelector<HTMLElement>(`[data-ref-tab="${name}"]`)
    return btn && !btn.hidden
  })
}

function bindDialogSwipeDown(dialog: HTMLDialogElement): void {
  let startY = 0
  let startX = 0
  let startT = 0
  let tracking = false
  let dragging = false
  let lastDy = 0

  dialog.addEventListener('touchstart', (e: TouchEvent) => {
    if (!dialog.open || e.touches.length !== 1 || isGestureBlocked()) {
      tracking = false
      return
    }
    const target = e.target as HTMLElement | null
    if (target?.closest('input, textarea, select, .map-stage, .dg-stage')) return
    const onHead = !!target?.closest('.dialog-head, .sheet-handle')
    if (!onHead && dialog.scrollTop > 4) return
    startY = e.touches[0].clientY
    startX = e.touches[0].clientX
    startT = performance.now()
    lastDy = 0
    tracking = true
    dragging = false
  }, { passive: true })

  dialog.addEventListener('touchmove', (e: TouchEvent) => {
    if (!tracking) return
    if (e.touches.length !== 1 || isGestureBlocked()) {
      tracking = false
      dragging = false
      dialog.style.transform = ''
      dialog.style.opacity = ''
      return
    }
    const dy = e.touches[0].clientY - startY
    const dx = Math.abs(e.touches[0].clientX - startX)
    if (!dragging) {
      if (dy < 12) return
      if (dx > dy * 0.75 || (!((e.target as HTMLElement | null)?.closest('.dialog-head, .sheet-handle')) && dialog.scrollTop > 4)) {
        tracking = false
        return
      }
      dragging = true
      dialog.style.transition = 'none'
    }
    if (dy <= 0) {
      dialog.style.transform = ''
      dialog.style.opacity = ''
      lastDy = 0
      return
    }
    lastDy = dy
    if (isMotionEnabled()) {
      dialog.style.transform = `translate3d(0, ${Math.min(280, dy)}px, 0)`
      dialog.style.opacity = String(Math.max(0.55, 1 - dy / 520))
    }
  }, { passive: true })

  const end = () => {
    if (!tracking) return
    tracking = false
    if (!dragging) return
    dragging = false
    const dt = Math.max(1, performance.now() - startT)
    const velocity = lastDy / dt
    if (!isGestureBlocked() && (lastDy > 86 || (lastDy > 46 && velocity > 0.45))) {
      dialog.close()
    } else {
      dialog.style.transition = isMotionEnabled() ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease' : ''
      dialog.style.transform = ''
      dialog.style.opacity = ''
    }
    lastDy = 0
  }

  dialog.addEventListener('touchend', end, { passive: true })
  dialog.addEventListener('touchcancel', end, { passive: true })
  dialog.addEventListener('close', () => {
    dialog.style.transform = ''
    dialog.style.opacity = ''
    dialog.style.transition = ''
  })
}

function bindDialogEdgeBack(ctx: ReaderContext, dialog: HTMLDialogElement, onBack: () => void): void {
  let startX = 0
  let startY = 0
  let active = false

  dialog.addEventListener('touchstart', (e: TouchEvent) => {
    if (!dialog.open || e.touches.length !== 1 || isGestureBlocked()) {
      active = false
      return
    }
    const t = e.touches[0]
    if (t.clientX > 28 || isInteractiveSwipeZone(e.target)) return
    startX = t.clientX
    startY = t.clientY
    active = true
  }, { passive: true })

  dialog.addEventListener('touchend', (e: TouchEvent) => {
    if (!active || !e.changedTouches.length) return
    active = false
    if (isGestureBlocked()) return
    const t = e.changedTouches[0]
    const dx = t.clientX - startX
    const dy = Math.abs(t.clientY - startY)
    if (dx > 68 && dx > dy * 1.5) {
      ctx.native?.vibrate()
      onBack()
    }
  }, { passive: true })
}

/**
 * Conflict-free tab navigation gestures:
 * Swiping the page body NEVER hijacks pinch-to-zoom, map panning, or reading.
 * Instead, swipe directly on the bottom navigation bar (.bottom-nav) for main tabs,
 * or on the Reference subtab strip (.subtabs) for subtabs.
 */
function bindNavBarSwipes(ctx: ReaderContext): void {
  const bottomNav = document.querySelector<HTMLElement>('.bottom-nav')
  if (bottomNav) {
    let startX = 0
    let startY = 0
    let tracking = false
    bottomNav.addEventListener('touchstart', (e: TouchEvent) => {
      if (e.touches.length !== 1 || document.querySelector('dialog[open]') || isGestureBlocked()) return
      startX = e.touches[0].clientX
      startY = e.touches[0].clientY
      tracking = true
    }, { passive: true })
    bottomNav.addEventListener('touchend', (e: TouchEvent) => {
      if (!tracking || !e.changedTouches.length) return
      tracking = false
      if (document.querySelector('dialog[open]') || isGestureBlocked()) return
      const dx = e.changedTouches[0].clientX - startX
      const dy = Math.abs(e.changedTouches[0].clientY - startY)
      if (Math.abs(dx) < 42 || Math.abs(dx) < dy * 1.3) return
      const dir = dx < 0 ? 1 : -1
      const tabIdx = MAIN_TABS.indexOf(ctx.state.tab)
      const nextIdx = tabIdx + dir
      if (nextIdx >= 0 && nextIdx < MAIN_TABS.length) {
        ctx.switchTab(MAIN_TABS[nextIdx])
        ctx.native?.vibrate()
      }
    }, { passive: true })
  }

  const subtabs = document.querySelector<HTMLElement>('.subtabs')
  if (subtabs) {
    let startX = 0
    let startY = 0
    let tracking = false
    subtabs.addEventListener('touchstart', (e: TouchEvent) => {
      if (e.touches.length !== 1 || document.querySelector('dialog[open]') || isGestureBlocked()) return
      startX = e.touches[0].clientX
      startY = e.touches[0].clientY
      tracking = true
    }, { passive: true })
    subtabs.addEventListener('touchend', (e: TouchEvent) => {
      if (!tracking || !e.changedTouches.length) return
      tracking = false
      if (document.querySelector('dialog[open]') || isGestureBlocked() || ctx.state.tab !== 'reference') return
      const dx = e.changedTouches[0].clientX - startX
      const dy = Math.abs(e.changedTouches[0].clientY - startY)
      if (Math.abs(dx) < 42 || Math.abs(dx) < dy * 1.3) return
      const dir = dx < 0 ? 1 : -1
      const refs = visibleRefTabs()
      const idx = refs.indexOf(ctx.state.refTab)
      const nextIdx = idx + dir
      if (nextIdx >= 0 && nextIdx < refs.length) {
        ctx.state.refTab = refs[nextIdx]
        ctx.save()
        ctx.renderReference()
        animateTabEnter(ctx.$('ref-' + ctx.state.refTab))
        ctx.native?.vibrate()
      }
    }, { passive: true })
  }
}

function bindLightboxGallerySwipes(ctx: ReaderContext): void {
  const dlg = ctx.$('artLightbox') as HTMLDialogElement | null
  const img = ctx.$('artLightboxImg') as HTMLImageElement | null
  if (!dlg) return
  let startX = 0
  let startY = 0
  let tracking = false
  let draggingX = false

  dlg.addEventListener('touchstart', (e: TouchEvent) => {
    if (!dlg.open || e.touches.length !== 1 || ctx.lightboxGallery.length < 2 || isGestureBlocked()) {
      tracking = false
      draggingX = false
      return
    }
    startX = e.touches[0].clientX
    startY = e.touches[0].clientY
    tracking = true
    draggingX = false
  }, { passive: true })

  dlg.addEventListener('touchmove', (e: TouchEvent) => {
    if (!tracking || !img || e.touches.length !== 1 || isGestureBlocked()) return
    const dx = e.touches[0].clientX - startX
    const dy = Math.abs(e.touches[0].clientY - startY)
    if (!draggingX) {
      if (Math.abs(dx) < 12) return
      if (Math.abs(dx) < dy * 1.35) {
        tracking = false
        return
      }
      draggingX = true
    }
    const rotBase = img.classList.contains('is-flipped-180') ? 180 : 0
    const clamped = Math.max(-180, Math.min(180, dx * 0.78))
    const tiltY = (-clamped * 0.14).toFixed(1)
    const tiltZ = (rotBase + clamped * 0.045).toFixed(2)
    img.style.transition = 'none'
    img.style.transform = `perspective(1100px) translate3d(${clamped}px, 0, 0) rotateY(${tiltY}deg) rotateZ(${tiltZ}deg)`
    img.style.opacity = String(Math.max(0.45, 1 - Math.abs(clamped) / 300))
  }, { passive: true })

  const resetImg = () => {
    if (!img) return
    img.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease'
    img.style.transform = ''
    img.style.opacity = ''
    window.setTimeout(() => { img.style.transition = '' }, 210)
  }

  dlg.addEventListener('touchend', (e: TouchEvent) => {
    if (!tracking || !e.changedTouches.length) return
    const wasDrag = draggingX
    tracking = false
    draggingX = false
    if (isGestureBlocked()) {
      if (wasDrag) resetImg()
      return
    }
    const dx = e.changedTouches[0].clientX - startX
    const dy = Math.abs(e.changedTouches[0].clientY - startY)
    if (Math.abs(dx) < 48 || Math.abs(dx) < dy * 1.35) {
      if (wasDrag) resetImg()
      return
    }
    ctx.stepLightboxGallery(dx < 0 ? 1 : -1)
    ctx.native?.vibrate()
  }, { passive: true })

  dlg.addEventListener('touchcancel', () => {
    if (draggingX) resetImg()
    tracking = false
    draggingX = false
  }, { passive: true })

  ctx.$('artLightboxPrev')?.addEventListener('click', () => ctx.stepLightboxGallery(-1))
  ctx.$('artLightboxNext')?.addEventListener('click', () => ctx.stepLightboxGallery(1))
}

function bindDeityDossierSwipes(ctx: ReaderContext): void {
  const dlg = ctx.$('detailDialog') as HTMLDialogElement | null
  const body = ctx.$('detailBody') as HTMLElement | null
  if (!dlg || !body) return
  let startX = 0
  let startY = 0
  let tracking = false
  let draggingX = false

  dlg.addEventListener('touchstart', (e: TouchEvent) => {
    if (!dlg.open || ctx.currentDetail?.kind !== 'deity' || e.touches.length !== 1 || isGestureBlocked()) {
      tracking = false
      draggingX = false
      return
    }
    const x = e.touches[0].clientX
    // Leave left edge (< 36px) strictly for bindDialogEdgeBack
    if (x < 36) {
      tracking = false
      draggingX = false
      return
    }
    startX = x
    startY = e.touches[0].clientY
    tracking = true
    draggingX = false
  }, { passive: true })

  dlg.addEventListener('touchmove', (e: TouchEvent) => {
    if (!tracking || e.touches.length !== 1 || isGestureBlocked()) return
    const dx = e.touches[0].clientX - startX
    const dy = Math.abs(e.touches[0].clientY - startY)
    if (!draggingX) {
      if (Math.abs(dx) < 14) return
      if (Math.abs(dx) < dy * 1.4) {
        tracking = false
        return
      }
      draggingX = true
    }
    const clamped = Math.max(-120, Math.min(120, dx * 0.55))
    const tiltY = (-clamped * 0.12).toFixed(1)
    body.style.transition = 'none'
    body.style.transform = `perspective(1200px) translate3d(${clamped}px, 0, 0) rotateY(${tiltY}deg)`
    body.style.opacity = String(Math.max(0.55, 1 - Math.abs(clamped) / 260))
  }, { passive: true })

  const resetBody = () => {
    body.style.transition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease'
    body.style.transform = ''
    body.style.opacity = ''
    window.setTimeout(() => { body.style.transition = '' }, 190)
  }

  dlg.addEventListener('touchend', (e: TouchEvent) => {
    if (!tracking || !e.changedTouches.length) return
    const wasDrag = draggingX
    tracking = false
    draggingX = false
    if (isGestureBlocked()) {
      if (wasDrag) resetBody()
      return
    }
    const dx = e.changedTouches[0].clientX - startX
    const dy = Math.abs(e.changedTouches[0].clientY - startY)
    if (Math.abs(dx) < 56 || Math.abs(dx) < dy * 1.4) {
      if (wasDrag) resetBody()
      return
    }
    ctx.stepDeityDossier(dx < 0 ? 1 : -1)
    ctx.native?.vibrate()
  }, { passive: true })

  dlg.addEventListener('touchcancel', () => {
    if (draggingX) resetBody()
    tracking = false
    draggingX = false
  }, { passive: true })
}

function bindScrollChrome(ctx: ReaderContext): void {
  let lastY = window.scrollY
  let ticking = false
  window.addEventListener('scroll', () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => {
      ticking = false
      const y = window.scrollY
      const dy = y - lastY
      lastY = y
      if (document.querySelector('dialog[open]') || (ctx.state.tab === 'reference' && ctx.state.refTab === 'map' && ctx.mapViewMode === 'map')) {
        document.body.classList.remove('mast-hidden')
        return
      }
      if (y < 44) {
        document.body.classList.remove('mast-hidden')
      } else if (dy > 10 && y > 64) {
        document.body.classList.add('mast-hidden')
      } else if (dy < -8) {
        document.body.classList.remove('mast-hidden')
      }
    })
  }, { passive: true })
}

export function bindGestures(ctx: ReaderContext): void {
  trackMultiTouch()
  bindScrollChrome(ctx)

  // 1. Swipe-down-to-close on every modal dialog & bottom sheet (blocked when zoomed)
  for (const dlg of document.querySelectorAll<HTMLDialogElement>('dialog')) {
    bindDialogSwipeDown(dlg)
  }

  // 2. Left-edge swipe-right back inside detailDialog and browseDialog
  const detailDlg = ctx.$('detailDialog') as HTMLDialogElement | null
  if (detailDlg) {
    bindDialogEdgeBack(ctx, detailDlg, () => {
      if (ctx.dialogStack.length) {
        const prev = ctx.dialogStack.pop()!
        void ctx.openDetail(prev.kind, prev.id, { pushHistory: false, scrollTop: prev.scrollTop, slideDir: 'back' })
      } else {
        detailDlg.close()
      }
    })
  }
  const browseDlg = ctx.$('browseDialog') as HTMLDialogElement | null
  if (browseDlg) {
    bindDialogEdgeBack(ctx, browseDlg, () => {
      if (ctx.browseState.selected) {
        ctx.browseState.selected = ''
        ctx.renderBrowse()
      } else {
        browseDlg.close()
      }
    })
  }

  // 3. Conflict-free bar swipes (.bottom-nav & .subtabs only; page body stays 100% free for zoom/pan)
  bindNavBarSwipes(ctx)

  // 4. Horizontal swipe + prev/next buttons inside monster/deity ArtLightbox (blocked when zoomed)
  bindLightboxGallerySwipes(ctx)

  // 5. Horizontal card-flip swipe between deities inside deity dossier (x >= 36px so edge-back stays conflict-free)
  bindDeityDossierSwipes(ctx)
}
