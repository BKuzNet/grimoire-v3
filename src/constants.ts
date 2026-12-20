export const STORAGE_KEY = 'shadow-grimoire-ux-v1'

export const TAGS: readonly string[] = [
  'Урон', 'Контроль', 'Лечение', 'Усиление', 'Ослабление', 'Область',
  'Физическая защита', 'Магическая защита', 'Мобильность', 'Призыв', 'Создание',
  'Рассеивание', 'Обнаружение', 'Невидимость', 'Телепортация', 'Полёт',
  'Снятие состояний', 'Возвращение к жизни', 'Несколько целей',
  'Урон со временем', 'Изменение облика', 'Особое'
]

export const QUICK_TAGS: readonly string[] = ['Урон', 'Контроль', 'Лечение', 'Усиление', 'Область']

export type ButtonTriple = readonly [value: string, full: string, short: string]

export const CAT_GROUPS: readonly ButtonTriple[] = [
  ['', 'Все', 'Все'],
  ['Заклинания', 'Заклинания', 'Закл.'],
  ['Традиции', 'Традиции', 'Трад.'],
  ['Пути', 'Пути', 'Пути'],
  ['Происхождения', 'Происхождения', 'Происх.'],
  ['Особые', 'Особые', 'Особ.']
]

export const USAGE_BTNS: readonly ButtonTriple[] = [
  ['', 'Все', 'Все'],
  ['Действие', 'Действие', 'Дейст.'],
  ['Реакция', 'Реакция', 'Реакц.'],
  ['Постоянно', 'Пассивно', 'Пасс.'],
  ['Ритуал', 'Ритуал', 'Ритуал'],
  ['По тексту', 'По тексту', 'Текст']
]

export const EQ_CAT_MAP: Readonly<Record<string, string>> = {
  'Доспехи и щиты': 'Доспехи',
  'Походные принадлежности': 'Поход',
  'Свет, лечение и особые средства': 'Особые средства',
  'Наборы и инструменты': 'Инструменты',
  'Одежда, аксессуары и протезы': 'Одежда',
  'Взрывчатка': 'Взрывчатка',
  'Реликвии': 'Реликвии',
  'Животные, транспорт и помощники': 'Транспорт и спутники'
}

export const EQ_GROUPS: readonly string[] = [
  'Оружие', 'Доспехи', 'Зелья', 'Поход', 'Щиты', 'Лечение', 'Свет',
  'Особые средства', 'Инструменты', 'Одежда', 'Взрывчатка',
  'Транспорт и спутники', 'Свитки', 'Безделушки', 'Реликвии'
]

export const EQ_PRIMARY_GROUPS: readonly string[] = ['Все', 'Оружие', 'Доспехи', 'Зелья']

export const EQ_PROP_NAMES: readonly string[] = [
  'Дробящее', 'Жестокое', 'Обезоруживающее', 'Легкое', 'Длинное', 'Крупное',
  'Проворное', 'Колющее', 'Режущее', 'Медленное', 'Перезарядка', 'Метательное',
  'Универсальное', 'Огнестрельное', 'Осечка', 'Боеприпасы',
  'Легкие доспехи', 'Средние доспехи', 'Тяжелые доспехи', 'Щит', 'Башенный щит'
]

export const ARMOR_PROPS: ReadonlySet<string> = new Set([
  'Легкие доспехи', 'Средние доспехи', 'Тяжелые доспехи', 'Щит', 'Башенный щит'
])

export const DEITY_GROUPS: readonly ButtonTriple[] = [
  ['', 'Все', 'Все'],
  ['Старая вера', 'Старая вера', 'Старая'],
  ['Церковь', 'Церковь', 'Церковь'],
  ['Запретные', 'Запретные', 'Запрет.'],
  ['Прочие', 'Прочие', 'Прочие']
]

export const TRAP_GROUPS: readonly ButtonTriple[] = [
  ['', 'Все', 'Все'],
  ['mechanical', 'Механические', 'Мех.'],
  ['magic', 'Магические', 'Магия'],
  ['natural', 'Природные', 'Природа'],
  ['terrain', 'Окружение', 'Окруж.'],
  ['zone', 'Зоны и места', 'Зоны']
]

export const TRAP_LETHALITY: readonly ButtonTriple[] = [
  ['', 'Любая опасность', 'Все'],
  ['low', 'Низкая', 'Низк.'],
  ['medium', 'Средняя', 'Средн.'],
  ['high', 'Высокая', 'Высок.'],
  ['deadly', 'Смертельная', 'Смерт.']
]

export const TRAP_LETHALITY_LABEL: Readonly<Record<string, string>> = {
  low: 'Низкая',
  medium: 'Средняя',
  high: 'Высокая',
  deadly: 'Смертельная'
}

const ESC_MAP: Readonly<Record<string, string>> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ESC_MAP[c] || c)
}

export function groupOf(r: { kind?: string; talentGroup?: string }): string {
  return r.kind === 'Заклинание' ? 'Заклинания' : (r.talentGroup || 'Традиции')
}

const RANK_WEIGHTS: Readonly<Record<string, number>> = { 'Новичок': 1, 'Эксперт': 2, 'Мастер': 3 }

export function rankWeight(r: { rank?: string; minimumLevel?: number | null }): number {
  return (r.rank ? RANK_WEIGHTS[r.rank] : undefined) || (r.minimumLevel != null ? r.minimumLevel : 99)
}
