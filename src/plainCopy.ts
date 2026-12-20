import { TRAP_LETHALITY_LABEL, groupOf } from './constants'
import { expandReq, formatEquipmentParagraphs, isEquipmentTextRedundant } from './equipmentUtils'
import type { FavoriteList } from './state'

export interface PlainCopyContext {
  recById: Map<string, any>
  eqById: Map<string, any>
  condById: Map<string, any>
  deityById: Map<string, any>
  trapById: Map<string, any>
  monsterById: Map<string, any>
  magicById: Map<string, any>
  equipmentFull: Record<string, any>
  equipmentRules: Record<string, any>
  packName: string
  activeList: () => FavoriteList
}

export function buildPlainCopyText(kind: string, id: string, ctx: PlainCopyContext): string {
  if (kind === 'record') {
    const r = ctx.recById.get(id)
    if (!r) return ''
    return [
      r.name,
      [r.tradition || r.path || r.ancestry || groupOf(r), r.rank, r.action].filter(Boolean).join(' · '),
      r.uses ? 'Применения: ' + r.uses : '',
      r.target ? 'Цель: ' + r.target : '',
      r.duration ? 'Длительность: ' + r.duration : '',
      '',
      ...(r.paragraphs || []),
      '',
      `Источник: ${r.source}, с. ${r.page || r.pdfPage || ''}`
    ].filter(x => x !== undefined && x !== '').join('\n')
  }
  if (kind === 'equip') {
    const e = ctx.eqById.get(id)
    const full = ctx.equipmentFull[id]
    if (!e) return ''
    const eqParas = formatEquipmentParagraphs(full?.paragraphs || [])
    const summaryLine = isEquipmentTextRedundant(e.text, eqParas) ? '' : expandReq(e.text)
    return [
      e.name,
      `${e.category} · ${e.price} · ${e.rarity}`,
      summaryLine,
      ...eqParas,
      '',
      `Источник: ${e.source || ctx.packName}, ${e.reference || 'с. ' + e.page}`
    ].filter(Boolean).join('\n')
  }
  if (kind === 'cond') {
    const c = ctx.condById.get(id)
    return c ? `${c.name}\n${c.text}\nИсточник: ${c.source}, с. ${c.page}` : ''
  }
  if (kind === 'deity') {
    const d = ctx.deityById.get(id)
    return d
      ? [
          d.name,
          `${d.epithets} (${d.domains})`,
          d.summary,
          ...(d.lore || []),
          `Кто почитает: ${d.worshipers}`,
          `Культы: ${d.cults}`,
          `Символы: ${d.symbols}`,
          `Облик: ${d.appearance}`,
          `Связи: ${d.relations}`,
          `Источники: ${d.sourcePages}`
        ].filter(Boolean).join('\n')
      : ''
  }
  if (kind === 'trap') {
    const t = ctx.trapById.get(id)
    return t
      ? [
          t.name,
          `${t.categoryLabel} · Опасность: ${TRAP_LETHALITY_LABEL[t.lethality] || t.lethality}`,
          t.summary,
          '',
          t.text,
          `Источник: ${t.source || ctx.packName}, с. ${t.bookPage || t.page || ''}`
        ].filter(x => x !== undefined && x !== '').join('\n')
      : ''
  }
  if (kind === 'monster') {
    const m = ctx.monsterById.get(id)
    return m ? `${m.name}\nИсточник: ${m.source || ctx.packName}, с. ${m.page || ''}` : ''
  }
  if (kind === 'custom') {
    const c = ctx.activeList().custom?.[id]
    return c ? `${c.name} (${c.category})\n${c.text}` : ''
  }
  if (kind === 'eqrule') {
    const r = ctx.equipmentRules[id]
    return r ? `${r.name}\n${r.paragraphs.join('\n')}` : ''
  }
  if (kind === 'magicrule') {
    const m = ctx.magicById.get(id)
    return m ? `${m.name}\n${m.text}\nОсновная книга, с. ${m.page}` : ''
  }
  return ''
}
