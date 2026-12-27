export function combatDiagramSVG(kind: string): string {
  if (kind === 'turn') return `<svg viewBox="0 0 420 52" width="420" height="52"><rect x="4" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="87" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">ПЕРЕМЕЩЕНИЕ</text><text x="210" y="32" text-anchor="middle" fill="currentColor" font-size="18" font-weight="700">+</text><rect x="250" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="333" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">ДЕЙСТВИЕ</text></svg>`
  if (kind === 'reaction') return `<svg viewBox="0 0 420 52" width="420" height="52"><rect x="4" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="87" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">НАЧАЛО РАУНДА</text><path d="M180 26h56m-8-6 8 6-8 6" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="250" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="333" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">1 РЕАКЦИЯ</text></svg>`
  if (kind === 'bonus') return `<svg viewBox="0 0 420 62" width="420" height="62"><rect x="8" y="10" width="38" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="27" y="34" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">к6</text><rect x="52" y="10" width="38" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="71" y="34" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">к6</text><rect x="102" y="10" width="38" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/><text x="121" y="34" text-anchor="middle" fill="currentColor" font-size="13">к6</text><path d="M154 29h52m-8-6 8 6-8 6" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="220" y="25" fill="currentColor" font-size="13" font-weight="700">Запас +3к6 = 2 атаки</text><text x="220" y="45" fill="currentColor" font-size="12" opacity=".78">2 кости на доп. атаку + 1к6 в запасе</text></svg>`
  if (kind === 'cover') return `<svg viewBox="0 0 420 64" width="420" height="64"><circle cx="28" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="76" y="22" width="12" height="20" fill="currentColor" opacity=".75"/><path d="M40 32h72" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="128" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><text x="78" y="57" text-anchor="middle" fill="currentColor" font-size="11">Частичное: 1 помеха</text><circle cx="236" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="284" y="10" width="14" height="40" fill="currentColor"/><path d="M248 32h34" stroke="currentColor" stroke-width="1.6"/><circle cx="340" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><text x="290" y="57" text-anchor="middle" fill="currentColor" font-size="11">Полное: нет линии видимости</text></svg>`
  if (kind === 'throw') return `<svg viewBox="0 0 420 62" width="420" height="62"><text x="8" y="22" fill="currentColor" font-size="12" font-weight="700">1 рука</text><path d="M68 18h250m-8-5 8 5-8 5" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="330" y="22" fill="currentColor" font-size="12" font-weight="700">10 ярдов</text><text x="8" y="48" fill="currentColor" font-size="12" font-weight="700">2 руки</text><path d="M68 44h125m-8-5 8 5-8 5" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="206" y="48" fill="currentColor" font-size="12" font-weight="700">5 ярдов (аэродинамич. ×2)</text></svg>`
  if (kind === 'dnd-traps') return `<svg viewBox="0 0 450 96" width="450" height="96" aria-label="Главные отличия от D&amp;D">
   <g fill="none" stroke="currentColor" stroke-width="1.4">
    <rect x="4" y="6" width="140" height="84" rx="10" fill="currentColor" fill-opacity=".06"/>
    <text x="74" y="27" text-anchor="middle" fill="currentColor" stroke="none" font-size="11.5" font-weight="700">УРОН ВВЕРХ</text>
    <text x="74" y="48" text-anchor="middle" fill="currentColor" stroke="none" font-size="13" font-weight="700">0 → Здоровье</text>
    <text x="74" y="67" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".8">Не вычитается из ХП</text>
    <text x="74" y="81" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".8">Урон ≥ Зд. = без сознания</text>
    <rect x="155" y="6" width="140" height="84" rx="10" fill="currentColor" fill-opacity=".06"/>
    <text x="225" y="27" text-anchor="middle" fill="currentColor" stroke="none" font-size="11.5" font-weight="700">1 РЕАКЦИЯ</text>
    <text x="225" y="48" text-anchor="middle" fill="currentColor" stroke="none" font-size="11.5" font-weight="700">Перехват ИЛИ</text>
    <text x="225" y="65" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" opacity=".85">Увернуться / Прикрыть</text>
    <text x="225" y="81" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".8">Обновляется в начале раунда</text>
    <rect x="306" y="6" width="140" height="84" rx="10" fill="currentColor" fill-opacity=".06"/>
    <text x="376" y="27" text-anchor="middle" fill="currentColor" stroke="none" font-size="11.5" font-weight="700">ОТСТУПЛЕНИЕ</text>
    <text x="376" y="48" text-anchor="middle" fill="currentColor" stroke="none" font-size="13" font-weight="700">2 ярда</text>
    <text x="376" y="67" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".8">Вместо обычного шага</text>
    <text x="376" y="81" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".8">Без траты действия</text>
   </g>
  </svg>`
  return ''
}

export function guideDiagramSVG(kind: string): string {
  if (kind === 'cult-signs') return `<svg viewBox="0 0 460 156" width="460" height="156" aria-label="Сравнение знаков Противника и Абаддона">
   <g fill="none" stroke="currentColor" stroke-width="1.5">
    <rect x="6" y="6" width="214" height="144" rx="12" fill="currentColor" fill-opacity=".05"/>
    <circle cx="113" cy="58" r="34" stroke-opacity=".55"/>
    <polygon points="113,26 122,49 144,49 126,62 132,84 113,70 94,84 100,62 82,49 104,49" stroke-linejoin="round" fill="currentColor" fill-opacity=".1"/>
    <text x="113" y="112" text-anchor="middle" fill="currentColor" stroke="none" font-size="12.5" font-weight="700">ПЕНТАГРАММА (5 лучей)</text>
    <text x="113" y="129" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" opacity=".85">Противник (Запретный культ)</text>
    <text x="113" y="143" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".72">Сделки, проклятия, тёмная власть</text>
    <rect x="240" y="6" width="214" height="144" rx="12" fill="currentColor" fill-opacity=".05"/>
    <circle cx="347" cy="58" r="34" stroke-opacity=".55"/>
    <path d="M347 26v64M315 58h64M324.4 35.4l45.2 45.2M369.6 35.4l-45.2 45.2" stroke-width="1.7"/>
    <polygon points="347,25 352,44 370,35 360,53 380,58 360,63 370,81 352,72 347,91 342,72 324,81 334,63 314,58 334,53 324,35 342,44" stroke-linejoin="round" fill="currentColor" fill-opacity=".1"/>
    <text x="347" y="112" text-anchor="middle" fill="currentColor" stroke="none" font-size="12.5" font-weight="700">8-КОНЕЧНАЯ ЗВЕЗДА</text>
    <text x="347" y="129" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" opacity=".85">Абаддон (Запретный культ)</text>
    <text x="347" y="143" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".72">Чистый хаос, разрушение, бездна</text>
   </g>
  </svg>`
  if (kind === 'afterlife') return `<svg viewBox="0 0 460 176" width="460" height="176" aria-label="Путь души: Старая вера и Церковь Всевышнего">
   <g fill="none" stroke="currentColor" stroke-width="1.4">
    <rect x="6" y="6" width="214" height="164" rx="12" fill="currentColor" fill-opacity=".05"/>
    <text x="113" y="25" text-anchor="middle" fill="currentColor" stroke="none" font-size="12" font-weight="700">СТАРАЯ ВЕРА</text>
    <rect x="34" y="34" width="158" height="24" rx="7" fill="currentColor" fill-opacity=".08"/>
    <text x="113" y="50" text-anchor="middle" fill="currentColor" stroke="none" font-size="11">Смерть и приход Жнецов</text>
    <path d="M113 58v12m-4-4 4 4 4-4"/>
    <rect x="26" y="72" width="174" height="32" rx="7" fill="currentColor" fill-opacity=".08"/>
    <text x="113" y="86" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" font-weight="700">Подземный мир</text>
    <text x="113" y="99" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".8">Владыка Смерти стирает память</text>
    <path d="M113 104v14m-4-4 4 4 4-4"/>
    <rect x="34" y="120" width="158" height="36" rx="7" fill="currentColor" fill-opacity=".12"/>
    <text x="113" y="136" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" font-weight="700">Перерождение в Эрте</text>
    <text x="113" y="150" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".8">Вечный круг обновления</text>

    <rect x="240" y="6" width="214" height="164" rx="12" fill="currentColor" fill-opacity=".05"/>
    <text x="347" y="25" text-anchor="middle" fill="currentColor" stroke="none" font-size="12" font-weight="700">ЦЕРКОВЬ ВСЕВЫШНЕГО</text>
    <rect x="268" y="34" width="158" height="24" rx="7" fill="currentColor" fill-opacity=".08"/>
    <text x="347" y="50" text-anchor="middle" fill="currentColor" stroke="none" font-size="11">Суд по деяниям жизни</text>
    <path d="M347 58v10M292 68h110M292 68v8M347 68v8M402 68v8"/>
    <rect x="252" y="78" width="60" height="40" rx="7" fill="currentColor" fill-opacity=".12"/>
    <text x="282" y="95" text-anchor="middle" fill="currentColor" stroke="none" font-size="10.5" font-weight="700">Рай</text>
    <text x="282" y="110" text-anchor="middle" fill="currentColor" stroke="none" font-size="9" opacity=".8">Праведные</text>
    <rect x="317" y="78" width="60" height="40" rx="7" fill="currentColor" fill-opacity=".06"/>
    <text x="347" y="95" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" font-weight="700">Подзем.</text>
    <text x="347" y="110" text-anchor="middle" fill="currentColor" stroke="none" font-size="9" opacity=".8">Круг</text>
    <rect x="382" y="78" width="60" height="40" rx="7" fill="currentColor" fill-opacity=".12"/>
    <text x="412" y="95" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" font-weight="700">Нижний</text>
    <text x="412" y="110" text-anchor="middle" fill="currentColor" stroke="none" font-size="9" opacity=".8">Погибель</text>
    <text x="347" y="138" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".85">Выход из колеса только</text>
    <text x="347" y="152" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".85">для верных Всевышнему</text>
   </g>
  </svg>`
  return ''
}

export function areaTemplatesSVG(): string {
  return `<svg viewBox="0 0 560 175" width="560" height="175" aria-label="Схема областей и размеров магии">
   <g stroke="currentColor" fill="none" stroke-width="1.4">
    <rect x="14" y="24" width="22" height="22" fill="currentColor" fill-opacity=".12"/>
    <text x="25" y="64" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" font-weight="700">Размер 1</text>
    <text x="25" y="78" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".75">1×1 ярд</text>
    <rect x="78" y="16" width="66" height="66" fill="currentColor" fill-opacity=".1"/>
    <path d="M100 16v66M122 16v66M78 38h66M78 60h66" opacity=".3"/>
    <text x="111" y="100" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" font-weight="700">Размер 3</text>
    <text x="111" y="114" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".75">3×3 ярда</text>
    <rect x="172" y="10" width="110" height="110" fill="currentColor" fill-opacity=".12"/>
    <path d="M194 10v110M216 10v110M238 10v110M260 10v110M172 32h110M172 54h110M172 76h110M172 98h110" opacity=".3"/>
    <text x="227" y="138" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" font-weight="700">Размер 5 (квадрат)</text>
    <text x="227" y="152" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".75">5×5 ярдов, не радиус</text>
    <circle cx="364" cy="65" r="52" fill="currentColor" fill-opacity=".1"/>
    <path d="M364 65h52" stroke-dasharray="4 3"/>
    <circle cx="364" cy="65" r="2.5" fill="currentColor"/>
    <text x="390" y="58" text-anchor="middle" fill="currentColor" stroke="none" font-size="10">R</text>
    <text x="364" y="138" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" font-weight="700">Круг / сфера</text>
    <text x="364" y="152" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".75">Радиус 5 = Ø 10 ярдов</text>
    <rect x="454" y="16" width="36" height="110" fill="currentColor" fill-opacity=".1"/>
    <path d="M466 16v110M478 16v110M454 38h36M454 60h36M454 82h36M454 104h36" opacity=".3"/>
    <text x="472" y="138" text-anchor="middle" fill="currentColor" stroke="none" font-size="11" font-weight="700">Полоса 3×10</text>
    <text x="472" y="152" text-anchor="middle" fill="currentColor" stroke="none" font-size="10" opacity=".75">От короткого края</text>
   </g>
  </svg>`
}
