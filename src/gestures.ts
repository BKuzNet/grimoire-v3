import { animateTabEnter, isMotionEnabled } from './motion'
import type { ReaderContext } from './readerContext'
import type { GrimoireState } from './state'

const MAIN_TABS: readonly GrimoireState['tab'][] = ['catalog', 'equipment', 'reference', 'favorites']
const REF_TABS: readonly GrimoireState['refTab'][] = ['conditions', 'deities', 'traps', 'monsters', 'combat', 'map']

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
    if (!dialog.open || e.touches.length !== 1) return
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
    if (!tracking || e.touches.length !== 1) return
    const dy = e.touches[0].clientY - startY
    const dx = Math.abs(e.touches[0].clientX - startX)
    if (!dragging) {
      if (dy < 10) return
      if (dx > dy * 0.8 || (!((e.target as HTMLElement | null)?.closest('.dialog-head, .sheet-handle')) && dialog.scrollTop > 4)) {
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
    if (lastDy > 82 || (lastDy > 42 && velocity > 0.45)) {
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
    if (!dialog.open || e.touches.length !== 1) return
    const t = e.touches[0]
    if (t.clientX > 44 || isInteractiveSwipeZone(e.target)) return
    startX = t.clientX
    startY = t.clientY
    active = true
  }, { passive: true })

  dialog.addEventListener('touchend', (e: TouchEvent) => {
    if (!active || !e.changedTouches.length) return
    active = false
    const t = e.changedTouches[0]
    const dx = t.clientX - startX
    const dy = Math.abs(t.clientY - startY)
    if (dx > 64 && dx > dy * 1.4) {
      ctx.native?.vibrate()
      onBack()
    }
  }, { passive: true })
}

function bindMainTabSwipes(ctx: ReaderContext): void {
  const shell = document.querySelector<HTMLElement>('main.shell')
  if (!shell) return
  let startX = 0
  let startY = 0
  let startT = 0
  let tracking = false

  shell.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1 || document.querySelector('dialog[open]') || document.body.classList.contains('viewing-map')) return
    if (isInteractiveSwipeZone(e.target)) return
    startX = e.touches[0].clientX
    startY = e.touches[0].clientY
    startT = performance.now()
    tracking = true
  }, { passive: true })

  shell.addEventListener('touchend', (e: TouchEvent) => {
    if (!tracking || !e.changedTouches.length) return
    tracking = false
    if (document.querySelector('dialog[open]') || document.body.classList.contains('viewing-map')) return
    const dx = e.changedTouches[0].clientX - startX
    const dy = Math.abs(e.changedTouches[0].clientY - startY)
    const dt = performance.now() - startT
    if (Math.abs(dx) < 62 || Math.abs(dx) < dy * 1.45 || dt > 650) return

    const dir = dx < 0 ? 1 : -1 // swipe left -> next (+1), swipe right -> prev (-1)

    if (ctx.state.tab === 'reference') {
      const refs = visibleRefTabs()
      const idx = refs.indexOf(ctx.state.refTab)
      const nextIdx = idx + dir
      if (nextIdx >= 0 && nextIdx < refs.length) {
        ctx.state.refTab = refs[nextIdx]
        ctx.save()
        ctx.renderReference()
        animateTabEnter(ctx.$('ref-' + ctx.state.refTab))
        ctx.native?.vibrate()
        return
      }
    }

    const tabIdx = MAIN_TABS.indexOf(ctx.state.tab)
    const nextTabIdx = tabIdx + dir
    if (nextTabIdx >= 0 && nextTabIdx < MAIN_TABS.length) {
      ctx.switchTab(MAIN_TABS[nextTabIdx])
      ctx.native?.vibrate()
    }
  }, { passive: true })
}

function bindLightboxGallerySwipes(ctx: ReaderContext): void {
  const dlg = ctx.$('artLightbox') as HTMLDialogElement | null
  if (!dlg) return
  let startX = 0
  let startY = 0
  let tracking = false

  dlg.addEventListener('touchstart', (e: TouchEvent) => {
    if (!dlg.open || e.touches.length !== 1 || !ctx.lightboxGallery.length) return
    startX = e.touches[0].clientX
    startY = e.touches[0].clientY
    tracking = true
  }, { passive: true })

  dlg.addEventListener('touchend', (e: TouchEvent) => {
    if (!tracking || !e.changedTouches.length) return
    tracking = false
    const dx = e.changedTouches[0].clientX - startX
    const dy = Math.abs(e.changedTouches[0].clientY - startY)
    if (Math.abs(dx) < 52 || Math.abs(dx) < dy * 1.35) return
    ctx.stepLightboxGallery(dx < 0 ? 1 : -1)
    ctx.native?.vibrate()
  }, { passive: true })

  ctx.$('artLightboxPrev')?.addEventListener('click', () => ctx.stepLightboxGallery(-1))
  ctx.$('artLightboxNext')?.addEventListener('click', () => ctx.stepLightboxGallery(1))
}

export function bindGestures(ctx: ReaderContext): void {
  // 1. Swipe-down-to-close on every modal dialog & bottom sheet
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

  // 3. Horizontal swipe between tabs and reference subtabs
  bindMainTabSwipes(ctx)

  // 4. Horizontal swipe + prev/next buttons inside monster ArtLightbox
  bindLightboxGallerySwipes(ctx)
}
