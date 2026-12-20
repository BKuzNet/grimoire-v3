import { esc } from './constants'

export type RelationKind = 'family' | 'ally' | 'enemy' | 'mystery'

export interface DeityEdge {
  from: string
  to: string
  kind: RelationKind
  label: string
  detail: string
}

export interface DeityRelBadge {
  kind: RelationKind
  icon: string
  count: number
}

export const RELATION_META: Record<RelationKind, { title: string; short: string; icon: string; badge: string; color: string }> = {
  family: { title: 'Семья и родство', short: 'Семья', icon: '♥', badge: '♥ Семья', color: '#c99b44' },
  ally: { title: 'Союзы и поддержка', short: 'Союз', icon: '✦', badge: '✦ Союз', color: '#2d8a5e' },
  enemy: { title: 'Вражда и конфликты', short: 'Вражда', icon: '⚔', badge: '⚔ Вражда', color: '#c4453d' },
  mystery: { title: 'Тайны и особые связи', short: 'Тайна', icon: '◈', badge: '◈ Тайна', color: '#8a5ec4' }
}

export const DEITY_EDGES: readonly DeityEdge[] = [
  // Family & kinship
  { from: 'deity01', to: 'deity07', kind: 'family', label: 'Супруги, делят престол', detail: 'Сестра-Луна - жена Владыки Смерти и королева Подземного мира. Раз в месяц она спускается к нему, когда луна исчезает с неба; с взрослением дочерей отношения супругов охладели.' },
  { from: 'deity01', to: 'deity02', kind: 'family', label: 'Отец и старшая дочь', detail: 'Ненависть - старшая из четырёх дочерей Владыки Смерти, которым он поручил надзор за кончинами смертных; ей достались войны и битвы.' },
  { from: 'deity01', to: 'deity03', kind: 'family', label: 'Отец и дочь (холод)', detail: 'Бледная Госпожа - дочь Владыки Смерти, но отношения у них холодны: она желает его железную корону и вопреки его запрету считает нежить частью своих владений.' },
  { from: 'deity01', to: 'deity04', kind: 'family', label: 'Отец и дочь', detail: 'Нужда служит отцу, отнимая у смертных пищу и воду; она обожает Владыку Смерти и мечтала бы занять место матери на троне Подземного мира.' },
  { from: 'deity01', to: 'deity05', kind: 'family', label: 'Любимая дочь', detail: 'Бедствие - младшая и любимая дочь Владыки Смерти, которой он подарил право самой решать судьбу. При этом он не пускает её в Подземный мир, чтобы её хаос не нарушал порядок царства.' },
  { from: 'deity07', to: 'deity02', kind: 'family', label: 'Мать и дочь', detail: 'Сестра-Луна родила Ненависть по уговору с Владыкой Смерти. Дочери Ненависти чтят мать богини в Кровавые луны, но сама Сестра-Луна тяготится жестокостью дочери.' },
  { from: 'deity07', to: 'deity03', kind: 'family', label: 'Мать и дочь', detail: 'Сестра-Луна - мать Бледной Госпожи; честолюбие и безжалостность Матери Чум отвратительны Серебряной Владычице.' },
  { from: 'deity07', to: 'deity04', kind: 'family', label: 'Мать и дочь (ссора)', detail: 'Нужда - дочь Сестры-Луны; она жаждет занять место матери рядом с Владыкой Смерти, и Сестра-Луна не раз ставила её на место, подумывая изгнать в Пустоту.' },
  { from: 'deity07', to: 'deity05', kind: 'family', label: 'Мать и дочь', detail: 'Бедствие - младшая из четырёх дочерей Сестры-Луны; единственная из них, кого мать терпит за ласковость, хотя и видит за улыбкой холод.' },
  { from: 'deity07', to: 'deity23', kind: 'family', label: 'Мать и изгнанный сын', detail: 'По преданиям, Сестра-Луна родила Владыке Смерти первенца Абаддона, но ужас перед сыном-разрушителем заставил её навсегда замолчать о нём.' },
  { from: 'deity06', to: 'deity07', kind: 'family', label: 'Сёстры-звёзды', detail: 'Мать-Солнце и Сестра-Луна пришли из Пустоты вместе. Они делят небосвод, скучают в разлуке и иногда встречаются на рассвете; их жрецы нередко служат в общих храмах.' },
  { from: 'deity09', to: 'deity10', kind: 'family', label: 'Братья-титаны', detail: 'Великий Дракон Драконус и Великий Кракен Океанус - братья из числа Древних; Океанус обрушивает волны на берега, грозя смыть смертных со спины брата.' },
  { from: 'deity11', to: 'deity12', kind: 'family', label: 'Супруги леса', detail: 'Дед-Дерево и Бабушка-Спора - супруги; Бабушка-Спора яростно защищает мужа и его творения наравне со своими грибными садами.' },
  { from: 'deity13', to: 'deity14', kind: 'family', label: 'Первобытная пара', detail: 'Рогатый владыка и Дикая женщина образуют первобытную пару древних богов природы, о чьём сватовстве жрецы ставят священные представления.' },
  { from: 'deity14', to: 'deity16', kind: 'family', label: 'Тайная связь (фавны)', detail: 'От страстной ночи Дикой женщины с Разгулом родились фавны; Рогатый владыка об этой измене так и не узнал.' },

  // Alliances & cooperation
  { from: 'deity01', to: 'deity09', kind: 'ally', label: 'Страж Древних', detail: 'По воле Владыки Смерти спящий Драконус обвивает телом побеждённых Древних, удерживая их в адамантовых кольцах.' },
  { from: 'deity07', to: 'deity09', kind: 'ally', label: 'Хранит сон Драконуса', detail: 'Владыка Смерти поручил Сестре-Луне присматривать за Древними; часть её сил уходит на поддержание глубокого сна Драконуса.' },
  { from: 'deity01', to: 'deity13', kind: 'ally', label: 'Союз Старой веры', detail: 'По Старой вере Рогатый владыка отказался от кровожадных аспектов Древних ради союза со Смертью и заселил Эрт животными по его приказу.' },
  { from: 'deity01', to: 'deity14', kind: 'ally', label: 'Союз Старой веры', detail: 'По Старой вере Дикая женщина вместе с Рогатым владыкой заключила союз со Смертью и наполнила мир жизнью.' },
  { from: 'deity01', to: 'deity17', kind: 'ally', label: 'Прядут нити жизни', detail: 'Владыка Смерти дарует смертным жизнь, но поручил Судьбам прясть нить каждого живого существа и определять срок уплаты долга смерти.' },
  { from: 'deity08', to: 'deity04', kind: 'ally', label: 'Удерживает дождь', detail: 'Нужда часто соблазняет Отца-Небо и приказывает ему удерживать дожди, обрекая плодородные земли на засуху.' },
  { from: 'deity22', to: 'deity18', kind: 'ally', label: 'Признана святой', detail: 'Церковь Всевышнего признаёт значение правосудия Слепой и включает её в сонм своих святых.' },

  // Hostility & conflict
  { from: 'deity01', to: 'deity19', kind: 'enemy', label: 'Заклятый враг', detail: 'Владыка Смерти запрещал давать людям магию. После дара Абраксуса они стали заклятыми врагами: по преданию, Смерть низверг Абраксуса в Нижний мир.' },
  { from: 'deity01', to: 'deity23', kind: 'enemy', label: 'Сын-разрушитель в Пустоте', detail: 'Абаддон - порочный сын Владыки Смерти, изгнанный отцом в Пустоту за попытку погубить творение. Пророчество гласит, что он убьёт создателя и положит конец всему.' },
  { from: 'deity01', to: 'deity24', kind: 'enemy', label: 'Близнец-враг (Старая вера)', detail: 'По Старой вере Противник - близнец Владыки Смерти, но он крадёт и развращает души смертных; утрату даже одной души Владыка Смерти считает тяжким оскорблением.' },
  { from: 'deity01', to: 'deity25', kind: 'enemy', label: 'Победитель Древних', detail: 'Владыка Смерти отвоевал Эрт у Древних титанов и заточил их в кольцах Драконуса; Культ Последней Двери стирает память о них.' },
  { from: 'deity09', to: 'deity25', kind: 'enemy', label: 'Тюремщик сородичей', detail: 'Драконус выступил на стороне Владыки Смерти и сковал побеждённых братьев-титанов кольцами своего тела.' },
  { from: 'deity08', to: 'deity01', kind: 'enemy', label: 'Виды на престол и ревность', detail: 'Отец-Небо преклонил колени перед Смертью, но имеет виды на его престол и кипит яростью за то, что Владыка Смерти забрал Сестру-Луну.' },
  { from: 'deity08', to: 'deity02', kind: 'enemy', label: 'Вырвал глаз', detail: 'Отец-Небо и Ненависть часто ссорятся: именно он вырвал богине войны правый глаз.' },
  { from: 'deity08', to: 'deity06', kind: 'enemy', label: 'Отвергнутое сватовство', detail: 'Отец-Небо добивается Матери-Солнца и окутывает её грозовыми тучами, но она каждый раз с яростью отвергает его.' },
  { from: 'deity08', to: 'deity07', kind: 'enemy', label: 'Домогается Луны', detail: 'Отец-Небо жаждет взять Сестру-Луну в жёны вопреки её браку со Смертью; она ненавидит его и постоянно подрывает его власть.' },
  { from: 'deity10', to: 'deity01', kind: 'enemy', label: 'Нарушенное обещание', detail: 'Океанус предал других Древних ради обещанной Владыкой Смерти суши, но Смерть не сдержал слово и не доверяет его клятве.' },
  { from: 'deity10', to: 'deity25', kind: 'enemy', label: 'Предательство Древних', detail: 'В древней войне Океанус предал остальных титанов ради сделки с Владыкой Смерти.' },
  { from: 'deity07', to: 'deity13', kind: 'enemy', label: 'Проклятие ликантропов', detail: 'Непримиримый раздор: когда слуги Рогатого владыки убивали почитателей Луны ради забавы, Сестра-Луна прокляла их, обратив в оборотней, и отказывается снять проклятие.' },
  { from: 'deity07', to: 'deity19', kind: 'enemy', label: 'Перехватила тайны магии', detail: 'Сестра-Луна укрыла трёх сестёр-основательниц ведьмовства, укравших магию у Адамалахуса, чтобы осадить Абраксуса и расширить свою власть.' },
  { from: 'deity05', to: 'deity17', kind: 'enemy', label: 'Ломает нити судьбы', detail: 'Владыка Смерти даровал Бедствию право самой решать судьбу, чтобы ткнуть Судьбы в глаз; Судьбы ненавидят её за постоянную порчу планов.' },
  { from: 'deity05', to: 'deity20', kind: 'enemy', label: 'Война за воров', detail: 'Бедствие переманивает воров, поджигателей и нищих, вторгаясь в сферы Фетча; его жрецы грабят храмы Бедствия, и стороны на грани открытой войны.' },
  { from: 'deity06', to: 'deity21', kind: 'enemy', label: 'Украденные слёзы', detail: 'Жрецы Каэна боятся гнева Матери-Солнца: бог кузни оскорбил её, украв её слёзы для кузниц своих циклопов.' },
  { from: 'deity06', to: 'deity04', kind: 'enemy', label: 'Лесть и засуха', detail: 'Мать-Солнце скорбит о голоде, который сеет Нужда, хотя коварная Нужда порой лестью склоняла Солнце выжечь землю.' },
  { from: 'deity04', to: 'deity11', kind: 'enemy', label: 'Презирает за разорение', detail: 'Дед-Дерево презирает Нужду за уничтожение всего растущего, хотя по поверью, разгневанный вырубками в Старой стране, однажды не помешал ей отравить почву.' },
  { from: 'deity04', to: 'deity12', kind: 'enemy', label: 'Презрение хранительницы', detail: 'Бабушка-Спора презирает Нужду за бессмысленное иссушение и гибель живого.' },
  { from: 'deity04', to: 'deity15', kind: 'enemy', label: 'Козни бога городов', detail: 'Урбанус строит козни против Нужды, защищая общины, ремесла и городские запасы от голода.' },
  { from: 'deity22', to: 'deity01', kind: 'enemy', label: 'Борьба за души', detail: 'Церковь Всевышнего объявляет Старых богов ложными и вытеснила их в Старой стране, а Владыка Смерти считает тяжким оскорблением то, что Всевышний уводит души из Подземного мира.' },
  { from: 'deity22', to: 'deity24', kind: 'enemy', label: 'Низверг из Рая', detail: 'По учению Церкви Всевышний с легионом ангелов изгнал узурпатора Противника из Рая и сковал его в Нижнем мире.' },
  { from: 'deity22', to: 'deity25', kind: 'enemy', label: 'Лики Противника', detail: 'Церковь Всевышнего считает Древних старшими дьяволами или ликами Противника и стремится стереть память о них.' },
  { from: 'deity22', to: 'deity03', kind: 'enemy', label: 'Гонения и месть', detail: 'Церковь закрыла Дома исцеления учеников Бледной Госпожи и преследует Чумников как слуг Противника; за сожжённый во имя Всевышнего храм богиня за 33 дня сгноила целый город.' },
  { from: 'deity22', to: 'deity07', kind: 'enemy', label: 'Охота на ведьм', detail: 'Крайние течения Церкви называют Сестру-Луну демоном, а охотники на ведьм преследуют её почитателей и ковены.' },
  { from: 'deity22', to: 'deity16', kind: 'enemy', label: 'Преследование культа', detail: 'Церковь открыто выступает против Разгула, считая Чёрного Козла Лесов личиной Противника.' },
  { from: 'deity22', to: 'deity20', kind: 'enemy', label: 'Война с храмами', detail: 'Церковь объявила Фетча личиной Противника; его жрецы в ответ ограбили десять храмов Всевышнего и ушли в подполье.' },
  { from: 'deity22', to: 'deity23', kind: 'enemy', label: 'Единодушный запрет', detail: 'Против культа Абаддона единодушно выступают и Церковь Всевышнего, и Старая вера: служение ему карается смертью.' },
  { from: 'deity22', to: 'deity15', kind: 'enemy', label: 'Упадок храмов', detail: 'Возвышение Церкви Всевышнего привело к упадку и опустению храмов Урбануса в Старой стране.' },

  // Mysteries & special bonds
  { from: 'deity01', to: 'deity06', kind: 'mystery', label: 'Призвал из Пустоты / обида', detail: 'Владыка Смерти призвал Мать-Солнце из Пустоты осветить Эрт, но она злится на него за то, что он оставил в небе Отца-Небо и увёл Сестру-Луну в жёны.' },
  { from: 'deity07', to: 'deity10', kind: 'mystery', label: 'Надзор и влюблённость', detail: 'Владыка Смерти поручил Сестре-Луне присматривать за Океанусом; она управляет приливами, а сам Великий Кракен, похоже, влюблён в неё.' },
  { from: 'deity08', to: 'deity25', kind: 'mystery', label: 'Бывший титан', detail: 'Отец-Небо сам был одним из Древних титанов, но преклонил колени перед Владыкой Смерти и вошёл в пантеон Старых богов.' },
  { from: 'deity15', to: 'deity18', kind: 'mystery', label: 'Возможные лики', detail: 'Культ Слепой рос вместе с городами, поэтому некоторые богословы считают её ликом Урбануса - или наоборот.' },
  { from: 'deity01', to: 'deity21', kind: 'mystery', label: 'Дух в броне', detail: 'После бунта и убийства Каэна циклопами Владыка Смерти спас его от забвения, но привязал дух к доспеху, обрекши на вечные страдания за жестокость к своим созданиям.' },
  { from: 'deity06', to: 'deity16', kind: 'mystery', label: 'Украденный поцелуй', detail: 'По легендам, дерзкий Разгул украл поцелуй у самой Матери-Солнца; его жрецы считают Госпожу Света слишком чопорной для веселья.' },
  { from: 'deity08', to: 'deity16', kind: 'mystery', label: 'Перепил бога бурь', detail: 'Среди знаменитых проделок Разгула предания называют пир, на котором он перепил самого Отца-Небо.' },
  { from: 'deity16', to: 'deity05', kind: 'mystery', label: 'Избегает её', detail: 'Даже беззаботный Разгул, любящий всех и ценящий непредсказуемость, предпочитает держаться от Бедствия подальше.' }
]

const KIND_ORDER: readonly RelationKind[] = ['enemy', 'family', 'ally', 'mystery']

export function edgesForDeity(deityId: string): DeityEdge[] {
  return DEITY_EDGES.filter(e => e.from === deityId || e.to === deityId)
}

export function deityRelationSummary(deityId: string): DeityRelBadge[] {
  const rels = edgesForDeity(deityId)
  if (!rels.length) return []
  const out: DeityRelBadge[] = []
  for (const kind of KIND_ORDER) {
    const count = rels.filter(e => e.kind === kind).length
    if (count > 0) out.push({ kind, icon: RELATION_META[kind].icon, count })
  }
  return out
}

export function renderDeityDossierRelationsHTML(
  deityId: string,
  deityById: Map<string, any>,
  assetUrl: (key: string) => string
): string {
  const rels = edgesForDeity(deityId)
  if (!rels.length) return ''
  const grouped = KIND_ORDER
    .map(k => ({ kind: k, items: rels.filter(e => e.kind === k) }))
    .filter(g => g.items.length)

  return grouped.map(g => `
   <div class="dg-rel-group">
    <h4 style="color:${RELATION_META[g.kind].color}">${RELATION_META[g.kind].icon} ${RELATION_META[g.kind].title} (${g.items.length})</h4>
    <div class="drel-cards-grid">
     ${g.items.map(e => {
       const otherId = e.from === deityId ? e.to : e.from
       const other = deityById.get(otherId)
       if (!other) return ''
       return `
        <button type="button" class="drel-rel-card is-${g.kind}" data-open-kind="deity" data-open-id="${esc(otherId)}">
         <div class="drel-rel-card-head">
          <img src="${assetUrl(other.img)}" alt="${esc(other.name)}" loading="lazy">
          <div style="min-width:0;flex:1">
           <strong>${esc(other.name)}</strong>
           <small>${esc(e.label)}</small>
          </div>
          <span class="drel-jump-arrow" aria-hidden="true">→</span>
         </div>
         <p>${esc(e.detail)}</p>
        </button>`
     }).join('')}
    </div>
   </div>`).join('')
}

export function renderPantheonPairsModalHTML(
  deityById: Map<string, any>,
  assetUrl: (key: string) => string,
  filterKind: '' | RelationKind
): string {
  const filteredEdges = filterKind ? DEITY_EDGES.filter(e => e.kind === filterKind) : DEITY_EDGES
  const countOf = (k: RelationKind) => DEITY_EDGES.filter(e => e.kind === k).length
  const filterBtns: [RelationKind | '', string][] = [
    ['', `Все (${DEITY_EDGES.length})`],
    ['enemy', `⚔ Вражда (${countOf('enemy')})`],
    ['family', `♥ Семья (${countOf('family')})`],
    ['ally', `✦ Союзы (${countOf('ally')})`],
    ['mystery', `◈ Тайны (${countOf('mystery')})`]
  ]

  const pairsHtml = filteredEdges.map(e => {
    const a = deityById.get(e.from)
    const b = deityById.get(e.to)
    if (!a || !b) return ''
    const meta = RELATION_META[e.kind]
    return `
     <article class="drel-pair is-${e.kind}">
      <div class="drel-pair-head">
       <button type="button" class="drel-pair-god" data-pair-open-deity="${esc(a.id)}">
        <img src="${assetUrl(a.img)}" alt="${esc(a.name)}" loading="lazy">
        <span>${esc(a.name)}</span>
       </button>
       <div class="drel-pair-mid">
        <span class="drel-kind-pill is-${e.kind}">${meta.icon} ${esc(meta.short)}</span>
        <small>${esc(e.label)}</small>
       </div>
       <button type="button" class="drel-pair-god" data-pair-open-deity="${esc(b.id)}">
        <img src="${assetUrl(b.img)}" alt="${esc(b.name)}" loading="lazy">
        <span>${esc(b.name)}</span>
       </button>
      </div>
      <p class="drel-pair-detail">${esc(e.detail)}</p>
     </article>`
  }).join('')

  return `
   <div class="chip-strip" role="group" aria-label="Фильтр связей божеств">
    ${filterBtns.map(([k, lbl]) => `<button type="button" data-graph-filter="${k}" aria-pressed="${filterKind === k}">${esc(lbl)}</button>`).join('')}
   </div>
   <div class="drel-pairs-list">${pairsHtml || '<div class="empty-box"><h3>Связей не найдено</h3></div>'}</div>`
}
