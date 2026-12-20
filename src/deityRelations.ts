import { esc } from './constants'

export type RelationKind = 'family' | 'ally' | 'enemy' | 'mystery'

export interface DeityEdge {
  from: string
  to: string
  kind: RelationKind
  label: string
  detail: string
}

export const RELATION_META: Record<RelationKind, { title: string; badge: string; color: string; dash?: string }> = {
  family: { title: 'Семья и родство', badge: '♥ Семья', color: '#c99b44' },
  ally: { title: 'Союзы и поддержка', badge: '✦ Союз', color: '#2d8a5e' },
  enemy: { title: 'Вражда и конфликты', badge: '⚔ Вражда', color: '#c4453d', dash: '6 5' },
  mystery: { title: 'Тайны и особые связи', badge: '◈ Тайна', color: '#8a5ec4', dash: '2 5' }
}

export const DEITY_EDGES: readonly DeityEdge[] = [
  // Family & kinship
  { from: 'deity01', to: 'deity07', kind: 'family', label: 'Делят престол', detail: 'Сестра-Луна - невеста Владыки Смерти и делит с ним престол, проводя часть месяца в Подземном мире.' },
  { from: 'deity01', to: 'deity02', kind: 'family', label: 'Отец и дочь', detail: 'Ненависть - одна из четырёх богинь бедствий, дочерей Владыки Смерти.' },
  { from: 'deity01', to: 'deity03', kind: 'family', label: 'Отец и дочь', detail: 'Бледная Госпожа (Мать Чум) - дочь Владыки Смерти.' },
  { from: 'deity01', to: 'deity04', kind: 'family', label: 'Отец и дочь', detail: 'Нужда служит отцу, Владыке Смерти.' },
  { from: 'deity01', to: 'deity05', kind: 'family', label: 'Отец и дочь', detail: 'Бедствие - младшая дочь Смерти; сопровождает сестёр.' },
  { from: 'deity01', to: 'deity23', kind: 'family', label: 'Порочный сын', detail: 'Абаддон назван порочным сыном Владыки Смерти и удерживается его волей.' },
  { from: 'deity01', to: 'deity24', kind: 'family', label: 'Близнецы (Старая вера)', detail: 'По Старой вере Противник - близнец Владыки Смерти; развращённые им души не попадают в Подземный мир.' },
  { from: 'deity06', to: 'deity07', kind: 'family', label: 'Сёстры', detail: 'Мать-Солнце и Сестра-Луна - сёстры; их служители нередко делят один храм.' },
  { from: 'deity09', to: 'deity10', kind: 'family', label: 'Братья', detail: 'Драконус и Океанус названы братьями.' },
  { from: 'deity11', to: 'deity12', kind: 'family', label: 'Супруги леса', detail: 'Дед-Дерево и Бабушка-Спора - супруги и яростные защитники леса.' },
  { from: 'deity13', to: 'deity14', kind: 'family', label: 'Первобытная пара', detail: 'Рогатый владыка и Дикая женщина образуют первобытную пару.' },
  { from: 'deity14', to: 'deity16', kind: 'family', label: 'Тайная связь (фавны)', detail: 'От связи Дикой женщины и Разгула родились фавны; Рогатый владыка об этом не знает.' },

  // Alliances & cooperation
  { from: 'deity01', to: 'deity09', kind: 'ally', label: 'Страж Древних', detail: 'Драконус удерживает Древних в своих кольцах по воле Владыки Смерти.' },
  { from: 'deity01', to: 'deity13', kind: 'ally', label: 'Союз Старой веры', detail: 'По Старой вере Рогатый владыка вступил в союз со Смертью.' },
  { from: 'deity01', to: 'deity14', kind: 'ally', label: 'Союз Старой веры', detail: 'Дикая женщина - союзница Смерти по Старой вере.' },
  { from: 'deity01', to: 'deity17', kind: 'ally', label: 'Жизнь и ход судьбы', detail: 'Владыка Смерти даёт жизнь, а Судьбы определяют её ход.' },
  { from: 'deity08', to: 'deity04', kind: 'ally', label: 'Удерживает дождь', detail: 'По приказу Нужды Отец-Небо удерживает дождь и обрекает земли на засуху.' },
  { from: 'deity11', to: 'deity04', kind: 'ally', label: 'Месть за вырубки', detail: 'По поверью, разгневанный вырубками Дед-Дерево позволил Нужде отравить почву.' },
  { from: 'deity22', to: 'deity18', kind: 'ally', label: 'Признана святой', detail: 'Церковь Всевышнего включает Слепую в число святых, признавая значение её правосудия.' },

  // Hostility & conflict
  { from: 'deity01', to: 'deity19', kind: 'enemy', label: 'Заклятый враг', detail: 'Смерть запрещал давать людям магию и заточил Абраксуса в Нижнем мире.' },
  { from: 'deity01', to: 'deity25', kind: 'enemy', label: 'Победитель Древних', detail: 'Владыка Смерти победил Древних; Старая вера и Церковь стремятся удержать их в забвении.' },
  { from: 'deity09', to: 'deity25', kind: 'enemy', label: 'Тюремщик Древних', detail: 'Драконус удерживает Древних в своих кольцах.' },
  { from: 'deity08', to: 'deity01', kind: 'enemy', label: 'Претендует на престол', detail: 'Отец-Небо претендует на престол Владыки Смерти.' },
  { from: 'deity08', to: 'deity02', kind: 'enemy', label: 'Вырвал глаз', detail: 'Отец-Небо и Ненависть часто ссорятся: именно он лишил её глаза.' },
  { from: 'deity08', to: 'deity06', kind: 'enemy', label: 'Отвергнутое сватовство', detail: 'Мать-Солнце отвергает сватовство Отца-Неба.' },
  { from: 'deity08', to: 'deity07', kind: 'enemy', label: 'Домогается невесты Смерти', detail: 'Отец-Небо желает взять Сестру-Луну в жёны вопреки её союзу со Смертью.' },
  { from: 'deity10', to: 'deity01', kind: 'enemy', label: 'Нарушенное обещание', detail: 'Океанус предал других Древних ради обещанной Смертью суши, но обещание не было исполнено.' },
  { from: 'deity10', to: 'deity25', kind: 'enemy', label: 'Предательство Древних', detail: 'Океанус предал остальных Древних.' },
  { from: 'deity22', to: 'deity24', kind: 'enemy', label: 'Низверг из Рая', detail: 'По церковному учению Всевышний низверг Противника из Рая.' },
  { from: 'deity22', to: 'deity16', kind: 'enemy', label: 'Преследование культа', detail: 'Церковь считает Разгула личиной Противника и преследует его культ.' },
  { from: 'deity22', to: 'deity20', kind: 'enemy', label: 'Война с храмами', detail: 'Церковь объявила Фетча личиной Противника; его жрецы ограбили десять храмов и ушли в подполье.' },
  { from: 'deity22', to: 'deity23', kind: 'enemy', label: 'Единодушный запрет', detail: 'Против культа Абаддона единодушно выступают и Церковь Всевышнего, и Старая вера.' },
  { from: 'deity22', to: 'deity15', kind: 'enemy', label: 'Упадок храмов', detail: 'Возвышение Церкви Всевышнего привело к упадку храмов Урбануса в Старой стране.' },

  // Mysteries & special bonds
  { from: 'deity15', to: 'deity18', kind: 'mystery', label: 'Возможные лики', detail: 'Слепую иногда считают ликом Урбануса - или наоборот.' },
  { from: 'deity01', to: 'deity21', kind: 'mystery', label: 'Дух в броне', detail: 'Смерть привязал дух убитого циклопами Каэна к броне: спас от забвения, но обрёк на страдание.' },
  { from: 'deity16', to: 'deity05', kind: 'mystery', label: 'Избегает её', detail: 'Даже беззаботный Разгул предпочитает держаться от Бедствия подальше.' }
]

const GRAPH_W = 1280
const GRAPH_H = 880

// Spacious cluster layout in 1280x880 canvas coordinates for large portraits (r=38 / 46)
const NODE_POS: Readonly<Record<string, [number, number]>> = {
  // Center: Lord of Death & Throne
  deity01: [640, 420],
  deity07: [465, 310],
  deity06: [315, 200],
  deity08: [465, 115],
  // Four Daughters of Disaster (upper-right & right of throne)
  deity02: [655, 130],
  deity04: [825, 195],
  deity03: [835, 345],
  deity05: [795, 505],
  // Primordial & Nature (right-top & bottom-left)
  deity11: [995, 245],
  deity12: [1155, 245],
  deity13: [290, 445],
  deity14: [325, 600],
  deity16: [485, 685],
  // Dragons, Ocean & Fate (left & lower-center)
  deity09: [145, 290],
  deity10: [130, 475],
  deity17: [495, 525],
  deity21: [665, 600],
  // Forbidden & Enemies (bottom & far-left)
  deity25: [135, 675],
  deity19: [315, 765],
  deity23: [645, 770],
  deity24: [855, 750],
  // Church & Cities (right)
  deity22: [1045, 595],
  deity18: [1135, 425],
  deity15: [975, 425],
  deity20: [1165, 745]
}

interface GraphViewportState {
  scale: number
  minScale: number
  maxScale: number
  x: number
  y: number
  ready: boolean
  fullscreen: boolean
}

const dgView: GraphViewportState = {
  scale: 0.78,
  minScale: 0.25,
  maxScale: 2.6,
  x: 0,
  y: 0,
  ready: false,
  fullscreen: false
}

export function edgesForDeity(deityId: string): DeityEdge[] {
  return DEITY_EDGES.filter(e => e.from === deityId || e.to === deityId)
}

export function renderDeityRelationsBadges(deityId: string, deityById: Map<string, any>): string {
  const rels = edgesForDeity(deityId)
  if (!rels.length) return ''
  return `<div class="deity-rel-chips">${rels.map(e => {
    const otherId = e.from === deityId ? e.to : e.from
    const other = deityById.get(otherId)
    if (!other) return ''
    const meta = RELATION_META[e.kind]
    return `<button type="button" class="deity-rel-chip is-${e.kind}" data-open-kind="deity" data-open-id="${esc(otherId)}" title="${esc(e.detail)}"><span>${meta.badge.split(' ')[0]}</span><strong>${esc(other.name)}</strong><small>${esc(e.label)}</small></button>`
  }).join('')}</div>`
}

export function renderDeityGraphHTML(
  deities: any[],
  deityById: Map<string, any>,
  assetUrl: (key: string) => string,
  selectedId: string,
  filterKind: '' | RelationKind
): string {
  const focusId = selectedId && NODE_POS[selectedId] ? selectedId : 'deity01'
  const filteredEdges = filterKind ? DEITY_EDGES.filter(e => e.kind === filterKind) : DEITY_EDGES
  const connected = new Set<string>([focusId])
  for (const e of filteredEdges) {
    if (e.from === focusId) connected.add(e.to)
    if (e.to === focusId) connected.add(e.from)
  }

  const filterBtns: [RelationKind | '', string][] = [
    ['', `Все связи (${DEITY_EDGES.length})`],
    ['family', '♥ Семья'],
    ['ally', '✦ Союзы'],
    ['enemy', '⚔ Вражда'],
    ['mystery', '◈ Тайны']
  ]

  const edgeSvg = filteredEdges.map(e => {
    const p1 = NODE_POS[e.from]
    const p2 = NODE_POS[e.to]
    if (!p1 || !p2) return ''
    const active = e.from === focusId || e.to === focusId
    const meta = RELATION_META[e.kind]
    const mx = (p1[0] + p2[0]) / 2
    const my = (p1[1] + p2[1]) / 2 - (e.kind === 'enemy' ? 22 : 12)
    return `<path d="M${p1[0]},${p1[1]} Q${mx},${my} ${p2[0]},${p2[1]}" fill="none" stroke="${meta.color}" stroke-width="${active ? 4.2 : 2}" stroke-opacity="${active ? 0.95 : 0.22}" ${meta.dash ? `stroke-dasharray="${meta.dash}"` : ''} stroke-linecap="round"/>`
  }).join('')

  const defsSvg = deities.filter(d => NODE_POS[d.id]).map(d => {
    const [x, y] = NODE_POS[d.id]
    const isFocus = d.id === focusId
    const r = isFocus ? 44 : 36
    return `<clipPath id="clip-${d.id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>`
  }).join('')

  const nodesSvg = deities.filter(d => NODE_POS[d.id]).map(d => {
    const pos = NODE_POS[d.id]
    if (!pos) return ''
    const [x, y] = pos
    const isFocus = d.id === focusId
    const isRel = connected.has(d.id)
    const r = isFocus ? 44 : 36
    const ring = isFocus ? 'var(--brass)' : d.faithGroup === 'Церковь' ? '#4a8ec2' : d.faithGroup === 'Запретные' ? '#c4453d' : '#6c7a89'
    const shortName = d.name.length > 16 ? d.name.replace('Владыка Смерти', 'Вл. Смерти').replace('Бледная Госпожа', 'Бледная').replace('Рогатый владыка', 'Рогатый').replace('Дикая женщина', 'Дикая ж.').replace('Бабушка-Спора', 'Баб.-Спора') : d.name
    return `<g class="dg-node ${isFocus ? 'is-focus' : ''} ${isRel ? 'is-rel' : 'is-dim'}" data-graph-deity="${esc(d.id)}" role="button" tabindex="0" aria-label="${esc(d.name)}">
      <circle cx="${x}" cy="${y}" r="${r + 3}" fill="var(--panel)" stroke="${ring}" stroke-width="${isFocus ? 4.5 : 2.8}"/>
      <image href="${assetUrl(d.img)}" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMin slice" clip-path="url(#clip-${d.id})"/>
      <text x="${x}" y="${y + r + 20}" text-anchor="middle" class="dg-label">${esc(shortName)}</text>
    </g>`
  }).join('')

  const focusDeity = deityById.get(focusId)
  const focusEdges = filteredEdges.filter(e => e.from === focusId || e.to === focusId)
  const grouped = (['family', 'ally', 'enemy', 'mystery'] as RelationKind[])
    .map(k => ({ kind: k, items: focusEdges.filter(e => e.kind === k) }))
    .filter(g => g.items.length)

  const focusCard = focusDeity ? `
   <div class="dg-focus-card">
    <div class="dg-focus-head">
     <button type="button" class="dg-focus-art" data-lightbox-img="${assetUrl(focusDeity.img)}" data-lightbox-title="${esc(focusDeity.name)}" data-lightbox-note="${esc(focusDeity.artNote || '')}" aria-label="Увеличить портрет: ${esc(focusDeity.name)}">
      <img src="${assetUrl(focusDeity.img)}" alt="${esc(focusDeity.name)}">
     </button>
     <div style="min-width:0;flex:1">
      <div class="eyebrow">${esc(focusDeity.faithGroup)}</div>
      <h3>${esc(focusDeity.name)}</h3>
      <p class="tiny muted" style="margin:2px 0 0">${esc(focusDeity.epithets)}</p>
     </div>
     <button type="button" class="btn-primary" data-open-kind="deity" data-open-id="${esc(focusId)}">Досье →</button>
    </div>
    ${grouped.length ? grouped.map(g => `
     <div class="dg-rel-group">
      <h4 style="color:${RELATION_META[g.kind].color}">${RELATION_META[g.kind].title}</h4>
      ${g.items.map(e => {
        const otherId = e.from === focusId ? e.to : e.from
        const other = deityById.get(otherId)
        if (!other) return ''
        return `<div class="dg-rel-row">
         <button type="button" class="dg-rel-target" data-graph-deity="${esc(otherId)}" data-graph-center="1">
          <img src="${assetUrl(other.img)}" alt="">
          <span><strong>${esc(other.name)}</strong><small>${esc(e.label)}</small></span>
         </button>
         <p>${esc(e.detail)}</p>
        </div>`
      }).join('')}
     </div>`).join('')
    : `<p class="tiny muted" style="margin:10px 0 0">По выбранному фильтру связей для этого божества нет.</p>`}
   </div>` : ''

  return `
   <div class="chip-strip" role="group" aria-label="Фильтр связей божеств">
    ${filterBtns.map(([k, lbl]) => `<button type="button" data-graph-filter="${k}" aria-pressed="${filterKind === k}">${esc(lbl)}</button>`).join('')}
   </div>
   <div id="dgShell" class="dg-shell${dgView.fullscreen ? ' fullscreen' : ''}" data-no-swipe="1">
    <div class="map-toolbar">
     <span class="tiny muted">Тяните и приближайте пальцами · тапните по богу</span>
     <div class="map-controls">
      <button type="button" id="dgZoomOut" aria-label="Уменьшить схему">−</button>
      <button type="button" id="dgZoomReset">Сброс</button>
      <button type="button" id="dgZoomIn" aria-label="Увеличить схему">+</button>
      <button type="button" id="dgFullBtn">${dgView.fullscreen ? 'Свернуть' : 'Крупно'}</button>
     </div>
    </div>
    <div id="dgStage" class="dg-stage" data-no-swipe="1">
     <div id="dgCanvas" class="dg-canvas" style="width:${GRAPH_W}px;height:${GRAPH_H}px">
      <svg width="${GRAPH_W}" height="${GRAPH_H}" viewBox="0 0 ${GRAPH_W} ${GRAPH_H}" class="dg-svg" aria-label="Схема связей и вражды божеств">
       <defs>${defsSvg}</defs>
       <g class="dg-edges">${edgeSvg}</g>
       <g class="dg-nodes">${nodesSvg}</g>
      </svg>
     </div>
    </div>
   </div>
   ${focusCard}`
}

export function centerDeityGraphOn(deityId: string): void {
  const stage = document.getElementById('dgStage')
  const canvas = document.getElementById('dgCanvas')
  const pos = NODE_POS[deityId]
  if (!stage || !canvas || !pos || !stage.clientWidth) return
  const fit = Math.min(stage.clientWidth / GRAPH_W, stage.clientHeight / GRAPH_H)
  dgView.minScale = Math.min(fit * 0.92, 0.85)
  const targetScale = Math.min(dgView.maxScale, Math.max(dgView.scale, Math.max(fit, 0.72)))
  dgView.scale = targetScale
  dgView.x = stage.clientWidth / 2 - pos[0] * targetScale
  dgView.y = stage.clientHeight / 2 - pos[1] * targetScale
  clampAndApply(stage, canvas)
}

function clampAndApply(stage: HTMLElement, canvas: HTMLElement): void {
  const sw = stage.clientWidth
  const sh = stage.clientHeight
  const cw = GRAPH_W * dgView.scale
  const ch = GRAPH_H * dgView.scale
  const margin = 48
  dgView.x = cw <= sw ? (sw - cw) / 2 : Math.min(margin, Math.max(sw - cw - margin, dgView.x))
  dgView.y = ch <= sh ? (sh - ch) / 2 : Math.min(margin, Math.max(sh - ch - margin, dgView.y))
  canvas.style.transform = `translate3d(${dgView.x}px, ${dgView.y}px, 0) scale(${dgView.scale})`
}

export function bindDeityGraphViewer(focusId: string, onSelect: (id: string) => void): void {
  const stage = document.getElementById('dgStage')
  const canvas = document.getElementById('dgCanvas')
  const shell = document.getElementById('dgShell')
  if (!stage || !canvas || !shell) return

  const resetView = (centerId = focusId) => {
    if (!stage.clientWidth) return
    const fit = Math.min(stage.clientWidth / GRAPH_W, stage.clientHeight / GRAPH_H)
    dgView.minScale = Math.min(fit * 0.92, 0.85)
    // Start zoomed-in enough on phones so deity portraits are large & clearly recognizable
    const initialScale = stage.clientWidth < 720 ? Math.max(fit, 0.72) : Math.max(fit, 0.82)
    dgView.scale = Math.min(dgView.maxScale, initialScale)
    const pos = NODE_POS[centerId] || [GRAPH_W / 2, GRAPH_H / 2]
    dgView.x = stage.clientWidth / 2 - pos[0] * dgView.scale
    dgView.y = stage.clientHeight / 2 - pos[1] * dgView.scale
    dgView.ready = true
    clampAndApply(stage, canvas)
  }

  const zoomBy = (factor: number, cx?: number, cy?: number) => {
    if (!dgView.ready) resetView()
    const px = cx ?? stage.clientWidth / 2
    const py = cy ?? stage.clientHeight / 2
    const next = Math.max(dgView.minScale, Math.min(dgView.maxScale, dgView.scale * factor))
    const ratio = next / dgView.scale
    dgView.x = px - (px - dgView.x) * ratio
    dgView.y = py - (py - dgView.y) * ratio
    dgView.scale = next
    clampAndApply(stage, canvas)
  }

  if (!dgView.ready) {
    requestAnimationFrame(() => resetView(focusId))
  } else {
    requestAnimationFrame(() => clampAndApply(stage, canvas))
  }

  const pointers = new Map<number, { x: number; y: number }>()
  let startDist = 0
  let startScale = 1
  let startMid: { x: number; y: number } | null = null
  let lastSingle: { x: number; y: number } | null = null
  let downPt: { x: number; y: number } | null = null
  let downNodeId = ''
  let moved = false

  stage.addEventListener('wheel', e => {
    e.preventDefault()
    const rect = stage.getBoundingClientRect()
    zoomBy(e.deltaY < 0 ? 1.2 : 0.83, e.clientX - rect.left, e.clientY - rect.top)
  }, { passive: false })

  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 1) {
      lastSingle = { x: e.clientX, y: e.clientY }
      downPt = { x: e.clientX, y: e.clientY }
      moved = false
      const nodeEl = (e.target as Element | null)?.closest?.('[data-graph-deity]')
      downNodeId = nodeEl?.getAttribute('data-graph-deity') || ''
    } else if (pointers.size === 2) {
      moved = true
      downNodeId = ''
      const [a, b] = [...pointers.values()]
      startDist = Math.hypot(a.x - b.x, a.y - b.y) || 1
      startScale = dgView.scale
      const rect = stage.getBoundingClientRect()
      startMid = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top }
    }
  })

  stage.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 1 && lastSingle) {
      const dx = e.clientX - lastSingle.x
      const dy = e.clientY - lastSingle.y
      if (downPt && Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 8) {
        moved = true
      }
      dgView.x += dx
      dgView.y += dy
      lastSingle = { x: e.clientX, y: e.clientY }
      clampAndApply(stage, canvas)
    } else if (pointers.size === 2 && startMid) {
      const [a, b] = [...pointers.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1
      const desired = Math.max(dgView.minScale, Math.min(dgView.maxScale, startScale * (dist / startDist)))
      const ratio = desired / dgView.scale
      dgView.x = startMid.x - (startMid.x - dgView.x) * ratio
      dgView.y = startMid.y - (startMid.y - dgView.y) * ratio
      dgView.scale = desired
      clampAndApply(stage, canvas)
    }
  })

  let lastTapAt = 0
  let lastTapPt: { x: number; y: number } | null = null
  const endPtr = (e: PointerEvent) => {
    const wasTap = pointers.size === 1 && !moved && e.type === 'pointerup'
    pointers.delete(e.pointerId)
    if (wasTap) {
      const now = performance.now()
      const isDouble = lastTapPt && (now - lastTapAt < 300) && Math.hypot(e.clientX - lastTapPt.x, e.clientY - lastTapPt.y) < 36
      if (isDouble && !downNodeId) {
        lastTapAt = 0
        lastTapPt = null
        const rect = stage.getBoundingClientRect()
        if (dgView.scale > 1.45) resetView(focusId)
        else zoomBy(1.65, e.clientX - rect.left, e.clientY - rect.top)
      } else {
        lastTapAt = now
        lastTapPt = { x: e.clientX, y: e.clientY }
        if (downNodeId) onSelect(downNodeId)
      }
    }
    if (pointers.size === 1) {
      const p = [...pointers.values()][0]
      lastSingle = { x: p.x, y: p.y }
    } else {
      lastSingle = null
    }
  }
  stage.addEventListener('pointerup', endPtr)
  stage.addEventListener('pointercancel', endPtr)

  // Prevent document click handler from double-firing after drag
  stage.addEventListener('click', e => {
    if ((e.target as Element | null)?.closest?.('[data-graph-deity]')) {
      e.stopPropagation()
    }
  })

  const zoomInBtn = document.getElementById('dgZoomIn')
  const zoomOutBtn = document.getElementById('dgZoomOut')
  const zoomResetBtn = document.getElementById('dgZoomReset')
  const fullBtn = document.getElementById('dgFullBtn')
  if (zoomInBtn) zoomInBtn.onclick = () => zoomBy(1.32)
  if (zoomOutBtn) zoomOutBtn.onclick = () => zoomBy(0.76)
  if (zoomResetBtn) zoomResetBtn.onclick = () => resetView(focusId)
  if (fullBtn) {
    fullBtn.onclick = () => {
      dgView.fullscreen = !dgView.fullscreen
      shell.classList.toggle('fullscreen', dgView.fullscreen)
      fullBtn.textContent = dgView.fullscreen ? 'Свернуть' : 'Крупно'
      document.body.classList.toggle('viewing-map', dgView.fullscreen)
      requestAnimationFrame(() => clampAndApply(stage, canvas))
    }
  }
}
