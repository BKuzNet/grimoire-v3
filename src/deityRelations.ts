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
  enemy: { title: 'Вражда и конфликты', badge: '⚔ Вражда', color: '#c4453d', dash: '5 4' },
  mystery: { title: 'Тайны и особые связи', badge: '◈ Тайна', color: '#8a5ec4', dash: '2 4' }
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

// Balanced cluster layout in 860x560 SVG coordinates (25 connected/named deities)
const NODE_POS: Readonly<Record<string, [number, number]>> = {
  // Center: Lord of Death & Throne
  deity01: [430, 265],
  deity07: [315, 195],
  deity06: [215, 130],
  deity08: [315, 78],
  // Four Daughters of Disaster (upper-right & right of throne)
  deity02: [445, 92],
  deity04: [555, 130],
  deity03: [560, 225],
  deity05: [535, 325],
  // Primordial & Nature (left & bottom-left)
  deity11: [665, 165],
  deity12: [770, 165],
  deity13: [195, 290],
  deity14: [220, 390],
  deity16: [330, 445],
  // Dragons, Ocean & Fate (upper-left & lower-center)
  deity09: [105, 190],
  deity10: [95, 310],
  deity17: [340, 340],
  deity21: [455, 385],
  // Forbidden & Enemies (bottom & far-left)
  deity25: [95, 435],
  deity19: [215, 495],
  deity23: [435, 495],
  deity24: [575, 480],
  // Church & Cities (right)
  deity22: [705, 385],
  deity18: [755, 275],
  deity15: [655, 275],
  deity20: [785, 475]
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

  const filterBtns: ['', string][] | [RelationKind | '', string][] = [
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
    const my = (p1[1] + p2[1]) / 2 - (e.kind === 'enemy' ? 14 : 8)
    return `<path d="M${p1[0]},${p1[1]} Q${mx},${my} ${p2[0]},${p2[1]}" fill="none" stroke="${meta.color}" stroke-width="${active ? 3 : 1.5}" stroke-opacity="${active ? 0.95 : 0.2}" ${meta.dash ? `stroke-dasharray="${meta.dash}"` : ''} stroke-linecap="round"/>`
  }).join('')

  const defsSvg = deities.filter(d => NODE_POS[d.id]).map(d => {
    const [x, y] = NODE_POS[d.id]
    return `<clipPath id="clip-${d.id}"><circle cx="${x}" cy="${y}" r="22"/></clipPath>`
  }).join('')

  const nodesSvg = deities.filter(d => NODE_POS[d.id]).map(d => {
    const pos = NODE_POS[d.id]
    if (!pos) return ''
    const [x, y] = pos
    const isFocus = d.id === focusId
    const isRel = connected.has(d.id)
    const r = isFocus ? 25 : 21
    const ring = isFocus ? 'var(--brass)' : d.faithGroup === 'Церковь' ? '#4a8ec2' : d.faithGroup === 'Запретные' ? '#c4453d' : '#6c7a89'
    const shortName = d.name.length > 15 ? d.name.replace('Владыка Смерти', 'Смерть').replace('Бледная Госпожа', 'Бледная').replace('Рогатый владыка', 'Рогатый').replace('Дикая женщина', 'Дикая ж.').replace('Бабушка-Спора', 'Спора').replace('Дед-Дерево', 'Дед-Дер.') : d.name
    return `<g class="dg-node ${isFocus ? 'is-focus' : ''} ${isRel ? 'is-rel' : 'is-dim'}" data-graph-deity="${esc(d.id)}" role="button" tabindex="0" aria-label="${esc(d.name)}">
      <circle cx="${x}" cy="${y}" r="${r + 2}" fill="var(--panel)" stroke="${ring}" stroke-width="${isFocus ? 3.2 : 2}"/>
      <image href="${assetUrl(d.img)}" x="${x - 22}" y="${y - 22}" width="44" height="44" preserveAspectRatio="xMidYMin slice" clip-path="url(#clip-${d.id})"/>
      <text x="${x}" y="${y + r + 13}" text-anchor="middle" class="dg-label">${esc(shortName)}</text>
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
     <img src="${assetUrl(focusDeity.img)}" alt="${esc(focusDeity.name)}">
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
         <button type="button" class="dg-rel-target" data-graph-deity="${esc(otherId)}">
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
   <div class="dg-stage" data-no-swipe="1">
    <svg viewBox="0 0 860 560" class="dg-svg" aria-label="Схема связей и вражды божеств">
     <defs>${defsSvg}</defs>
     <g class="dg-edges">${edgeSvg}</g>
     <g class="dg-nodes">${nodesSvg}</g>
    </svg>
    <p class="tiny muted dg-hint">Нажмите на портрет любого божества, чтобы увидеть его семью, союзников и врагов</p>
   </div>
   ${focusCard}`
}
