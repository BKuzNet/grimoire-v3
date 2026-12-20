const DEITY_MENTIONS = [
  ['deity01', 'Владык[аиеуо][йм]?\\s+Смерти|(?<!до\\s)Смерти|Смертью|Смерть'],
  ['deity02', 'Ненавист[ьию]'],
  ['deity03', 'Бледн[а-яё]+\\s+Госпож[а-яё]+'],
  ['deity04', 'Нужд[аыеуо][й]?'],
  ['deity05', 'Бедстви[еяюй][м]?'],
  ['deity06', 'Матер[ьию]-Солнц[аеу]|Мать-Солнце|Солнц[аеу]'],
  ['deity07', 'Сестр[аыеуо][й]?-Лун[аыеуо][й]?|Луной|Луну|Луны|Луна'],
  ['deity08', 'Отц[аеуо][м]?-Неб[аеуо][м]?|Отец-Небо'],
  ['deity09', 'Драконус[аеуо]?[м]?'],
  ['deity10', 'Океанус[аеуо]?[м]?'],
  ['deity11', 'Дед[аеуо]?[м]?-Дерев[аеуо][м]?|Дед-Дерево'],
  ['deity12', 'Бабушк[аиеуо][й]?-Спор[аыеуо][й]?'],
  ['deity13', 'Рогат[а-яё]+\\s+владык[а-яё]+|Рогатым'],
  ['deity14', 'Дик[а-яё]+\\s+женщин[а-яё]+'],
  ['deity15', 'Урбанус[аеуо]?[м]?'],
  ['deity16', 'Разгул[аеуо]?[м]?'],
  ['deity17', 'Судьб[аыеу]'],
  ['deity18', 'Слеп[а-яё]+'],
  ['deity19', 'Абраксус[аеуо]?[м]?'],
  ['deity20', 'Фетч[аеуо]?[м]?'],
  ['deity21', 'Каэн[аеуо]?[м]?'],
  ['deity22', 'Всевышн[а-яё]+'],
  ['deity23', 'Абаддон[аеуо]?[м]?'],
  ['deity24', 'Противник[аеуо]?[м]?'],
  ['deity25', 'Древни[хм]|Древние']
];
// Resolve inflected names at pack creation. Only literal aliases enter the client.
export function deityLinks(data){
 const aliases={}
 const idSet=new Set(data.deities.map(d=>d.id))
 const texts=[...data.deities.flatMap(d=>[d.relations,d.summary,d.cults,d.appearance,d.worshipers,d.domains,d.epithets]),...data.borderlandsGuide.flatMap(d=>d.items.flat())]
 for(const [id,pattern] of DEITY_MENTIONS){
   if(!idSet.has(id))continue
   const re=new RegExp('(^|[^А-ЯЁа-яё])('+pattern+')(?=$|[^А-ЯЁа-яё])','gu')
   for(const text of texts)for(const match of String(text).matchAll(re))aliases[match[2]]??=id
 }
 return Object.entries(aliases).map(([term,id])=>({term,id}))
}
