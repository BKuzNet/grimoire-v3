import { EQ_CAT_MAP, EQ_PROP_NAMES } from './constants'
import { fold } from './normalize'

export interface EquipmentEntry {
  id: string
  name: string
  category: string
  text: string
  rarity?: string
  source?: string
  price?: string
  copper?: number | null
  special?: boolean
  page?: number
  reference?: string
}

export interface EquipmentFullEntry {
  base?: string
  stats?: string
  paragraphs?: string[]
  rules?: string[]
}

export function eqGroupOf(cat: string): string {
  if (cat.startsWith('Оружие:')) return 'Оружие'
  if (cat.startsWith('Эликсиры,')) return 'Зелья'
  if (cat.startsWith('Безделушки:')) return 'Безделушки'
  return EQ_CAT_MAP[cat] || 'Особые средства'
}

export function eqInGroup(
  entry: EquipmentEntry,
  group: string,
  allEquipment: EquipmentEntry[],
  equipmentFull: Record<string, EquipmentFullEntry | undefined>
): boolean {
  const cat = eqGroupOf(entry.category)
  const name = entry.name
  if (group === 'Лечение') return /^(Эликсир (исцеления|здоровья)|Противоядие|Припарка|Набор целителя|Свеча восстановления)$/.test(name)
  if (group === 'Свет') return /^(Свеча |Свечи,|Факелы,|Фонарь$|Масло,|Огниво$|Дьявольские палочки,|Светящаяся сфера$)/.test(name)
  if (group === 'Свитки') return cat === 'Зелья' && /^(Свиток|Надпись) /.test(name)
  if (group === 'Щиты') return /^(щит |щит$|башенный щит$)/i.test(name)
  if (group === 'Зелья') return cat === group && !/^(Свиток|Надпись) /.test(name)
  const base = equipmentFull[entry.id]?.base
  return cat === group || (!!base && allEquipment.some(x => x.name === base && eqGroupOf(x.category) === group))
}

const REQ_LABELS: Readonly<Record<string, string>> = {
  'С': 'Сила', 'Л': 'Ловкость', 'И': 'Интеллект', 'В': 'Воля'
}

export function expandReq(text: unknown): string {
  return String(text || '').replace(/(^|[\s;,(])([СЛИВ])\s*(\d+)/g, (_, b: string, a: string, v: string) => b + (REQ_LABELS[a] || a) + ' ' + v)
}

function normEqCompare(s: string): string {
  return (s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function isEquipmentTextRedundant(text: string, paragraphs: readonly string[] = []): boolean {
  const t = normEqCompare(text)
  if (!t || !paragraphs.length) return false
  const joined = normEqCompare(paragraphs.join(' '))
  if (!joined) return false
  if (t === joined || joined.includes(t)) return true
  const tw = t.split(' ').filter(w => w.length > 2)
  if (tw.length >= 6) {
    const jw = new Set(joined.split(' ').filter(w => w.length > 2))
    const hit = tw.filter(w => jw.has(w)).length
    if (hit / tw.length >= 0.85) return true
  }
  return false
}

export function formatEquipmentParagraphs(paragraphs: readonly string[] = []): string[] {
  const out: string[] = []
  for (const raw of paragraphs) {
    const text = (raw || '').trim()
    if (!text) continue
    // Split dense relic blocks before named properties like "Питание солнцем (Магическое):"
    const parts = text.split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z][^.:;\n]{2,55}\s*\((?:Магическ(?:ое|ий|ая)|Особое|Пассивно|Реакция|Действие)\)\s*:)/)
    for (const part of parts) {
      const clean = part.trim()
      if (clean) out.push(clean)
    }
  }
  return out
}

export function buildEquipmentIndexes(
  allEquipment: EquipmentEntry[],
  equipmentFull: Record<string, EquipmentFullEntry | undefined>
): { propsCache: Map<string, string[]>; searchIndex: Map<string, string> } {
  const propsCache = new Map<string, string[]>()
  const searchIndex = new Map<string, string>()

  for (const e of allEquipment) {
    const full = equipmentFull[e.id]
    const base = full?.base ? allEquipment.find(x => x.name === full.base) : undefined
    const text = fold(e.text + ' ' + (base?.text || ''))
    const armor = e.category === 'Доспехи и щиты' || base?.category === 'Доспехи и щиты'
    const props = EQ_PROP_NAMES.filter(name => {
      if (['Легкие доспехи', 'Средние доспехи', 'Тяжелые доспехи'].includes(name)) return armor && text.includes(fold(name.split(' ')[0]))
      if (name === 'Щит') return e.name === 'Щит' || base?.name === 'Щит'
      if (name === 'Башенный щит') return e.name === 'Башенный щит'
      if (name === 'Боеприпасы') return /боеприпас|стрела|болт|пуля|дротик|камень/.test(text)
      if (name === 'Медленное' && /без\s*[«"]?(?:свойства\s*[«"]?)?медленное/.test(text)) return false
      return text.includes(fold(name))
    })
    propsCache.set(e.id, props)
    searchIndex.set(
      e.id,
      fold([e.name, e.category, e.rarity, e.source, expandReq(e.text), full?.stats, ...(full?.paragraphs || []), ...props].join(' '))
    )
  }

  return { propsCache, searchIndex }
}
