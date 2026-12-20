import { fold } from './db'
import { TAGS, esc } from './constants'
import { eqGroupOf } from './equipmentUtils'
import { preserveScroll } from './uiHelpers'
import { animateFavBadge, animateStarBurst } from './motion'
import type { FavoriteList } from './state'
import type { ReaderContext } from './readerContext'

export function defaultMarkerCount(ctx: ReaderContext, key: string, list: FavoriteList): number {
  if (list.maxOverrides?.[key]) return list.maxOverrides[key]
  const [kind, id] = key.split(':')
  if (kind === 'record') {
    const r = ctx.recById.get(id)
    if (r?.maxUses && r.maxUses > 0) return Math.min(20, r.maxUses)
    return 1
  }
  if (kind === 'custom') return list.custom?.[id]?.uses || 0
  if (kind === 'equip') {
    const e = ctx.eqById.get(id)
    if (e && (eqGroupOf(e.category) === 'Зелья' || ctx.eqInGroup(e, 'Лечение'))) return 1
  }
  return 0
}

export function updateNavFavBadge(ctx: ReaderContext): void {
  const count = ctx.activeList().items.length
  ctx.$('navFavBadge').textContent = count ? String(count) : ''
}

export function renderFavorites(ctx: ReaderContext): void {
  const { $, state } = ctx
  const list = ctx.activeList()
  updateNavFavBadge(ctx)
  $('favListSelect').innerHTML = state.lists.map(l =>
    `<option value="${esc(l.id)}" ${l.id === list.id ? 'selected' : ''}>${esc(l.name)} (${l.items.length})</option>`
  ).join('')
  $('favMarkersToggle').setAttribute('aria-pressed', String(list.markersOn))
  $('favMarkersToggle').textContent = list.markersOn ? 'Отметки: вкл' : 'Отметки'
  const hasAnyUsed = list.markersOn && Object.values(list.used || {}).some(v => v > 0)
  $('favMarkersReset').hidden = !hasAnyUsed
  if ($('favResetRow')) $('favResetRow').hidden = !hasAnyUsed
  if ($('favSearch').value !== state.favFilters.search) $('favSearch').value = state.favFilters.search
  $('favSearchClear').hidden = !state.favFilters.search
  $('favSort').value = state.favFilters.sort
  const isEmptyClean = list.items.length === 0 && !state.favFilters.search && !state.favFilters.type
  if ($('favSearchWrap')) $('favSearchWrap').hidden = isEmptyClean
  if ($('favTypeFilter')) $('favTypeFilter').hidden = isEmptyClean
  if ($('favToolbar')) $('favToolbar').hidden = isEmptyClean

  const countsByType: Record<string, number> = { record: 0, equip: 0, cond: 0, deity: 0, trap: 0, monster: 0, custom: 0 }
  for (const k of list.items) {
    const t = k.split(':')[0]
    if (Object.hasOwn(countsByType, t)) countsByType[t]++
  }
  const typeDefs: [string, string][] = [
    ['', `Все (${list.items.length})`],
    ['record', `Способности (${countsByType.record})`],
    ['equip', `Снаряжение (${countsByType.equip})`],
    ['cond', `Состояния (${countsByType.cond})`],
    ['deity', `Божества (${countsByType.deity})`],
    ['trap', `Ловушки (${countsByType.trap})`],
    ['monster', `Монстры (${countsByType.monster})`],
    ['custom', `Свои (${countsByType.custom})`]
  ]
  $('favTypeFilter').innerHTML = typeDefs
    .filter(([k]) => k === '' || countsByType[k] > 0 || state.favFilters.type === k)
    .map(([k, lbl]) => `<button type="button" data-fav-type="${k}" aria-pressed="${state.favFilters.type === k}">${esc(lbl)}</button>`)
    .join('')

  const q = fold(state.favFilters.search)
  const words = q ? q.split(' ').filter(Boolean) : []
  let keys = list.items.filter(k => {
    const [kind, id] = k.split(':')
    if (state.favFilters.type && kind !== state.favFilters.type) return false
    if (!words.length) return true
    if (kind === 'record') {
      return words.every(w => fold(list.notes[k] || '').includes(w) || !!ctx.matchingRecords(w)?.has(id))
    }
    const hay = kind === 'equip' ? (ctx.eqSearch.get(id) || '')
      : kind === 'cond' ? (ctx.condSearch.get(id) || '')
      : kind === 'deity' ? (ctx.deitySearch.get(id) || '')
      : kind === 'trap' ? (ctx.trapSearch.get(id) || '')
      : kind === 'monster' ? (ctx.monsterSearch.get(id) || '')
      : fold((list.custom?.[id]?.name || '') + ' ' + (list.custom?.[id]?.text || ''))
    const note = fold(list.notes?.[k] || '')
    return words.every(w => (hay + ' ' + note).includes(w))
  })

  const pinnedSet = new Set(list.pinned || [])
  const ord: Record<string, number> = { record: 0, equip: 1, cond: 2, deity: 3, trap: 4, monster: 5, custom: 6 }
  const cmpBase = state.favFilters.sort === 'name'
    ? (a: string, b: string) => ctx.itemTitle(a, list).localeCompare(ctx.itemTitle(b, list), 'ru')
    : state.favFilters.sort === 'kind'
      ? (a: string, b: string) => (ord[a.split(':')[0]] - ord[b.split(':')[0]]) || ctx.itemTitle(a, list).localeCompare(ctx.itemTitle(b, list), 'ru')
      : null

  const pinnedKeys = keys.filter(k => pinnedSet.has(k))
  const normalKeys = keys.filter(k => !pinnedSet.has(k))
  if (cmpBase) {
    pinnedKeys.sort(cmpBase)
    normalKeys.sort(cmpBase)
  }
  keys = [...pinnedKeys, ...normalKeys]
  const canReorder = state.favFilters.sort === 'order'

  $('favCount').textContent = `В списке «${list.name}»: ${keys.length} из ${list.items.length}`

  const removed = [...ctx.favRemovedInline.entries()].filter(([, v]) => v.listId === list.id)
  const sources: Record<string, Map<string, any>> = {
    record: ctx.recById,
    equip: ctx.eqById,
    cond: ctx.condById,
    deity: ctx.deityById,
    trap: ctx.trapById,
    monster: ctx.monsterById
  }
  ctx.visibleFavorites = keys
  const items = keys.map(k => {
    const [kind, id] = k.split(':')
    const pinned = pinnedSet.has(k)
    const part = pinned ? pinnedKeys : normalKeys
    const max = list.markersOn ? defaultMarkerCount(ctx, k, list) : 0
    const row = kind === 'custom' ? list.custom[id] : sources[kind]?.get(id)
    return ctx.card(kind, row, {
      pinned,
      index: part.indexOf(k),
      count: part.length,
      canMove: canReorder,
      note: list.notes[k],
      max,
      used: Math.min(max, list.used[k] || 0)
    }, k)
  })
  ctx.grids.favorites({ items, filtered: !!list.items.length, removed })
}

export function toggleStar(ctx: ReaderContext, key: string, sourceBtn: HTMLElement | null = null): void {
  const { $, state } = ctx
  const list = ctx.activeList()
  const idx = list.items.indexOf(key)
  const added = idx < 0
  if (idx >= 0) {
    const label = ctx.itemTitle(key, list)
    const wasPinned = (list.pinned || []).includes(key)
    list.items.splice(idx, 1)
    list.pinned = (list.pinned || []).filter(k => k !== key)
    if (state.tab === 'favorites') {
      ctx.favRemovedInline.set(key, { listId: list.id, index: idx, label, wasPinned })
    }
  } else {
    list.items.unshift(key)
    ctx.favRemovedInline.delete(key)
  }
  ctx.save()
  updateNavFavBadge(ctx)
  animateStarBurst(sourceBtn, added)
  animateFavBadge($('navFavBadge'))
  for (const b of document.querySelectorAll(`[data-star-key="${CSS.escape(key)}"]`)) {
    const on = list.items.includes(key)
    b.setAttribute('aria-pressed', String(on))
    const label = ctx.reader.ui === 'en'
      ? (on ? 'Remove from favorites' : 'Add to favorites')
      : (on ? 'Убрать из избранного' : 'В избранное')
    b.setAttribute('aria-label', label + ': ' + (ctx.itemTitle(key, list) || key))
    b.textContent = on ? '★' : '☆'
  }
  if ($('detailDialog').open && ctx.currentDetail && `${ctx.currentDetail.kind}:${ctx.currentDetail.id}` === key) {
    const on = list.items.includes(key)
    $('detailStarBtn').setAttribute('aria-pressed', String(on))
    $('detailStarBtn').textContent = on ? '★' : '☆'
  }
  preserveScroll(() => ctx.renderCurrentTab())
}

export function openCustomDialog(ctx: ReaderContext, id: string): void {
  const { $ } = ctx
  const c = id ? ctx.activeList().custom?.[id] : null
  $('customCardHeading').textContent = c ? 'Редактировать карточку' : 'Новая своя карточка'
  $('customCardId').value = c ? c.id : ''
  $('customCardName').value = c ? c.name : ''
  $('customCardCategory').value = c ? c.category : 'Способность'
  $('customCardUses').value = c && c.uses ? String(c.uses) : ''
  $('customCardText').value = c ? c.text : ''
  $('customCardDelete').hidden = !c
  $('customCardDialog').showModal()
}

export function openTagEditor(ctx: ReaderContext, rid: string): void {
  const { $ } = ctx
  const r = ctx.recById.get(rid)
  if (!r) return
  const current = new Set(ctx.tagsOf(r))
  $('tagDialogTitle').textContent = 'Теги: ' + r.name
  $('tagForm').dataset.recordId = rid
  $('tagEditGrid').innerHTML = TAGS.map(t =>
    `<label class="check-row"><input type="checkbox" value="${esc(t)}" ${current.has(t) ? 'checked' : ''}><span>${esc(t)}</span></label>`
  ).join('')
  $('tagDialog').showModal()
}

export function openAssignLists(ctx: ReaderContext, itemKey: string): void {
  const { $, state } = ctx
  $('favAssignTitle').textContent = 'Списки: ' + ctx.itemTitle(itemKey)
  $('favAssignList').innerHTML = state.lists.map(l =>
    `<label class="check-row" style="padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg)"><input type="checkbox" data-assign-list-id="${esc(l.id)}" ${l.items.includes(itemKey) ? 'checked' : ''}><span>${esc(l.name)} (${l.items.length})</span></label>`
  ).join('')
  $('favAssignList').onchange = (e: Event) => {
    const target = e.target as HTMLInputElement | null
    const lid = target?.dataset.assignListId
    if (!lid || !target) return
    const list = state.lists.find(x => x.id === lid)
    if (!list) return
    if (target.checked) {
      if (!list.items.includes(itemKey)) list.items.unshift(itemKey)
    } else {
      list.items = list.items.filter(k => k !== itemKey)
    }
    ctx.save()
    updateNavFavBadge(ctx)
    if ($('detailDialog').open && ctx.currentDetail) {
      void ctx.openDetail(ctx.currentDetail.kind, ctx.currentDetail.id, { pushHistory: false, scrollTop: $('detailDialog').scrollTop })
    }
    ctx.renderCurrentTab()
  }
  $('favAssignDialog').showModal()
}
