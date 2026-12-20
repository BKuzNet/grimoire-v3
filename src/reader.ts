import { makeEffects } from './effectFilters'
import { makeGrid } from './cards'
import { fold, type Reader } from './db'
import { CAT_GROUPS, DEITY_GROUPS, STORAGE_KEY, TRAP_GROUPS, TRAP_LETHALITY, USAGE_BTNS, esc, groupOf } from './constants'
import { buildEquipmentIndexes, eqInGroup as eqInGroupBase, expandReq } from './equipmentUtils'
import { createRichTextEngine } from './richText'
import { cleanState as cleanStateBase, defaultState as defaultStateBase, type FavoriteList, type GrimoireState } from './state'
import { createMapViewer } from './mapViewer'
import { fitQuickRow, preserveScroll } from './uiHelpers'
import { buildProgressionIndexes, buildReferenceIndexes } from './indexes'
import { buildPlainCopyText as buildPlainCopyTextBase } from './plainCopy'
import type { CardPosition, ReaderContext } from './readerContext'
import { recordRecent, renderCatalog, renderCatalogControls, renderCrossHints, renderRecentStrip } from './catalogView'
import { renderEquipment, renderEquipmentControls } from './equipmentView'
import { renderCombat, renderConditions, renderDeities, renderGuide, renderMonsters, renderPantheonRelationsDialog, renderReference, renderTraps, updateBoonUI } from './referenceView'
import { deityRelationSummary } from './deityRelations'
import { defaultMarkerCount, openAssignLists, openCustomDialog, openTagEditor, renderFavorites, toggleStar, updateNavFavBadge } from './favoritesView'
import { openArtLightbox, openDetail, stepLightboxGallery } from './detailView'
import { openBrowse, openOmniSearch, renderBrowse, renderCompareDialog, renderOmniResults, updateCompareUI } from './modalsView'
import { initBackupAndBridge } from './backup'
import { bindEvents } from './events'
import { bindGestures } from './gestures'
import { animateTabEnter, bindLightboxGestures } from './motion'

export function boot(reader: Reader): void {
  const { data: DATA, media: ASSETS, native } = reader
  const $: (id: string) => any = id => document.getElementById(id)
  const assetUrl = (key: string) => ASSETS[key] || ''
  const nativeHost = () => typeof window.AndroidApp !== 'undefined'

  const recById = new Map<string, any>(DATA.records.map((r: any) => [r.id, r]))
  const eqById = new Map<string, any>(DATA.equipment.map((e: any) => [e.id, e]))
  const condById = new Map<string, any>(DATA.conditions.map((c: any) => [c.id, c]))
  const deityById = new Map<string, any>(DATA.deities.map((d: any) => [d.id, d]))
  const trapById = new Map<string, any>((DATA.traps || []).map((t: any) => [t.id, t]))
  const monsterById = new Map<string, any>((DATA.monsters || []).map((m: any) => [m.id, m]))
  const magicById = new Map<string, any>(DATA.magicRules.map((m: any) => [m.id, m]))

  const effectCache = new Map<string, string[]>()
  const recChildren = new Map<string, any[]>()
  for (const r of DATA.records) {
    effectCache.set(r.id, r.tags || [])
    if (r.parentId) {
      if (!recChildren.has(r.parentId)) recChildren.set(r.parentId, [])
      recChildren.get(r.parentId)!.push(r)
    }
  }

  const eqInGroup = (entry: any, group: string) => eqInGroupBase(entry, group, DATA.equipment, DATA.equipmentFull)
  const { propsCache: eqPropsCache, searchIndex: eqSearch } = buildEquipmentIndexes(DATA.equipment, DATA.equipmentFull)
  const { survivalCards, borderlandsGuide, condSearch, deitySearch, trapSearch, monsterSearch, ruleEntries, guideSearch } = buildReferenceIndexes(DATA)
  const { pathIndex, traditionIndex, pathList, traditionList } = buildProgressionIndexes(DATA.records)
  const { diceText, showRollBar, richText, richEquipmentText, richDeityRelations, readableDescription } =
    createRichTextEngine(DATA, condById, deityById, recChildren)

  const defaultState = () => defaultStateBase(reader.ui)
  const cleanState = (raw: unknown) => cleanStateBase(raw, reader.ui)

  let stored = reader.initial
  if (!stored && reader.info.packId === 'shadow.weird-wizard') {
    try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') } catch {}
  }
  const initialState: GrimoireState = stored ? cleanState(stored) : defaultState()

  const searchCache = new Map<string, Set<string>>()
  const fetching = new Set<string>()
  let wakeLockSentinel: any = null

  function showError(error: unknown): void {
    console.error(error)
    $('storageError').hidden = false
    $('storageError').textContent = reader.ui === 'en'
      ? 'Could not read or save data. Export a backup and reload.'
      : 'Ошибка чтения или сохранения. Сделайте резервную копию и перезагрузите приложение.'
  }

  const { resetMapView, initMapViewer } = createMapViewer($, () => assetUrl('borderlands_map'))
  const renderEffects = makeEffects($('effectFilters'))
  const grids = {
    record: makeGrid($('catGrid'), 'catalog'),
    equip: makeGrid($('eqGrid'), 'equipment'),
    cond: makeGrid($('condGrid'), 'conditions'),
    deity: makeGrid($('deityGrid'), 'deities'),
    trap: makeGrid($('trapGrid'), 'traps'),
    monster: makeGrid($('monsterGrid'), 'monsters'),
    favorites: makeGrid($('favGrid'), 'favorites')
  }

  const ctx: ReaderContext = {
    reader,
    data: DATA,
    assets: ASSETS,
    native,
    $,
    assetUrl,
    nativeHost,
    recById,
    eqById,
    condById,
    deityById,
    trapById,
    monsterById,
    magicById,
    effectCache,
    recChildren,
    eqPropsCache,
    eqSearch,
    survivalCards,
    borderlandsGuide,
    condSearch,
    deitySearch,
    trapSearch,
    monsterSearch,
    ruleEntries,
    guideSearch,
    pathIndex,
    traditionIndex,
    pathList,
    traditionList,
    eqInGroup,
    diceText,
    showRollBar,
    richText,
    richEquipmentText,
    richDeityRelations,
    readableDescription,
    buildPlainCopyText: (kind, id) => buildPlainCopyTextBase(kind, id, {
      recById, eqById, condById, deityById, trapById, monsterById, magicById,
      equipmentFull: DATA.equipmentFull, equipmentRules: DATA.equipmentRules,
      packName: reader.info.name, activeList: () => ctx.activeList()
    }),
    state: initialState,
    defaultState,
    cleanState,
    save: () => { reader.save(ctx.state).catch(showError) },
    showError,
    matchingRecords: (q: string) => {
      if (!q) return null
      if (!searchCache.has(q) && !fetching.has(q)) {
        fetching.add(q)
        reader.search(q).then(ids => {
          fetching.delete(q)
          searchCache.set(q, new Set(ids))
          if (searchCache.size > 80) {
            const firstKey = searchCache.keys().next().value
            if (firstKey !== undefined) searchCache.delete(firstKey)
          }
          if ($('omniDialog').open && fold($('omniInput').value) === q) ctx.renderOmniResults()
          if ([ctx.state.catFilters.search, ctx.state.eqFilters.search, ctx.state.favFilters.search].some(text => fold(text).split(' ').includes(q) || fold(text) === q)) {
            preserveScroll(() => ctx.renderCurrentTab())
          }
        }).catch(showError)
      }
      return searchCache.get(q) || new Set<string>()
    },
    isFetchingQuery: (q: string) => fetching.has(q),
    activeList: () => ctx.state.lists.find(l => l.id === ctx.state.activeListId) || ctx.state.lists[0],
    tagsOf: (r: any) => ctx.state.tagOverrides[r.id] || effectCache.get(r.id) || [],
    isStarredInActive: (key: string) => ctx.activeList().items.includes(key),
    listsContaining: (key: string) => ctx.state.lists.filter(l => l.items.includes(key)),
    itemTitle: (key: string, list: FavoriteList = ctx.activeList()) => {
      const [kind, id] = key.split(':')
      if (kind === 'record') return recById.get(id)?.name || ''
      if (kind === 'equip') return eqById.get(id)?.name || ''
      if (kind === 'cond') return condById.get(id)?.name || ''
      if (kind === 'deity') return deityById.get(id)?.name || ''
      if (kind === 'trap') return trapById.get(id)?.name || ''
      if (kind === 'monster') return monsterById.get(id)?.name || ''
      if (kind === 'custom') return list?.custom?.[id]?.name || ''
      return ''
    },
    card: (kind: string, r: any, position?: CardPosition, itemKey = kind + ':' + r?.id) => {
      let row = r
      let finalKind = kind
      if (!r) { finalKind = 'missing'; row = { id: itemKey, name: itemKey } }
      else if (kind === 'record') row = { ...r, group: r.tradition || r.path || r.ancestry || groupOf(r), tags: ctx.tagsOf(r) }
      else if (kind === 'equip') row = { ...r, description: expandReq(r.text), properties: eqPropsCache.get(r.id) || [] }
      else if (kind === 'cond' || kind === 'deity' || kind === 'monster') {
        row = {
          ...r,
          url: assetUrl(r.img),
          cultCount: r.tradition ? DATA.records.filter((x: any) => x.tradition === r.tradition).length : 0,
          relSummary: kind === 'deity' ? deityRelationSummary(r.id) : undefined
        }
      } else if (kind === 'trap') {
        row = { ...r, url: r.img ? assetUrl(r.img) : '' }
      }
      return { kind: finalKind, row, itemKey, starred: ctx.isStarredInActive(itemKey), position }
    },
    renderEffects,
    grids,
    resetMapView,
    initMapViewer,
    catLimit: 48,
    monsterLimit: 48,
    tabScrolls: { catalog: 0, equipment: 0, reference: 0, favorites: 0 },
    favRemovedInline: new Map(),
    dialogStack: [],
    navHistory: [],
    currentDetail: null,
    pendingImport: null,
    boonCount: 0,
    baneCount: 0,
    browseState: { mode: 'paths', tier: '', search: '', selected: '' },
    compareA: null,
    compareB: null,
    visibleFavorites: [],
    visibleMonsterIds: [],
    lightboxGallery: [],
    lightboxIndex: -1,
    deityGraphFilter: '',
    mapViewMode: 'map',
    catEffectsOpen: false,
    combatRendered: false,
    requestSerial: 0,

    syncWakeLock: async () => {
      if (native) { native.keep(ctx.state.keepAwake); return }
      if (nativeHost() && typeof window.AndroidApp?.setKeepScreenOn === 'function') {
        try { window.AndroidApp.setKeepScreenOn(!!ctx.state.keepAwake) } catch {}
      }
      if ('wakeLock' in navigator) {
        try {
          if (ctx.state.keepAwake && !wakeLockSentinel) {
            wakeLockSentinel = await (navigator as any).wakeLock.request('screen')
            wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null })
          } else if (!ctx.state.keepAwake && wakeLockSentinel) {
            await wakeLockSentinel.release()
            wakeLockSentinel = null
          }
        } catch {}
      }
    },
    applyAppearance: () => {
      document.documentElement.dataset.theme = ctx.state.theme
      document.body.classList.toggle('large-text', !!ctx.state.largeText)
      document.body.classList.toggle('reduce-motion', !!ctx.state.reduceMotion)
      $('themeBtn').textContent = ctx.state.theme === 'dark' ? '☀' : '☾'
      const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      if (metaTheme) metaTheme.content = ctx.state.theme === 'dark' ? '#101722' : '#f3efe5'
      if (nativeHost() && typeof window.AndroidApp?.setTheme === 'function') {
        try { window.AndroidApp.setTheme(ctx.state.theme) } catch {}
      }
      $('optLargeText').checked = !!ctx.state.largeText
      $('optKeepAwake').checked = !!ctx.state.keepAwake
      if ($('optReduceMotion')) $('optReduceMotion').checked = !!ctx.state.reduceMotion
      void ctx.syncWakeLock()
    },
    switchTab: nextTab => {
      document.body.classList.remove('mast-hidden')
      const changed = ctx.state.tab !== nextTab
      if (changed) {
        ctx.tabScrolls[ctx.state.tab] = window.scrollY
        ctx.favRemovedInline.clear()
        ctx.state.tab = nextTab
        ctx.save()
      }
      ctx.renderCurrentTab()
      if (changed) animateTabEnter($('view-' + nextTab))
      window.scrollTo(0, ctx.tabScrolls[ctx.state.tab] || 0)
    },
    pushNavHistory: entry => {
      ctx.navHistory.push(entry)
      if (ctx.navHistory.length > 12) ctx.navHistory.shift()
    },
    popNavHistory: () => {
      const prev = ctx.navHistory.pop()
      if (!prev) return false
      ctx.state.catFilters = {
        ...prev.catFilters,
        groups: [...prev.catFilters.groups],
        actions: [...prev.catFilters.actions],
        tags: [...prev.catFilters.tags]
      }
      ctx.state.refTab = prev.refTab
      ctx.mapViewMode = prev.mapViewMode
      ctx.save()
      ctx.switchTab(prev.tab)
      ctx.dialogStack = prev.dialogStack ? [...prev.dialogStack] : []
      if (prev.reopenDetail) {
        void ctx.openDetail(prev.reopenDetail.kind, prev.reopenDetail.id, {
          pushHistory: false,
          scrollTop: prev.reopenDetail.scrollTop,
          slideDir: 'back'
        })
      }
      return true
    },
    renderCurrentTab: () => {
      for (const b of document.querySelectorAll('[data-nav]') as NodeListOf<HTMLElement>) {
        b.setAttribute('aria-pressed', String(b.dataset.nav === ctx.state.tab))
      }
      for (const t of ['catalog', 'equipment', 'reference', 'favorites'] as const) {
        $('view-' + t).hidden = ctx.state.tab !== t
      }
      ctx.updateNavFavBadge()
      if (ctx.state.tab === 'catalog') ctx.renderCatalog()
      else if (ctx.state.tab === 'equipment') ctx.renderEquipment()
      else if (ctx.state.tab === 'reference') ctx.renderReference()
      else if (ctx.state.tab === 'favorites') ctx.renderFavorites()
    },
    renderCatalogControls: () => renderCatalogControls(ctx),
    renderCatalog: (resetLimit = false) => renderCatalog(ctx, resetLimit),
    renderRecentStrip: () => renderRecentStrip(ctx),
    renderCrossHints: (targetEl, query, excludeSection) => renderCrossHints(ctx, targetEl, query, excludeSection),
    recordRecent: (kind, id) => recordRecent(ctx, kind, id),
    renderEquipmentControls: () => renderEquipmentControls(ctx),
    renderEquipment: () => renderEquipment(ctx),
    renderConditions: () => renderConditions(ctx),
    renderDeities: () => renderDeities(ctx),
    renderPantheonRelationsDialog: () => renderPantheonRelationsDialog(ctx),
    renderTraps: () => renderTraps(ctx),
    renderMonsters: (resetLimit = false) => renderMonsters(ctx, resetLimit),
    updateBoonUI: () => updateBoonUI(ctx),
    renderCombat: () => renderCombat(ctx),
    renderGuide: () => renderGuide(ctx),
    renderReference: () => renderReference(ctx),
    defaultMarkerCount: (key, list) => defaultMarkerCount(ctx, key, list),
    updateNavFavBadge: () => updateNavFavBadge(ctx),
    renderFavorites: () => renderFavorites(ctx),
    toggleStar: (key, sourceBtn) => toggleStar(ctx, key, sourceBtn),
    openCustomDialog: id => openCustomDialog(ctx, id),
    openTagEditor: rid => openTagEditor(ctx, rid),
    openAssignLists: itemKey => openAssignLists(ctx, itemKey),
    openDetail: (kind, id, opts) => openDetail(ctx, kind, id, opts),
    openArtLightbox: (title, src, note, starKey, sourceEl, description, galleryIds, galleryIndex) =>
      openArtLightbox(ctx, title, src, note, starKey, sourceEl, description, galleryIds, galleryIndex),
    stepLightboxGallery: delta => stepLightboxGallery(ctx, delta),
    openOmniSearch: initial => openOmniSearch(ctx, initial),
    renderOmniResults: () => renderOmniResults(ctx),
    openBrowse: (mode, selected) => openBrowse(ctx, mode, selected),
    renderBrowse: () => renderBrowse(ctx),
    updateCompareUI: () => updateCompareUI(ctx),
    renderCompareDialog: () => renderCompareDialog(ctx),
    downloadJSON: () => {},
    handleIncomingBackup: () => {},
    applyImport: () => {}
  }

  if (stored && !reader.initial) ctx.save()

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx.state.keepAwake) void ctx.syncWakeLock()
  })

  const rowResizeObserver = new ResizeObserver(() => {
    fitQuickRow($('catGroups'))
    fitQuickRow($('catUsage'))
    fitQuickRow($('deityGroups'))
    fitQuickRow($('trapGroups'))
  })

  function initStaticControls(): void {
    $('mastSub').textContent = reader.info.packId === 'grimoire.demo'
      ? reader.info.name.split(' · ')[reader.ui === 'en' ? 1 : 0]
      : reader.info.name
    const available: Record<string, unknown> = {
      conditions: DATA.conditions.length,
      deities: DATA.deities.length,
      traps: (DATA.traps || []).length,
      monsters: (DATA.monsters || []).length,
      combat: true,
      map: ASSETS.borderlands_map || borderlandsGuide.length
    }
    for (const btn of document.querySelectorAll('[data-ref-tab]') as NodeListOf<HTMLElement>) {
      btn.hidden = !available[btn.dataset.refTab || '']
    }
    if (!available[ctx.state.refTab]) ctx.state.refTab = 'combat'
    const subtabs = document.querySelector<HTMLElement>('.subtabs')
    const visibleRefTabs = Object.values(available).filter(Boolean).length
    if (subtabs) {
      subtabs.dataset.count = String(visibleRefTabs)
      subtabs.style.gridTemplateColumns = ''
    }
    if (!pathList.length) $('browsePathsBtn').hidden = true
    if (!traditionList.length) $('browseTraditionsBtn').hidden = true

    const uniq = (arr: unknown[]) => [...new Set<string>(arr.filter((x): x is string => typeof x === 'string' && !!x))].sort((a, b) => a.localeCompare(b, 'ru'))
    const fillSelect = (id: string, vals: string[]) => {
      const sel = $(id)
      for (const v of vals) sel.insertAdjacentHTML('beforeend', `<option value="${esc(v)}">${esc(v)}</option>`)
    }
    fillSelect('fTradition', uniq(DATA.records.map((r: any) => r.tradition)))
    fillSelect('fPath', uniq(DATA.records.map((r: any) => r.path)))
    fillSelect('fAncestry', uniq(DATA.records.map((r: any) => r.ancestry)))
    fillSelect('fSource', uniq(DATA.records.map((r: any) => r.source)))

    fillSelect('eqCategory', uniq(DATA.equipment.map((e: any) => e.category)))
    fillSelect('eqRarity', uniq(DATA.equipment.map((e: any) => e.rarity)))
    fillSelect('eqSource', uniq(DATA.equipment.map((e: any) => e.source || reader.info.name)))

    $('catGroups').innerHTML = CAT_GROUPS.map(([val, full, short]) =>
      `<button type="button" data-cat-group="${esc(val)}" aria-pressed="false" title="${esc(full)}"><span class="lbl-full">${esc(full)}</span><span class="lbl-short">${esc(short)}</span></button>`
    ).join('')
    $('catUsage').innerHTML = USAGE_BTNS.map(([val, full, short]) =>
      `<button type="button" data-cat-action="${esc(val)}" aria-pressed="false" title="${esc(full)}"><span class="lbl-full">${esc(full)}</span><span class="lbl-short">${esc(short)}</span></button>`
    ).join('')
    $('deityGroups').innerHTML = DEITY_GROUPS.map(([val, full, short]) =>
      `<button type="button" data-deity-group="${esc(val)}" aria-pressed="false" title="${esc(full)}"><span class="lbl-full">${esc(full)}</span><span class="lbl-short">${esc(short)}</span></button>`
    ).join('')
    $('trapGroups').innerHTML = TRAP_GROUPS.map(([val, full, short]) =>
      `<button type="button" data-trap-group="${esc(val)}" aria-pressed="false" title="${esc(full)}"><span class="lbl-full">${esc(full)}</span><span class="lbl-short">${esc(short)}</span></button>`
    ).join('')
    $('trapLethality').innerHTML = TRAP_LETHALITY.map(([val, full]) =>
      `<button type="button" data-trap-lethality="${esc(val)}" aria-pressed="false">${esc(full)}</button>`
    ).join('')

    rowResizeObserver.observe($('catGroups'))
    rowResizeObserver.observe($('catUsage'))
    rowResizeObserver.observe($('deityGroups'))
    rowResizeObserver.observe($('trapGroups'))

    const extraCoverage: string[] = []
    if ((DATA.traps || []).length) extraCoverage.push(`${DATA.traps.length} ловушек`)
    if ((DATA.monsters || []).length) extraCoverage.push(`${DATA.monsters.length} монстров`)
    $('aboutCoverage').textContent = `${DATA.records.length} способностей · ${DATA.equipment.length} предметов · ${DATA.conditions.length} состояний · ${DATA.deities.length} божеств` + (extraCoverage.length ? ' · ' + extraCoverage.join(' · ') : '')
  }

  const backupApi = initBackupAndBridge(ctx)
  ctx.downloadJSON = backupApi.downloadJSON
  ctx.handleIncomingBackup = backupApi.handleIncomingBackup
  ctx.applyImport = backupApi.applyImport

  initStaticControls()
  bindLightboxGestures($('artLightbox'), $('artLightboxImg'), $('artLightboxRotate'))
  bindEvents(ctx)
  bindGestures(ctx)
  ctx.applyAppearance()
  ctx.renderCurrentTab()
}
