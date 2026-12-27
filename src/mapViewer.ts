import { esc } from './constants'
import {
  CAMPAIGN_CHECKPOINTS,
  CAMPAIGN_ROUTE_DONE_PATH,
  CAMPAIGN_ROUTE_FARM_PATH,
  CAMPAIGN_ROUTE_GOAL_PATH,
  CAMPAIGN_ROUTE_TOMB_PATH,
  MAP_LOCATIONS,
  MAP_VIEWBOX_H,
  MAP_VIEWBOX_W,
  type CampaignCheckpoint,
  type MapLocation
} from './mapLocations'

interface Point {
  x: number
  y: number
}

interface MapTile {
  canvas: HTMLCanvasElement
  sx: number
  sy: number
  sw: number
  sh: number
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
  showJourney: boolean
}

function normLoc(s: string): string {
  return s.toLowerCase().replace(/ё/g, 'е').trim()
}

export function createMapViewer(
  getEl: (id: string) => HTMLElement | null,
  getMapUrl: () => string,
  formatRich?: (text: string) => string
) {
  const fmt = (text: string) => (formatRich ? formatRich(text) : esc(text))
  const mapState: MapState = {
    scale: 1, minScale: 0.1, maxScale: 2.6, x: 0, y: 0, ready: false,
    pointers: new Map(), startDist: 0, startScale: 1, startMid: null, lastSingle: null,
    downPt: null, moved: false, selectedId: '', showHints: false, showJourney: true
  }

  let tiles: MapTile[] = []
  let tilesBuiltForSrc = ''
  let tweenRaf = 0
  let drawRaf = 0

  function stopTween(): void {
    if (tweenRaf) {
      cancelAnimationFrame(tweenRaf)
      tweenRaf = 0
    }
  }

  // Split large 4096x2927 map into 2x2 tiles (<=2048px each) so Android WebView GPU never exhausts tile memory
  function ensureTiles(img: HTMLImageElement): void {
    if (!img.naturalWidth || !img.naturalHeight) return
    if (tilesBuiltForSrc === img.src && tiles.length) return
    tiles = []
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    const cols = iw > 2048 ? 2 : 1
    const rows = ih > 2048 ? 2 : 1
    for (let r = 0; r < rows; r++) {
      const sy = Math.floor((r * ih) / rows)
      const ey = Math.floor(((r + 1) * ih) / rows)
      const sh = ey - sy
      for (let c = 0; c < cols; c++) {
        const sx = Math.floor((c * iw) / cols)
        const ex = Math.floor(((c + 1) * iw) / cols)
        const sw = ex - sx
        const tc = document.createElement('canvas')
        tc.width = sw
        tc.height = sh
        const tctx = tc.getContext('2d')
        if (tctx) {
          tctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
          tiles.push({ canvas: tc, sx, sy, sw, sh })
        }
      }
    }
    tilesBuiltForSrc = img.src
  }

  function clampViewport(): void {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth) return
    const sw = stage.clientWidth
    const sh = stage.clientHeight
    const iw = img.naturalWidth * mapState.scale
    const ih = img.naturalHeight * mapState.scale
    mapState.x = iw <= sw ? (sw - iw) / 2 : Math.min(0, Math.max(sw - iw, mapState.x))
    mapState.y = ih <= sh ? (sh - ih) / 2 : Math.min(0, Math.max(sh - ih, mapState.y))
  }

  function renderNow(): void {
    drawRaf = 0
    const stage = getEl('mapStage')
    const canvas = getEl('mapRenderCanvas') as HTMLCanvasElement | null
    const img = getEl('mapImg') as HTMLImageElement | null
    const svg = getEl('mapHotspots')
    if (!mapState.ready || !stage || !img || !img.naturalWidth || !canvas) return

    const sw = stage.clientWidth
    const sh = stage.clientHeight
    if (!sw || !sh) return

    clampViewport()
    ensureTiles(img)

    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const bw = Math.max(1, Math.round(sw * dpr))
    const bh = Math.max(1, Math.round(sh * dpr))
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw
      canvas.height = bh
    }

    const ctx = canvas.getContext('2d', { alpha: false })
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = '#1c2026'
      ctx.fillRect(0, 0, sw, sh)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      const sc = mapState.scale
      const ox = mapState.x
      const oy = mapState.y

      if (tiles.length) {
        for (const t of tiles) {
          const dx = ox + t.sx * sc
          const dy = oy + t.sy * sc
          const dw = t.sw * sc
          const dh = t.sh * sc
          if (dx + dw < -1 || dy + dh < -1 || dx > sw + 1 || dy > sh + 1) continue
          // Slight 0.5px overlap prevents subpixel hairlines between tiles
          ctx.drawImage(t.canvas, 0, 0, t.sw, t.sh, dx, dy, dw + 0.5, dh + 0.5)
        }
      } else {
        ctx.drawImage(img, ox, oy, img.naturalWidth * sc, img.naturalHeight * sc)
      }
    }

    // Keep SVG hotspots aligned to exact viewport coordinates with zero CSS transform scaling
    if (svg) {
      const iw = img.naturalWidth
      const ih = img.naturalHeight
      const vx0 = (-mapState.x / mapState.scale / iw) * MAP_VIEWBOX_W
      const vy0 = (-mapState.y / mapState.scale / ih) * MAP_VIEWBOX_H
      const vw = (sw / mapState.scale / iw) * MAP_VIEWBOX_W
      const vh = (sh / mapState.scale / ih) * MAP_VIEWBOX_H
      svg.setAttribute('viewBox', `${vx0.toFixed(3)} ${vy0.toFixed(3)} ${vw.toFixed(3)} ${vh.toFixed(3)}`)
    }
  }

  function scheduleRender(): void {
    if (!drawRaf) drawRaf = requestAnimationFrame(renderNow)
  }

  function animateTo(targetX: number, targetY: number, targetScale: number): void {
    stopTween()
    if (document.body.classList.contains('reduce-motion')) {
      mapState.x = targetX
      mapState.y = targetY
      mapState.scale = targetScale
      renderNow()
      return
    }
    const sx = mapState.x
    const sy = mapState.y
    const ss = mapState.scale
    // Clamp destination first so tween finishes cleanly at final clamped bounds
    mapState.x = targetX
    mapState.y = targetY
    mapState.scale = targetScale
    clampViewport()
    const ex = mapState.x
    const ey = mapState.y
    const es = mapState.scale
    mapState.x = sx
    mapState.y = sy
    mapState.scale = ss

    const t0 = performance.now()
    const dur = 260
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur)
      const ease = 1 - Math.pow(1 - p, 3)
      mapState.x = sx + (ex - sx) * ease
      mapState.y = sy + (ey - sy) * ease
      mapState.scale = ss + (es - ss) * ease
      renderNow()
      if (p < 1) tweenRaf = requestAnimationFrame(step)
      else tweenRaf = 0
    }
    tweenRaf = requestAnimationFrame(step)
  }

  function applyMapTransform(animate = false): void {
    if (!mapState.ready) return
    if (animate) {
      animateTo(mapState.x, mapState.y, mapState.scale)
    } else {
      stopTween()
      renderNow()
    }
  }

  function syncHotspotsLayer(): void {
    const img = getEl('mapImg') as HTMLImageElement | null
    const svg = getEl('mapHotspots')
    if (!img || !svg || !img.naturalWidth) return
    if (!svg.dataset.built) {
      svg.dataset.built = '1'
      svg.setAttribute('preserveAspectRatio', 'none')
      svg.setAttribute('viewBox', `0 0 ${MAP_VIEWBOX_W} ${MAP_VIEWBOX_H}`)
      const zonesHtml = MAP_LOCATIONS.map(loc =>
        `<ellipse class="map-zone" data-map-loc="${esc(loc.id)}" cx="${loc.cx}" cy="${loc.cy}" rx="${loc.rx}" ry="${loc.ry}" role="button" aria-label="${esc(loc.name)}"><title>${esc(loc.name)}</title></ellipse>`
      ).join('')
      const cpsHtml = CAMPAIGN_CHECKPOINTS.map(cp => {
        const lblY = cp.labelPos === 'top' ? cp.cy - 11.2 : cp.cy + 14.8
        const lblX = cp.cx + (cp.labelDx || 0)
        // Hand-drawn ink & parchment watercolor map icons matching the original Borderlands cartography
        let markerArt = ''
        if (cp.icon === 'inn') {
          // «Привал Путника»: fortified palisade inn with tavern roof, side stable, chimney smoke, tiny crimson pennant
          markerArt = `<g class="map-cp-art" transform="translate(${cp.cx}, ${cp.cy})">
              <circle class="map-cp-pulse" cx="0" cy="0" r="10.2"/>
              <ellipse class="map-cp-ground" cx="0" cy="5.4" rx="11.0" ry="4.2"/>
              <path class="map-cp-palisade" d="M -9.0 3.0 L -9.0 -1.2 L -7.2 -2.1 L -7.2 3.6 M -5.4 4.0 L -5.4 -1.5 L -3.7 -2.3 L -3.7 4.2 M 3.7 4.2 L 3.7 -2.3 L 5.4 -1.5 L 5.4 4.0 M 7.2 3.6 L 7.2 -2.1 L 9.0 -1.2 L 9.0 3.0"/>
              <path class="map-cp-wall" d="M -6.0 3.5 L -6.0 -2.5 L 2.2 -2.5 L 2.2 3.5 Z"/>
              <path class="map-cp-wall-alt" d="M 2.2 3.5 L 2.2 -0.6 L 6.4 -0.6 L 6.4 3.5 Z"/>
              <path class="map-cp-roof" d="M -7.4 -2.1 L -1.9 -7.0 L 3.6 -2.1 Z"/>
              <path class="map-cp-roof-alt" d="M 1.4 -0.4 L 4.3 -3.3 L 7.4 -0.4 Z"/>
              <rect class="map-cp-door" x="-1.5" y="0.9" width="2.3" height="2.6" rx="0.5"/>
              <path class="map-cp-smoke" d="M 0.8 -6.2 C 1.8 -7.6, 0.3 -8.6, 1.5 -10.0"/>
              <path class="map-cp-flagpole" d="M -1.9 -7.0 L -1.9 -11.2"/>
              <path class="map-cp-pennant" d="M -1.9 -11.2 L 2.6 -9.8 L -1.9 -8.4 Z"/>
              <path class="map-cp-gate" d="M -9.2 3.3 Q -5.6 5.0 -2.5 4.6 M 2.5 4.6 Q 5.6 5.0 9.2 3.3"/>
             </g>`
        } else if (cp.icon === 'village') {
          // Деревня Новоселье: small cluster of rustic timber cottages with steep roofs, chimney smoke & trees
          markerArt = `<g class="map-cp-art" transform="translate(${cp.cx}, ${cp.cy})">
              <ellipse class="map-cp-ground" cx="0" cy="4.6" rx="10.2" ry="3.6"/>
              <path class="map-cp-wall-alt" d="M -7.6 3.0 L -7.6 -0.6 L -3.2 -0.6 L -3.2 3.0 Z"/>
              <path class="map-cp-roof-alt" d="M -8.6 -0.4 L -5.4 -3.9 L -2.2 -0.4 Z"/>
              <path class="map-cp-wall" d="M -2.8 3.6 L -2.8 -1.8 L 3.3 -1.8 L 3.3 3.6 Z"/>
              <path class="map-cp-roof" d="M -3.9 -1.5 L 0.3 -6.0 L 4.5 -1.5 Z"/>
              <rect class="map-cp-door" x="-0.7" y="1.0" width="1.9" height="2.6" rx="0.4"/>
              <path class="map-cp-wall-alt" d="M 3.5 2.9 L 3.5 0.0 L 7.2 0.0 L 7.2 2.9 Z"/>
              <path class="map-cp-roof-alt" d="M 2.7 0.2 L 5.4 -2.7 L 8.0 0.2 Z"/>
              <path class="map-cp-smoke" d="M 1.9 -5.0 C 2.8 -6.3, 1.7 -7.2, 2.7 -8.4"/>
              <circle class="map-cp-tree" cx="-9.0" cy="1.5" r="1.8"/>
              <circle class="map-cp-tree" cx="8.6" cy="1.7" r="1.6"/>
             </g>`
        } else if (cp.icon === 'farm') {
          // Зелёные холмы (Ферма Гаса): rolling hill contours + timber barn + pasture fence
          markerArt = `<g class="map-cp-art" transform="translate(${cp.cx}, ${cp.cy})">
              <path class="map-cp-hill" d="M -10.5 4.2 Q -4.5 -1.5 1.8 4.2 M -2.2 4.5 Q 4.5 -0.8 10.4 4.5"/>
              <path class="map-cp-wall" d="M -4.4 3.4 L -4.4 -1.0 L 1.6 -1.0 L 1.6 3.4 Z"/>
              <path class="map-cp-roof" d="M -5.4 -0.8 L -1.4 -4.4 L 2.6 -0.8 Z"/>
              <rect class="map-cp-door" x="-2.1" y="1.1" width="1.7" height="2.3" rx="0.3"/>
              <path class="map-cp-palisade" d="M 2.6 3.4 L 8.2 3.4 M 3.8 1.9 L 3.8 4.0 M 6.0 1.9 L 6.0 4.0 M 8.0 1.9 L 8.0 4.0"/>
             </g>`
        } else {
          // Гробница Пирама Пика: ancient stone barrow & dark arched portal in foothills
          markerArt = `<g class="map-cp-art" transform="translate(${cp.cx}, ${cp.cy})">
              <path class="map-cp-barrow" d="M -9.2 4.0 Q -5.5 -5.2 0 -5.6 Q 5.5 -5.2 9.2 4.0 Z"/>
              <path class="map-cp-stone" d="M -4.0 4.0 L -4.0 -1.2 Q 0 -4.4 4.0 -1.2 L 4.0 4.0 Z"/>
              <path class="map-cp-door" d="M -2.2 4.0 L -2.2 -0.3 Q 0 -2.4 2.2 -0.3 L 2.2 4.0 Z"/>
              <path class="map-cp-palisade" d="M -7.6 1.4 L -5.6 0.4 M 5.6 0.4 L 7.6 1.4 M -1.6 -5.4 L 0 -7.6 L 1.6 -5.4"/>
             </g>`
        }
        return `<g class="map-cp is-${cp.status}" data-map-cp="${esc(cp.id)}" role="button" aria-label="${esc(cp.name)}">
          <title>${esc(cp.name)} · ${esc(cp.statusLabel)}</title>
          ${markerArt}
          <text class="map-cp-lbl" x="${lblX.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle">${esc(cp.shortLabel.toUpperCase())}</text>
        </g>`
      }).join('')
      svg.innerHTML = zonesHtml + `<g class="map-journey-layer" id="mapJourneyLayer">
        <path class="map-route-goal-halo" d="${CAMPAIGN_ROUTE_GOAL_PATH}"/>
        <path class="map-route-goal" d="${CAMPAIGN_ROUTE_GOAL_PATH}"/>
        <path class="map-route-arrow" d="M 529.5 473.2 L 523.5 476.1 L 530.2 477.7"/>
        <path class="map-route-goal-halo" d="${CAMPAIGN_ROUTE_TOMB_PATH}"/>
        <path class="map-route-tomb" d="${CAMPAIGN_ROUTE_TOMB_PATH}"/>
        <path class="map-route-glow" d="${CAMPAIGN_ROUTE_FARM_PATH}"/>
        <path class="map-route-farm" d="${CAMPAIGN_ROUTE_FARM_PATH}"/>
        <path class="map-route-glow" d="${CAMPAIGN_ROUTE_DONE_PATH}"/>
        <path class="map-route-done" d="${CAMPAIGN_ROUTE_DONE_PATH}"/>
        ${cpsHtml}
      </g>`
    }
    svg.classList.toggle('show-hints', mapState.showHints)
    svg.classList.toggle('hide-journey', !mapState.showJourney)
    for (const el of svg.querySelectorAll<SVGElement>('.map-zone')) {
      el.classList.toggle('is-selected', el.dataset.mapLoc === mapState.selectedId)
    }
    for (const el of svg.querySelectorAll<SVGElement>('.map-cp')) {
      el.classList.toggle('is-selected', el.dataset.mapCp === mapState.selectedId)
    }
  }

  function findPointById(id: string): MapLocation | CampaignCheckpoint | undefined {
    return CAMPAIGN_CHECKPOINTS.find(x => x.id === id) || MAP_LOCATIONS.find(x => x.id === id)
  }

  function focusLocation(loc: { cx: number; cy: number }): void {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth) return
    const targetScale = Math.min(mapState.maxScale, Math.max(mapState.minScale * 2.8, mapState.scale))
    const px = (loc.cx / MAP_VIEWBOX_W) * img.naturalWidth
    const py = (loc.cy / MAP_VIEWBOX_H) * img.naturalHeight
    const isDesktop = window.innerWidth >= 760
    const tx = stage.clientWidth * (isDesktop ? 0.62 : 0.5) - px * targetScale
    const ty = stage.clientHeight * (isDesktop ? 0.45 : 0.30) - py * targetScale
    animateTo(tx, ty, targetScale)
  }

  function ensureLocationVisible(loc: { cx: number; cy: number }): void {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth || !mapState.ready) return
    const sw = stage.clientWidth
    const sh = stage.clientHeight
    const px = (loc.cx / MAP_VIEWBOX_W) * img.naturalWidth
    const py = (loc.cy / MAP_VIEWBOX_H) * img.naturalHeight
    const sx = px * mapState.scale + mapState.x
    const sy = py * mapState.scale + mapState.y
    const isDesktop = window.innerWidth >= 760
    let tx = mapState.x
    let ty = mapState.y
    let changed = false
    if (!isDesktop) {
      const topSafe = 60
      const botSafe = sh * 0.50
      if (sy > botSafe || sy < topSafe) {
        ty = sh * 0.30 - py * mapState.scale
        changed = true
      }
    }
    const padX = 36
    if (sx < padX || sx > sw - padX) {
      tx = sw / 2 - px * mapState.scale
      changed = true
    }
    if (changed) animateTo(tx, ty, mapState.scale)
  }

  function closeSearchPopover(): void {
    const pop = getEl('mapSearchPop')
    const input = getEl('mapSearchInput') as HTMLInputElement | null
    if (pop) pop.hidden = true
    if (input) input.blur()
  }

  function renderSearchList(query: string): void {
    const list = getEl('mapSearchList')
    if (!list) return
    const q = normLoc(query)
    const cpEntries = CAMPAIGN_CHECKPOINTS.map(cp => {
      if (!q) return { id: cp.id, name: cp.name, kind: cp.kind, isCp: true, score: 10 - cp.order }
      const n = normLoc(cp.name + ' ' + cp.shortLabel)
      const k = normLoc(cp.kind + ' ' + cp.statusLabel + ' путь чекпоинт отряд')
      const d = normLoc([
        cp.description,
        ...cp.landmarks,
        ...cp.tasks.map(t => t.text),
        ...cp.chronicle,
        ...cp.npcs.map(n => n.name + ' ' + n.role),
        ...cp.loot,
        ...cp.mysteries,
        cp.deitiesNote,
        cp.mapNote
      ].join(' '))
      if (n.startsWith(q)) return { id: cp.id, name: cp.name, kind: cp.kind, isCp: true, score: 6 }
      if (n.includes(q)) return { id: cp.id, name: cp.name, kind: cp.kind, isCp: true, score: 5 }
      if (k.includes(q)) return { id: cp.id, name: cp.name, kind: cp.kind, isCp: true, score: 3 }
      if (d.includes(q)) return { id: cp.id, name: cp.name, kind: cp.kind, isCp: true, score: 2 }
      return { id: cp.id, name: cp.name, kind: cp.kind, isCp: true, score: 0 }
    })
    const locEntries = MAP_LOCATIONS.map(loc => {
      if (!q) return { id: loc.id, name: loc.name, kind: loc.kind, isCp: false, score: 1 }
      const n = normLoc(loc.name)
      const k = normLoc(loc.kind)
      const d = normLoc(loc.description + ' ' + loc.mapNote)
      if (n.startsWith(q)) return { id: loc.id, name: loc.name, kind: loc.kind, isCp: false, score: 4 }
      if (n.includes(q)) return { id: loc.id, name: loc.name, kind: loc.kind, isCp: false, score: 3 }
      if (k.includes(q)) return { id: loc.id, name: loc.name, kind: loc.kind, isCp: false, score: 2 }
      if (d.includes(q)) return { id: loc.id, name: loc.name, kind: loc.kind, isCp: false, score: 1 }
      return { id: loc.id, name: loc.name, kind: loc.kind, isCp: false, score: 0 }
    })
    const ranked = [...cpEntries, ...locEntries]
      .filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'ru'))

    if (!ranked.length) {
      list.innerHTML = `<div class="map-search-empty">Место не найдено</div>`
      return
    }
    list.innerHTML = ranked.map(item => `
      <button type="button" class="map-search-item${item.isCp ? ' is-checkpoint' : ''}" data-map-pick="${esc(item.id)}" role="option">
        <strong>${esc(item.name)}</strong>
        <small>${esc(item.kind)}</small>
      </button>`).join('')
  }

  function openSearchPopover(): void {
    const pop = getEl('mapSearchPop')
    const input = getEl('mapSearchInput') as HTMLInputElement | null
    if (!pop) return
    if (mapState.selectedId) selectLocation('', false)
    pop.hidden = false
    if (input) {
      input.value = ''
      renderSearchList('')
      requestAnimationFrame(() => input.focus())
    } else {
      renderSearchList('')
    }
  }

  function renderLocationSheet(openSheet: boolean): void {
    const stage = getEl('mapStage')
    const sheet = getEl('mapLocSheet')
    const kindEl = getEl('mapLocKind')
    const titleEl = getEl('mapLocTitle')
    const bodyEl = getEl('mapLocBody')
    const focusBtn = getEl('mapLocFocusBtn')
    const cp = CAMPAIGN_CHECKPOINTS.find(x => x.id === mapState.selectedId)
    const loc = cp || MAP_LOCATIONS.find(x => x.id === mapState.selectedId)

    if (!loc || !openSheet) {
      if (sheet) {
        sheet.classList.remove('is-open', 'is-expanded')
        sheet.style.transform = ''
        sheet.setAttribute('aria-hidden', 'true')
      }
      if (stage) stage.classList.remove('has-sheet')
      return
    }

    closeSearchPopover()
    if (kindEl) kindEl.textContent = loc.kind
    if (titleEl) titleEl.textContent = loc.name
    if (bodyEl) {
      if (cp) {
        const idx = CAMPAIGN_CHECKPOINTS.findIndex(x => x.id === cp.id)
        const prevCp = idx > 0 ? CAMPAIGN_CHECKPOINTS[idx - 1] : null
        const nextCp = idx >= 0 && idx < CAMPAIGN_CHECKPOINTS.length - 1 ? CAMPAIGN_CHECKPOINTS[idx + 1] : null
        const navHtml = (prevCp || nextCp)
          ? `<div class="cp-nav-row">
              ${prevCp ? `<button type="button" class="cp-nav-btn" data-cp-jump="${esc(prevCp.id)}">← ${esc(prevCp.shortLabel)}</button>` : '<span></span>'}
              ${nextCp ? `<button type="button" class="cp-nav-btn" data-cp-jump="${esc(nextCp.id)}">${esc(nextCp.shortLabel)} →</button>` : '<span></span>'}
            </div>`
          : ''
        bodyEl.innerHTML = `
         <div class="map-cp-status is-${cp.status}">${esc(cp.statusLabel)}</div>
         <div class="detail-prose"><p>${fmt(cp.description)}</p></div>
         <div class="cp-landmarks">${cp.landmarks.map(l => `<span class="cp-landmark-chip">${esc(l)}</span>`).join('')}</div>
         <div class="cp-block-title">${esc(cp.tasksTitle)}</div>
         <ul class="cp-tasks">${cp.tasks.map(t => `<li class="${t.done ? 'is-done' : 'is-open'}"><span class="cp-task-mark" aria-hidden="true">${t.done ? '✓' : '●'}</span><span>${fmt(t.text)}</span></li>`).join('')}</ul>
         <details class="cp-acc">
          <summary><span>Хроника событий</span><span class="cp-acc-cnt">${cp.chronicle.length}</span></summary>
          <ol class="cp-chronicle">${cp.chronicle.map(step => `<li>${fmt(step)}</li>`).join('')}</ol>
         </details>
         <details class="cp-acc">
          <summary><span>Жители и NPC</span><span class="cp-acc-cnt">${cp.npcs.length}</span></summary>
          <div class="cp-npc-list">${cp.npcs.map(n => `
           <div class="cp-npc-row">
            <div class="cp-npc-head"><strong>${esc(n.name)}</strong><span class="cp-npc-tag is-${n.state}">${esc(n.stateLabel)}</span></div>
            <p>${fmt(n.role)}</p>
           </div>`).join('')}</div>
         </details>
         <details class="cp-acc">
          <summary><span>Трофеи, награды и эффекты</span><span class="cp-acc-cnt">${cp.loot.length}</span></summary>
          <ul class="map-cp-list">${cp.loot.map(item => `<li>${fmt(item)}</li>`).join('')}</ul>
         </details>
         <details class="cp-acc">
          <summary><span>Открытые загадки и хвосты</span><span class="cp-acc-cnt">${cp.mysteries.length}</span></summary>
          <ul class="map-cp-list">${cp.mysteries.map(m => `<li>${fmt(m)}</li>`).join('')}</ul>
         </details>
         <details class="cp-acc">
          <summary><span>Боги, культы и памятные моменты</span></summary>
          <p class="cp-deities-note">${fmt(cp.deitiesNote)}</p>
          <ul class="cp-quotes">${cp.quotes.map(q => `<li>${esc(q)}</li>`).join('')}</ul>
         </details>
         <div class="map-loc-callout"><strong>На карте:</strong> ${esc(cp.mapNote)}</div>
         ${navHtml}`
        for (const btn of bodyEl.querySelectorAll<HTMLButtonElement>('[data-cp-jump]')) {
          btn.onclick = () => {
            const targetId = btn.dataset.cpJump || ''
            if (targetId) selectLocation(targetId, true, true)
          }
        }
      } else {
        bodyEl.innerHTML = `
         <div class="detail-prose"><p>${esc(loc.description)}</p></div>
         <div class="map-loc-callout"><strong>На карте:</strong> ${esc(loc.mapNote)}</div>`
      }
      bodyEl.scrollTop = 0
    }
    if (focusBtn) {
      focusBtn.onclick = () => focusLocation(loc)
    }
    if (sheet) {
      sheet.style.transform = ''
      sheet.classList.remove('is-expanded')
      sheet.classList.add('is-open')
      sheet.setAttribute('aria-hidden', 'false')
    }
    if (stage) stage.classList.add('has-sheet')
  }

  function selectLocation(id: string, openSheet = true, autoFocus = false): void {
    const isCp = CAMPAIGN_CHECKPOINTS.some(x => x.id === id)
    if (isCp && !mapState.showJourney) {
      mapState.showJourney = true
      const jBtn = getEl('mapJourneyBtn')
      if (jBtn) jBtn.setAttribute('aria-pressed', 'true')
    }
    mapState.selectedId = id
    syncHotspotsLayer()
    renderLocationSheet(openSheet)
    if (id && openSheet) {
      const loc = findPointById(id)
      if (loc) {
        if (autoFocus) focusLocation(loc)
        else ensureLocationVisible(loc)
      }
    }
  }

  function findLocationAtClientPoint(clientX: number, clientY: number): { id: string } | null {
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth || !mapState.ready) return null
    const rect = stage.getBoundingClientRect()
    const imgX = (clientX - rect.left - mapState.x) / mapState.scale
    const imgY = (clientY - rect.top - mapState.y) / mapState.scale
    const vx = (imgX / img.naturalWidth) * MAP_VIEWBOX_W
    const vy = (imgY / img.naturalHeight) * MAP_VIEWBOX_H
    if (vx < 0 || vx > MAP_VIEWBOX_W || vy < 0 || vy > MAP_VIEWBOX_H) return null

    if (mapState.showJourney) {
      let bestCp: CampaignCheckpoint | null = null
      let bestDist2 = Infinity
      const hitR = 18
      for (const cp of CAMPAIGN_CHECKPOINTS) {
        const d2 = (vx - cp.cx) ** 2 + (vy - cp.cy) ** 2
        if (d2 <= hitR * hitR && d2 < bestDist2) {
          bestDist2 = d2
          bestCp = cp
        }
      }
      if (bestCp) return bestCp
    }

    let bestHit: MapLocation | null = null
    let bestArea = Infinity
    for (const loc of MAP_LOCATIONS) {
      const pad = 1.25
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
    stopTween()
    const stage = getEl('mapStage')
    const img = getEl('mapImg') as HTMLImageElement | null
    if (!stage || !img || !img.naturalWidth || !stage.clientWidth) return
    const fit = Math.min(stage.clientWidth / img.naturalWidth, stage.clientHeight / img.naturalHeight)
    const cover = Math.max(stage.clientWidth / img.naturalWidth, stage.clientHeight / img.naturalHeight)
    const initial = stage.clientHeight > stage.clientWidth ? Math.min(mapState.maxScale, cover) : fit
    mapState.minScale = Math.min(fit, 1)
    mapState.scale = initial
    mapState.x = (stage.clientWidth - img.naturalWidth * initial) / 2
    mapState.y = (stage.clientHeight - img.naturalHeight * initial) / 2
    mapState.ready = true
    syncHotspotsLayer()
    renderNow()
  }

  function zoomMapBy(factor: number, cx?: number, cy?: number): void {
    stopTween()
    const stage = getEl('mapStage')
    if (!mapState.ready || !stage) return
    const px = cx ?? stage.clientWidth / 2
    const py = cy ?? stage.clientHeight / 2
    const next = Math.max(mapState.minScale, Math.min(mapState.maxScale, mapState.scale * factor))
    const ratio = next / mapState.scale
    mapState.x = px - (px - mapState.x) * ratio
    mapState.y = py - (py - mapState.y) * ratio
    mapState.scale = next
    renderNow()
  }

  function bindSheetGestures(): void {
    const sheet = getEl('mapLocSheet')
    const handle = getEl('mapSheetHandle')
    const bodyEl = getEl('mapLocBody')
    const closeBtn = getEl('mapLocCloseBtn')
    if (!sheet) return

    if (closeBtn) {
      closeBtn.onclick = () => selectLocation('', false)
    }
    if (handle) {
      handle.onclick = () => {
        if (!sheet.classList.contains('is-open')) return
        sheet.classList.toggle('is-expanded')
      }
    }

    let startY = 0
    let dragging = false
    let curDy = 0
    let fromHandle = false

    sheet.addEventListener('touchstart', e => {
      if (e.touches.length !== 1 || !sheet.classList.contains('is-open')) return
      const target = e.target as HTMLElement | null
      fromHandle = !!target?.closest('.map-sheet-drag, .map-sheet-head')
      if (!fromHandle && bodyEl && bodyEl.scrollTop > 2) return
      startY = e.touches[0].clientY
      dragging = true
      curDy = 0
    }, { passive: true })

    sheet.addEventListener('touchmove', e => {
      if (!dragging || e.touches.length !== 1) return
      const dy = e.touches[0].clientY - startY
      if (!fromHandle && dy < 0) {
        dragging = false
        return
      }
      curDy = dy
      if (dy > 0) {
        sheet.style.transition = 'none'
        sheet.style.transform = `translate3d(0, ${Math.min(dy, 260)}px, 0)`
      }
    }, { passive: true })

    const finishDrag = () => {
      if (!dragging) return
      dragging = false
      sheet.style.transition = ''
      if (curDy > 52) {
        selectLocation('', false)
      } else if (fromHandle && curDy < -36) {
        sheet.style.transform = ''
        sheet.classList.add('is-expanded')
      } else {
        sheet.style.transform = ''
      }
      curDy = 0
    }
    sheet.addEventListener('touchend', finishDrag, { passive: true })
    sheet.addEventListener('touchcancel', finishDrag, { passive: true })
  }

  function bindSearchControls(): void {
    const searchBtn = getEl('mapSearchBtn')
    const searchClose = getEl('mapSearchClose')
    const searchInput = getEl('mapSearchInput') as HTMLInputElement | null
    const searchList = getEl('mapSearchList')
    if (searchBtn) {
      searchBtn.onclick = () => {
        const pop = getEl('mapSearchPop')
        if (pop && !pop.hidden) closeSearchPopover()
        else openSearchPopover()
      }
    }
    if (searchClose) {
      searchClose.onclick = () => closeSearchPopover()
    }
    if (searchInput) {
      searchInput.addEventListener('input', () => renderSearchList(searchInput.value))
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          const first = searchList?.querySelector<HTMLElement>('[data-map-pick]')
          if (first) {
            e.preventDefault()
            first.click()
          }
        }
      })
    }
    if (searchList) {
      searchList.addEventListener('click', e => {
        const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-map-pick]')
        if (!btn) return
        const id = btn.dataset.mapPick || ''
        closeSearchPopover()
        if (id) selectLocation(id, true, true)
      })
    }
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
    bindSheetGestures()
    bindSearchControls()

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        if (mapState.ready && stage.clientWidth > 0 && stage.clientHeight > 0) {
          scheduleRender()
        }
      }).observe(stage)
    }

    stage.addEventListener('wheel', e => {
      if ((e.target as HTMLElement | null)?.closest('.map-loc-sheet, .map-search-pop')) return
      e.preventDefault()
      const rect = stage.getBoundingClientRect()
      zoomMapBy(e.deltaY < 0 ? 1.22 : 0.82, e.clientX - rect.left, e.clientY - rect.top)
    }, { passive: false })
    stage.addEventListener('pointerdown', e => {
      if ((e.target as HTMLElement | null)?.closest('.map-float-bar, .map-loc-sheet, .map-search-pop')) return
      stopTween()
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
        scheduleRender()
      } else if (mapState.pointers.size === 2 && mapState.startMid) {
        const [a, b] = [...mapState.pointers.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1
        const desired = Math.max(mapState.minScale, Math.min(mapState.maxScale, mapState.startScale * (dist / mapState.startDist)))
        const ratio = desired / mapState.scale
        mapState.x = mapState.startMid.x - (mapState.startMid.x - mapState.x) * ratio
        mapState.y = mapState.startMid.y - (mapState.startMid.y - mapState.y) * ratio
        mapState.scale = desired
        scheduleRender()
      }
    })
    let lastTapAt = 0
    let lastTapPt: Point | null = null
    const endPtr = (e: PointerEvent) => {
      const wasTap = mapState.pointers.size === 1 && !mapState.moved && e.type === 'pointerup'
      mapState.pointers.delete(e.pointerId)
      if (wasTap) {
        const pop = getEl('mapSearchPop')
        if (pop && !pop.hidden) {
          closeSearchPopover()
          return
        }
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
    const journeyBtn = getEl('mapJourneyBtn')
    const hintsBtn = getEl('mapHintsBtn')
    const fullBtn = getEl('mapFullBtn')
    if (zoomIn) zoomIn.onclick = () => zoomMapBy(1.35)
    if (zoomOut) zoomOut.onclick = () => zoomMapBy(0.74)
    if (zoomReset) zoomReset.onclick = resetMapView
    if (journeyBtn) {
      journeyBtn.onclick = () => {
        mapState.showJourney = !mapState.showJourney
        journeyBtn.setAttribute('aria-pressed', String(mapState.showJourney))
        if (!mapState.showJourney && CAMPAIGN_CHECKPOINTS.some(x => x.id === mapState.selectedId)) {
          selectLocation('', false)
        } else {
          syncHotspotsLayer()
        }
      }
    }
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
