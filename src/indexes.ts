import { fold } from './normalize'

export interface RuleEntry {
  id: string
  kind: 'rulecard' | 'magicrule'
  title: string
  subtitle: string
  hay: string
}

export interface ProgressionEntry {
  name: string
  rank: string
  records: any[]
  levelsText?: string
  summary?: string
  hay?: string
}

export function buildReferenceIndexes(data: any) {
  const survivalCards: any[] = data.survivalCards || []
  const borderlandsGuide: any[] = data.borderlandsGuide || []
  const condSearch = new Map<string, string>(
    data.conditions.map((c: any) => [c.id, fold([c.name, c.text, ...c.chips].join(' '))])
  )
  const deitySearch = new Map<string, string>(
    data.deities.map((d: any) => [
      d.id,
      fold([d.name, d.epithets, d.domains, d.faithGroup, d.summary, ...(d.lore || []), d.worshipers, d.cults, d.symbols, d.appearance, d.relations].join(' '))
    ])
  )
  const ruleEntries: RuleEntry[] = [
    ...data.combatCards.map((c: any) => ({ id: c.id, kind: 'rulecard' as const, title: c.title, subtitle: c.subtitle, hay: fold([c.title, c.subtitle, ...c.items.flat()].join(' ')) })),
    ...survivalCards.map((c: any) => ({ id: c.id, kind: 'rulecard' as const, title: c.title, subtitle: c.subtitle, hay: fold([c.title, c.subtitle, ...c.items.flat()].join(' ')) })),
    ...data.magicRules.map((m: any) => ({ id: m.id, kind: 'magicrule' as const, title: m.name, subtitle: m.source || ('Правила магии · с. ' + m.page), hay: fold(m.name + ' ' + m.text) }))
  ]
  const traps: any[] = data.traps || []
  const monsters: any[] = data.monsters || []
  const trapSearch = new Map<string, string>(
    traps.map((t: any) => [t.id, fold([t.name, t.categoryLabel, t.lethality, t.summary, t.text, t.source].join(' '))])
  )
  const monsterSearch = new Map<string, string>(
    monsters.map((m: any) => [m.id, fold([m.name, m.description || '', m.source].join(' '))])
  )
  const guideSearch = new Map<string, string>(
    borderlandsGuide.map((g: any) => [g.id, fold([g.title, g.subtitle, ...g.items.flat()].join(' '))])
  )
  return { survivalCards, borderlandsGuide, condSearch, deitySearch, trapSearch, monsterSearch, ruleEntries, guideSearch }
}

const SPELL_RANK_ORDER: Readonly<Record<string, number>> = { 'Новичок': 1, 'Эксперт': 2, 'Мастер': 3 }

export function buildProgressionIndexes(records: any[]) {
  const pathIndex = new Map<string, ProgressionEntry>()
  const traditionIndex = new Map<string, ProgressionEntry>()

  for (const r of records) {
    if (r.path) {
      let entry = pathIndex.get(r.path)
      if (!entry) {
        entry = { name: r.path, rank: r.pathRank || '', records: [] }
        pathIndex.set(r.path, entry)
      }
      if (!entry.rank && r.pathRank) entry.rank = r.pathRank
      entry.records.push(r)
    }
    if (r.tradition) {
      let entry = traditionIndex.get(r.tradition)
      if (!entry) {
        entry = { name: r.tradition, rank: '', records: [] }
        traditionIndex.set(r.tradition, entry)
      }
      entry.records.push(r)
    }
  }

  const pathList = [...pathIndex.values()].map(p => {
    p.records.sort((a, b) => (a.minimumLevel ?? 99) - (b.minimumLevel ?? 99) || a.name.localeCompare(b.name, 'ru'))
    const lvls = [...new Set<number>(p.records.map(r => r.minimumLevel).filter((v): v is number => v != null))].sort((a, b) => a - b)
    if (!p.rank && lvls.length) p.rank = lvls[0] <= 2 ? 'Новичок' : lvls[0] <= 6 ? 'Эксперт' : 'Мастер'
    p.levelsText = lvls.length ? lvls.join(', ') : '—'
    p.hay = fold(p.name + ' ' + p.rank + ' ' + p.records.map(r => r.name).join(' '))
    return p
  }).sort((a, b) => a.name.localeCompare(b.name, 'ru'))

  const traditionList = [...traditionIndex.values()].map(t => {
    const rankOrd = (r: any) => r.kind === 'Талант' ? 0 : (SPELL_RANK_ORDER[r.rank] || 4)
    t.records.sort((a, b) => rankOrd(a) - rankOrd(b) || a.name.localeCompare(b.name, 'ru'))
    const spells = t.records.filter(r => r.kind === 'Заклинание').length
    const talents = t.records.filter(r => r.kind === 'Талант').length
    t.summary = [spells ? `${spells} закл.` : '', talents ? `${talents} тал.` : ''].filter(Boolean).join(' · ')
    t.hay = fold(t.name + ' ' + t.records.map(r => r.name).join(' '))
    return t
  }).sort((a, b) => a.name.localeCompare(b.name, 'ru'))

  return { pathIndex, traditionIndex, pathList, traditionList }
}
