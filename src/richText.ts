import { esc } from './constants'
import { rollDiceExpr } from './dice'
import { expandReq } from './equipmentUtils'
import { animateDiceResult } from './motion'

interface TermSpec {
  id: string
  kind: string
  pat: string
  svg?: string
}

interface RichEngineInput {
  conditions: Array<{ id: string; pattern: string; svg?: string }>
  equipmentRules: Record<string, { terms?: string[] }>
  deities: Array<{ id: string; name: string }>
  deityAliases?: Array<{ id: string; term: string }>
}

const DICE_RE = /(^|[^А-ЯЁа-яё0-9])(\d{0,2}[кКdD](?:4|6|8|10|12|20|100)(?:\s*[+−-]\s*\d+)?)(?=$|[^А-ЯЁа-яё0-9])/gu
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const eqKey = (s: string) => String(s).toLocaleLowerCase('ru').replaceAll('ё', 'е')

export function diceText(text: unknown): string {
  let out = ''
  let at = 0
  const s = String(text || '')
  for (const m of s.matchAll(DICE_RE)) {
    const start = (m.index ?? 0) + m[1].length
    const expr = m[2]
    const cntStr = expr.match(/^(\d*)/)?.[1] || ''
    const cnt = cntStr ? Number(cntStr) : 1
    if (cnt < 1 || cnt > 30) continue
    out += esc(s.slice(at, start))
    out += `<button type="button" class="dice-link" data-roll-expr="${esc(expr)}" title="Бросить ${esc(expr)}">${esc(expr)}</button>`
    at = start + expr.length
  }
  return out + esc(s.slice(at))
}

export function showRollBar(barEl: HTMLElement | null, expr: string): void {
  const res = rollDiceExpr(expr)
  if (!res || !barEl) return
  barEl.hidden = false
  barEl.innerHTML = `<div>Бросок: <strong class="roll-num">${res.total}</strong> <span class="tiny muted">(${esc(res.detail)})</span></div>
   <div class="roll-bar-actions">
    <button type="button" data-roll-expr="${esc(expr)}">Ещё раз</button>
    <button type="button" data-hide-roll-bar="${barEl.id}" aria-label="Скрыть">×</button>
   </div>`
  const m = expr.match(/^(\d*)[кКdD](\d+)/)
  const count = m && m[1] ? Number(m[1]) : 1
  const sides = m ? Number(m[2]) : 6
  const isSingleD20 = count === 1 && sides === 20
  const maxRaw = count * sides
  const isCrit = isSingleD20 ? res.rolls[0] === 20 : res.rolls.reduce((a, b) => a + b, 0) === maxRaw && sides >= 6
  const isFumble = isSingleD20 ? res.rolls[0] === 1 : false
  animateDiceResult(barEl.querySelector<HTMLElement>('.roll-num'), barEl, res.total, { sides, count, isCrit, isFumble })
}

export function createRichTextEngine(
  data: RichEngineInput,
  condById: Map<string, { svg?: string }>,
  deityById: Map<string, unknown>,
  recChildren: Map<string, Array<{ name: string }>>
) {
  const extraTermList: TermSpec[] = [
    { id: 'luck', kind: 'magicrule', pat: 'завершается удачей' },
    { id: 'wild', kind: 'wild', pat: 'дикой маги[а-яё]*' },
    { id: 'rule21', kind: 'magicrule', pat: '(?:частичн[а-яё]*|полн[а-яё]*) укрыти[а-яё]*' },
    ...data.conditions.map(c => ({ id: c.id, kind: 'cond', svg: c.svg, pat: c.pattern })),
    { id: 'condition9', kind: 'cond', svg: condById.get('condition9')?.svg, pat: 'отравлени[а-яё]*' },
    { id: 'condition6', kind: 'cond', svg: condById.get('condition6')?.svg, pat: 'обездвиживани[а-яё]*' },
    { id: 'condition5', kind: 'cond', svg: condById.get('condition5')?.svg, pat: 'испуг(?:а|у|ом|е)?' }
  ]

  const richRe = new RegExp('(^|[^А-ЯЁа-яё0-9])(' + extraTermList.map(t => t.pat).join('|') + ')(?=$|[^А-ЯЁа-яё0-9])', 'giu')

  function findRichTarget(word: string): TermSpec | null {
    const low = word.toLocaleLowerCase('ru')
    for (const t of extraTermList) {
      if (new RegExp('^(' + t.pat + ')$', 'iu').test(low)) return t
    }
    return null
  }

  function richText(text: unknown): string {
    const raw = String(text || '')
    let out = ''
    let at = 0
    for (const m of raw.matchAll(richRe)) {
      const start = (m.index ?? 0) + m[1].length
      const word = m[2]
      const target = findRichTarget(word)
      if (!target) continue
      out += diceText(raw.slice(at, start))
      const ico = target.svg ? `<svg class="inline-cond-ico" viewBox="0 0 64 64" aria-hidden="true">${target.svg}</svg>` : ''
      out += `<button type="button" class="term-link" data-open-kind="${target.kind}" data-open-id="${esc(target.id)}">${ico}${esc(word)}</button>`
      at = start + word.length
    }
    return out + diceText(raw.slice(at))
  }

  const eqTermMap = new Map<string, { kind: string; id: string }>()
  for (const [id, rule] of Object.entries(data.equipmentRules)) {
    for (const term of (rule.terms || [])) eqTermMap.set(eqKey(term), { kind: 'eqrule', id })
  }
  const eqRuleRe = !eqTermMap.size
    ? /(?!) /gu
    : new RegExp('(^|[^А-ЯЁа-яё0-9])(' + [...eqTermMap.keys()].sort((a, b) => b.length - a.length).map(x => escRe(x).replaceAll('е', '[её]')).join('|') + ')(?=$|[^А-ЯЁа-яё0-9])', 'giu')

  function richEquipmentText(text: unknown): string {
    const expanded = expandReq(text)
    let out = ''
    let at = 0
    for (const m of expanded.matchAll(eqRuleRe)) {
      const start = (m.index ?? 0) + m[1].length
      const word = m[2]
      const target = eqTermMap.get(eqKey(word))
      if (!target) continue
      out += richText(expanded.slice(at, start))
      out += `<button type="button" class="term-link" data-open-kind="eqrule" data-open-id="${esc(target.id)}">${esc(word)}</button>`
      at = start + word.length
    }
    return out + richText(expanded.slice(at))
  }

  const deityMentions: Array<[string, string]> = [...(data.deityAliases || []), ...data.deities.map(d => ({ id: d.id, term: d.name }))]
    .filter(x => deityById.has(x.id) && x.term)
    .sort((a, b) => b.term.length - a.term.length)
    .map(x => [x.id, escRe(x.term)])

  const deityLinkRe = !deityMentions.length
    ? /(?!) /gu
    : new RegExp('(^|[^А-ЯЁа-яё])(' + deityMentions.map(x => x[1]).join('|') + ')(?=$|[^А-ЯЁа-яё])', 'gu')

  function richDeityRelations(text: unknown, selfId: string, allowRich = false): string {
    const raw = String(text || '')
    let out = ''
    let at = 0
    for (const m of raw.matchAll(deityLinkRe)) {
      const start = (m.index ?? 0) + m[1].length
      const word = m[2]
      const match = deityMentions.find(([, pat]) => new RegExp('^(' + pat + ')$', 'u').test(word))
      if (!match || !deityById.has(match[0]) || match[0] === selfId || (word === 'Смерти' && raw.slice(0, start).endsWith('до '))) continue
      out += allowRich ? richText(raw.slice(at, start)) : esc(raw.slice(at, start))
      out += `<button type="button" class="term-link" data-open-kind="deity" data-open-id="${match[0]}">${esc(word)}</button>`
      at = start + word.length
    }
    return out + (allowRich ? richText(raw.slice(at)) : esc(raw.slice(at)))
  }

  function readableDescription(r: { id: string; readingParagraphs?: string[]; paragraphs?: string[] }): string {
    let listOpen = false
    let tableOpen = false
    const paragraphs = (r.readingParagraphs || r.paragraphs || []).flatMap(p => {
      const header = p.match(/((?:\d+)?[Кк](\d+))\s+(РЕЗУЛЬТАТ|ЭФФЕКТ)\s+(?=1(?:[–—-]\d+)?\s)/)
      if (!header || header.index === undefined) return [p]
      const rest = p.slice(header.index + header[0].length)
      const rows = [...rest.matchAll(/(?:^|\s)(\d{1,2}(?:[–—-]\d{1,2})?)\s+(?=[А-ЯЁ])/g)]
      let next = 1
      for (const row of rows) {
        const range = row[1].split(/[–—-]/).map(Number)
        if (range[0] !== next) return [p]
        next = (range[1] || range[0]) + 1
      }
      if (next !== Number(header[2]) * Number(header[1].match(/^\d+/)?.[0] || 1) + 1) return [p]
      const result: string[] = []
      if (header.index) result.push(p.slice(0, header.index).trim())
      result.push(header[1] + ' ' + header[3])
      rows.forEach((row, i) => result.push(rest.slice(row.index ?? 0, i + 1 < rows.length ? (rows[i + 1].index ?? rest.length) : rest.length).trim()))
      return result
    })
    const children = recChildren.get(r.id) || []
    const content = paragraphs.map(paragraph => {
      let tablePrefix = ''
      const header = paragraph.match(/^((?:\d+)?к\d+|ИТОГ)\s+(РЕЗУЛЬТАТ|ЭФФЕКТ)$/i)
      if (header) {
        tablePrefix = listOpen ? '</ul>' : ''
        listOpen = false
        tableOpen = true
        return tablePrefix + `<div class="results-wrap"><table class="results-table"><thead><tr><th scope="col">${esc(header[1])}</th><th scope="col">${esc(header[2])}</th></tr></thead><tbody>`
      }
      if (tableOpen) {
        const row = paragraph.match(/^(\d{1,2}(?:[–—-]\d{1,2})?(?:\s+или\s+(?:меньше|больше|ниже))?)\s+(.+)$/)
        if (row) return `<tr><th scope="row">${esc(row[1])}</th><td>${richText(row[2])}</td></tr>`
        tablePrefix = '</tbody></table></div>'
        tableOpen = false
      }
      if (/^[•●]\s*/.test(paragraph)) {
        const prefix = tablePrefix + (listOpen ? '' : '<ul>')
        listOpen = true
        return prefix + paragraph.split(/\s*[•●]\s*/).filter(Boolean).map(p => `<li>${richText(p)}</li>`).join('')
      }
      const prefix = tablePrefix + (listOpen ? '</ul>' : '')
      listOpen = false
      const pieces = paragraph.split(/\s*[•●]\s*/).filter(Boolean)
      if (pieces.length > 1) return prefix + `<p>${richText(pieces[0])}</p><ul>${pieces.slice(1).map(p => `<li>${richText(p)}</li>`).join('')}</ul>`
      const statPattern = /(?<!Естественная )(?=(?:Естественная Защита|Защита|Здоровье|Характеристики|Размер|Скорость|Невосприимчивость|Чувства|Ближняя атака[^:]{0,35}|Дальняя атака[^:]{0,35}):)/u
      const stats = paragraph.split(statPattern)
      if (stats.length >= 3) {
        return prefix + stats.map(t => {
          const m = t.match(/^([^:]+:)(.*)$/s)
          return m ? `<p class="stat-line"><strong>${esc(m[1])}</strong> ${richText(m[2].trim())}</p>` : `<p>${richText(t.trim())}</p>`
        }).join('')
      }
      const sentences = paragraph.split(/(?<=[.!?])\s+/)
      const blocks: string[] = []
      let block = ''
      for (const s of sentences) {
        if (block.length > 440) { blocks.push(block.trim()); block = '' }
        block += (block ? ' ' : '') + s
      }
      if (block) blocks.push(block.trim())
      return prefix + blocks.map(p => {
        const child = children.find(c => p.startsWith(c.name + ':'))
        if (child) return `<p class="ability-option"><strong>${esc(child.name)}:</strong> ${richText(p.slice(child.name.length + 1).trim())}</p>`
        return `<p>${richText(p)}</p>`
      }).join('')
    }).join('')
    return content + (listOpen ? '</ul>' : '') + (tableOpen ? '</tbody></table></div>' : '')
  }

  return { diceText, showRollBar, richText, richEquipmentText, richDeityRelations, readableDescription }
}
