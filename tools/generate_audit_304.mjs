import fs from 'node:fs'
import path from 'node:path'
import JSZip from 'jszip'

const ROOT = path.resolve(import.meta.dirname, '..')
// Read the clean 3.0.3 pack (v1.2.0) as the exact baseline
const zip = await JSZip.loadAsync(fs.readFileSync(path.join(ROOT, 'private/Shadow-RU.gpack')))
const records = (await zip.file('ru/records.jsonl').async('string')).split('\n').map(JSON.parse)
const ref = JSON.parse(await zip.file('ru/reference.json').async('string'))

const recById = new Map(records.map(r => [r.id, r]))
const eqById = new Map(ref.equipment.map(e => [e.id, e]))
const mrById = new Map(ref.magicRules.map(m => [m.id, m]))

const recordPatches = {}
const equipmentPatches = {}
const equipmentFullPatches = {}
const magicRulePatches = {}

function patchRecord(id, patch) {
  if (!recById.has(id)) throw Error('Unknown record id: ' + id)
  recordPatches[id] = { ...(recordPatches[id] || {}), ...patch }
}
function patchEquip(id, patch, fullPatch) {
  if (!eqById.has(id)) throw Error('Unknown equipment id: ' + id)
  equipmentPatches[id] = { ...(equipmentPatches[id] || {}), ...patch }
  if (fullPatch) equipmentFullPatches[id] = { ...(equipmentFullPatches[id] || {}), ...fullPatch }
}
function patchMagicRule(id, patch) {
  if (!mrById.has(id)) throw Error('Unknown magicRule id: ' + id)
  magicRulePatches[id] = { ...(magicRulePatches[id] || {}), ...patch }
}

const capFirst = s => {
  const t = String(s || '').trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t
}

// ---------------------------------------------------------------------------
// 1. MAGIC RULES: remove leaked dev note, trim trailing spaces, explicit core source
// ---------------------------------------------------------------------------
for (const m of ref.magicRules) {
  const patch = {}
  if (!m.source) patch.source = 'Тень Странного Волшебника'
  let nextText = String(m.text || '').trim()
  if (m.id === '217841ffbe36') {
    nextText = nextText.replace(/\s*Сохранить также три индивидуальных требования к сотворению\.?\s*$/i, '').trim()
  }
  if (nextText !== m.text) patch.text = nextText
  if (Object.keys(patch).length) patchMagicRule(m.id, patch)
}

// ---------------------------------------------------------------------------
// 2. EQUIPMENT: unify rarity, localize Ambrosia source, capitalize descriptions
// ---------------------------------------------------------------------------
let exoticFixed = 0
let capEquipCount = 0
for (const e of ref.equipment) {
  const patch = {}
  const full = ref.equipmentFull[e.id]
  let fullPatch = null

  if (e.rarity === 'Экзотич.') {
    patch.rarity = 'Экзотическая'
    exoticFixed++
  }
  if (e.id === '9ef9eb1383ba') {
    // Благословенный символ Владыки Смерти (Владыка Смерти, с. 16: РЕДКИЕ, 15 зм)
    patch.rarity = 'Редкая'
  }
  if (e.source === 'Rage of the Goblin King VIII: Fear and Loathing in Goblin City') {
    patch.source = 'Ярость Короля гоблинов VIII — Страх и ненависть в Городе гоблинов'
    fullPatch = { ...(fullPatch || {}), source: patch.source }
  }

  // Capitalize supplement descriptions starting lowercase
  if (e.text && /^\s*[а-яё]/.test(e.text) && e.text.length > 25) {
    patch.text = capFirst(e.text)
    if (full?.paragraphs?.length && /^\s*[а-яё]/.test(full.paragraphs[0])) {
      fullPatch = { ...(fullPatch || {}), paragraphs: [capFirst(full.paragraphs[0]), ...full.paragraphs.slice(1)] }
    }
    capEquipCount++
  }

  // Capitalize sentence after stats summary period on 9 supplement armors (e.g. "Защита 13 или +2. феи...")
  const armorIds = new Set(['3c08951e84ff', '008adee6d954', '68d56eee6a46', 'dac0e385d03c', 'f1ac50c89ccb', '1306c9fd874b', 'e45723dd90cf', '642b159ddf2d', 'd65590a1af25'])
  if (armorIds.has(e.id)) {
    const fixArmor = s => String(s || '').replace(/(\.\s+)([а-яё])/, (_, pre, ch) => pre + ch.toUpperCase())
    const fixedText = fixArmor(patch.text || e.text)
    if (fixedText !== e.text) patch.text = fixedText
    if (full?.paragraphs?.length) {
      const nextP = full.paragraphs.map(fixArmor)
      if (nextP.join('\n') !== full.paragraphs.join('\n')) {
        fullPatch = { ...(fullPatch || {}), paragraphs: nextP }
      }
    }
  }

  // Format Орех дикого зверя stat block neatly into a second paragraph
  if (e.id === '05be560b14e3') {
    const p0 = capFirst((full?.paragraphs || [e.text]).join(' '))
    const idx = p0.indexOf('Защита:')
    if (idx > 0) {
      const body = p0.slice(0, idx).trim()
      const stats = p0.slice(idx).trim().replace(/([^.])$/, '$1.')
      patch.text = body + ' ' + stats
      fullPatch = { ...(fullPatch || {}), paragraphs: [body, stats] }
    }
  }

  if (Object.keys(patch).length || fullPatch) patchEquip(e.id, patch, fullPatch)
}

// ---------------------------------------------------------------------------
// 3. RECORDS: 8 missing primary effect tags, 4 OCR/punctuation fixes, 1 action case fix
// ---------------------------------------------------------------------------
const addTags = {
  'edd5a9186fee': ['Призыв', 'Лечение', 'Снятие состояний', 'Усиление', 'Особое'],
  '28eb582075b7': ['Создание', 'Телепортация', 'Особое'],
  'd3926fd6eacc': ['Урон', 'Контроль', 'Обнаружение'],
  '4e415fc2cb6a': ['Урон', 'Контроль', 'Ослабление'],
  'a8f1f9662801': ['Урон', 'Урон со временем', 'Контроль', 'Ослабление', 'Область', 'Несколько целей', 'Призыв'],
  '96efe22e0806': ['Изменение облика', 'Лечение', 'Мобильность', 'Усиление'],
  '5e271bef4574': ['Призыв', 'Урон', 'Контроль', 'Ослабление'],
  'ee152b203b63': ['Контроль', 'Урон', 'Область', 'Ослабление', 'Телепортация', 'Невидимость']
}
for (const [id, tags] of Object.entries(addTags)) {
  patchRecord(id, { tags, semanticTagsReviewed: true, tagsReviewed: true })
}

// OCR & punctuation fixes on 4 records
const rAa2 = recById.get('aa2cd1fdcaa9')
const pAa2 = rAa2.paragraphs.map(p => p.replace('. иллюзия использует', '. Иллюзия использует'))
patchRecord('aa2cd1fdcaa9', { paragraphs: pAa2, readingParagraphs: pAa2 })

const r94f = recById.get('94f2678d084f')
const p94f = r94f.paragraphs.map(p => p.replace('. любое коснувшееся', '. Любое коснувшееся'))
patchRecord('94f2678d084f', { paragraphs: p94f, readingParagraphs: p94f })

const rA57 = recById.get('a572d204aebd')
const pA57 = rA57.paragraphs.map(p => p.replaceAll('з.м..', 'з.м.'))
patchRecord('a572d204aebd', { paragraphs: pA57, readingParagraphs: pA57 })

const p14c = [
  'Мерцающая искра появляется в области и даёт слабый свет до конца вашего следующего хода. До этого момента можно действием продлить эффект до конца своего следующего хода; повторяйте сколько угодно. При первом продлении свет становится тусклым, при втором — ярким. По завершении искра взрывается, нанося урон каждому существу и предмету в пределах 5 ярдов от области. Урон зависит от числа раундов существования искры:',
  'Раунды и урон: 1 раунд — 2к6; 2 раунда — 6к6; 3 и более — 10к6.'
]
patchRecord('14c169297f4b', { paragraphs: p14c, readingParagraphs: p14c })

// Action case normalization
patchRecord('3a9791082f0c', { action: 'Действие / Реакция' })

const out = {
  version: '3.0.4',
  packVersion: '1.3.0',
  recordPatches,
  equipmentPatches,
  equipmentFullPatches,
  magicRulePatches
}

fs.writeFileSync(path.join(ROOT, 'private/audit-304.json'), JSON.stringify(out, null, 2) + '\n', 'utf8')
console.log('Generated private/audit-304.json:')
console.log('  recordPatches:', Object.keys(recordPatches).length)
console.log('  equipmentPatches:', Object.keys(equipmentPatches).length, '(exotic unified:', exoticFixed, ', capitalized:', capEquipCount, ')')
console.log('  equipmentFullPatches:', Object.keys(equipmentFullPatches).length)
console.log('  magicRulePatches:', Object.keys(magicRulePatches).length)
