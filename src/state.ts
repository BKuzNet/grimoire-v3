import { CAT_GROUPS, DEITY_GROUPS, EQ_GROUPS, EQ_PROP_NAMES, TAGS, TRAP_GROUPS, TRAP_LETHALITY, USAGE_BTNS } from './constants'

export interface CustomCard {
  id: string
  name: string
  category: string
  text: string
  uses: number
}

export interface FavoriteList {
  id: string
  name: string
  items: string[]
  pinned: string[]
  markersOn: boolean
  used: Record<string, number>
  maxOverrides: Record<string, number>
  notes: Record<string, string>
  custom: Record<string, CustomCard>
}

export interface GrimoireState {
  schema: 2
  theme: 'light' | 'dark'
  largeText: boolean
  keepAwake: boolean
  reduceMotion: boolean
  tab: 'catalog' | 'equipment' | 'reference' | 'favorites'
  refTab: 'conditions' | 'deities' | 'traps' | 'monsters' | 'combat' | 'map'
  lists: FavoriteList[]
  activeListId: string
  tagOverrides: Record<string, string[]>
  recent: string[]
  catFilters: {
    search: string
    groups: string[]
    actions: string[]
    tags: string[]
    tagMode: 'all' | 'any'
    tagsExpanded: boolean
    tradition: string
    path: string
    pathRank: string
    ancestry: string
    level: string
    kind: string
    rank: string
    source: string
    sort: 'name' | 'tradition' | 'rank'
  }
  eqFilters: {
    search: string
    groups: string[]
    quickExpanded: boolean
    category: string
    rarity: string
    kind: 'all' | 'mundane' | 'magic'
    source: string
    min: string
    max: string
    properties: string[]
    propMode: 'any' | 'all'
    sort: 'name' | 'priceAsc' | 'priceDesc'
  }
  refFilters: {
    condSearch: string
    deitySearch: string
    deityGroup: string
    trapSearch: string
    trapGroup: string
    trapLethality: string
    monsterSearch: string
    guideSearch: string
  }
  favFilters: {
    search: string
    type: '' | 'record' | 'equip' | 'cond' | 'deity' | 'trap' | 'monster' | 'custom'
    sort: 'order' | 'name' | 'kind'
  }
}

export function makeList(id: string, name: string, items: string[] = [], pinned: string[] = []): FavoriteList {
  const uniq = [...new Set(items)]
  return {
    id,
    name,
    items: uniq,
    pinned: [...new Set(pinned)].filter(k => uniq.includes(k)),
    markersOn: false,
    used: {},
    maxOverrides: {},
    notes: {},
    custom: {}
  }
}

export function defaultState(uiLang = 'ru'): GrimoireState {
  return {
    schema: 2,
    theme: 'light',
    largeText: false,
    keepAwake: false,
    reduceMotion: false,
    tab: 'catalog',
    refTab: 'conditions',
    lists: [makeList('main', uiLang === 'en' ? 'Main' : 'Основное')],
    activeListId: 'main',
    tagOverrides: {},
    recent: [],
    catFilters: {
      search: '', groups: [], actions: [], tags: [], tagMode: 'all', tagsExpanded: false,
      tradition: '', path: '', pathRank: '', ancestry: '', level: '', kind: '', rank: '', source: '', sort: 'name'
    },
    eqFilters: {
      search: '', groups: [], quickExpanded: false, category: '', rarity: '', kind: 'all',
      source: '', min: '', max: '', properties: [], propMode: 'any', sort: 'name'
    },
    refFilters: { condSearch: '', deitySearch: '', deityGroup: '', trapSearch: '', trapGroup: '', trapLethality: '', monsterSearch: '', guideSearch: '' },
    favFilters: { search: '', type: '', sort: 'order' }
  }
}

export function validItemKey(key: unknown, customMap: Record<string, unknown> = {}): key is string {
  if (typeof key !== 'string') return false
  const [kind, id] = key.split(':')
  if (!id || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) || key !== kind + ':' + id || Object.hasOwn(Object.prototype, id)) return false
  if (kind === 'record' || kind === 'equip' || kind === 'cond' || kind === 'deity' || kind === 'trap' || kind === 'monster') return true
  if (kind === 'custom') return Object.hasOwn(customMap, id)
  return false
}

export function cleanList(raw: any, fallbackId = 'list'): FavoriteList {
  const custom: Record<string, CustomCard> = Object.create(null)
  if (raw?.custom && typeof raw.custom === 'object') {
    for (const [cid, c] of Object.entries<any>(raw.custom)) {
      if (!c || typeof c.name !== 'string' || !c.name.trim()) continue
      const safeId = String(c.id || cid).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || ('c' + Math.random().toString(36).slice(2, 8))
      if (Object.hasOwn(Object.prototype, safeId)) continue
      custom[safeId] = {
        id: safeId,
        name: c.name.trim().slice(0, 100),
        category: ['Способность', 'Снаряжение', 'Правило', 'Заметка'].includes(c.category) ? c.category : 'Заметка',
        text: String(c.text || '').slice(0, 4000),
        uses: Number.isInteger(Number(c.uses)) && Number(c.uses) > 0 ? Math.min(20, Number(c.uses)) : 0
      }
    }
  }
  const items = [...new Set((Array.isArray(raw?.items) ? raw.items : []).filter((k: unknown) => validItemKey(k, custom)))] as string[]
  const pinned = [...new Set((Array.isArray(raw?.pinned) ? raw.pinned : []).filter((k: unknown) => typeof k === 'string' && items.includes(k)))] as string[]
  const used: Record<string, number> = {}
  const maxOverrides: Record<string, number> = {}
  const notes: Record<string, string> = {}
  for (const k of items) {
    const u = Number(raw?.used?.[k])
    if (Number.isInteger(u) && u >= 0 && u <= 20) used[k] = u
    const mx = Number(raw?.maxOverrides?.[k])
    if (Number.isInteger(mx) && mx >= 1 && mx <= 20) maxOverrides[k] = mx
    if (typeof raw?.notes?.[k] === 'string' && raw.notes[k].trim()) notes[k] = raw.notes[k].slice(0, 2000)
  }
  return {
    id: String(raw?.id || fallbackId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 50) || fallbackId,
    name: String(raw?.name || 'Список').trim().slice(0, 60) || 'Список',
    items,
    pinned,
    markersOn: !!raw?.markersOn,
    used,
    maxOverrides,
    notes,
    custom
  }
}

export function cleanState(raw: any, uiLang = 'ru'): GrimoireState {
  const d = defaultState(uiLang)
  if (!raw || typeof raw !== 'object') return d

  // Migrate v1 character-edition storage / backup seamlessly
  if (raw.schema !== 2 && raw.version === 1) {
    d.theme = raw.theme === 'dark' ? 'dark' : 'light'
    d.largeText = !!raw.largeText
    const favs = Array.isArray(raw.favorites)
      ? raw.favorites.filter((id: unknown) => validItemKey('record:' + id)).map((id: unknown) => 'record:' + id)
      : []
    d.lists = [makeList('main', uiLang === 'en' ? 'Main' : 'Основное', favs)]
    d.activeListId = 'main'
    if (raw.tagOverrides && typeof raw.tagOverrides === 'object') {
      for (const [id, tags] of Object.entries(raw.tagOverrides)) {
        if (validItemKey('record:' + id) && Array.isArray(tags)) {
          const valid = [...new Set(tags.filter((t: unknown): t is string => typeof t === 'string' && TAGS.includes(t)))]
          if (valid.length) d.tagOverrides[id] = valid
        }
      }
    }
    return d
  }

  d.theme = raw.theme === 'dark' ? 'dark' : 'light'
  d.largeText = !!raw.largeText
  d.keepAwake = !!raw.keepAwake
  d.reduceMotion = !!raw.reduceMotion
  d.tab = (['catalog', 'equipment', 'reference', 'favorites'] as const).includes(raw.tab) ? raw.tab : 'catalog'
  d.refTab = (['conditions', 'deities', 'traps', 'monsters', 'combat', 'map'] as const).includes(raw.refTab) ? raw.refTab : 'conditions'
  if (Array.isArray(raw.lists) && raw.lists.length) {
    const seen = new Set<string>()
    d.lists = raw.lists.map((l: any, i: number) => {
      const cleaned = cleanList(l, 'list' + (i + 1))
      while (seen.has(cleaned.id)) cleaned.id += '_' + i
      seen.add(cleaned.id)
      return cleaned
    })
  }
  d.activeListId = d.lists.some(l => l.id === raw.activeListId) ? raw.activeListId : d.lists[0].id
  if (raw.tagOverrides && typeof raw.tagOverrides === 'object') {
    for (const [id, tags] of Object.entries(raw.tagOverrides)) {
      if (validItemKey('record:' + id) && Array.isArray(tags)) {
        const valid = [...new Set(tags.filter((t: unknown): t is string => typeof t === 'string' && TAGS.includes(t)))]
        if (valid.length) d.tagOverrides[id] = valid
      }
    }
  }
  if (Array.isArray(raw.recent)) {
    d.recent = [...new Set(raw.recent.filter((k: unknown) => validItemKey(k)))].slice(0, 6) as string[]
  }

  const cf = raw.catFilters || {}
  d.catFilters.search = String(cf.search || '').slice(0, 160)
  d.catFilters.groups = [...new Set<string>((Array.isArray(cf.groups) ? cf.groups : []).filter((v: unknown): v is string => typeof v === 'string' && CAT_GROUPS.some(g => g[0] === v && !!v)))]
  d.catFilters.actions = [...new Set<string>((Array.isArray(cf.actions) ? cf.actions : []).filter((v: unknown): v is string => typeof v === 'string' && USAGE_BTNS.some(u => u[0] === v && !!v)))]
  d.catFilters.tags = [...new Set<string>((Array.isArray(cf.tags) ? cf.tags : []).filter((v: unknown): v is string => typeof v === 'string' && TAGS.includes(v)))]
  d.catFilters.tagMode = cf.tagMode === 'any' ? 'any' : 'all'
  d.catFilters.tagsExpanded = !!cf.tagsExpanded
  for (const k of ['tradition', 'path', 'pathRank', 'ancestry', 'level', 'kind', 'rank', 'source'] as const) {
    if (typeof cf[k] === 'string') d.catFilters[k] = cf[k].slice(0, 120)
  }
  d.catFilters.sort = (['name', 'tradition', 'rank'] as const).includes(cf.sort) ? cf.sort : 'name'

  const ef = raw.eqFilters || {}
  d.eqFilters.search = String(ef.search || '').slice(0, 160)
  d.eqFilters.groups = [...new Set<string>((Array.isArray(ef.groups) ? ef.groups.map((g: string) => g === 'Надписи' ? 'Свитки' : g) : []).filter((v: unknown): v is string => typeof v === 'string' && EQ_GROUPS.includes(v)))]
  d.eqFilters.quickExpanded = !!ef.quickExpanded
  for (const k of ['category', 'rarity', 'source', 'min', 'max'] as const) {
    if (typeof ef[k] === 'string') d.eqFilters[k] = ef[k].slice(0, 100)
  }
  d.eqFilters.kind = (['all', 'mundane', 'magic'] as const).includes(ef.kind) ? ef.kind : 'all'
  d.eqFilters.properties = [...new Set<string>((Array.isArray(ef.properties) ? ef.properties : []).filter((v: unknown): v is string => typeof v === 'string' && EQ_PROP_NAMES.includes(v)))]
  d.eqFilters.propMode = ef.propMode === 'all' ? 'all' : 'any'
  d.eqFilters.sort = (['name', 'priceAsc', 'priceDesc'] as const).includes(ef.sort) ? ef.sort : 'name'

  const rf = raw.refFilters || {}
  d.refFilters.condSearch = String(rf.condSearch || '').slice(0, 100)
  d.refFilters.deitySearch = String(rf.deitySearch || '').slice(0, 100)
  d.refFilters.deityGroup = DEITY_GROUPS.some(g => g[0] === rf.deityGroup) ? rf.deityGroup : ''
  d.refFilters.trapSearch = String(rf.trapSearch || '').slice(0, 100)
  d.refFilters.trapGroup = TRAP_GROUPS.some(g => g[0] === rf.trapGroup) ? rf.trapGroup : ''
  d.refFilters.trapLethality = TRAP_LETHALITY.some(g => g[0] === rf.trapLethality) ? rf.trapLethality : ''
  d.refFilters.monsterSearch = String(rf.monsterSearch || '').slice(0, 100)
  d.refFilters.guideSearch = String(rf.guideSearch || '').slice(0, 100)

  const ff = raw.favFilters || {}
  d.favFilters.search = String(ff.search || '').slice(0, 140)
  d.favFilters.type = (['', 'record', 'equip', 'cond', 'deity', 'trap', 'monster', 'custom'] as const).includes(ff.type) ? ff.type : ''
  d.favFilters.sort = (['order', 'name', 'kind'] as const).includes(ff.sort) ? ff.sort : 'order'
  return d
}
