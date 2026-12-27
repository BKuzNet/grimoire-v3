import { fold } from './db'
import { esc } from './constants'
import { areaTemplatesSVG, combatDiagramSVG, guideDiagramSVG } from './diagrams'
import { DEITY_EDGES, renderPantheonPairsModalHTML } from './deityRelations'
import { fitQuickRow } from './uiHelpers'
import type { ReaderContext } from './readerContext'

export function renderConditions(ctx: ReaderContext): void {
  const { $, state, data, condSearch } = ctx
  const q = fold(state.refFilters.condSearch)
  const words = q ? q.split(' ').filter(Boolean) : []
  if ($('condSearch').value !== state.refFilters.condSearch) $('condSearch').value = state.refFilters.condSearch
  $('condSearchClear').hidden = !state.refFilters.condSearch
  const rows = data.conditions.filter((c: any) => !words.length || words.every(w => (condSearch.get(c.id) || '').includes(w)))
  $('condCount').textContent = `Состояний: ${rows.length} из ${data.conditions.length}`
  ctx.grids.cond({ items: rows.map((r: any) => ctx.card('cond', r)) })
}

export function renderDeities(ctx: ReaderContext): void {
  const { $, state, data, deitySearch } = ctx
  const q = fold(state.refFilters.deitySearch)
  const words = q ? q.split(' ').filter(Boolean) : []
  const grp = state.refFilters.deityGroup
  if ($('deitySearch').value !== state.refFilters.deitySearch) $('deitySearch').value = state.refFilters.deitySearch
  $('deitySearchClear').hidden = !state.refFilters.deitySearch
  for (const b of $('deityGroups').querySelectorAll('button') as NodeListOf<HTMLButtonElement>) {
    b.setAttribute('aria-pressed', String(b.dataset.deityGroup === grp))
  }
  const rows = data.deities.filter((d: any) => (!grp || d.faithGroup === grp) && (!words.length || words.every(w => (deitySearch.get(d.id) || '').includes(w))))
  if (q) {
    rows.sort((a: any, b: any) => {
      const an = fold(a.name), bn = fold(b.name)
      const ar = an === q ? 0 : an.startsWith(q) ? 1 : words.every(w => an.includes(w)) ? 2 : 3
      const br = bn === q ? 0 : bn.startsWith(q) ? 1 : words.every(w => bn.includes(w)) ? 2 : 3
      return (ar - br) || (a.num - b.num)
    })
  }
  $('deityCount').textContent = `Показано: ${rows.length} из ${data.deities.length}`
  if ($('deityRelationsBtn')) $('deityRelationsBtn').textContent = `Связи пантеона (${DEITY_EDGES.length})`
  ctx.grids.deity({ items: rows.map((r: any) => ctx.card('deity', r)) })
  requestAnimationFrame(() => fitQuickRow($('deityGroups')))
}

export function renderPantheonRelationsDialog(ctx: ReaderContext): void {
  const body = ctx.$('deityRelationsBody')
  if (!body) return
  body.innerHTML = renderPantheonPairsModalHTML(ctx.deityById, ctx.assetUrl, ctx.deityGraphFilter)
}

export function renderMonsters(ctx: ReaderContext, resetLimit = false): void {
  const { $, state, data, monsterSearch } = ctx
  if (resetLimit) ctx.monsterLimit = 48
  const monsters: any[] = data.monsters || []
  const q = fold(state.refFilters.monsterSearch)
  const words = q ? q.split(' ').filter(Boolean) : []
  if ($('monsterSearch').value !== state.refFilters.monsterSearch) $('monsterSearch').value = state.refFilters.monsterSearch
  $('monsterSearchClear').hidden = !state.refFilters.monsterSearch
  const rows = monsters.filter((m: any) => !words.length || words.every(w => (monsterSearch.get(m.id) || '').includes(w)))
  if (q) {
    rows.sort((a: any, b: any) => {
      const an = fold(a.name), bn = fold(b.name)
      const ar = an === q ? 0 : an.startsWith(q) ? 1 : words.every(w => an.includes(w)) ? 2 : 3
      const br = bn === q ? 0 : bn.startsWith(q) ? 1 : words.every(w => bn.includes(w)) ? 2 : 3
      return (ar - br) || a.name.localeCompare(b.name, 'ru')
    })
  }
  ctx.visibleMonsterIds = rows.map((r: any) => r.id)
  $('monsterCount').textContent = `Показано: ${rows.length} из ${monsters.length}`
  const shown = rows.slice(0, ctx.monsterLimit)
  ctx.grids.monster({ items: shown.map((r: any) => ctx.card('monster', r)) })
  $('monsterMoreBtn').hidden = rows.length <= ctx.monsterLimit
  if (rows.length > ctx.monsterLimit) $('monsterMoreBtn').textContent = `Показать ещё (${rows.length - ctx.monsterLimit})`
}

export function updateBoonUI(ctx: ReaderContext): void {
  const { $ } = ctx
  if (!$('boonVal')) return
  $('boonVal').textContent = String(ctx.boonCount)
  $('baneVal').textContent = String(ctx.baneCount)
  const net = ctx.boonCount - ctx.baneCount
  $('boonSummary').innerHTML = net === 0
    ? 'Поровну · дополнительные к6 не бросаются (только к20)'
    : net > 0
      ? `Итог: <strong>${net} преим. (${net}к6)</strong> · прибавьте наибольший результат на к6 к к20`
      : `Итог: <strong>${Math.abs(net)} помех (${Math.abs(net)}к6)</strong> · вычтите наибольший результат на к6 из к20`
}

export function renderCombat(ctx: ReaderContext): void {
  if (ctx.combatRendered) return
  ctx.combatRendered = true
  const { $, data, survivalCards, richText, reader } = ctx
  const navItems: [string, string][] = [
    ['boon-calc', 'Броски'],
    [data.combatCards[0]?.id || 'combat-turn', 'Бой'],
    ['combat-dnd-traps', 'Ловушки D&D'],
    ['rule-rest-dying', 'Отдых и смерть'],
    ['rule-light-senses', 'Свет и чувства'],
    ['rule-hazards', 'Опасности'],
    ['rule-movement-carry', 'Груз и темп'],
    ['rule-coins-social', 'Монеты и общение'],
    [survivalCards.find(x => x.id === 'rule-61b0892b4cde')?.id || '', 'Дополнительные правила'],
    ['magic-areas', 'Области магии'],
    ['magic-rules', 'Правила магии'],
    ['wild-magic', 'Дикая магия']
  ]
  const availableIds = new Set<string>([
    'boon-calc', 'magic-areas', 'wild-magic',
    ...data.combatCards.map((x: any) => x.id),
    ...survivalCards.map(x => x.id)
  ])
  if (data.magicRules.length) availableIds.add('magic-rules')
  $('combatQuick').innerHTML = navItems.filter(([id]) => availableIds.has(id)).map(([id, label]) =>
    `<button type="button" data-jump-card="${id}">${esc(label)}</button>`
  ).join('')

  const boonHtml = `
   <article class="ref-card" id="boon-calc">
    <h3>Броски, преимущества и помехи</h3>
    <p class="ref-card-sub">Преимущества и помехи взаимно гасятся 1 к 1 · бросается к20 и итоговое число к6 (берётся наибольшая)</p>
    <div class="boon-grid">
     <div class="boon-box">
      <span>Преимущества</span>
      <div class="boon-ctrl">
       <button type="button" data-boon-delta="-1" aria-label="Меньше преимуществ">−</button>
       <strong id="boonVal">0</strong>
       <button type="button" data-boon-delta="1" aria-label="Больше преимуществ">+</button>
      </div>
     </div>
     <div class="boon-box">
      <span>Помехи</span>
      <div class="boon-ctrl">
       <button type="button" data-bane-delta="-1" aria-label="Меньше помех">−</button>
       <strong id="baneVal">0</strong>
       <button type="button" data-bane-delta="1" aria-label="Больше помех">+</button>
      </div>
     </div>
    </div>
    <div id="boonSummary" class="boon-summary"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
     <button type="button" class="btn-primary" id="boonRollBtn">Бросить к20 + к6</button>
     <button type="button" id="boonResetBtn">Сбросить</button>
    </div>
    <div id="boonRollOut" class="wild-result" hidden></div>
   </article>`

  const cardsHtml = data.combatCards.map((c: any) => `
   <article class="ref-card" id="${c.id}">
    <h3>${esc(c.title)}</h3>
    <p class="ref-card-sub">${esc(c.subtitle)}</p>
    ${c.diagram ? `<div class="ref-diagram">${combatDiagramSVG(c.diagram)}</div>` : ''}
    <div class="ref-list ref-card-body">
     ${c.items.map(([h, body]: [string, string]) => `<div class="ref-item"><strong>${esc(h)}</strong>${richText(body)}</div>`).join('')}
    </div>
    <p class="tiny muted" style="margin:10px 0 0">${esc(c.source)}</p>
   </article>`).join('')

  const survivalHtml = survivalCards.map(c => `
   <article class="ref-card" id="${c.id}">
    <h3>${esc(c.title)}</h3>
    <p class="ref-card-sub">${esc(c.subtitle)}</p>
    <div class="ref-list ref-card-body">
     ${c.items.map(([h, body]: [string, string]) => `<div class="ref-item"><strong>${esc(h)}</strong>${richText(body)}</div>`).join('')}
    </div>
    <p class="tiny muted" style="margin:10px 0 0">${esc(c.source)}</p>
   </article>`).join('')

  const areaHtml = `
   <article class="ref-card" id="magic-areas">
    <h3>${esc(data.areaReference.title)}</h3>
    <p class="ref-card-sub">${esc(data.areaReference.subtitle)}</p>
    <div class="ref-diagram">${areaTemplatesSVG()}</div>
    <div class="ref-list ref-card-body">
     ${data.areaReference.notes.map((n: string) => `<div class="ref-item">${esc(n)}</div>`).join('')}
    </div>
    <p class="tiny muted" style="margin:10px 0 0">${esc(data.areaReference.source)}</p>
   </article>`

  const magicHtml = `
   <article class="ref-card" id="magic-rules">
    <h3>Общие правила магии</h3>
    <p class="ref-card-sub">Наложение, цели, длительность, броски, укрытие, ритуалы и бросок удачи</p>
    <div class="ref-list ref-card-body">
     ${data.magicRules.map((m: any) => `<div class="ref-item"><strong>${esc(m.name)} <span class="tiny muted">· с. ${m.page}</span></strong>${richText(m.text)}</div>`).join('')}
    </div>
   </article>`

  const wildHtml = `
   <article class="ref-card" id="wild-magic">
    <div class="wild-head">
     <div>
      <h3>Дикая магия</h3>
      <p class="ref-card-sub" style="margin:0">${esc(data.wildMagic.source || (reader.info.packId === 'grimoire.demo' ? data.combatCards[0]?.source : 'Основная книга') || reader.info.name)} · с. ${data.wildMagic.page}</p>
     </div>
     <button type="button" class="btn-primary" id="rollWildBtn">Бросить к20</button>
    </div>
    <p class="tiny muted" style="margin:0 0 10px">${esc(data.wildMagic.intro)}</p>
    <div id="wildRollBox" class="wild-result" hidden></div>
    <div class="results-wrap">
     <table class="results-table">
      <thead><tr><th scope="col">${reader.ui === 'en' ? 'd20' : 'к20'}</th><th scope="col">${reader.ui === 'en' ? 'Result' : 'Результат'}</th></tr></thead>
      <tbody>
       ${data.wildMagic.rows.map((r: any) => `<tr class="wild-row" data-wild-row="${r.roll}"><th scope="row">${r.roll}</th><td>${richText(r.text)}</td></tr>`).join('')}
      </tbody>
     </table>
    </div>
   </article>`

  $('combatStack').innerHTML = boonHtml + cardsHtml + survivalHtml + areaHtml + (data.magicRules.length ? magicHtml : '') + wildHtml
  updateBoonUI(ctx)
}

const GUIDE_MAP_LINKS: ReadonlyArray<readonly [RegExp, string]> = [
  [/Четыр(?:е Башни|ёх Башен|ёх Башнях|ьмя Башнями)/gu, 'chetyre-bashni'],
  [/Убежищ(?:е|а|у|ем)|Азилум(?:а|у|е)?/gu, 'azilum'],
  [/Истпорт(?:а|у|е)?/gu, 'eastport'],
  [/Вестпорт(?:а|у|е)?/gu, 'westport'],
  [/Морск(?:ая Крепость|ой Крепости|ую Крепость)/gu, 'morskaya-krepost'],
  [/Эджвуд(?:а|у|е)?/gu, 'edgewood'],
  [/Нов(?:ый город|ого города|ом городе)/gu, 'novy-gorod'],
  [/Девят(?:ь Долин|и Долин(?:ах)?)/gu, 'devyat-dolin'],
  [/Солён(?:ые равнины|ых равнин(?:ах)?)/gu, 'solenye-ravniny'],
  [/Солончаков(?:ые пустоши|ых пустош(?:ей|ах))/gu, 'solonchak'],
  [/Сторожев(?:ой лес|ого леса|ом лесу)/gu, 'storozhevoy-les'],
  [/Лес(?:а|у)? Аттеркопов/gu, 'les-atterkopov'],
  [/Дик(?:ие земли|их землях|их земель)/gu, 'dikie-zemli'],
  [/Вивернов(?:ый лес|ого леса|ом лесу)/gu, 'vivernovy-les'],
  [/Долин(?:а|ы|е) Скорби/gu, 'dolina-skorbi'],
  [/Драконь(?:и Зубы|их Зубов|их Зубах)/gu, 'gory-drakonyi-zuby'],
  [/Внутренн(?:ее море|его моря|ем море)/gu, 'vnutrennee-more'],
  [/Пристанищ(?:е|а|у)/gu, 'pristanische'],
  [/Озер(?:о|а|е) Изобилия/gu, 'ozero-izobiliya'],
  [/Монастыр(?:ь|е|я) Кулака дракона/gu, 'monastyr-kulaka'],
  [/(?:Великие )?[Дд]жунгл(?:и|ях|ей) За/gu, 'dzhungli-za']
]

function linkifyMapPlaces(html: string): string {
  // Transform only plain text segments outside existing HTML tags (deity/condition buttons stay untouched)
  const parts = html.split(/(<[^>]+>)/g)
  let inButton = 0
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (part.startsWith('<')) {
      if (/^<button\b/i.test(part)) inButton++
      else if (/^<\/button>/i.test(part)) inButton = Math.max(0, inButton - 1)
      continue
    }
    if (inButton > 0 || !part) continue
    let chunk = part
    for (const [re, locId] of GUIDE_MAP_LINKS) {
      chunk = chunk.replace(re, m => `<button type="button" class="map-jump-link" data-jump-map-loc="${locId}" title="Показать на карте">${m}</button>`)
    }
    parts[i] = chunk
  }
  return parts.join('')
}

export function renderGuide(ctx: ReaderContext): void {
  const { $, state, borderlandsGuide, guideSearch, richDeityRelations, data, assetUrl } = ctx
  const q = fold(state.refFilters.guideSearch)
  const words = q ? q.split(' ').filter(Boolean) : []
  if ($('guideSearch').value !== state.refFilters.guideSearch) $('guideSearch').value = state.refFilters.guideSearch
  $('guideSearchClear').hidden = !state.refFilters.guideSearch
  const rows = borderlandsGuide.filter(g => !words.length || words.every(w => (guideSearch.get(g.id) || '').includes(w)))
  if (!rows.length) {
    $('guideStack').innerHTML = '<div class="empty-box"><h3>По запросу в путеводителе ничего не найдено</h3></div>'
    return
  }
  const deityByName = new Map<string, any>((data.deities || []).map((d: any) => [String(d.name || '').toLowerCase(), d]))
  $('guideStack').innerHTML = rows.map(g => {
    const banner = g.img && assetUrl(g.img)
      ? `<div class="guide-banner"><img src="${assetUrl(g.img)}" alt="${esc(g.title)}" decoding="async"></div>`
      : ''
    const diagram = g.diagram ? `<div class="ref-diagram">${guideDiagramSVG(g.diagram)}</div>` : ''
    const isCults = g.id === 'guide-cults'
    const itemsHtml = g.items.map(([h, body]: [string, string]) => {
      if (isCults) {
        const d = deityByName.get(h.toLowerCase())
        if (d) {
          const portrait = assetUrl(d.img)
          return `<div class="ref-item cult-row">
            <button type="button" class="cult-medallion" data-open-kind="deity" data-open-id="${esc(d.id)}" aria-label="Открыть божество: ${esc(d.name)}">${portrait ? `<img src="${portrait}" alt="${esc(d.name)}" loading="lazy" decoding="async">` : ''}</button>
            <div class="cult-row-text">
              <button type="button" class="cult-name-btn" data-open-kind="deity" data-open-id="${esc(d.id)}">${esc(h)}</button>
              <div>${linkifyMapPlaces(richDeityRelations(body, d.id, true))}</div>
            </div>
          </div>`
        }
      }
      return `<div class="ref-item"><strong>${esc(h)}</strong>${linkifyMapPlaces(richDeityRelations(body, '', true))}</div>`
    }).join('')
    return `
   <article class="ref-card" id="${g.id}">
    ${banner}
    <h3>${esc(g.title)}</h3>
    <p class="ref-card-sub">${esc(g.subtitle)}</p>
    ${diagram}
    <div class="ref-list ref-card-body">
     ${itemsHtml}
    </div>
    <p class="tiny muted" style="margin:10px 0 0">${esc(g.source)}</p>
   </article>`
  }).join('')
}

export function syncMapViewportLock(ctx: ReaderContext): void {
  const locked = ctx.state.tab === 'reference' && ctx.state.refTab === 'map' && ctx.mapViewMode === 'map'
  document.body.classList.toggle('map-locked', locked)
  if (locked) {
    document.body.classList.remove('mast-hidden')
    window.scrollTo(0, 0)
  }
}

export function renderReference(ctx: ReaderContext): void {
  const { $, state } = ctx
  const activeTabBtn = document.querySelector<HTMLElement>('[data-ref-tab="' + state.refTab + '"]')
  if (activeTabBtn?.hidden) state.refTab = 'combat'
  for (const b of document.querySelectorAll('[data-ref-tab]') as NodeListOf<HTMLElement>) {
    b.setAttribute('aria-pressed', String(b.dataset.refTab === state.refTab))
  }
  if (activeTabBtn && !activeTabBtn.hidden) {
    requestAnimationFrame(() => activeTabBtn.scrollIntoView({ inline: 'center', block: 'nearest' }))
  }
  for (const name of ['conditions', 'deities', 'monsters', 'combat', 'map']) {
    $('ref-' + name).hidden = state.refTab !== name
  }
  syncMapViewportLock(ctx)
  if (state.refTab === 'conditions') renderConditions(ctx)
  else if (state.refTab === 'deities') renderDeities(ctx)
  else if (state.refTab === 'monsters') renderMonsters(ctx)
  else if (state.refTab === 'combat') renderCombat(ctx)
  else if (state.refTab === 'map') {
    const seg = $('mapModeSeg')
    if (seg) {
      for (const b of seg.querySelectorAll('[data-map-mode]') as NodeListOf<HTMLButtonElement>) {
        b.setAttribute('aria-pressed', String(b.dataset.mapMode === ctx.mapViewMode))
      }
    }
    const isGuide = ctx.mapViewMode === 'guide'
    if ($('mapViewWrap')) $('mapViewWrap').hidden = isGuide
    if ($('guideViewWrap')) $('guideViewWrap').hidden = !isGuide
    if (isGuide) {
      renderGuide(ctx)
    } else {
      ctx.initMapViewer()
      requestAnimationFrame(ctx.resetMapView)
    }
  }
}
