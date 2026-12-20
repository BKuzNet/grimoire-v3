import { fold } from './db'
import { QUICK_TAGS, TAGS, esc, groupOf, rankWeight } from './constants'
import { fitQuickRow } from './uiHelpers'
import type { ReaderContext } from './readerContext'

export function recordRecent(ctx: ReaderContext, kind: string, id: string): void {
  if (!['record', 'equip', 'cond', 'deity', 'trap', 'monster'].includes(kind)) return
  const key = kind + ':' + id
  ctx.state.recent = [key, ...ctx.state.recent.filter(x => x !== key)].slice(0, 6)
  ctx.save()
  if (ctx.state.tab === 'catalog') renderRecentStrip(ctx)
}

export function renderRecentStrip(ctx: ReaderContext): void {
  const { $, state } = ctx
  const box = $('catRecent')
  if (state.catFilters.search.trim() || !state.recent.length) {
    box.hidden = true
    return
  }
  box.hidden = false
  box.innerHTML = '<span class="recent-label">Недавно:</span>' + state.recent.map(key => {
    const [kind, id] = key.split(':')
    const name = ctx.itemTitle(key)
    return name ? `<button type="button" class="recent-chip" data-open-kind="${kind}" data-open-id="${esc(id)}">${esc(name)}</button>` : ''
  }).join('')
}

export function renderCrossHints(ctx: ReaderContext, targetEl: HTMLElement, query: string, excludeSection: string): void {
  const q = fold(query)
  if (q.length < 2) {
    targetEl.hidden = true
    return
  }
  const words = q.split(' ').filter(Boolean)
  const hits: { label: string; go: string }[] = []
  if (excludeSection !== 'catalog') {
    const matches = ctx.matchingRecords(q)
    const n = ctx.data.records.filter((r: any) => matches?.has(r.id)).length
    if (n) hits.push({ label: `Каталог (${n})`, go: 'catalog' })
  }
  if (excludeSection !== 'equipment') {
    const n = ctx.data.equipment.filter((e: any) => words.every(w => (ctx.eqSearch.get(e.id) || '').includes(w))).length
    if (n) hits.push({ label: `Снаряжение (${n})`, go: 'equipment' })
  }
  if (excludeSection !== 'conditions') {
    const n = ctx.data.conditions.filter((c: any) => words.every(w => (ctx.condSearch.get(c.id) || '').includes(w))).length
    if (n) hits.push({ label: `Состояния (${n})`, go: 'conditions' })
  }
  if (excludeSection !== 'deities') {
    const n = ctx.data.deities.filter((d: any) => words.every(w => (ctx.deitySearch.get(d.id) || '').includes(w))).length
    if (n) hits.push({ label: `Божества (${n})`, go: 'deities' })
  }
  if (excludeSection !== 'traps' && (ctx.data.traps || []).length) {
    const n = ctx.data.traps.filter((t: any) => words.every(w => (ctx.trapSearch.get(t.id) || '').includes(w))).length
    if (n) hits.push({ label: `Ловушки (${n})`, go: 'traps' })
  }
  if (excludeSection !== 'monsters' && (ctx.data.monsters || []).length) {
    const n = ctx.data.monsters.filter((m: any) => words.every(w => (ctx.monsterSearch.get(m.id) || '').includes(w))).length
    if (n) hits.push({ label: `Монстры (${n})`, go: 'monsters' })
  }
  if (!hits.length) {
    targetEl.hidden = true
    return
  }
  targetEl.hidden = false
  targetEl.innerHTML = '<span>Также найдено:</span>' + hits.map(h =>
    `<button type="button" data-cross-jump="${h.go}" data-cross-q="${esc(query)}">${esc(h.label)}</button>`
  ).join('')
}

export function filterCatalog(ctx: ReaderContext): any[] {
  const f = ctx.state.catFilters
  const q = fold(f.search)
  const words = q ? q.split(' ').filter(Boolean) : []
  const matches = words.length ? ctx.matchingRecords(q) : null
  const rows = ctx.data.records.filter((r: any) => {
    if (f.groups.length && !f.groups.includes(groupOf(r))) return false
    if (f.actions.length) {
      const acts: string[] = r.actions?.length ? r.actions : [r.action || 'По тексту']
      if (!f.actions.some(a => acts.includes(a))) return false
    }
    if (f.tradition && r.tradition !== f.tradition) return false
    if (f.path && r.path !== f.path) return false
    if (f.pathRank && r.pathRank !== f.pathRank) return false
    if (f.ancestry && r.ancestry !== f.ancestry) return false
    if (f.level !== '') {
      const lv = Number(f.level)
      if (lv === 0) {
        if (r.minimumLevel !== 0) return false
      } else if (r.minimumLevel == null || r.minimumLevel > lv) {
        return false
      }
    }
    if (f.kind && r.kind !== f.kind) return false
    if (f.rank) {
      if (f.rank === 'talent') {
        if (r.kind !== 'Талант') return false
      } else if (r.rank !== f.rank) {
        return false
      }
    }
    if (f.source && r.source !== f.source) return false
    if (f.tags.length) {
      const rt = ctx.tagsOf(r)
      if (f.tagMode === 'all' ? !f.tags.every(t => rt.includes(t)) : !f.tags.some(t => rt.includes(t))) return false
    }
    if (words.length && !matches?.has(r.id)) return false
    return true
  })
  rows.sort((a: any, b: any) => {
    if (q) {
      const an = fold(a.name), bn = fold(b.name)
      const ar = an === q ? 0 : an.startsWith(q) ? 1 : words.every(w => an.includes(w)) ? 2 : 3
      const br = bn === q ? 0 : bn.startsWith(q) ? 1 : words.every(w => bn.includes(w)) ? 2 : 3
      if (ar !== br) return ar - br
    }
    if (f.sort === 'tradition') {
      return (a.tradition || a.path || 'я').localeCompare(b.tradition || b.path || 'я', 'ru')
        || rankWeight(a) - rankWeight(b)
        || a.name.localeCompare(b.name, 'ru')
    }
    if (f.sort === 'rank') return rankWeight(a) - rankWeight(b) || a.name.localeCompare(b.name, 'ru')
    return a.name.localeCompare(b.name, 'ru')
  })
  return rows
}

export function renderCatalogControls(ctx: ReaderContext): void {
  const { $ } = ctx
  const f = ctx.state.catFilters
  if ($('catSearch').value !== f.search) $('catSearch').value = f.search
  $('catSearchClear').hidden = !f.search
  for (const b of $('catGroups').querySelectorAll('button') as NodeListOf<HTMLButtonElement>) {
    const val = b.dataset.catGroup || ''
    const on = val === '' ? !f.groups.length : f.groups.includes(val)
    b.setAttribute('aria-pressed', String(on))
  }
  for (const b of $('catUsage').querySelectorAll('button') as NodeListOf<HTMLButtonElement>) {
    const val = b.dataset.catAction || ''
    const on = val === '' ? !f.actions.length : f.actions.includes(val)
    b.setAttribute('aria-pressed', String(on))
  }
  const showEffects = ctx.catEffectsOpen || f.tags.length > 0
  if ($('effectFiltersWrap')) $('effectFiltersWrap').hidden = !showEffects
  const effBtn = $('catEffectsToggleBtn')
  if (effBtn) {
    effBtn.setAttribute('aria-pressed', String(showEffects))
    effBtn.textContent = f.tags.length ? `Эффекты (${f.tags.length})` : (showEffects ? 'Эффекты ▴' : 'Эффекты ▾')
  }
  ctx.renderEffects({ selected: [...f.tags], quick: QUICK_TAGS, all: TAGS, expanded: f.tagsExpanded })
  $('catEffectModeRow').hidden = f.tags.length < 2
  for (const b of document.querySelectorAll('[data-cat-tag-mode]') as NodeListOf<HTMLElement>) {
    b.setAttribute('aria-pressed', String(b.dataset.catTagMode === f.tagMode))
  }

  $('fTradition').value = f.tradition
  $('fPath').value = f.path
  $('fPathRank').value = f.pathRank
  $('fAncestry').value = f.ancestry
  $('fLevel').value = f.level
  $('fKind').value = f.kind
  $('fRank').value = f.rank
  $('fSource').value = f.source
  $('fSort').value = f.sort
  const advCount = [f.tradition, f.path, f.pathRank, f.ancestry, f.level, f.kind, f.rank, f.source].filter(Boolean).length
  $('catFilterBadge').textContent = advCount ? String(advCount) : ''

  const chips: [string, string][] = []
  if (f.tradition) chips.push(['tradition', 'Традиция: ' + f.tradition])
  if (f.path) chips.push(['path', 'Путь: ' + f.path])
  if (f.pathRank) chips.push(['pathRank', 'Ступень: ' + f.pathRank])
  if (f.ancestry) chips.push(['ancestry', 'Происхождение: ' + f.ancestry])
  if (f.level !== '') chips.push(['level', f.level === '0' ? 'Уровень 0' : 'До уровня ' + f.level])
  if (f.kind) chips.push(['kind', f.kind])
  if (f.rank) chips.push(['rank', f.rank === 'talent' ? 'Без ранга' : f.rank])
  if (f.source) chips.push(['source', f.source])
  const navTop = ctx.navHistory.at(-1)
  const returnChip = navTop
    ? `<button type="button" class="active-chip is-return-chip" data-nav-back="1">← Вернуться${navTop.label ? ': ' + esc(navTop.label) : ''}</button>`
    : ''
  $('catActiveChips').hidden = !chips.length && !returnChip
  $('catActiveChips').innerHTML = returnChip + chips.map(([k, lbl]) =>
    `<button type="button" class="active-chip" data-clear-cat="${k}">${esc(lbl)} <span>×</span></button>`
  ).join('')

  const anyFilter = !!(f.search || f.groups.length || f.actions.length || f.tags.length || advCount)
  $('catResetBtn').hidden = !anyFilter
  requestAnimationFrame(() => {
    fitQuickRow($('catGroups'))
    fitQuickRow($('catUsage'))
  })
}

export function renderCatalog(ctx: ReaderContext, resetLimit = false): void {
  const { $ } = ctx
  if (resetLimit) ctx.catLimit = 48
  renderCatalogControls(ctx)
  renderRecentStrip(ctx)
  renderCrossHints(ctx, $('catCrossHints'), ctx.state.catFilters.search, 'catalog')
  const rows = filterCatalog(ctx)
  $('catCount').textContent = `Найдено: ${rows.length} из ${ctx.data.records.length}`
  $('catSheetApply').textContent = `Показать (${rows.length})`
  const shown = rows.slice(0, ctx.catLimit)
  ctx.grids.record({
    items: shown.map(r => ctx.card('record', r)),
    loading: ctx.isFetchingQuery(fold(ctx.state.catFilters.search))
  })
  $('catMoreBtn').hidden = rows.length <= ctx.catLimit
  if (rows.length > ctx.catLimit) $('catMoreBtn').textContent = `Показать ещё (${rows.length - ctx.catLimit})`
}
