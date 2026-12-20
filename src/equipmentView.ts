import { fold } from './db'
import { ARMOR_PROPS, EQ_GROUPS, EQ_PRIMARY_GROUPS, EQ_PROP_NAMES, esc } from './constants'
import { eqGroupOf } from './equipmentUtils'
import { renderCrossHints } from './catalogView'
import type { ReaderContext } from './readerContext'

export function filterEquipment(ctx: ReaderContext): any[] {
  const f = ctx.state.eqFilters
  const q = fold(f.search)
  const words = q ? q.split(' ').filter(Boolean) : []
  const rows = ctx.data.equipment.filter((e: any) => {
    if (f.source && (e.source || ctx.reader.info.name) !== f.source) return false
    if (f.category && e.category !== f.category) return false
    if (f.groups.length && !f.groups.some(g => ctx.eqInGroup(e, g))) return false
    if (f.rarity && e.rarity !== f.rarity) return false
    if (f.kind === 'magic' && !e.special) return false
    if (f.kind === 'mundane' && e.special) return false
    if (f.min !== '' && (e.copper == null || e.copper < Number(f.min))) return false
    if (f.max !== '' && (e.copper == null || e.copper > Number(f.max))) return false
    if (f.properties.length) {
      const ep = ctx.eqPropsCache.get(e.id) || []
      if (f.propMode === 'all' ? !f.properties.every(p => ep.includes(p)) : !f.properties.some(p => ep.includes(p))) return false
    }
    if (words.length && !words.every(w => (ctx.eqSearch.get(e.id) || '').includes(w))) return false
    return true
  })
  rows.sort((a: any, b: any) => {
    if (q) {
      const an = fold(a.name), bn = fold(b.name)
      const ar = an === q ? 0 : an.startsWith(q) ? 1 : words.every(w => an.includes(w)) ? 2 : 3
      const br = bn === q ? 0 : bn.startsWith(q) ? 1 : words.every(w => bn.includes(w)) ? 2 : 3
      if (ar !== br) return ar - br
    }
    if (f.sort === 'priceAsc') return (a.copper ?? 1e12) - (b.copper ?? 1e12) || a.name.localeCompare(b.name, 'ru')
    if (f.sort === 'priceDesc') return (b.copper ?? -1) - (a.copper ?? -1) || a.name.localeCompare(b.name, 'ru')
    return a.name.localeCompare(b.name, 'ru')
  })
  return rows
}

export function renderEquipmentControls(ctx: ReaderContext): void {
  const { $ } = ctx
  const f = ctx.state.eqFilters
  if ($('eqSearch').value !== f.search) $('eqSearch').value = f.search
  $('eqSearchClear').hidden = !f.search
  const primary = ['Все', ...new Set([...f.groups.filter(g => !EQ_PRIMARY_GROUPS.includes(g)), 'Оружие', 'Доспехи', 'Зелья'])].slice(0, 4)
  $('eqQuick').innerHTML = primary.map(g => {
    const on = g === 'Все' ? (!f.groups.length && !f.category) : f.groups.includes(g)
    return `<button type="button" data-eq-group="${esc(g)}" aria-pressed="${on}">${esc(g)}</button>`
  }).join('') + `<button type="button" id="eqQuickMoreBtn" aria-expanded="${f.quickExpanded}">${f.quickExpanded ? 'Свернуть ▴' : 'Ещё ▾'}</button>`
  const rest = EQ_GROUPS.filter(g => !primary.includes(g))
  $('eqQuickMore').hidden = !f.quickExpanded
  $('eqQuickMore').innerHTML = rest.map(g =>
    `<button type="button" data-eq-group="${esc(g)}" aria-pressed="${f.groups.includes(g)}">${esc(g)}</button>`
  ).join('')

  const groups = f.category ? [eqGroupOf(f.category)] : f.groups
  const wantWep = groups.includes('Оружие')
  const wantArm = groups.includes('Доспехи') || groups.includes('Щиты')
  if (wantWep || wantArm || f.properties.length) {
    const pool = EQ_PROP_NAMES.filter(p => f.properties.includes(p) || (ARMOR_PROPS.has(p) ? wantArm : wantWep))
    const ordered = [...new Set([...f.properties, ...pool])]
    $('eqPropsStrip').hidden = !ordered.length
    $('eqPropsStrip').innerHTML = ordered.map(p =>
      `<button type="button" data-eq-prop="${esc(p)}" aria-pressed="${f.properties.includes(p)}">${esc(p)}</button>`
    ).join('')
  } else {
    $('eqPropsStrip').hidden = true
  }
  $('eqPropsModeRow').hidden = f.properties.length < 2
  for (const b of document.querySelectorAll('[data-eq-prop-mode]') as NodeListOf<HTMLElement>) {
    b.setAttribute('aria-pressed', String(b.dataset.eqPropMode === f.propMode))
  }

  $('eqCategory').value = f.category
  $('eqRarity').value = f.rarity
  $('eqMagic').value = f.kind
  $('eqSource').value = f.source
  $('eqPriceMin').value = f.min
  $('eqPriceMax').value = f.max
  $('eqSort').value = f.sort
  $('eqSheetProps').innerHTML = EQ_PROP_NAMES.map(p =>
    `<button type="button" data-eq-prop="${esc(p)}" aria-pressed="${f.properties.includes(p)}">${esc(p)}</button>`
  ).join('')

  const advCount = [f.category, f.rarity, f.kind !== 'all' ? f.kind : '', f.source, f.min !== '' || f.max !== '' ? 'p' : ''].filter(Boolean).length + f.properties.length
  $('eqFilterBadge').textContent = advCount ? String(advCount) : ''

  const chips: [string, string][] = []
  if (f.category) chips.push(['category', f.category])
  if (f.rarity) chips.push(['rarity', f.rarity])
  if (f.kind !== 'all') chips.push(['kind', f.kind === 'magic' ? 'Магические' : 'Обычные'])
  if (f.source) chips.push(['source', f.source])
  if (f.min !== '' || f.max !== '') chips.push(['price', `Цена: ${f.min || '0'}–${f.max || '∞'} мм`])
  $('eqActiveChips').hidden = !chips.length
  $('eqActiveChips').innerHTML = chips.map(([k, lbl]) =>
    `<button type="button" class="active-chip" data-clear-eq="${k}">${esc(lbl)} <span>×</span></button>`
  ).join('')
  $('eqResetBtn').hidden = !(f.search || f.groups.length || advCount)
}

export function renderEquipment(ctx: ReaderContext): void {
  const { $ } = ctx
  renderEquipmentControls(ctx)
  renderCrossHints(ctx, $('eqCrossHints'), ctx.state.eqFilters.search, 'equipment')
  const rows = filterEquipment(ctx)
  $('eqCount').textContent = `Найдено: ${rows.length} из ${ctx.data.equipment.length}`
  $('eqSheetApply').textContent = `Показать (${rows.length})`
  ctx.grids.equip({ items: rows.map(r => ctx.card('equip', r)) })
}
