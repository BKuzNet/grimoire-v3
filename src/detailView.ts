import { esc, groupOf } from './constants'
import { edgesForDeity, renderDeityDossierRelationsHTML } from './deityRelations'
import { formatEquipmentParagraphs, isEquipmentTextRedundant } from './equipmentUtils'
import { animateConditionHero, animateDeityDossierTurn, animateDeityFlip, animateDetailSlide, animateLightboxFlyIn, animateLightboxStep, isMotionEnabled, triggerClass } from './motion'
import type { ReaderContext } from './readerContext'

export function noteSectionHTML(ctx: ReaderContext, itemKey: string): string {
  const list = ctx.activeList()
  if (!list.items.includes(itemKey)) return ''
  const val = list.notes?.[itemKey] || ''
  return `<details class="detail-fold" ${val ? 'open' : ''}>
   <summary>Личная заметка (${esc(list.name)})</summary>
   <textarea id="detailNoteInput" data-note-key="${esc(itemKey)}" placeholder="Например: +1 преимущество от посоха или договорённость с Мудрецом..." maxlength="2000">${esc(val)}</textarea>
  </details>`
}

export async function openDetail(
  ctx: ReaderContext,
  kind: string,
  id: string,
  { pushHistory = true, scrollTop = 0, sourceEl = null, slideDir }: { pushHistory?: boolean; scrollTop?: number; sourceEl?: HTMLElement | null; slideDir?: 'in' | 'back' } = {}
): Promise<void> {
  const { $, data, state, reader } = ctx
  const serial = ++ctx.requestSerial
  if (kind === 'record') {
    const row = ctx.recById.get(id)
    if (!row) return
    if (!row.paragraphs) {
      try {
        Object.assign(row, await reader.detail(id))
      } catch (e) {
        ctx.showError(e)
        return
      }
      if (ctx.requestSerial !== serial) return
    }
  }
  if (kind === 'monster') {
    const m = ctx.monsterById.get(id)
    if (!m) return
    ctx.recordRecent('monster', id)
    const gallery = ctx.visibleMonsterIds.length && ctx.visibleMonsterIds.includes(id)
      ? ctx.visibleMonsterIds
      : (data.monsters || []).map((x: any) => x.id)
    const gIdx = gallery.indexOf(id)
    openArtLightbox(
      ctx,
      m.name,
      ctx.assetUrl(m.img),
      `${m.source || reader.info.name}${m.page ? ' · с. ' + m.page : ''}`,
      `monster:${id}`,
      sourceEl,
      m.description || '',
      gallery,
      gIdx
    )
    return
  }
  if (kind === 'wild') {
    $('detailDialog').close()
    state.tab = 'reference'
    state.refTab = 'combat'
    ctx.save()
    ctx.renderCurrentTab()
    setTimeout(() => $('wild-magic')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40)
    return
  }
  const wasOpen = $('detailDialog').open
  if (pushHistory && wasOpen && ctx.currentDetail) {
    ctx.dialogStack.push({ ...ctx.currentDetail, scrollTop: $('detailDialog').scrollTop })
  } else if (!wasOpen) {
    ctx.dialogStack = []
  }
  ctx.currentDetail = { kind, id }
  ctx.recordRecent(kind, id)

  const starrable = ['record', 'equip', 'cond', 'deity'].includes(kind)
  const comparable = starrable || kind === 'custom'
  const itemKey = comparable ? `${kind}:${id}` : ''
  $('detailBackBtn').hidden = !ctx.dialogStack.length
  $('detailCopyBtn').textContent = 'Копировать'
  $('detailRollBar').hidden = true
  $('detailStarBtn').hidden = !starrable
  $('detailCompareBtn').hidden = !comparable
  if (starrable) {
    const on = ctx.isStarredInActive(itemKey)
    $('detailStarBtn').setAttribute('aria-pressed', String(on))
    $('detailStarBtn').textContent = on ? '★' : '☆'
    $('detailStarBtn').dataset.starKey = itemKey
  }
  ctx.updateCompareUI()

  let crumb = ''
  let html = ''
  const multiListBtn = (starrable && state.lists.length > 1)
    ? `<button type="button" data-assign-lists="${esc(itemKey)}">Списки (${ctx.listsContaining(itemKey).length}/${state.lists.length})</button>`
    : ''

  if (kind === 'record') {
    const r = ctx.recById.get(id)
    if (!r) return
    crumb = [r.kind, r.tradition || r.path || r.ancestry || groupOf(r)].filter(Boolean).join(' · ')
    const facts = ([
      ['Применение', r.actionDetail || r.action || 'По тексту'],
      r.uses ? ['Применения', r.uses + (r.recovery ? ' · ' + r.recovery : '')] : null,
      r.target ? ['Цель', r.target] : null,
      r.duration ? ['Длительность', r.duration] : null,
      r.range ? ['Дистанция', r.range] : null,
      r.area ? ['Область', r.area] : null,
      r.rank ? ['Ранг', r.rank] : null,
      r.minimumLevel != null ? ['Уровень', r.minimumLevel === 0 ? 'Свойство происхождения' : String(r.minimumLevel)] : null,
      r.requirements ? ['Требования', r.requirements, true] : null
    ] as ([string, string, boolean?] | null)[]).filter((x): x is [string, string, boolean?] => Boolean(x))
    const explore: string[] = []
    if (r.tradition) {
      const n = data.records.filter((x: any) => x.tradition === r.tradition).length
      explore.push(`<button type="button" data-explore-tradition="${esc(r.tradition)}">Вся традиция «${esc(r.tradition)}» (${n})</button>`)
    }
    if (r.path) {
      const n = data.records.filter((x: any) => x.path === r.path).length
      explore.push(`<button type="button" data-explore-path="${esc(r.path)}">Весь путь «${esc(r.path)}» (${n})</button>`)
    }
    if (r.ancestry) {
      const n = data.records.filter((x: any) => x.ancestry === r.ancestry).length
      explore.push(`<button type="button" data-explore-ancestry="${esc(r.ancestry)}">Всё происхождение «${esc(r.ancestry)}» (${n})</button>`)
    }
    const tags = ctx.tagsOf(r)
    html = `<div class="eyebrow">${esc(crumb)}</div>
     <h2 id="detailTitle">${esc(r.name)}</h2>
     <div class="detail-actions">
      ${multiListBtn}
      <button type="button" data-edit-tags="${esc(r.id)}">Изменить теги</button>
     </div>
     <dl class="facts">${facts.map(([k, v, w]) => `<div class="fact ${w ? 'wide' : ''}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
     <div class="detail-prose">${ctx.readableDescription(r)}</div>
     ${r.loreParagraphs?.length ? `<details class="detail-fold"><summary>${esc(r.loreTitle || 'Из книги')}</summary><div class="detail-prose">${r.loreParagraphs.map((p: string) => `<p>${ctx.richText(p)}</p>`).join('')}</div></details>` : ''}
     ${tags.length ? `<div class="chip-strip" style="margin-top:14px">${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
     ${noteSectionHTML(ctx, itemKey)}
     ${explore.length ? `<div class="detail-explore">${explore.join('')}</div>` : ''}
     <div class="detail-source"><strong>Источник:</strong> ${esc(r.source)} · с. ${esc(r.page || r.pdfPage || '')}${r.textCardFile ? `<br>Текст сверен с карточкой: ${esc(r.textCardFile.split('/').pop())}, с. ${esc(r.textCardPage)}.` : ''}</div>`
  } else if (kind === 'equip') {
    const e = ctx.eqById.get(id)
    const full = data.equipmentFull[id]
    if (!e) return
    crumb = 'Снаряжение · ' + e.category
    const baseEntry = full?.base ? data.equipment.find((x: any) => x.name === full.base) : null
    const rules = (full?.rules || []).filter((rid: string) => data.equipmentRules[rid])
    const eqParas = formatEquipmentParagraphs(full?.paragraphs || [])
    const hideSummary = isEquipmentTextRedundant(e.text, eqParas)
    const renderEqPara = (p: string) => {
      const m = p.match(/^([А-ЯЁA-Z][^.:;\n]{2,55}\s*\((?:Магическ(?:ое|ий|ая)|Особое|Пассивно|Реакция|Действие)\)\s*:)\s*(.+)$/)
      return m
        ? `<p><strong>${esc(m[1])}</strong> ${ctx.richEquipmentText(m[2])}</p>`
        : `<p>${ctx.richEquipmentText(p)}</p>`
    }
    html = `<div class="eyebrow">${esc(e.category)}</div>
     <h2 id="detailTitle">${esc(e.name)}</h2>
     ${multiListBtn ? `<div class="detail-actions">${multiListBtn}</div>` : ''}
     <dl class="facts">
      <div class="fact"><dt>Цена (ориентир)</dt><dd><strong>${esc(e.price)}</strong></dd></div>
      <div class="fact"><dt>Редкость</dt><dd>${esc(e.rarity)}</dd></div>
      ${hideSummary ? '' : `<div class="fact wide"><dt>Параметры</dt><dd>${ctx.richEquipmentText(e.text)}</dd></div>`}
     </dl>
     <div class="detail-prose">
      ${eqParas.map(renderEqPara).join('')}
      ${full?.stats ? `<p class="stat-line">${ctx.richEquipmentText(full.stats)}</p>` : ''}
      ${baseEntry ? `<p>Базовый предмет: <button type="button" class="term-link" data-open-kind="equip" data-open-id="${esc(baseEntry.id)}">${esc(baseEntry.name)}</button></p>` : ''}
     </div>
     ${rules.length ? `<div class="detail-explore">${rules.map((rid: string) => `<button type="button" data-open-kind="eqrule" data-open-id="${esc(rid)}">${esc(data.equipmentRules[rid].name)}</button>`).join('')}</div>` : ''}
     ${noteSectionHTML(ctx, itemKey)}
     <div class="detail-source"><strong>Источник:</strong> ${esc(e.source || full?.source || reader.info.name)} · ${esc(e.reference || ('с. ' + (full?.page ? full.page - 1 : e.page)))}</div>`
  } else if (kind === 'cond') {
    const c = ctx.condById.get(id)
    if (!c) return
    crumb = 'Состояние'
    html = `<div class="detail-hero is-cond">
      <button type="button" class="detail-art-btn is-cond" data-lightbox-img="${ctx.assetUrl(c.img)}" data-lightbox-title="${esc(c.name)}" data-lightbox-note="Карточка состояния · ${esc(reader.info.name)}, с. ${c.page}">
       <img src="${ctx.assetUrl(c.img)}" alt="${esc(c.name)}">
      </button>
      <div>
       <div class="eyebrow" style="display:flex;align-items:center;gap:6px"><svg class="inline-cond-ico cond-hero-ico" style="width:18px;height:18px" viewBox="0 0 64 64" aria-hidden="true">${c.svg}</svg>Состояние</div>
       <h2 id="detailTitle">${esc(c.name)}</h2>
       <div class="cond-chips" style="margin-bottom:10px">${c.chips.map((ch: string) => `<span class="cond-chip">${esc(ch)}</span>`).join('')}</div>
       ${multiListBtn ? `<div class="detail-actions" style="margin:6px 0">${multiListBtn}</div>` : ''}
      </div>
     </div>
     <div class="detail-prose"><p>${ctx.richText(c.text)}</p></div>
     ${noteSectionHTML(ctx, itemKey)}
     <div class="detail-source"><strong>Источник:</strong> ${esc(c.source)} · с. ${c.page}</div>`
  } else if (kind === 'deity') {
    const d = ctx.deityById.get(id)
    if (!d) return
    crumb = `${d.kind} · ${d.faithGroup}`
    const cultCount = d.tradition ? data.records.filter((r: any) => r.tradition === d.tradition).length : 0
    const rels = edgesForDeity(d.id)
    const relCardsHtml = renderDeityDossierRelationsHTML(d.id, ctx.deityById, ctx.assetUrl)
    const allDeities = data.deities || []
    const deityIdx = allDeities.findIndex((x: any) => x.id === d.id)
    const deityPager = allDeities.length > 1 && deityIdx >= 0 ? `
     <div class="deity-pager" aria-label="Перелистывание божеств">
      <button type="button" data-deity-step="-1" aria-label="Предыдущее божество">‹ Пред.</button>
      <span>${deityIdx + 1} / ${allDeities.length}</span>
      <button type="button" data-deity-step="1" aria-label="Следующее божество">След. ›</button>
     </div>` : ''
    html = `${deityPager}<div class="detail-hero">
      <button type="button" class="detail-art-btn is-tarot" data-lightbox-deity="${esc(d.id)}" data-lightbox-img="${ctx.assetUrl(d.img)}" data-lightbox-title="${esc(d.name)}" data-lightbox-note="${esc(d.artNote)}">
       <img src="${ctx.assetUrl(d.img)}" alt="${esc(d.name)}">
      </button>
      <div>
       <div class="eyebrow">${esc(crumb)}</div>
       <h2 id="detailTitle">${esc(d.name)}</h2>
       <p style="margin:0 0 6px;font-weight:600;color:var(--accent)">${esc(d.epithets)}</p>
       <p class="tiny muted" style="margin:0 0 10px">${esc(d.domains)}</p>
       <p style="margin:0;font-size:14px;line-height:1.55">${esc(d.summary)}</p>
      </div>
     </div>
     <div class="detail-actions">
      ${cultCount ? `<button type="button" class="btn-primary" data-explore-tradition="${esc(d.tradition)}">Заклинания и таланты культа (${cultCount})</button>` : ''}
      ${multiListBtn}
     </div>
     ${rels.length ? `
     <div class="seg-tabs deity-dossier-tabs" role="tablist" aria-label="Разделы досье божества">
      <button type="button" role="tab" data-deity-tab="about" aria-pressed="true">О божестве</button>
      <button type="button" role="tab" data-deity-tab="relations" aria-pressed="false">Связи (${rels.length})</button>
     </div>` : ''}
     <div id="deityTabAbout">
      ${Array.isArray(d.lore) && d.lore.length ? `<div class="deity-lore detail-prose">${d.lore.map((p: string) => `<p>${ctx.richDeityRelations(p, d.id, false)}</p>`).join('')}</div>` : ''}
      <div class="dossier-grid">
       <div class="dossier-block"><h4>Кто почитает и где искать</h4><p>${esc(d.worshipers)}</p></div>
       <div class="dossier-block"><h4>Культы и служители</h4><p>${esc(d.cults)}</p></div>
       <div class="dossier-block"><h4>Символы и знаки</h4><p>${esc(d.symbols)}</p></div>
       <div class="dossier-block"><h4>Облик и аватар</h4><p>${esc(d.appearance)}</p></div>
       <div class="dossier-block"><h4>Связи и противники</h4><p>${ctx.richDeityRelations(d.relations, d.id)}</p></div>
      </div>
     </div>
     ${rels.length ? `<div id="deityTabRelations" class="deity-tab-rels" hidden>${relCardsHtml}</div>` : ''}
     ${noteSectionHTML(ctx, itemKey)}
     <div class="detail-source"><strong>Источники:</strong> ${esc(d.sourcePages)}<br><strong>Иллюстрация:</strong> ${esc(d.artNote)} (художественная визуализация для карт, не официальный арт).</div>`
  } else if (kind === 'eqrule') {
    const r = data.equipmentRules[id]
    if (!r) return
    crumb = 'Правило снаряжения'
    html = `<div class="eyebrow">${esc(crumb)}</div>
     <h2 id="detailTitle">${esc(r.name)}</h2>
     <div class="detail-prose">${r.paragraphs.map((p: string) => `<p>${ctx.richEquipmentText(p)}</p>`).join('')}</div>
     <div class="detail-source"><strong>Источник:</strong> ${esc(r.source || reader.info.name)} · с. ${r.page ? r.page - 1 : ''}</div>`
  } else if (kind === 'magicrule') {
    const m = ctx.magicById.get(id)
    if (!m) return
    crumb = 'Правило'
    html = `<div class="eyebrow">${esc(crumb)}</div>
     <h2 id="detailTitle">${esc(m.name)}</h2>
     <div class="detail-prose"><p>${ctx.richText(m.text)}</p></div>
     <div class="detail-source"><strong>Источник:</strong> ${esc(reader.info.name)} · с. ${m.page}</div>`
  } else if (kind === 'eqrules-all') {
    crumb = 'Свойства оружия и доспехов'
    const ruleIds = Object.keys(data.equipmentRules)
    html = `<div class="eyebrow">Справочник свойств</div>
     <h2 id="detailTitle">${reader.ui === 'en' ? 'Gear properties' : 'Свойства снаряжения'}</h2>
     <div class="ref-list">${ruleIds.map(rid => {
       const r = data.equipmentRules[rid]
       return `<div class="ref-item"><strong><button type="button" class="term-link" data-open-kind="eqrule" data-open-id="${esc(rid)}">${esc(r.name)}</button></strong>${esc(r.paragraphs[0] || '')}</div>`
     }).join('')}</div>`
  } else if (kind === 'custom') {
    const list = ctx.activeList()
    const c = list.custom?.[id]
    if (!c) return
    crumb = 'Своя карточка · ' + c.category
    html = `<div class="eyebrow">${esc(crumb)}</div>
     <h2 id="detailTitle">${esc(c.name)}</h2>
     <div class="detail-actions"><button type="button" data-edit-custom="${esc(c.id)}">Редактировать</button></div>
     <div class="detail-prose">${c.text.split('\n').filter(Boolean).map(p => `<p>${ctx.richText(p)}</p>`).join('')}</div>
     ${noteSectionHTML(ctx, itemKey)}`
  }

  $('detailCrumb').textContent = crumb
  $('detailBody').innerHTML = html
  if (!$('detailDialog').open) $('detailDialog').showModal()
  $('detailDialog').scrollTop = scrollTop
  if (kind === 'deity') animateDeityFlip($('detailBody'))
  if (slideDir) animateDetailSlide($('detailBody'), slideDir)
  else if (wasOpen && pushHistory) animateDetailSlide($('detailBody'), 'in')
  if (kind === 'cond') animateConditionHero($('detailBody'))
  ctx.updateCompareUI()
}

export function openArtLightbox(
  ctx: ReaderContext,
  title: string,
  src: string,
  note = '',
  starKey = '',
  sourceEl: HTMLElement | null = null,
  description = '',
  galleryIds: string[] = [],
  galleryIndex = -1,
  galleryKind: 'monster' | 'deity' = 'monster'
): void {
  const { $ } = ctx
  ctx.lightboxGallery = galleryIds
  ctx.lightboxGalleryKind = galleryKind
  ctx.lightboxIndex = galleryIndex
  $('artLightboxTitle').textContent = title
  $('artLightboxImg').src = src
  $('artLightboxImg').alt = title
  $('artLightboxNote').textContent = note || ''

  const descBox = $('artLightboxDesc')
  if (descBox) {
    const clean = (description || '').trim()
    descBox.hidden = !clean
    descBox.innerHTML = clean
      ? clean.split(/\n{2,}/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')
      : ''
  }

  const navBox = $('artLightboxNav')
  const posEl = $('artLightboxPos')
  if (navBox && posEl) {
    const hasGallery = galleryIds.length > 1 && galleryIndex >= 0
    navBox.hidden = !hasGallery
    if (hasGallery) posEl.textContent = `${galleryIndex + 1} / ${galleryIds.length}`
  }

  const starBtn = $('artLightboxStar')
  if (starBtn) {
    starBtn.hidden = !starKey
    if (starKey) {
      const on = ctx.isStarredInActive(starKey)
      starBtn.dataset.starKey = starKey
      starBtn.setAttribute('aria-pressed', String(on))
      starBtn.textContent = on ? '★' : '☆'
      const label = ctx.reader.ui === 'en'
        ? (on ? 'Remove from favorites' : 'Add to favorites')
        : (on ? 'Убрать из избранного' : 'В избранное')
      starBtn.setAttribute('aria-label', label + ': ' + title)
    } else {
      delete starBtn.dataset.starKey
    }
  }
  const dlg = $('artLightbox')
  const wasOpen = dlg.open
  if (!wasOpen) dlg.showModal()
  dlg.scrollTop = 0
  if (sourceEl && !wasOpen) animateLightboxFlyIn(sourceEl, $('artLightboxImg'))
  // Preload neighbor images for instant zero-flicker swipes in HD
  if (galleryIds.length > 1 && galleryIndex >= 0) {
    const map = galleryKind === 'deity' ? ctx.deityById : ctx.monsterById
    for (const step of [-1, 1]) {
      const nbId = galleryIds[(galleryIndex + step + galleryIds.length) % galleryIds.length]
      const nb = map.get(nbId)
      if (nb?.img) {
        const pre = new Image()
        pre.src = ctx.assetUrl(nb.img)
      }
    }
  }
}

let lightboxStepBusy = false

export function stepLightboxGallery(ctx: ReaderContext, delta: number): void {
  const gallery = ctx.lightboxGallery
  if (!gallery.length || ctx.lightboxIndex < 0 || lightboxStepBusy) return
  const nextIdx = (ctx.lightboxIndex + delta + gallery.length) % gallery.length
  const id = gallery[nextIdx]
  const gKind = ctx.lightboxGalleryKind || 'monster'
  const item = gKind === 'deity' ? ctx.deityById.get(id) : ctx.monsterById.get(id)
  if (!item) return
  ctx.recordRecent(gKind, id)

  const commit = () => {
    if (gKind === 'deity') {
      openArtLightbox(
        ctx,
        item.name,
        ctx.assetUrl(item.img),
        item.artNote || `${item.kind || ''} · ${item.faithGroup || ''}`,
        `deity:${id}`,
        null,
        item.summary || '',
        gallery,
        nextIdx,
        'deity'
      )
    } else {
      openArtLightbox(
        ctx,
        item.name,
        ctx.assetUrl(item.img),
        `${item.source || ctx.reader.info.name}${item.page ? ' · с. ' + item.page : ''}`,
        `monster:${id}`,
        null,
        item.description || '',
        gallery,
        nextIdx,
        'monster'
      )
    }
    triggerClass(ctx.$('artLightboxDesc'), delta > 0 ? 'lightbox-desc-next' : 'lightbox-desc-prev', 320)
  }

  const img = ctx.$('artLightboxImg') as HTMLImageElement | null
  if (!img || !isMotionEnabled()) {
    commit()
    return
  }
  lightboxStepBusy = true
  animateLightboxStep(img, delta > 0 ? 1 : -1, commit, () => {
    lightboxStepBusy = false
  })
}

let deityStepBusy = false

export function stepDeityDossier(ctx: ReaderContext, delta: number): void {
  if (ctx.currentDetail?.kind !== 'deity' || deityStepBusy) return
  const list = ctx.data.deities || []
  if (list.length < 2) return
  const curIdx = list.findIndex((d: any) => d.id === ctx.currentDetail?.id)
  if (curIdx < 0) return
  const next = list[(curIdx + delta + list.length) % list.length]
  if (!next) return

  const body = ctx.$('detailBody') as HTMLElement | null
  if (!body || !isMotionEnabled()) {
    void ctx.openDetail('deity', next.id, { pushHistory: false })
    return
  }
  deityStepBusy = true
  animateDeityDossierTurn(
    body,
    delta > 0 ? 1 : -1,
    () => ctx.openDetail('deity', next.id, { pushHistory: false }),
    () => { deityStepBusy = false }
  )
}
