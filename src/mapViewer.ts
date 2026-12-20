interface Point {
  x: number
  y: number
}

interface MapState {
  scale: number
  minScale: number
  maxScale: number
  x: number
  y: number
  ready: boolean
  pointers: Map<number, Point>
  startDist: number
  startScale: number
  startMid: Point | null
  lastSingle: Point | null
}

export function createMapViewer(getEl: (id: string) => HTMLElement | null, getMapUrl: () => string) {
  const mapState: MapState = {
    scale: 1, minScale: 0.2, maxScale: 4, x: 0, y: 0, ready: false,
    pointers: new Map(), startDist: 0, startScale: 1, startMid: null, lastSingle: null
  }

  function applyMapTransform(): void {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!mapState.ready || !stage || !img) return
    const sw = stage.clientWidth
    const sh = stage.clientHeight
    const iw = img.naturalWidth * mapState.scale
    const ih = img.naturalHeight * mapState.scale
    mapState.x = iw <= sw ? (sw - iw) / 2 : Math.min(0, Math.max(sw - iw, mapState.x))
    mapState.y = ih <= sh ? (sh - ih) / 2 : Math.min(0, Math.max(sh - ih, mapState.y))
    img.style.transform = `translate3d(${mapState.x}px, ${mapState.y}px, 0) scale(${mapState.scale})`
  }

  function resetMapView(): void {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth || !stage.clientWidth) return
    const fit = Math.min(stage.clientWidth / img.naturalWidth, stage.clientHeight / img.naturalHeight)
    mapState.minScale = Math.min(fit, 1)
    mapState.scale = fit
    mapState.x = (stage.clientWidth - img.naturalWidth * fit) / 2
    mapState.y = (stage.clientHeight - img.naturalHeight * fit) / 2
    mapState.ready = true
    applyMapTransform()
  }

  function zoomMapBy(factor: number, cx?: number, cy?: number): void {
    const stage = getEl('mapStage')
    if (!mapState.ready || !stage) return
    const px = cx ?? stage.clientWidth / 2
    const py = cy ?? stage.clientHeight / 2
    const next = Math.max(mapState.minScale, Math.min(mapState.maxScale, mapState.scale * factor))
    const ratio = next / mapState.scale
    mapState.x = px - (px - mapState.x) * ratio
    mapState.y = py - (py - mapState.y) * ratio
    mapState.scale = next
    applyMapTransform()
  }

  function initMapViewer(): void {
    const img = getEl('mapImg') as HTMLImageElement | null
    const stage = getEl('mapStage')
    if (!img || !stage) return
    const url = getMapUrl()
    if (!url) {
      const shell = stage.closest('.map-shell') as HTMLElement | null
      if (shell) shell.hidden = true
      return
    }
    if (!img.src) {
      img.onload = () => resetMapView()
      img.src = url
    } else if (!mapState.ready) {
      resetMapView()
    }
    if (stage.dataset.bound) return
    stage.dataset.bound = '1'
    stage.addEventListener('wheel', e => {
      e.preventDefault()
      const rect = stage.getBoundingClientRect()
      zoomMapBy(e.deltaY < 0 ? 1.22 : 0.82, e.clientX - rect.left, e.clientY - rect.top)
    }, { passive: false })
    stage.addEventListener('pointerdown', e => {
      stage.setPointerCapture(e.pointerId)
      mapState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (mapState.pointers.size === 1) {
        mapState.lastSingle = { x: e.clientX, y: e.clientY }
      } else if (mapState.pointers.size === 2) {
        const [a, b] = [...mapState.pointers.values()]
        mapState.startDist = Math.hypot(a.x - b.x, a.y - b.y) || 1
        mapState.startScale = mapState.scale
        const rect = stage.getBoundingClientRect()
        mapState.startMid = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top }
      }
    })
    stage.addEventListener('pointermove', e => {
      if (!mapState.pointers.has(e.pointerId)) return
      mapState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (mapState.pointers.size === 1 && mapState.lastSingle) {
        mapState.x += e.clientX - mapState.lastSingle.x
        mapState.y += e.clientY - mapState.lastSingle.y
        mapState.lastSingle = { x: e.clientX, y: e.clientY }
        applyMapTransform()
      } else if (mapState.pointers.size === 2 && mapState.startMid) {
        const [a, b] = [...mapState.pointers.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1
        const desired = Math.max(mapState.minScale, Math.min(mapState.maxScale, mapState.startScale * (dist / mapState.startDist)))
        const ratio = desired / mapState.scale
        mapState.x = mapState.startMid.x - (mapState.startMid.x - mapState.x) * ratio
        mapState.y = mapState.startMid.y - (mapState.startMid.y - mapState.y) * ratio
        mapState.scale = desired
        applyMapTransform()
      }
    })
    const endPtr = (e: PointerEvent) => {
      mapState.pointers.delete(e.pointerId)
      if (mapState.pointers.size === 1) {
        const p = [...mapState.pointers.values()][0]
        mapState.lastSingle = { x: p.x, y: p.y }
      } else {
        mapState.lastSingle = null
      }
    }
    stage.addEventListener('pointerup', endPtr)
    stage.addEventListener('pointercancel', endPtr)
    const zoomIn = getEl('mapZoomIn')
    const zoomOut = getEl('mapZoomOut')
    const zoomReset = getEl('mapZoomReset')
    const fullBtn = getEl('mapFullBtn')
    if (zoomIn) zoomIn.onclick = () => zoomMapBy(1.35)
    if (zoomOut) zoomOut.onclick = () => zoomMapBy(0.74)
    if (zoomReset) zoomReset.onclick = resetMapView
    if (fullBtn) {
      fullBtn.onclick = () => {
        const shell = stage.closest('.map-shell')
        if (!shell) return
        const full = shell.classList.toggle('fullscreen')
        fullBtn.textContent = full ? 'Свернуть' : 'Крупно'
        document.body.classList.toggle('viewing-map', full)
        requestAnimationFrame(resetMapView)
      }
    }
  }

  return { applyMapTransform, resetMapView, zoomMapBy, initMapViewer }
}
