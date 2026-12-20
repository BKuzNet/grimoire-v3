import { esc } from './constants'

export type RelationKind = 'family' | 'ally' | 'enemy' | 'mystery'
export type DeityRelSubmode = 'byDeity' | 'allPairs'

export interface DeityEdge {
  from: string
  to: string
  kind: RelationKind
  label: string
  detail: string
}

export const RELATION_META: Record<RelationKind, { title: string; short: string; icon: string; badge: string; color: string }> = {
  family: { title: 'Семья и родство', short: 'Семья', icon: '♥', badge: '♥ Семья', color: '#c99b44' },
  ally: { title: 'Союзы и поддержка', short: 'Союз', icon: '✦', badge: '✦ Союз', color: '#2d8a5e' },
  enemy: { title: 'Вражда и конфликты', short: 'Вражда', icon: '⚔', badge: '⚔ Вражда', color: '#c4453d' },
  mystery: { title: 'Тайны и особые связи', short: 'Тайна', icon: '◈', badge: '◈ Тайна', color: '#8a5ec4' }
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

const CONNECTED_DEITY_IDS: readonly string[] = (() => {
  const counts = new Map<string, number>()
  for (const e of DEITY_EDGES) {
    counts.set(e.from, (counts.get(e.from) || 0) + 1)
    counts.set(e.to, (counts.get(e.to) || 0) + 1)
  }
  return [...counts.keys()].sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0) || a.localeCompare(b))
})()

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
    return `<button type="button" class="deity-rel-chip is-${e.kind}" data-open-kind="deity" data-open-id="${esc(otherId)}" title="${esc(e.detail)}"><span>${meta.icon}</span><strong>${esc(other.name)}</strong><small>${esc(e.label)}</small></button>`
  }).join('')}</div>`
}

export function renderDeityRelationsViewHTML(
  deityById: Map<string, any>,
  assetUrl: (key: string) => string,
  submode: DeityRelSubmode,
  selectedId: string,
  filterKind: '' | RelationKind,
  historyCount: number
): string {
  const focusId = selectedId && CONNECTED_DEITY_IDS.includes(selectedId) ? selectedId : CONNECTED_DEITY_IDS[0]
  const filteredEdges = filterKind ? DEITY_EDGES.filter(e => e.kind === filterKind) : DEITY_EDGES

  const countOf = (k: RelationKind) => DEITY_EDGES.filter(e => e.kind === k).length
  const filterBtns: [RelationKind | '', string][] = [
    ['', `Все (${DEITY_EDGES.length})`],
    ['enemy', `⚔ Вражда (${countOf('enemy')})`],
    ['family', `♥ Семья (${countOf('family')})`],
    ['ally', `✦ Союзы (${countOf('ally')})`],
    ['mystery', `◈ Тайны (${countOf('mystery')})`]
  ]

  const topBar = `
   <div class="drel-top">
    <div class="deity-mode-seg" role="group" aria-label="Вид связей">
     <button type="button" data-rel-submode="byDeity" aria-pressed="${submode === 'byDeity'}">По богу</button>
     <button type="button" data-rel-submode="allPairs" aria-pressed="${submode === 'allPairs'}">Все связи (${filteredEdges.length})</button>
    </div>
    ${submode === 'byDeity' && historyCount > 0 ? `<button type="button" class="btn-link" data-rel-back="1">← Назад</button>` : ''}
   </div>
   <div class="chip-strip" role="group" aria-label="Фильтр связей божеств">
    ${filterBtns.map(([k, lbl]) => `<button type="button" data-graph-filter="${k}" aria-pressed="${filterKind === k}">${esc(lbl)}</button>`).join('')}
   </div>`

  if (submode === 'allPairs') {
    const pairsHtml = filteredEdges.map(e => {
      const a = deityById.get(e.from)
      const b = deityById.get(e.to)
      if (!a || !b) return ''
      const meta = RELATION_META[e.kind]
      return `
       <article class="drel-pair is-${e.kind}">
        <div class="drel-pair-head">
         <button type="button" class="drel-pair-god" data-graph-deity="${esc(a.id)}" data-switch-bydeity="1">
          <img src="${assetUrl(a.img)}" alt="${esc(a.name)}" loading="lazy">
          <span>${esc(a.name)}</span>
         </button>
         <div class="drel-pair-mid">
          <span class="drel-kind-pill is-${e.kind}">${meta.icon} ${esc(meta.short)}</span>
          <small>${esc(e.label)}</small>
         </div>
         <button type="button" class="drel-pair-god is-right" data-graph-deity="${esc(b.id)}" data-switch-bydeity="1">
          <img src="${assetUrl(b.img)}" alt="${esc(b.name)}" loading="lazy">
          <span>${esc(b.name)}</span>
         </button>
        </div>
        <p class="drel-pair-detail">${esc(e.detail)}</p>
       </article>`
    }).join('')
    return `${topBar}<div class="drel-pairs-list">${pairsHtml || '<div class="empty-box"><h3>Связей не найдено</h3></div>'}</div>`
  }

  // Submode: "По богу" (large scrollable portrait rail + focused deity hub + tappable relation cards)
  const railHtml = CONNECTED_DEITY_IDS.map(id => {
    const d = deityById.get(id)
    if (!d) return ''
    const n = filteredEdges.filter(e => e.from === id || e.to === id).length
    const isSel = id === focusId
    return `
     <button type="button" class="drel-avatar${isSel ? ' is-active' : ''}${n === 0 ? ' is-zero' : ''}" data-graph-deity="${esc(id)}" aria-pressed="${isSel}">
      <span class="drel-avatar-ring">
       <img src="${assetUrl(d.img)}" alt="${esc(d.name)}" loading="lazy">
       ${n > 0 ? `<span class="drel-avatar-cnt">${n}</span>` : ''}
      </span>
      <span class="drel-avatar-name">${esc(d.name)}</span>
     </button>`
  }).join('')

  const focusDeity = deityById.get(focusId)
  const focusEdges = filteredEdges.filter(e => e.from === focusId || e.to === focusId)
  const grouped = (['enemy', 'family', 'ally', 'mystery'] as RelationKind[])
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
      <h4 style="color:${RELATION_META[g.kind].color}">${RELATION_META[g.kind].icon} ${RELATION_META[g.kind].title} (${g.items.length})</h4>
      <div class="drel-cards-grid">
      ${g.items.map(e => {
        const otherId = e.from === focusId ? e.to : e.from
        const other = deityById.get(otherId)
        if (!other) return ''
        return `
         <button type="button" class="drel-rel-card is-${g.kind}" data-graph-deity="${esc(otherId)}">
          <div class="drel-rel-card-head">
           <img src="${assetUrl(other.img)}" alt="${esc(other.name)}" loading="lazy">
           <div style="min-width:0;flex:1">
            <strong>${esc(other.name)}</strong>
            <small>${esc(e.label)}</small>
           </div>
           <span class="drel-jump-arrow" aria-hidden="true">→</span>
          </div>
          <p>${esc(e.detail)}</p>
         </button>`
      }).join('')}
      </div>
     </div>`).join('')
    : `<p class="tiny muted" style="margin:6px 0 0">По выбранному фильтру связей для «${esc(focusDeity.name)}» нет. Нажмите «Все (${DEITY_EDGES.length})» выше.</p>`}
   </div>` : ''

  return `${topBar}<div class="drel-rail" role="listbox" aria-label="Выберите божество">${railHtml}</div>${focusCard}`
}
