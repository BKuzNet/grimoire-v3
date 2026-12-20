import { esc } from './constants'
import { MAP_LOCATIONS, MAP_VIEWBOX_H, MAP_VIEWBOX_W, type MapLocation } from './mapLocations'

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
  downPt: Point | null
  moved: boolean
  selectedId: string
  showHints: boolean
}

export function createMapViewer(getEl: (id: string) => HTMLElement | null, getMapUrl: () => string) {
  const mapState: MapState = {
    scale: 1, minScale: 0.2, maxScale: 4, x: 0, y: 0, ready: false,
    pointers: new Map(), startDist: 0, startScale: 1, startMid: null, lastSingle: null,
    downPt: null, moved: false, selectedId: '', showHints: false
  }

  function applyMapTransform(): void {
    const stage = getEl('mapStage')
    const canvas = getEl('mapCanvas')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!mapState.ready || !stage || !img || !canvas) return
    const sw = stage.clientWidth
    const sh = stage.clientHeight
    const iw = img.naturalWidth * mapState.scale
    const ih = img.naturalHeight * mapState.scale
    mapState.x = iw <= sw ? (sw - iw) / 2 : Math.min(0, Math.max(sw - iw, mapState.x))
    mapState.y = ih <= sh ? (sh - ih) / 2 : Math.min(0, Math.max(sh - ih, mapState.y))
    canvas.style.transform = `translate3d(${mapState.x}px, ${mapState.y}px, 0) scale(${mapState.scale})`
  }

  function syncHotspotsLayer(): void {
    const img = getEl('mapImg') as HTMLImageElement | null
    const canvas = getEl('mapCanvas')
    const svg = getEl('mapHotspots')
    if (!img || !canvas || !svg || !img.naturalWidth) return
    canvas.style.width = img.naturalWidth + 'px'
    canvas.style.height = img.naturalHeight + 'px'
    if (!svg.dataset.built) {
      svg.dataset.built = '1'
      svg.setAttribute('viewBox', `0 0 ${MAP_VIEWBOX_W} ${MAP_VIEWBOX_H}`)
      svg.innerHTML = MAP_LOCATIONS.map(loc =>
        `<ellipse class="map-zone" data-map-loc="${esc(loc.id)}" cx="${loc.cx}" cy="${loc.cy}" rx="${loc.rx}" ry="${loc.ry}" role="button" aria-label="${esc(loc.name)}"><title>${esc(loc.name)}</title></ellipse>`
      ).join('')
    }
    svg.classList.toggle('show-hints', mapState.showHints)
    for (const el of svg.querySelectorAll<SVGElement>('.map-zone')) {
      el.classList.toggle('is-selected', el.dataset.mapLoc === mapState.selectedId)
    }
  }

  function focusLocation(loc: MapLocation): void {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth) return
    const targetScale = Math.min(mapState.maxScale, Math.max(mapState.minScale * 2.2, mapState.scale))
    const px = (loc.cx / MAP_VIEWBOX_W) * img.naturalWidth
    const py = (loc.cy / MAP_VIEWBOX_H) * img.naturalHeight
    mapState.scale = targetScale
    mapState.x = stage.clientWidth / 2 - px * targetScale
    mapState.y = stage.clientHeight * 0.42 - py * targetScale
    applyMapTransform()
  }

  function renderLocationPopup(openDialog: boolean): void {
    const dlg = getEl('mapLocDialog') as HTMLDialogElement | null
    const kindEl = getEl('mapLocKind')
    const bodyEl = getEl('mapLocBody')
    const focusBtn = getEl('mapLocFocusBtn')
    const pill = getEl('mapLocPill')
    const loc = MAP_LOCATIONS.find(x => x.id === mapState.selectedId)

    if (!loc) {
      if (dlg?.open) dlg.close()
      if (pill) pill.hidden = true
      return
    }

    if (pill) {
      pill.hidden = false
      pill.innerHTML = `<button type="button" class="map-pill-open" id="mapPillOpen"><span>${esc(loc.name)}</span><small>Описание</small></button><button type="button" class="map-pill-close" id="mapPillClose" aria-label="Снять выделение">×</button>`
      const openBtn = getEl('mapPillOpen')
      if (openBtn) openBtn.onclick = () => renderLocationPopup(true)
      const clearBtn = getEl('mapPillClose')
      if (clearBtn) clearBtn.onclick = () => selectLocation('', false)
    }

    if (kindEl) kindEl.textContent = loc.kind
    if (bodyEl) {
      bodyEl.innerHTML = `
       <h2 id="mapLocTitle" style="margin:0 0 12px">${esc(loc.name)}</h2>
       <div class="detail-prose"><p>${esc(loc.description)}</p></div>
       <div class="map-loc-callout"><strong>На карте:</strong> ${esc(loc.mapNote)}</div>`
    }
    if (focusBtn) {
      focusBtn.onclick = () => {
        if (dlg?.open) dlg.close()
        focusLocation(loc)
      }
    }
    if (openDialog && dlg && !dlg.open) {
      dlg.showModal()
      dlg.scrollTop = 0
    }
  }

  function selectLocation(id: string, openDialog = true): void {
    mapState.selectedId = id
    syncHotspotsLayer()
    renderLocationPopup(openDialog)
  }

  function findLocationAtClientPoint(clientX: number, clientY: number): MapLocation | null {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth || !mapState.ready) return null
    const rect = stage.getBoundingClientRect()
    const imgX = (clientX - rect.left - mapState.x) / mapState.scale
    const imgY = (clientY - rect.top - mapState.y) / mapState.scale
    const vx = (imgX / img.naturalWidth) * MAP_VIEWBOX_W
    const vy = (imgY / img.naturalHeight) * MAP_VIEWBOX_H
    if (vx < 0 || vx > MAP_VIEWBOX_W || vy < 0 || vy > MAP_VIEWBOX_H) return null

    // Prefer exact ellipse hit (smallest area first so specific cities beat surrounding regions)
    let bestHit: MapLocation | null = null
    let bestArea = Infinity
    for (const loc of MAP_LOCATIONS) {
      const pad = 1.18
      const norm = ((vx - loc.cx) / (loc.rx * pad)) ** 2 + ((vy - loc.cy) / (loc.ry * pad)) ** 2
      if (norm <= 1) {
        const area = loc.rx * loc.ry
        if (area < bestArea) {
          bestArea = area
          bestHit = loc
        }
      }
    }
    return bestHit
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
    syncHotspotsLayer()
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
      if ((e.target as HTMLElement | null)?.closest('#mapLocPill, .map-float-bar')) return
      stage.setPointerCapture(e.pointerId)
      mapState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (mapState.pointers.size === 1) {
        mapState.lastSingle = { x: e.clientX, y: e.clientY }
        mapState.downPt = { x: e.clientX, y: e.clientY }
        mapState.moved = false
      } else if (mapState.pointers.size === 2) {
        mapState.moved = true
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
        const dx = e.clientX - mapState.lastSingle.x
        const dy = e.clientY - mapState.lastSingle.y
        if (mapState.downPt && Math.hypot(e.clientX - mapState.downPt.x, e.clientY - mapState.downPt.y) > 8) {
          mapState.moved = true
        }
        mapState.x += dx
        mapState.y += dy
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
    let lastTapAt = 0
    let lastTapPt: Point | null = null
    const endPtr = (e: PointerEvent) => {
      const wasTap = mapState.pointers.size === 1 && !mapState.moved && e.type === 'pointerup'
      mapState.pointers.delete(e.pointerId)
      if (wasTap) {
        const now = performance.now()
        const isDouble = lastTapPt && (now - lastTapAt < 300) && Math.hypot(e.clientX - lastTapPt.x, e.clientY - lastTapPt.y) < 36
        if (isDouble) {
          lastTapAt = 0
          lastTapPt = null
          const rect = stage.getBoundingClientRect()
          if (mapState.scale > mapState.minScale * 2.1) resetMapView()
          else zoomMapBy(1.8, e.clientX - rect.left, e.clientY - rect.top)
        } else {
          lastTapAt = now
          lastTapPt = { x: e.clientX, y: e.clientY }
          const hit = findLocationAtClientPoint(e.clientX, e.clientY)
          selectLocation(hit ? hit.id : '', !!hit)
        }
      }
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
    const hintsBtn = getEl('mapHintsBtn')
    const fullBtn = getEl('mapFullBtn')
    if (zoomIn) zoomIn.onclick = () => zoomMapBy(1.35)
    if (zoomOut) zoomOut.onclick = () => zoomMapBy(0.74)
    if (zoomReset) zoomReset.onclick = resetMapView
    if (hintsBtn) {
      hintsBtn.onclick = () => {
        mapState.showHints = !mapState.showHints
        hintsBtn.setAttribute('aria-pressed', String(mapState.showHints))
        syncHotspotsLayer()
      }
    }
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

  return { applyMapTransform, resetMapView, zoomMapBy, initMapViewer, selectLocation }
}
