import { moveVisible } from './order'
import { makeList } from './state'
import { preserveScroll } from './uiHelpers'
import {
  animateDiceResult,
  animateMarkerResetWave,
  animateTabEnter,
  animateWildRoulette,
  captureFlipPositions,
  playFlipAnimation,
  triggerClass
} from './motion'
import type { ReaderContext } from './readerContext'

function bindHeaderEvents(ctx: ReaderContext): void {
  const { $ } = ctx
  $('brandHome').onclick = () => {
    ctx.navHistory = []
    ctx.switchTab('catalog')
  }
  $('omniBtn').onclick = () => ctx.openOmniSearch()
  $('themeBtn').onclick = () => {
    ctx.state.theme = ctx.state.theme === 'dark' ? 'light' : 'dark'
    ctx.save()
    ctx.applyAppearance()
  }
  $('infoBtn').onclick = () => {
    $('infoStatus').textContent = ''
    $('infoDialog').showModal()
  }
  $('optThemeToggle').onclick = () => {
    ctx.state.theme = ctx.state.theme === 'dark' ? 'light' : 'dark'
    ctx.save()
    ctx.applyAppearance()
  }
  $('optLargeText').onchange = (e: Event) => {
    ctx.state.largeText = (e.target as HTMLInputElement).checked
    ctx.save()
    ctx.applyAppearance()
  }
  $('optKeepAwake').onchange = (e: Event) => {
    ctx.state.keepAwake = (e.target as HTMLInputElement).checked
    ctx.save()
    void ctx.syncWakeLock()
  }
  if ($('optReduceMotion')) {
    $('optReduceMotion').onchange = (e: Event) => {
      ctx.state.reduceMotion = (e.target as HTMLInputElement).checked
      ctx.save()
      ctx.applyAppearance()
    }
  }
  $('browsePathsBtn').onclick = () => ctx.openBrowse('paths')
  $('browseTraditionsBtn').onclick = () => ctx.openBrowse('traditions')
  if ($('catEffectsToggleBtn')) {
    $('catEffectsToggleBtn').onclick = () => {
      ctx.catEffectsOpen = !ctx.catEffectsOpen
      ctx.renderCatalogControls()
    }
  }
  if ($('deityRelationsBtn')) {
    $('deityRelationsBtn').onclick = () => {
      ctx.renderPantheonRelationsDialog()
      const dlg = $('deityRelationsDialog') as HTMLDialogElement | null
      if (dlg && !dlg.open) {
        dlg.showModal()
        dlg.scrollTop = 0
      }
    }
  }
  $('browseBackBtn').onclick = () => {
    ctx.browseState.selected = ''
    ctx.renderBrowse()
    $('browseDialog').scrollTop = 0
  }
  $('omniInput').oninput = () => ctx.renderOmniResults()
  $('omniClear').onclick = () => {
    $('omniInput').value = ''
    ctx.renderOmniResults()
    $('omniInput').focus()
  }
  $('browseBody').addEventListener('input', (e: Event) => {
    const target = e.target as HTMLInputElement | null
    if (target?.id === 'browseSearch') {
      ctx.browseState.search = target.value
      const pos = target.selectionStart
      ctx.renderBrowse()
      const inp = $('browseSearch') as HTMLInputElement | null
      if (inp) {
        inp.focus()
        inp.setSelectionRange(pos, pos)
      }
    }
  })
  $('detailCompareBtn').onclick = () => {
    if (!ctx.currentDetail || !['record', 'equip', 'cond', 'deity', 'custom'].includes(ctx.currentDetail.kind)) return
    if (!ctx.compareA) {
      ctx.compareA = { ...ctx.currentDetail }
      ctx.updateCompareUI()
    } else if (ctx.compareA.kind === ctx.currentDetail.kind && ctx.compareA.id === ctx.currentDetail.id) {
      ctx.compareA = null
      ctx.updateCompareUI()
    } else {
      ctx.compareB = { ...ctx.currentDetail }
      $('detailDialog').close()
      ctx.renderCompareDialog()
      $('compareDialog').showModal()
      ctx.updateCompareUI()
    }
  }
  $('compareSwapBtn').onclick = () => {
    ;[ctx.compareA, ctx.compareB] = [ctx.compareB, ctx.compareA]
    ctx.renderCompareDialog()
  }
  $('compareResetBtn').onclick = () => {
    ctx.compareA = null
    ctx.compareB = null
    $('compareDialog').close()
    ctx.updateCompareUI()
  }
  $('compareDockClear').onclick = () => {
    ctx.compareA = null
    ctx.compareB = null
    ctx.updateCompareUI()
  }
  $('compareDialog').addEventListener('close', () => {
    ctx.compareA = null
    ctx.compareB = null
    $('compareRollBar').hidden = true
    ctx.updateCompareUI()
  })
  $('detailDialog').addEventListener('close', () => {
    $('detailRollBar').hidden = true
  })
}

function bindDocumentClicks(ctx: ReaderContext): void {
  const { $, data, native } = ctx
  document.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null
    if (!target) return

    const navBtn = target.closest<HTMLElement>('[data-nav]')
    if (navBtn) {
      ctx.navHistory = []
      ctx.switchTab(navBtn.dataset.nav as any)
      return
    }

    const navBack = target.closest<HTMLElement>('[data-nav-back]')
    if (navBack) {
      ctx.popNavHistory()
      return
    }

    const closeBtn = target.closest<HTMLElement>('[data-close]')
    if (closeBtn) {
      $(closeBtn.dataset.close || '')?.close()
      return
    }

    if (target.closest('[data-roll-expr],[data-star-key],#boonRollBtn,#rollWildBtn')) native?.vibrate()
    const rollBtn = target.closest<HTMLElement>('[data-roll-expr]')
    if (rollBtn) {
      const expr = rollBtn.dataset.rollExpr || ''
      const bar = rollBtn.closest('#detailDialog') ? $('detailRollBar')
        : rollBtn.closest('#compareDialog') ? $('compareRollBar')
        : $('combatRollBar')
      ctx.showRollBar(bar, expr)
      return
    }
    const hideRoll = target.closest<HTMLElement>('[data-hide-roll-bar]')
    if (hideRoll) {
      const el = $(hideRoll.dataset.hideRollBar || '')
      if (el) el.hidden = true
      return
    }

    // Omni-search actions
    const omniOpen = target.closest<HTMLElement>('[data-omni-open-kind]')
    if (omniOpen) {
      $('omniDialog').close()
      void ctx.openDetail(omniOpen.dataset.omniOpenKind || '', omniOpen.dataset.omniOpenId || '')
      return
    }
    const omniJump = target.closest<HTMLElement>('[data-omni-jump]')
    if (omniJump) {
      $('omniDialog').close()
      const go = omniJump.dataset.omniJump
      const q = omniJump.dataset.omniQ || ''
      if (go === 'catalog') {
        ctx.state.catFilters.search = q
        ctx.switchTab('catalog')
      } else if (go === 'equipment') {
        ctx.state.eqFilters.search = q
        ctx.switchTab('equipment')
      } else if (go === 'monsters') {
        ctx.state.refFilters.monsterSearch = q
        ctx.state.refTab = 'monsters'
        ctx.switchTab('reference')
      }
      return
    }
    const omniRule = target.closest<HTMLElement>('[data-omni-rule-card]')
    if (omniRule) {
      $('omniDialog').close()
      ctx.state.refTab = 'combat'
      ctx.switchTab('reference')
      setTimeout(() => $(omniRule.dataset.omniRuleCard || '')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40)
      return
    }
    const omniGuide = target.closest<HTMLElement>('[data-omni-guide-card]')
    if (omniGuide) {
      $('omniDialog').close()
      ctx.state.refFilters.guideSearch = ''
      ctx.mapViewMode = 'guide'
      ctx.state.refTab = 'map'
      ctx.switchTab('reference')
      setTimeout(() => $(omniGuide.dataset.omniGuideCard || '')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40)
      return
    }
    const omniAct = target.closest<HTMLElement>('[data-omni-action]')
    if (omniAct) {
      $('omniDialog').close()
      const act = omniAct.dataset.omniAction
      if (act === 'paths') ctx.openBrowse('paths')
      else if (act === 'traditions') ctx.openBrowse('traditions')
      else if (act === 'conditions') { ctx.state.refTab = 'conditions'; ctx.switchTab('reference') }
      else if (act === 'deities') { ctx.state.refTab = 'deities'; ctx.switchTab('reference') }
      else if (act === 'monsters') { ctx.state.refTab = 'monsters'; ctx.switchTab('reference') }
      else if (act === 'rules') { ctx.state.refTab = 'combat'; ctx.switchTab('reference') }
      else if (act === 'map') { ctx.state.refTab = 'map'; ctx.switchTab('reference') }
      return
    }

    // Paths & Traditions browser clicks
    const bTier = target.closest<HTMLElement>('[data-browse-tier]')
    if (bTier) {
      ctx.browseState.tier = bTier.dataset.browseTier || ''
      ctx.renderBrowse()
      return
    }
    const bSel = target.closest<HTMLElement>('[data-browse-select]')
    if (bSel) {
      ctx.browseState.selected = bSel.dataset.browseSelect || ''
      ctx.renderBrowse()
      $('browseDialog').scrollTop = 0
      return
    }

    // Boon / Bane mini calculator
    const boonD = target.closest<HTMLElement>('[data-boon-delta]')
    if (boonD) {
      ctx.boonCount = Math.max(0, Math.min(20, ctx.boonCount + Number(boonD.dataset.boonDelta)))
      ctx.updateBoonUI()
      return
    }
    const baneD = target.closest<HTMLElement>('[data-bane-delta]')
    if (baneD) {
      ctx.baneCount = Math.max(0, Math.min(20, ctx.baneCount + Number(baneD.dataset.baneDelta)))
      ctx.updateBoonUI()
      return
    }
    if (target.closest('#boonResetBtn')) {
      ctx.boonCount = 0
      ctx.baneCount = 0
      ctx.updateBoonUI()
      if ($('boonRollOut')) $('boonRollOut').hidden = true
      return
    }
    if (target.closest('#boonRollBtn')) {
      const d20 = Math.floor(Math.random() * 20) + 1
      const net = ctx.boonCount - ctx.baneCount
      const n = Math.abs(net)
      const out = $('boonRollOut')
      out.hidden = false
      if (!n) {
        out.innerHTML = `<strong>Итог: <span class="roll-num">${d20}</span></strong> (к20: ${d20}${d20 === 20 ? ' · 20!' : d20 === 1 ? ' · 1!' : ''})`
        animateDiceResult(out.querySelector('.roll-num'), out, d20, { sides: 20, count: 1, isCrit: d20 === 20, isFumble: d20 === 1 })
      } else {
        const d6s = Array.from({ length: n }, () => Math.floor(Math.random() * 6) + 1)
        const best = Math.max(...d6s)
        const total = net > 0 ? d20 + best : d20 - best
        out.innerHTML = `<strong>Итог: <span class="roll-num">${total}</span></strong> (к20: ${d20} ${net > 0 ? '+' : '−'} ${best} из [${d6s.join(', ')}])`
        animateDiceResult(out.querySelector('.roll-num'), out, total, { sides: 20, count: 1, isCrit: d20 === 20, isFumble: d20 === 1 })
      }
      return
    }

    // Pin & Reorder in Favorites (with smooth FLIP animation)
    const pinBtn = target.closest<HTMLElement>('[data-pin-key]')
    if (pinBtn) {
      preserveScroll(() => {
        const favGrid = $('favGrid')
        const before = captureFlipPositions(favGrid)
        const list = ctx.activeList()
        const k = pinBtn.dataset.pinKey || ''
        list.pinned = list.pinned || []
        if (list.pinned.includes(k)) list.pinned = list.pinned.filter(x => x !== k)
        else list.pinned.unshift(k)
        ctx.save()
        ctx.renderFavorites()
        playFlipAnimation(favGrid, before)
      })
      return
    }
    const moveBtn = target.closest<HTMLElement>('[data-move-fav]')
    if (moveBtn) {
      preserveScroll(() => {
        const favGrid = $('favGrid')
        const before = captureFlipPositions(favGrid)
        const list = ctx.activeList()
        const k = moveBtn.dataset.moveFav || ''
        const dir = Number(moveBtn.dataset.dir)
        if (moveVisible(list.items, ctx.visibleFavorites, list.pinned || [], k, dir)) {
          ctx.save()
          ctx.renderFavorites()
          playFlipAnimation(favGrid, before)
        }
      })
      return
    }

    const starBtn = target.closest<HTMLElement>('[data-star-key]')
    if (starBtn) {
      ctx.toggleStar(starBtn.dataset.starKey || '', starBtn)
      return
    }

    const openBtn = target.closest<HTMLElement>('[data-open-kind]')
    if (openBtn) {
      const sourceEl = openBtn.closest<HTMLElement>('article') || openBtn
      void ctx.openDetail(openBtn.dataset.openKind || '', openBtn.dataset.openId || '', { sourceEl })
      return
    }

    const cardArt = target.closest<HTMLElement>('article[data-key]')
    if (cardArt && !target.closest('button, a, input, textarea, select, .marker-row, .fav-order-bar')) {
      const key = cardArt.dataset.key || ''
      const kind = cardArt.dataset.kind || ''
      const sep = key.indexOf(':')
      if (sep > 0 && kind && kind !== 'missing') {
        void ctx.openDetail(key.slice(0, sep), key.slice(sep + 1), { sourceEl: cardArt })
        return
      }
    }

    const lbBtn = target.closest<HTMLElement>('[data-lightbox-img]')
    if (lbBtn) {
      const deityId = lbBtn.dataset.lightboxDeity || ''
      if (deityId && ctx.deityById.has(deityId)) {
        const deityIds = (ctx.data.deities || []).map((x: any) => x.id)
        const d = ctx.deityById.get(deityId)
        ctx.openArtLightbox(
          d.name,
          ctx.assetUrl(d.img),
          d.artNote || '',
          `deity:${deityId}`,
          lbBtn,
          d.summary || '',
          deityIds,
          deityIds.indexOf(deityId),
          'deity'
        )
        return
      }
      ctx.openArtLightbox(lbBtn.dataset.lightboxTitle || '', lbBtn.dataset.lightboxImg || '', lbBtn.dataset.lightboxNote || '', '', lbBtn)
      return
    }

    const deityStep = target.closest<HTMLElement>('[data-deity-step]')
    if (deityStep) {
      const delta = Number(deityStep.dataset.deityStep || 0)
      if (delta) ctx.stepDeityDossier(delta > 0 ? 1 : -1)
      return
    }

    // Cross-search jump
    const cross = target.closest<HTMLElement>('[data-cross-jump]')
    if (cross) {
      const go = cross.dataset.crossJump
      const q = cross.dataset.crossQ || ''
      if (go === 'catalog') { ctx.state.catFilters.search = q; ctx.switchTab('catalog') }
      else if (go === 'equipment') { ctx.state.eqFilters.search = q; ctx.switchTab('equipment') }
      else if (go === 'conditions') { ctx.state.refFilters.condSearch = q; ctx.state.refTab = 'conditions'; ctx.switchTab('reference') }
      else if (go === 'deities') { ctx.state.refFilters.deitySearch = q; ctx.state.refTab = 'deities'; ctx.switchTab('reference') }
      else if (go === 'monsters') { ctx.state.refFilters.monsterSearch = q; ctx.state.refTab = 'monsters'; ctx.switchTab('reference') }
      return
    }

    // One-tap explore from detail dialog or browse dialog
    const saveOriginForExplore = () => {
      const dlg = $('detailDialog') as HTMLDialogElement | null
      const reopenDetail = dlg?.open && ctx.currentDetail
        ? { ...ctx.currentDetail, scrollTop: dlg.scrollTop || 0 }
        : null
      const label = reopenDetail
        ? ctx.itemTitle(reopenDetail.kind + ':' + reopenDetail.id)
        : (ctx.state.tab === 'reference' ? 'Памятка' : ctx.state.tab === 'favorites' ? 'Избранное' : '')
      ctx.pushNavHistory({
        tab: ctx.state.tab,
        refTab: ctx.state.refTab,
        mapViewMode: ctx.mapViewMode,
        catFilters: {
          ...ctx.state.catFilters,
          groups: [...ctx.state.catFilters.groups],
          actions: [...ctx.state.catFilters.actions],
          tags: [...ctx.state.catFilters.tags]
        },
        label,
        reopenDetail,
        dialogStack: reopenDetail ? [...ctx.dialogStack] : []
      })
    }
    const expTrad = target.closest<HTMLElement>('[data-explore-tradition]')
    if (expTrad) {
      saveOriginForExplore()
      $('detailDialog').close()
      $('browseDialog').close()
      ctx.state.catFilters = { ...ctx.defaultState().catFilters, tradition: expTrad.dataset.exploreTradition || '', sort: 'rank' }
      ctx.save()
      ctx.switchTab('catalog')
      return
    }
    const expPath = target.closest<HTMLElement>('[data-explore-path]')
    if (expPath) {
      saveOriginForExplore()
      $('detailDialog').close()
      $('browseDialog').close()
      ctx.state.catFilters = { ...ctx.defaultState().catFilters, path: expPath.dataset.explorePath || '', sort: 'rank' }
      ctx.save()
      ctx.switchTab('catalog')
      return
    }
    const expAnc = target.closest<HTMLElement>('[data-explore-ancestry]')
    if (expAnc) {
      saveOriginForExplore()
      $('detailDialog').close()
      $('browseDialog').close()
      ctx.state.catFilters = { ...ctx.defaultState().catFilters, ancestry: expAnc.dataset.exploreAncestry || '', sort: 'rank' }
      ctx.save()
      ctx.switchTab('catalog')
      return
    }

    // Catalog quick filters
    const cg = target.closest<HTMLElement>('[data-cat-group]')
    if (cg) {
      preserveScroll(() => {
        const v = cg.dataset.catGroup || ''
        ctx.state.catFilters.groups = v === '' ? [] : ctx.state.catFilters.groups.includes(v)
          ? ctx.state.catFilters.groups.filter(x => x !== v)
          : [...ctx.state.catFilters.groups, v]
        ctx.save()
        ctx.renderCatalog(true)
      })
      return
    }
    const ca = target.closest<HTMLElement>('[data-cat-action]')
    if (ca) {
      preserveScroll(() => {
        const v = ca.dataset.catAction || ''
        ctx.state.catFilters.actions = v === '' ? [] : ctx.state.catFilters.actions.includes(v)
          ? ctx.state.catFilters.actions.filter(x => x !== v)
          : [...ctx.state.catFilters.actions, v]
        ctx.save()
        ctx.renderCatalog(true)
      })
      return
    }
    const ct = target.closest<HTMLElement>('[data-cat-tag]')
    if (ct) {
      preserveScroll(() => {
        const v = ct.dataset.catTag || ''
        ctx.state.catFilters.tags = ctx.state.catFilters.tags.includes(v)
          ? ctx.state.catFilters.tags.filter(x => x !== v)
          : [...ctx.state.catFilters.tags, v]
        ctx.save()
        ctx.renderCatalog(true)
      })
      return
    }
    if (target.closest('#catMoreEffectsBtn')) {
      preserveScroll(() => {
        ctx.state.catFilters.tagsExpanded = !ctx.state.catFilters.tagsExpanded
        ctx.save()
        ctx.renderCatalogControls()
      })
      return
    }
    const ctm = target.closest<HTMLElement>('[data-cat-tag-mode]')
    if (ctm) {
      preserveScroll(() => {
        ctx.state.catFilters.tagMode = (ctm.dataset.catTagMode === 'any' ? 'any' : 'all')
        ctx.save()
        ctx.renderCatalog(true)
      })
      return
    }
    const clearCat = target.closest<HTMLElement>('[data-clear-cat]')
    if (clearCat) {
      preserveScroll(() => {
        const k = clearCat.dataset.clearCat as keyof typeof ctx.state.catFilters
        ;(ctx.state.catFilters as any)[k] = ''
        ctx.save()
        ctx.renderCatalog(true)
      })
      return
    }
    if (target.closest('#catEmptyReset')) {
      ctx.state.catFilters = ctx.defaultState().catFilters
      ctx.save()
      ctx.renderCatalog(true)
      return
    }

    // Equipment quick filters
    const eg = target.closest<HTMLElement>('[data-eq-group]')
    if (eg) {
      preserveScroll(() => {
        const v = eg.dataset.eqGroup || ''
        ctx.state.eqFilters.category = ''
        ctx.state.eqFilters.groups = v === 'Все' ? [] : ctx.state.eqFilters.groups.includes(v)
          ? ctx.state.eqFilters.groups.filter(x => x !== v)
          : [...ctx.state.eqFilters.groups, v]
        ctx.save()
        ctx.renderEquipment()
      })
      return
    }
    if (target.closest('#eqQuickMoreBtn')) {
      preserveScroll(() => {
        ctx.state.eqFilters.quickExpanded = !ctx.state.eqFilters.quickExpanded
        ctx.save()
        ctx.renderEquipmentControls()
      })
      return
    }
    const ep = target.closest<HTMLElement>('[data-eq-prop]')
    if (ep) {
      preserveScroll(() => {
        const v = ep.dataset.eqProp || ''
        ctx.state.eqFilters.properties = ctx.state.eqFilters.properties.includes(v)
          ? ctx.state.eqFilters.properties.filter(x => x !== v)
          : [...ctx.state.eqFilters.properties, v]
        ctx.save()
        ctx.renderEquipment()
      })
      return
    }
    const epm = target.closest<HTMLElement>('[data-eq-prop-mode]')
    if (epm) {
      preserveScroll(() => {
        ctx.state.eqFilters.propMode = (epm.dataset.eqPropMode === 'all' ? 'all' : 'any')
        ctx.save()
        ctx.renderEquipment()
      })
      return
    }
    const clearEq = target.closest<HTMLElement>('[data-clear-eq]')
    if (clearEq) {
      preserveScroll(() => {
        const k = clearEq.dataset.clearEq || ''
        if (k === 'price') {
          ctx.state.eqFilters.min = ''
          ctx.state.eqFilters.max = ''
        } else if (k === 'kind') {
          ctx.state.eqFilters.kind = 'all'
        } else {
          ;(ctx.state.eqFilters as any)[k] = ''
        }
        ctx.save()
        ctx.renderEquipment()
      })
      return
    }
    if (target.closest('#eqEmptyReset')) {
      ctx.state.eqFilters = ctx.defaultState().eqFilters
      ctx.save()
      ctx.renderEquipment()
      return
    }

    // Reference subtabs & combat jumps
    const rt = target.closest<HTMLElement>('[data-ref-tab]')
    if (rt) {
      const next = rt.dataset.refTab as any
      const changed = ctx.state.refTab !== next
      ctx.state.refTab = next
      ctx.save()
      ctx.renderReference()
      if (changed) animateTabEnter($('ref-' + next))
      return
    }
    const mapMode = target.closest<HTMLElement>('[data-map-mode]')
    if (mapMode) {
      const nextMode = mapMode.dataset.mapMode === 'guide' ? 'guide' : 'map'
      if (ctx.mapViewMode !== nextMode) {
        ctx.mapViewMode = nextMode
        ctx.renderReference()
      }
      return
    }
    const mapJump = target.closest<HTMLElement>('[data-jump-map-loc]')
    if (mapJump) {
      const locId = mapJump.dataset.jumpMapLoc || ''
      if (locId) {
        ctx.state.refTab = 'map'
        ctx.mapViewMode = 'map'
        ctx.save()
        ctx.switchTab('reference')
        requestAnimationFrame(() => requestAnimationFrame(() => ctx.selectMapLocation(locId, true, true)))
      }
      return
    }
    const deityTab = target.closest<HTMLElement>('[data-deity-tab]')
    if (deityTab) {
      const isRel = deityTab.dataset.deityTab === 'relations'
      const tabsWrap = deityTab.closest('.deity-dossier-tabs')
      if (tabsWrap) {
        for (const b of tabsWrap.querySelectorAll<HTMLButtonElement>('[data-deity-tab]')) {
          b.setAttribute('aria-pressed', String(b.dataset.deityTab === deityTab.dataset.deityTab))
        }
      }
      const aboutEl = $('deityTabAbout')
      const relEl = $('deityTabRelations')
      if (aboutEl) aboutEl.hidden = isRel
      if (relEl) relEl.hidden = !isRel
      return
    }
    const pairOpen = target.closest<HTMLElement>('[data-pair-open-deity]')
    if (pairOpen) {
      const did = pairOpen.dataset.pairOpenDeity || ''
      const dlg = $('deityRelationsDialog') as HTMLDialogElement | null
      if (dlg?.open) dlg.close()
      if (did) void ctx.openDetail('deity', did)
      return
    }
    const gFilter = target.closest<HTMLElement>('[data-graph-filter]')
    if (gFilter) {
      ctx.deityGraphFilter = (gFilter.dataset.graphFilter || '') as any
      ctx.renderPantheonRelationsDialog()
      return
    }
    const dg = target.closest<HTMLElement>('[data-deity-group]')
    if (dg) {
      preserveScroll(() => {
        ctx.state.refFilters.deityGroup = dg.dataset.deityGroup || ''
        ctx.save()
        ctx.renderDeities()
      })
      return
    }
    const jc = target.closest<HTMLElement>('[data-jump-card]')
    if (jc) {
      $(jc.dataset.jumpCard || '')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (target.closest('#rollWildBtn')) {
      const roll = Math.floor(Math.random() * 20) + 1
      const row = data.wildMagic.rows[roll - 1]
      for (const tr of document.querySelectorAll('.wild-row') as NodeListOf<HTMLElement>) {
        tr.classList.toggle('is-rolled', Number(tr.dataset.wildRow) === roll)
      }
      const box = $('wildRollBox')
      box.hidden = false
      box.innerHTML = `<strong>Выпало <span class="roll-num">${roll}</span> на к20:</strong> ${ctx.richText(row.text)}`
      triggerClass(box, 'motion-tab-enter', 220)
      animateWildRoulette(roll)
      return
    }

    // Favorites filters, markers, inline undo, custom card, list assign
    const ft = target.closest<HTMLElement>('[data-fav-type]')
    if (ft) {
      preserveScroll(() => {
        ctx.state.favFilters.type = (ft.dataset.favType || '') as any
        ctx.save()
        ctx.renderFavorites()
      })
      return
    }
    const restoreFav = target.closest<HTMLElement>('[data-restore-fav]')
    if (restoreFav) {
      const key = restoreFav.dataset.restoreFav || ''
      const info = ctx.favRemovedInline.get(key)
      if (info) {
        const list = ctx.activeList()
        if (!list.items.includes(key)) list.items.splice(Math.min(info.index, list.items.length), 0, key)
        if (info.wasPinned && !(list.pinned || []).includes(key)) {
          list.pinned = list.pinned || []
          list.pinned.push(key)
        }
        ctx.favRemovedInline.delete(key)
        ctx.save()
        preserveScroll(() => ctx.renderFavorites())
      }
      return
    }
    const dismissFav = target.closest<HTMLElement>('[data-dismiss-fav]')
    if (dismissFav) {
      ctx.favRemovedInline.delete(dismissFav.dataset.dismissFav || '')
      preserveScroll(() => ctx.renderFavorites())
      return
    }

    const mdot = target.closest<HTMLElement>('[data-marker-key]')
    if (mdot) {
      preserveScroll(() => {
        const list = ctx.activeList()
        const key = mdot.dataset.markerKey || ''
        const idx = Number(mdot.dataset.markerIdx)
        const cur = list.used[key] || 0
        list.used[key] = idx < cur ? idx : idx + 1
        ctx.save()
        ctx.renderFavorites()
      })
      return
    }
    const mmax = target.closest<HTMLElement>('[data-marker-max]')
    if (mmax) {
      preserveScroll(() => {
        const list = ctx.activeList()
        const key = mmax.dataset.markerMax || ''
        const delta = Number(mmax.dataset.delta)
        const cur = ctx.defaultMarkerCount(key, list)
        const next = Math.max(1, Math.min(20, cur + delta))
        list.maxOverrides[key] = next
        if ((list.used[key] || 0) > next) list.used[key] = next
        ctx.save()
        ctx.renderFavorites()
      })
      return
    }

    const editCustom = target.closest<HTMLElement>('[data-edit-custom]')
    if (editCustom) {
      ctx.openCustomDialog(editCustom.dataset.editCustom || '')
      return
    }
    if (target.closest('#favEmptyCustom')) {
      ctx.openCustomDialog('')
      return
    }

    const editTags = target.closest<HTMLElement>('[data-edit-tags]')
    if (editTags) {
      ctx.openTagEditor(editTags.dataset.editTags || '')
      return
    }

    const assignBtn = target.closest<HTMLElement>('[data-assign-lists]')
    if (assignBtn) {
      ctx.openAssignLists(assignBtn.dataset.assignLists || '')
      return
    }
  })
}

function bindFilterInputs(ctx: ReaderContext): void {
  const { $ } = ctx
  $('catSearch').oninput = (e: Event) => {
    ctx.state.catFilters.search = (e.target as HTMLInputElement).value
    ctx.save()
    ctx.renderCatalog(true)
  }
  $('catSearchClear').onclick = () => {
    ctx.state.catFilters.search = ''
    ctx.save()
    ctx.renderCatalog(true)
    $('catSearch').focus()
  }
  $('catFilterBtn').onclick = () => $('catFilterSheet').showModal()
  $('catSheetApply').onclick = () => $('catFilterSheet').close()
  $('catSheetReset').onclick = () => {
    ctx.state.catFilters = { ...ctx.defaultState().catFilters, search: ctx.state.catFilters.search }
    ctx.save()
    ctx.renderCatalog(true)
  }
  $('catResetBtn').onclick = () => {
    ctx.state.catFilters = ctx.defaultState().catFilters
    ctx.save()
    ctx.renderCatalog(true)
  }
  $('catMoreBtn').onclick = () => {
    ctx.catLimit += 48
    preserveScroll(() => ctx.renderCatalog(false))
  }
  const catFields: [string, string][] = [
    ['fTradition', 'tradition'], ['fPath', 'path'], ['fPathRank', 'pathRank'], ['fAncestry', 'ancestry'],
    ['fLevel', 'level'], ['fKind', 'kind'], ['fRank', 'rank'], ['fSource', 'source'], ['fSort', 'sort']
  ]
  for (const [id, key] of catFields) {
    $(id).onchange = (e: Event) => {
      ;(ctx.state.catFilters as any)[key] = (e.target as HTMLSelectElement).value
      ctx.save()
      ctx.renderCatalog(true)
    }
  }

  $('eqSearch').oninput = (e: Event) => {
    ctx.state.eqFilters.search = (e.target as HTMLInputElement).value
    ctx.save()
    ctx.renderEquipment()
  }
  $('eqSearchClear').onclick = () => {
    ctx.state.eqFilters.search = ''
    ctx.save()
    ctx.renderEquipment()
    $('eqSearch').focus()
  }
  $('eqFilterBtn').onclick = () => $('eqFilterSheet').showModal()
  $('eqSheetApply').onclick = () => $('eqFilterSheet').close()
  $('eqSheetReset').onclick = () => {
    ctx.state.eqFilters = { ...ctx.defaultState().eqFilters, search: ctx.state.eqFilters.search }
    ctx.save()
    ctx.renderEquipment()
  }
  $('eqResetBtn').onclick = () => {
    ctx.state.eqFilters = ctx.defaultState().eqFilters
    ctx.save()
    ctx.renderEquipment()
  }
  $('eqRulesBtn').onclick = () => { void ctx.openDetail('eqrules-all', 'all') }
  const eqFields: [string, string][] = [
    ['eqCategory', 'category'], ['eqRarity', 'rarity'], ['eqMagic', 'kind'], ['eqSource', 'source'], ['eqSort', 'sort']
  ]
  for (const [id, key] of eqFields) {
    $(id).onchange = (e: Event) => {
      const val = (e.target as HTMLSelectElement).value
      if (key === 'category' && val) ctx.state.eqFilters.groups = []
      ;(ctx.state.eqFilters as any)[key] = val
      ctx.save()
      ctx.renderEquipment()
    }
  }
  $('eqPriceMin').oninput = (e: Event) => { ctx.state.eqFilters.min = (e.target as HTMLInputElement).value; ctx.save(); ctx.renderEquipment() }
  $('eqPriceMax').oninput = (e: Event) => { ctx.state.eqFilters.max = (e.target as HTMLInputElement).value; ctx.save(); ctx.renderEquipment() }

  $('condSearch').oninput = (e: Event) => { ctx.state.refFilters.condSearch = (e.target as HTMLInputElement).value; ctx.save(); ctx.renderConditions() }
  $('condSearchClear').onclick = () => { ctx.state.refFilters.condSearch = ''; ctx.save(); ctx.renderConditions(); $('condSearch').focus() }
  $('deitySearch').oninput = (e: Event) => { ctx.state.refFilters.deitySearch = (e.target as HTMLInputElement).value; ctx.save(); ctx.renderDeities() }
  $('deitySearchClear').onclick = () => { ctx.state.refFilters.deitySearch = ''; ctx.save(); ctx.renderDeities(); $('deitySearch').focus() }
  $('monsterSearch').oninput = (e: Event) => { ctx.state.refFilters.monsterSearch = (e.target as HTMLInputElement).value; ctx.save(); ctx.renderMonsters(true) }
  $('monsterSearchClear').onclick = () => { ctx.state.refFilters.monsterSearch = ''; ctx.save(); ctx.renderMonsters(true); $('monsterSearch').focus() }
  $('monsterMoreBtn').onclick = () => { ctx.monsterLimit += 48; preserveScroll(() => ctx.renderMonsters(false)) }
  $('guideSearch').oninput = (e: Event) => { ctx.state.refFilters.guideSearch = (e.target as HTMLInputElement).value; ctx.save(); ctx.renderGuide() }
  $('guideSearchClear').onclick = () => { ctx.state.refFilters.guideSearch = ''; ctx.save(); ctx.renderGuide(); $('guideSearch').focus() }
}

function bindDetailEvents(ctx: ReaderContext): void {
  const { $, native } = ctx
  $('detailBackBtn').onclick = () => {
    const prev = ctx.dialogStack.pop()
    if (prev) void ctx.openDetail(prev.kind, prev.id, { pushHistory: false, scrollTop: prev.scrollTop, slideDir: 'back' })
  }
  $('shareCard').hidden = !(native || navigator.share)
  $('shareCard').onclick = async () => {
    if (!ctx.currentDetail) return
    const text = ctx.buildPlainCopyText(ctx.currentDetail.kind, ctx.currentDetail.id)
    try {
      if (native) await native.share(text)
      else await navigator.share({ text })
    } catch (e: any) {
      if (e?.name !== 'AbortError') $('shareCard').textContent = 'Не удалось'
    }
  }
  $('detailCopyBtn').onclick = async () => {
    if (!ctx.currentDetail) return
    const text = ctx.buildPlainCopyText(ctx.currentDetail.kind, ctx.currentDetail.id)
    const syncCopy = () => {
      const host = $('detailDialog').open ? $('detailDialog') : document.body
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;opacity:0'
      host.appendChild(ta)
      ta.focus()
      ta.select()
      ta.setSelectionRange(0, text.length)
      let res = false
      try { res = document.execCommand('copy') } catch {}
      ta.remove()
      return res
    }
    let ok = false
    if (ctx.nativeHost() && typeof window.AndroidApp?.copyText === 'function') {
      try { window.AndroidApp.copyText(text); ok = true } catch {}
    } else if (location.protocol === 'file:') {
      ok = syncCopy()
      if (!ok && navigator.clipboard?.writeText) { try { await navigator.clipboard.writeText(text); ok = true } catch {} }
    } else {
      if (window.isSecureContext && navigator.clipboard?.writeText) { try { await navigator.clipboard.writeText(text); ok = true } catch {} }
      if (!ok) ok = syncCopy()
    }
    $('detailCopyBtn').textContent = ok ? 'Скопировано ✓' : 'Не удалось'
    setTimeout(() => { if ($('detailDialog').open) $('detailCopyBtn').textContent = 'Копировать' }, 1600)
  }
  $('detailBody').addEventListener('input', (e: Event) => {
    const target = e.target as HTMLTextAreaElement | null
    if (target?.id === 'detailNoteInput') {
      const list = ctx.activeList()
      const key = target.dataset.noteKey || ''
      const val = target.value.trim()
      if (val) list.notes[key] = target.value.slice(0, 2000)
      else delete list.notes[key]
      ctx.save()
      if (ctx.state.tab === 'favorites') preserveScroll(() => ctx.renderFavorites())
    }
  })
}

function bindFavoritesEvents(ctx: ReaderContext): void {
  const { $, reader } = ctx
  $('favListSelect').onchange = (e: Event) => {
    ctx.state.activeListId = (e.target as HTMLSelectElement).value
    ctx.favRemovedInline.clear()
    ctx.save()
    ctx.renderFavorites()
  }
  $('favSearch').oninput = (e: Event) => {
    ctx.state.favFilters.search = (e.target as HTMLInputElement).value
    ctx.save()
    ctx.renderFavorites()
  }
  $('favSearchClear').onclick = () => {
    ctx.state.favFilters.search = ''
    ctx.save()
    ctx.renderFavorites()
    $('favSearch').focus()
  }
  $('favSort').onchange = (e: Event) => {
    ctx.state.favFilters.sort = (e.target as HTMLSelectElement).value as any
    ctx.save()
    ctx.renderFavorites()
  }
  $('favMarkersToggle').onclick = () => {
    const l = ctx.activeList()
    l.markersOn = !l.markersOn
    ctx.save()
    preserveScroll(() => ctx.renderFavorites())
  }
  $('favMarkersReset').onclick = () => {
    ctx.activeList().used = {}
    ctx.save()
    preserveScroll(() => ctx.renderFavorites())
    animateMarkerResetWave($('favGrid'))
  }
  $('favAddCustomBtn').onclick = () => ctx.openCustomDialog('')
  $('favNewListBtn').onclick = () => {
    $('favListMenuDialog')?.close()
    const name = prompt(reader.ui === 'en' ? 'New list name' : 'Название нового списка (например: «Жрец Луны» или «На сессию»):', '')
    if (!name || !name.trim()) return
    const l = makeList(crypto.randomUUID(), name.trim().slice(0, 60))
    ctx.state.lists.push(l)
    ctx.state.activeListId = l.id
    ctx.favRemovedInline.clear()
    ctx.save()
    ctx.renderFavorites()
  }
  $('favListMenuBtn').onclick = () => {
    const l = ctx.activeList()
    $('favListMenuTitle').textContent = 'Список «' + l.name + '»'
    $('favDeleteListBtn').disabled = ctx.state.lists.length <= 1
    $('favListMenuDialog').showModal()
  }
  $('favRenameListBtn').onclick = () => {
    const l = ctx.activeList()
    const next = prompt(reader.ui === 'en' ? 'Rename list' : 'Новое название списка:', l.name)
    if (next && next.trim()) {
      l.name = next.trim().slice(0, 60)
      ctx.save()
      ctx.renderFavorites()
    }
    $('favListMenuDialog').close()
  }
  $('favExportListBtn').onclick = () => {
    const l = ctx.activeList()
    ctx.downloadJSON({ schema: 2, packId: reader.info.packId, grimoireList: l }, `Гримуар — ${l.name}.json`)
    $('favListMenuDialog').close()
  }
  $('favImportListBtn').onclick = () => {
    $('favListMenuDialog').close()
    if (ctx.nativeHost() && typeof window.AndroidApp?.importJson === 'function') {
      window.AndroidApp.importJson('list')
      return
    }
    $('favImportListFile').value = ''
    $('favImportListFile').click()
  }
  $('favImportListFile').onchange = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    try {
      ctx.handleIncomingBackup(JSON.parse(await file.text()), 'list')
    } catch (error) {
      $('infoDialog').showModal()
      $('infoStatus').textContent = String(error)
    }
  }
  $('favDeleteListBtn').onclick = () => {
    if (ctx.state.lists.length <= 1) return
    const l = ctx.activeList()
    if (!confirm(reader.ui === 'en' ? 'Delete this list?' : `Удалить список «${l.name}» (${l.items.length} записей)?`)) return
    ctx.state.lists = ctx.state.lists.filter(x => x.id !== l.id)
    ctx.state.activeListId = ctx.state.lists[0].id
    ctx.save()
    $('favListMenuDialog').close()
    ctx.renderFavorites()
  }

  // Custom card form
  $('customCardForm').onsubmit = (e: Event) => {
    e.preventDefault()
    const list = ctx.activeList()
    const existingId = $('customCardId').value
    const cid = existingId || crypto.randomUUID()
    const uses = Number($('customCardUses').value) || 0
    list.custom[cid] = {
      id: cid,
      name: $('customCardName').value.trim().slice(0, 100),
      category: $('customCardCategory').value,
      text: $('customCardText').value.trim().slice(0, 4000),
      uses: Math.max(0, Math.min(20, Math.floor(uses)))
    }
    const key = 'custom:' + cid
    if (!list.items.includes(key)) list.items.unshift(key)
    ctx.save()
    $('customCardDialog').close()
    if ($('detailDialog').open && ctx.currentDetail?.kind === 'custom' && ctx.currentDetail.id === cid) {
      void ctx.openDetail('custom', cid, { pushHistory: false })
    }
    ctx.renderFavorites()
  }
  $('customCardDelete').onclick = () => {
    const cid = $('customCardId').value
    if (!cid) return
    const list = ctx.activeList()
    delete list.custom[cid]
    list.items = list.items.filter(k => k !== 'custom:' + cid)
    list.pinned = (list.pinned || []).filter(k => k !== 'custom:' + cid)
    ctx.save()
    $('customCardDialog').close()
    if ($('detailDialog').open && ctx.currentDetail?.kind === 'custom' && ctx.currentDetail.id === cid) {
      $('detailDialog').close()
    }
    ctx.renderFavorites()
  }

  // Tag editor
  $('tagForm').onsubmit = (e: Event) => {
    e.preventDefault()
    const rid = $('tagForm').dataset.recordId
    if (!rid) return
    const checked = [...($('tagEditGrid').querySelectorAll('input:checked') as NodeListOf<HTMLInputElement>)].map(i => i.value)
    if (checked.length) ctx.state.tagOverrides[rid] = checked
    else delete ctx.state.tagOverrides[rid]
    ctx.save()
    $('tagDialog').close()
    if ($('detailDialog').open && ctx.currentDetail?.kind === 'record' && ctx.currentDetail.id === rid) {
      void ctx.openDetail('record', rid, { pushHistory: false })
    }
    if (ctx.state.tab === 'catalog') preserveScroll(() => ctx.renderCatalog(false))
  }
  $('tagResetDefault').onclick = () => {
    const rid = $('tagForm').dataset.recordId
    if (!rid) return
    delete ctx.state.tagOverrides[rid]
    ctx.save()
    $('tagDialog').close()
    if ($('detailDialog').open && ctx.currentDetail?.kind === 'record' && ctx.currentDetail.id === rid) {
      void ctx.openDetail('record', rid, { pushHistory: false })
    }
    if (ctx.state.tab === 'catalog') preserveScroll(() => ctx.renderCatalog(false))
  }
}

function bindBackupEvents(ctx: ReaderContext): void {
  const { $, reader } = ctx
  $('exportAllBtn').onclick = () => {
    ctx.downloadJSON({ ...ctx.state, packId: reader.info.packId }, `Гримуар — копия ${new Date().toISOString().slice(0, 10)}.json`)
    $('infoStatus').textContent = 'Файл резервной копии подготовлен.'
  }
  $('importAllBtn').onclick = () => {
    if (ctx.nativeHost() && typeof window.AndroidApp?.importJson === 'function') {
      window.AndroidApp.importJson('all')
      return
    }
    $('importAllFile').value = ''
    $('importAllFile').click()
  }
  $('importAllFile').onchange = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    try {
      ctx.handleIncomingBackup(JSON.parse(await file.text()), 'all')
    } catch (err: any) {
      $('infoStatus').textContent = 'Не удалось прочитать файл: ' + (err?.message || String(err))
    }
  }
  $('importMergeBtn').onclick = () => ctx.applyImport('merge')
  $('importReplaceBtn').onclick = () => ctx.applyImport('replace')
}

function bindGlobalShortcuts(ctx: ReaderContext): void {
  document.addEventListener('keydown', e => {
    if (ctx.$('artLightbox')?.open && ctx.lightboxGallery.length > 1) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); ctx.stepLightboxGallery(-1); return }
      if (e.key === 'ArrowRight') { e.preventDefault(); ctx.stepLightboxGallery(1); return }
    }
    if (ctx.$('detailDialog')?.open && ctx.currentDetail?.kind === 'deity' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); ctx.stepDeityDossier(-1); return }
      if (e.key === 'ArrowRight') { e.preventDefault(); ctx.stepDeityDossier(1); return }
    }
    if ((e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      ctx.openOmniSearch()
    }
  })
  for (const dlg of document.querySelectorAll('dialog')) {
    dlg.addEventListener('click', e => {
      if (e.target === dlg) dlg.close()
    })
  }
}

export function bindEvents(ctx: ReaderContext): void {
  bindHeaderEvents(ctx)
  bindDocumentClicks(ctx)
  bindFilterInputs(ctx)
  bindDetailEvents(ctx)
  bindFavoritesEvents(ctx)
  bindBackupEvents(ctx)
  bindGlobalShortcuts(ctx)
}
