import { fold } from './db'
import { TRAP_LETHALITY_LABEL, esc, groupOf } from './constants'
import { formatEquipmentParagraphs, isEquipmentTextRedundant } from './equipmentUtils'
import type { DetailRef, ReaderContext } from './readerContext'

export function openOmniSearch(ctx: ReaderContext, initial = ''): void {
  const { $ } = ctx
  if (initial) $('omniInput').value = initial
  renderOmniResults(ctx)
  if (!$('omniDialog').open) $('omniDialog').showModal()
  setTimeout(() => {
    $('omniInput').focus()
    $('omniInput').select()
  }, 20)
}

export function renderOmniResults(ctx: ReaderContext): void {
  const { $, state, data, assets, pathList, traditionList, borderlandsGuide } = ctx
  const raw = $('omniInput').value.trim()
  $('omniClear').hidden = !raw
  const q = fold(raw)
  const words = q ? q.split(' ').filter(Boolean) : []
  if (q.length < 2) {
    const kindLabels: Record<string, string> = { record: 'Способность', equip: 'Снаряжение', cond: 'Состояние', deity: 'Божество', trap: 'Ловушка', monster: 'Монстр' }
    const recentHtml = state.recent.length ? `<div class="omni-group">
      <div class="omni-group-head"><h4>Недавно смотрели</h4></div>
      <div class="omni-list">${state.recent.map(key => {
        const [kind, id] = key.split(':')
        const title = ctx.itemTitle(key)
        const sub = kindLabels[kind] || ''
        return title ? `<button type="button" class="omni-item" data-omni-open-kind="${kind}" data-omni-open-id="${esc(id)}"><div><strong>${esc(title)}</strong><small>${sub}</small></div><span>→</span></button>` : ''
      }).join('')}</div>
     </div>` : ''
    const shortcuts = `<div class="omni-group">
      <div class="omni-group-head"><h4>Быстрые разделы</h4></div>
      <div class="omni-list">
       <button type="button" class="omni-item" data-omni-action="paths"><div><strong>Дерево путей (${pathList.length})</strong><small>Новичок, Эксперт, Мастер по уровням</small></div><span>→</span></button>
       <button type="button" class="omni-item" data-omni-action="traditions"><div><strong>Дерево традиций (${traditionList.length})</strong><small>Таланты и заклинания по рангам</small></div><span>→</span></button>
       <button type="button" class="omni-item" data-omni-action="conditions"><div><strong>Состояния (${data.conditions.length})</strong><small>Визуальные карточки и штрафы</small></div><span>→</span></button>
       <button type="button" class="omni-item" data-omni-action="deities"><div><strong>Божества (${data.deities.length})</strong><small>Карты Таро, досье и культы</small></div><span>→</span></button>
       <button type="button" class="omni-item" data-omni-action="traps"><div><strong>Ловушки (${(data.traps || []).length})</strong><small>Механические, магические и природные опасности</small></div><span>→</span></button>
       <button type="button" class="omni-item" data-omni-action="monsters"><div><strong>Монстры (${(data.monsters || []).length})</strong><small>Галерея иллюстраций для показа за столом</small></div><span>→</span></button>
       <button type="button" class="omni-item" data-omni-action="rules"><div><strong>Правила боя, выживания и калькулятор к20</strong><small>Преимущества, помехи, свет, отдых, Дикая магия</small></div><span>→</span></button>
       <button type="button" class="omni-item" data-omni-action="map"><div><strong>Карта и путеводитель по Приграничью</strong><small>Дороги, быт, климат, известные имена</small></div><span>→</span></button>
      </div>
     </div>`
    $('omniBody').innerHTML = recentHtml + shortcuts
    const avail: Record<string, unknown> = {
      conditions: data.conditions.length,
      deities: data.deities.length,
      traps: (data.traps || []).length,
      monsters: (data.monsters || []).length,
      map: assets.borderlands_map || borderlandsGuide.length,
      paths: pathList.length,
      traditions: traditionList.length
    }
    for (const [action, n] of Object.entries(avail)) {
      if (!n) $('omniBody').querySelector('[data-omni-action="' + action + '"]')?.remove()
    }
    return
  }

  const rankHit = (name: string) => {
    const n = fold(name)
    return n === q ? 0 : n.startsWith(q) ? 1 : words.every(w => n.includes(w)) ? 2 : 3
  }
  const matches = ctx.matchingRecords(q)
  const recs = data.records.filter((r: any) => matches?.has(r.id)).sort((a: any, b: any) => rankHit(a.name) - rankHit(b.name) || a.name.localeCompare(b.name, 'ru'))
  const eqs = data.equipment.filter((e: any) => words.every(w => (ctx.eqSearch.get(e.id) || '').includes(w))).sort((a: any, b: any) => rankHit(a.name) - rankHit(b.name) || a.name.localeCompare(b.name, 'ru'))
  const conds = data.conditions.filter((c: any) => words.every(w => (ctx.condSearch.get(c.id) || '').includes(w)))
  const deities = data.deities.filter((d: any) => words.every(w => (ctx.deitySearch.get(d.id) || '').includes(w)))
  const traps = (data.traps || []).filter((t: any) => words.every(w => (ctx.trapSearch.get(t.id) || '').includes(w))).sort((a: any, b: any) => rankHit(a.name) - rankHit(b.name) || a.name.localeCompare(b.name, 'ru'))
  const monsters = (data.monsters || []).filter((m: any) => words.every(w => (ctx.monsterSearch.get(m.id) || '').includes(w))).sort((a: any, b: any) => rankHit(a.name) - rankHit(b.name) || a.name.localeCompare(b.name, 'ru'))
  const rules = ctx.ruleEntries.filter(r => words.every(w => r.hay.includes(w)))
  const guides = borderlandsGuide.filter(g => words.every(w => (ctx.guideSearch.get(g.id) || '').includes(w)))

  const blocks: string[] = []
  if (recs.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Способности (${recs.length})</h4><button type="button" class="btn-link" data-omni-jump="catalog" data-omni-q="${esc(raw)}">Все в каталоге →</button></div>
      <div class="omni-list">${recs.slice(0, 6).map((r: any) => `<button type="button" class="omni-item" data-omni-open-kind="record" data-omni-open-id="${esc(r.id)}"><div><strong>${esc(r.name)}</strong><small>${esc([r.tradition || r.path || r.ancestry || groupOf(r), r.rank, r.action].filter(Boolean).join(' · '))}</small></div><span>→</span></button>`).join('')}</div>
     </div>`)
  }
  if (eqs.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Снаряжение (${eqs.length})</h4><button type="button" class="btn-link" data-omni-jump="equipment" data-omni-q="${esc(raw)}">Все в снаряжении →</button></div>
      <div class="omni-list">${eqs.slice(0, 5).map((e: any) => `<button type="button" class="omni-item" data-omni-open-kind="equip" data-omni-open-id="${esc(e.id)}"><div><strong>${esc(e.name)}</strong><small>${esc(e.category)} · ${esc(e.price)}</small></div><span>→</span></button>`).join('')}</div>
     </div>`)
  }
  if (conds.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Состояния (${conds.length})</h4></div>
      <div class="omni-list">${conds.map((c: any) => `<button type="button" class="omni-item" data-omni-open-kind="cond" data-omni-open-id="${esc(c.id)}"><div><strong>${esc(c.name)}</strong><small>${esc(c.chips.join(' · '))}</small></div><span>→</span></button>`).join('')}</div>
     </div>`)
  }
  if (deities.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Божества (${deities.length})</h4></div>
      <div class="omni-list">${deities.map((d: any) => `<button type="button" class="omni-item" data-omni-open-kind="deity" data-omni-open-id="${esc(d.id)}"><div><strong>${esc(d.name)}</strong><small>${esc(d.faithGroup)} · ${esc(d.epithets)}</small></div><span>→</span></button>`).join('')}</div>
     </div>`)
  }
  if (traps.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Ловушки (${traps.length})</h4><button type="button" class="btn-link" data-omni-jump="traps" data-omni-q="${esc(raw)}">Все в ловушках →</button></div>
      <div class="omni-list">${traps.slice(0, 5).map((t: any) => `<button type="button" class="omni-item" data-omni-open-kind="trap" data-omni-open-id="${esc(t.id)}"><div><strong>${esc(t.name)}</strong><small>${esc(t.categoryLabel)} · ${esc(TRAP_LETHALITY_LABEL[t.lethality] || t.lethality)}</small></div><span>→</span></button>`).join('')}</div>
     </div>`)
  }
  if (monsters.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Монстры (${monsters.length})</h4><button type="button" class="btn-link" data-omni-jump="monsters" data-omni-q="${esc(raw)}">Все в галерее →</button></div>
      <div class="omni-list">${monsters.slice(0, 6).map((m: any) => `<button type="button" class="omni-item" data-omni-open-kind="monster" data-omni-open-id="${esc(m.id)}"><div><strong>${esc(m.name)}</strong><small>Иллюстрация · с. ${esc(m.page || '')}</small></div><span>→</span></button>`).join('')}</div>
     </div>`)
  }
  if (rules.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Правила боя, выживания и магии (${rules.length})</h4></div>
      <div class="omni-list">${rules.slice(0, 6).map(r => r.kind === 'magicrule'
        ? `<button type="button" class="omni-item" data-omni-open-kind="magicrule" data-omni-open-id="${esc(r.id)}"><div><strong>${esc(r.title)}</strong><small>${esc(r.subtitle)}</small></div><span>→</span></button>`
        : `<button type="button" class="omni-item" data-omni-rule-card="${esc(r.id)}"><div><strong>${esc(r.title)}</strong><small>${esc(r.subtitle)}</small></div><span>→</span></button>`
      ).join('')}</div>
     </div>`)
  }
  if (guides.length) {
    blocks.push(`<div class="omni-group">
      <div class="omni-group-head"><h4>Путеводитель по Приграничью (${guides.length})</h4></div>
      <div class="omni-list">${guides.map(g => `<button type="button" class="omni-item" data-omni-guide-card="${esc(g.id)}"><div><strong>${esc(g.title)}</strong><small>${esc(g.subtitle)}</small></div><span>→</span></button>`).join('')}</div>
     </div>`)
  }

  $('omniBody').innerHTML = blocks.length ? blocks.join('') : '<div class="empty-box"><h3>Ничего не найдено</h3><p>Попробуйте другое слово или более короткий корень.</p></div>'
}

export function openBrowse(ctx: ReaderContext, mode: 'paths' | 'traditions', selected = ''): void {
  const { $ } = ctx
  ctx.browseState = { mode, tier: '', search: '', selected }
  renderBrowse(ctx)
  if (!$('browseDialog').open) $('browseDialog').showModal()
  $('browseDialog').scrollTop = 0
}

export function renderBrowse(ctx: ReaderContext): void {
  const { $, pathList, traditionList, pathIndex, traditionIndex } = ctx
  const { mode, tier, search, selected } = ctx.browseState
  if (!selected) {
    $('browseBackBtn').hidden = true
    const q = fold(search)
    const words = q ? q.split(' ').filter(Boolean) : []
    if (mode === 'paths') {
      $('browseTitle').textContent = `Пути (${pathList.length})`
      const tiers = ['', 'Новичок', 'Эксперт', 'Мастер']
      const rows = pathList.filter(p => (!tier || p.rank === tier) && (!words.length || words.every(w => (p.hay || '').includes(w))))
      $('browseBody').innerHTML = `
       <div class="search-field" style="margin-bottom:10px">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
        <input id="browseSearch" type="search" maxlength="100" value="${esc(search)}" placeholder="Найти путь или его талант..." aria-label="Поиск пути">
       </div>
       <div class="chip-strip">${tiers.map(t => `<button type="button" data-browse-tier="${esc(t)}" aria-pressed="${tier === t}">${t || 'Все ступени'}</button>`).join('')}</div>
       <div class="browse-grid">${rows.length ? rows.map(p => `<button type="button" class="browse-tile" data-browse-select="${esc(p.name)}"><strong>${esc(p.name)}</strong><small>${esc(p.rank)} · ${p.records.length} способн. · ур. ${esc(p.levelsText)}</small></button>`).join('') : '<div class="empty-box"><h3>Пути не найдены</h3></div>'}</div>`
    } else {
      $('browseTitle').textContent = `Традиции (${traditionList.length})`
      const rows = traditionList.filter(t => !words.length || words.every(w => (t.hay || '').includes(w)))
      $('browseBody').innerHTML = `
       <div class="search-field" style="margin-bottom:10px">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
        <input id="browseSearch" type="search" maxlength="100" value="${esc(search)}" placeholder="Найти традицию или заклинание..." aria-label="Поиск традиции">
       </div>
       <div class="browse-grid">${rows.length ? rows.map(t => `<button type="button" class="browse-tile" data-browse-select="${esc(t.name)}"><strong>${esc(t.name)}</strong><small>${esc(t.summary)}</small></button>`).join('') : '<div class="empty-box"><h3>Традиции не найдены</h3></div>'}</div>`
    }
    return
  }

  $('browseBackBtn').hidden = false
  $('browseTitle').textContent = selected
  const rowHTML = (r: any) => {
    const key = 'record:' + r.id
    const starred = ctx.isStarredInActive(key)
    const sub = [r.action || 'По тексту', r.uses ? 'Прим.: ' + r.uses : '', r.rank].filter(Boolean).join(' · ')
    return `<div class="tree-row">
     <button type="button" class="tree-row-btn" data-open-kind="record" data-open-id="${esc(r.id)}">
      <strong>${esc(r.name)}</strong>
      <small>${esc(sub)}</small>
     </button>
     <button type="button" class="star-btn" data-star-key="${esc(key)}" aria-pressed="${starred}" aria-label="${starred ? 'Убрать из избранного' : 'В избранное'}: ${esc(r.name)}">${starred ? '★' : '☆'}</button>
    </div>`
  }

  if (mode === 'paths') {
    const p = pathIndex.get(selected)
    if (!p) return
    const byLvl = new Map<string, any[]>()
    for (const r of p.records) {
      const k = r.minimumLevel != null ? `Уровень ${r.minimumLevel}` : 'Прочие способности'
      if (!byLvl.has(k)) byLvl.set(k, [])
      byLvl.get(k)!.push(r)
    }
    $('browseBody').innerHTML = `
     <div class="detail-actions" style="margin-top:0">
      <button type="button" class="btn-primary" data-explore-path="${esc(p.name)}">Открыть путь в каталоге (${p.records.length})</button>
     </div>
     ${[...byLvl.entries()].map(([lbl, items]) => `<div class="tree-stage"><h4 class="tree-stage-title">${esc(lbl)}</h4>${items.map(rowHTML).join('')}</div>`).join('')}`
  } else {
    const t = traditionIndex.get(selected)
    if (!t) return
    const groups: [string, any[]][] = ([
      ['Таланты традиции', t.records.filter((r: any) => r.kind === 'Талант')],
      ['Заклинания новичка', t.records.filter((r: any) => r.kind === 'Заклинание' && r.rank === 'Новичок')],
      ['Заклинания эксперта', t.records.filter((r: any) => r.kind === 'Заклинание' && r.rank === 'Эксперт')],
      ['Заклинания мастера', t.records.filter((r: any) => r.kind === 'Заклинание' && r.rank === 'Мастер')],
      ['Прочие', t.records.filter((r: any) => r.kind === 'Заклинание' && !['Новичок', 'Эксперт', 'Мастер'].includes(r.rank))]
    ] as [string, any[]][]).filter(([, arr]) => arr.length)
    $('browseBody').innerHTML = `
     <div class="detail-actions" style="margin-top:0">
      <button type="button" class="btn-primary" data-explore-tradition="${esc(t.name)}">Открыть традицию в каталоге (${t.records.length})</button>
     </div>
     ${groups.map(([lbl, items]) => `<div class="tree-stage"><h4 class="tree-stage-title">${esc(lbl)} (${items.length})</h4>${items.map(rowHTML).join('')}</div>`).join('')}`
  }
}

export function updateCompareUI(ctx: ReaderContext): void {
  const { $ } = ctx
  const dock = $('compareDock')
  if (ctx.compareA && !ctx.compareB && !$('compareDialog').open) {
    const title = ctx.itemTitle(`${ctx.compareA.kind}:${ctx.compareA.id}`)
    $('compareDockText').textContent = `Сравнение (1/2): «${title}» · откройте вторую карточку`
    dock.hidden = false
  } else {
    dock.hidden = true
  }
  const btn = $('detailCompareBtn')
  if (!btn || !ctx.currentDetail) return
  const sameA = ctx.compareA && ctx.compareA.kind === ctx.currentDetail.kind && ctx.compareA.id === ctx.currentDetail.id
  if (sameA) {
    btn.textContent = 'Выбрано (1/2)'
    btn.setAttribute('aria-pressed', 'true')
  } else if (ctx.compareA) {
    btn.textContent = 'Сравнить (2/2)'
    btn.setAttribute('aria-pressed', 'false')
  } else {
    btn.textContent = 'Сравнить'
    btn.setAttribute('aria-pressed', 'false')
  }
}

export function renderCompareColumn(ctx: ReaderContext, slot: DetailRef | null): string {
  if (!slot) return ''
  const { kind, id } = slot
  const key = `${kind}:${id}`
  const starred = ctx.isStarredInActive(key)
  const starBtn = kind !== 'custom'
    ? `<button type="button" class="star-btn" data-star-key="${esc(key)}" aria-pressed="${starred}" aria-label="В избранное">${starred ? '★' : '☆'}</button>`
    : ''
  if (kind === 'record') {
    const r = ctx.recById.get(id)
    if (!r) return ''
    const facts = ([
      ['Применение', r.actionDetail || r.action || 'По тексту'],
      r.uses ? ['Применения', r.uses] : null,
      r.target ? ['Цель', r.target] : null,
      r.duration ? ['Длительность', r.duration] : null,
      r.range ? ['Дистанция', r.range] : null,
      r.area ? ['Область', r.area] : null,
      r.rank ? ['Ранг', r.rank] : null,
      r.minimumLevel != null ? ['Уровень', String(r.minimumLevel)] : null
    ] as ([string, string] | null)[]).filter((x): x is [string, string] => Boolean(x))
    return `<div class="compare-col">
     <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div><div class="eyebrow">${esc([r.kind, r.tradition || r.path || r.ancestry || groupOf(r)].filter(Boolean).join(' · '))}</div><h3>${esc(r.name)}</h3></div>
      ${starBtn}
     </div>
     <dl class="facts">${facts.map(([k, v]) => `<div class="fact"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
     <div class="detail-prose">${ctx.readableDescription(r)}</div>
    </div>`
  }
  if (kind === 'equip') {
    const e = ctx.eqById.get(id)
    const full = ctx.data.equipmentFull[id]
    if (!e) return ''
    const eqParas = formatEquipmentParagraphs(full?.paragraphs || [])
    const hideSummary = isEquipmentTextRedundant(e.text, eqParas)
    return `<div class="compare-col">
     <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div><div class="eyebrow">${esc(e.category)}</div><h3>${esc(e.name)}</h3></div>
      ${starBtn}
     </div>
     <dl class="facts">
      <div class="fact"><dt>Цена</dt><dd><strong>${esc(e.price)}</strong></dd></div>
      <div class="fact"><dt>Редкость</dt><dd>${esc(e.rarity)}</dd></div>
      ${hideSummary ? '' : `<div class="fact wide"><dt>Параметры</dt><dd>${ctx.richEquipmentText(e.text)}</dd></div>`}
     </dl>
     <div class="detail-prose">${eqParas.map((p: string) => `<p>${ctx.richEquipmentText(p)}</p>`).join('')}</div>
    </div>`
  }
  if (kind === 'cond') {
    const c = ctx.condById.get(id)
    if (!c) return ''
    return `<div class="compare-col">
     <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div><div class="eyebrow">Состояние</div><h3>${esc(c.name)}</h3></div>
      ${starBtn}
     </div>
     <div class="cond-chips" style="margin-bottom:10px">${c.chips.map((ch: string) => `<span class="cond-chip">${esc(ch)}</span>`).join('')}</div>
     <div class="detail-prose"><p>${ctx.richText(c.text)}</p></div>
    </div>`
  }
  if (kind === 'deity') {
    const d = ctx.deityById.get(id)
    if (!d) return ''
    return `<div class="compare-col">
     <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div><div class="eyebrow">${esc(d.faithGroup)}</div><h3>${esc(d.name)}</h3></div>
      ${starBtn}
     </div>
     <p style="margin:0 0 6px;font-weight:600;color:var(--accent)">${esc(d.epithets)}</p>
     <p class="tiny muted" style="margin:0 0 10px">${esc(d.domains)}</p>
     <div class="detail-prose"><p>${esc(d.summary)}</p><p><strong>Культы:</strong> ${esc(d.cults)}</p><p><strong>Символы:</strong> ${esc(d.symbols)}</p></div>
    </div>`
  }
  if (kind === 'trap') {
    const t = ctx.trapById.get(id)
    if (!t) return ''
    return `<div class="compare-col">
     <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div><div class="eyebrow">${esc(t.categoryLabel)}</div><h3>${esc(t.name)}</h3></div>
      ${starBtn}
     </div>
     <dl class="facts">
      <div class="fact"><dt>Опасность</dt><dd><span class="lethality-pill is-${esc(t.lethality)}">${esc(TRAP_LETHALITY_LABEL[t.lethality] || t.lethality)}</span></dd></div>
      <div class="fact wide"><dt>Кратко</dt><dd>${ctx.richText(t.summary)}</dd></div>
     </dl>
     <div class="detail-prose"><p>${ctx.richText(t.text)}</p></div>
    </div>`
  }
  if (kind === 'custom') {
    const c = ctx.activeList().custom?.[id]
    if (!c) return ''
    return `<div class="compare-col">
     <div class="eyebrow">Своя карточка · ${esc(c.category)}</div>
     <h3>${esc(c.name)}</h3>
     <div class="detail-prose">${c.text.split('\n').filter(Boolean).map(p => `<p>${ctx.richText(p)}</p>`).join('')}</div>
    </div>`
  }
  return ''
}

export function renderCompareDialog(ctx: ReaderContext): void {
  ctx.$('compareBody').innerHTML = `<div class="compare-cols">${renderCompareColumn(ctx, ctx.compareA)}${renderCompareColumn(ctx, ctx.compareB)}</div>`
}
