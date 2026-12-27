import type { Reader } from './db'
import type { GrimoireState, FavoriteList } from './state'
import type { ProgressionEntry, RuleEntry } from './indexes'
import type { RelationKind } from './deityRelations'

export interface DetailRef {
  kind: string
  id: string
}

export interface DialogStackEntry extends DetailRef {
  scrollTop: number
}

export interface NavHistoryEntry {
  tab: GrimoireState['tab']
  refTab: GrimoireState['refTab']
  mapViewMode: 'map' | 'guide'
  catFilters: GrimoireState['catFilters']
  label: string
  reopenDetail?: DialogStackEntry | null
  dialogStack?: DialogStackEntry[]
}

export interface BrowseState {
  mode: 'paths' | 'traditions'
  tier: string
  search: string
  selected: string
}

export interface FavRemovedEntry {
  listId: string
  index: number
  label: string
  wasPinned: boolean
}

export interface CardPosition {
  pinned: boolean
  index: number
  count: number
  canMove: boolean
  note?: string
  max: number
  used: number
}

export interface ReaderGrids {
  record: (model: any) => void
  equip: (model: any) => void
  cond: (model: any) => void
  deity: (model: any) => void
  monster: (model: any) => void
  favorites: (model: any) => void
}

export interface ReaderContext {
  reader: Reader
  data: any
  assets: Record<string, string>
  native: Reader['native']

  // DOM helpers
  $: (id: string) => any
  assetUrl: (key: string) => string
  nativeHost: () => boolean

  // Fast lookup maps & indexes
  recById: Map<string, any>
  eqById: Map<string, any>
  condById: Map<string, any>
  deityById: Map<string, any>
  monsterById: Map<string, any>
  magicById: Map<string, any>
  effectCache: Map<string, string[]>
  recChildren: Map<string, any[]>
  eqPropsCache: Map<string, string[]>
  eqSearch: Map<string, string>
  survivalCards: any[]
  borderlandsGuide: any[]
  condSearch: Map<string, string>
  deitySearch: Map<string, string>
  monsterSearch: Map<string, string>
  ruleEntries: RuleEntry[]
  guideSearch: Map<string, string>
  pathIndex: Map<string, ProgressionEntry>
  traditionIndex: Map<string, ProgressionEntry>
  pathList: ProgressionEntry[]
  traditionList: ProgressionEntry[]

  // Pure/derived helpers
  eqInGroup: (entry: any, group: string) => boolean
  diceText: (text: string) => string
  showRollBar: (barEl: HTMLElement | null, expr: string) => void
  richText: (text: string) => string
  richEquipmentText: (text: string) => string
  richDeityRelations: (text: unknown, selfId: string, allowRich?: boolean) => string
  readableDescription: (record: any) => string
  buildPlainCopyText: (kind: string, id: string) => string

  // Persistent state & search
  state: GrimoireState
  defaultState: () => GrimoireState
  cleanState: (raw: unknown) => GrimoireState
  save: () => void
  showError: (error: unknown) => void
  matchingRecords: (q: string) => Set<string> | null
  isFetchingQuery: (q: string) => boolean

  // List & card helpers
  activeList: () => FavoriteList
  tagsOf: (r: any) => string[]
  isStarredInActive: (key: string) => boolean
  listsContaining: (key: string) => FavoriteList[]
  itemTitle: (key: string, list?: FavoriteList) => string
  card: (kind: string, r: any, position?: CardPosition, itemKey?: string) => any

  // React mounts & map viewer
  renderEffects: (opts: { selected: string[]; quick: readonly string[]; all: readonly string[]; expanded: boolean }) => void
  grids: ReaderGrids
  resetMapView: () => void
  initMapViewer: () => void
  selectMapLocation: (id: string, openSheet?: boolean, autoFocus?: boolean) => void

  // Runtime UI state (not persisted)
  catLimit: number
  monsterLimit: number
  tabScrolls: Record<GrimoireState['tab'], number>
  favRemovedInline: Map<string, FavRemovedEntry>
  dialogStack: DialogStackEntry[]
  navHistory: NavHistoryEntry[]
  currentDetail: DetailRef | null
  pendingImport: GrimoireState | null
  boonCount: number
  baneCount: number
  browseState: BrowseState
  compareA: DetailRef | null
  compareB: DetailRef | null
  visibleFavorites: string[]
  visibleMonsterIds: string[]
  lightboxGallery: string[]
  lightboxGalleryKind: 'monster' | 'deity'
  lightboxIndex: number
  deityGraphFilter: '' | RelationKind
  mapViewMode: 'map' | 'guide'
  catEffectsOpen: boolean
  combatRendered: boolean
  requestSerial: number

  // Cross-module actions (wired by boot)
  syncWakeLock: () => Promise<void>
  applyAppearance: () => void
  switchTab: (nextTab: GrimoireState['tab']) => void
  pushNavHistory: (entry: NavHistoryEntry) => void
  popNavHistory: () => boolean
  renderCurrentTab: () => void
  renderCatalogControls: () => void
  renderCatalog: (resetLimit?: boolean) => void
  renderRecentStrip: () => void
  renderCrossHints: (targetEl: HTMLElement, query: string, excludeSection: string) => void
  recordRecent: (kind: string, id: string) => void
  renderEquipmentControls: () => void
  renderEquipment: () => void
  renderConditions: () => void
  renderDeities: () => void
  renderPantheonRelationsDialog: () => void
  renderMonsters: (resetLimit?: boolean) => void
  updateBoonUI: () => void
  renderCombat: () => void
  renderGuide: () => void
  renderReference: () => void
  defaultMarkerCount: (key: string, list: FavoriteList) => number
  updateNavFavBadge: () => void
  renderFavorites: () => void
  toggleStar: (key: string, sourceBtn?: HTMLElement | null) => void
  openCustomDialog: (id: string) => void
  openTagEditor: (rid: string) => void
  openAssignLists: (itemKey: string) => void
  openDetail: (kind: string, id: string, opts?: { pushHistory?: boolean; scrollTop?: number; sourceEl?: HTMLElement | null; slideDir?: 'in' | 'back' }) => Promise<void>
  openArtLightbox: (title: string, src: string, note?: string, starKey?: string, sourceEl?: HTMLElement | null, description?: string, galleryIds?: string[], galleryIndex?: number, galleryKind?: 'monster' | 'deity') => void
  stepLightboxGallery: (delta: number) => void
  stepDeityDossier: (delta: number) => void
  openOmniSearch: (initial?: string) => void
  renderOmniResults: () => void
  openBrowse: (mode: 'paths' | 'traditions', selected?: string) => void
  renderBrowse: () => void
  updateCompareUI: () => void
  renderCompareDialog: () => void
  downloadJSON: (obj: unknown, filename: string) => void
  handleIncomingBackup: (raw: any, mode: string) => void
  applyImport: (mode: 'merge' | 'replace') => void
}
