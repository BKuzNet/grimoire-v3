export function combatDiagramSVG(kind: string): string {
  if (kind === 'turn') return `<svg viewBox="0 0 420 52" width="420" height="52"><rect x="4" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="87" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">ПЕРЕМЕЩЕНИЕ</text><text x="210" y="32" text-anchor="middle" fill="currentColor" font-size="18" font-weight="700">+</text><rect x="250" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="333" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">ДЕЙСТВИЕ</text></svg>`
  if (kind === 'reaction') return `<svg viewBox="0 0 420 52" width="420" height="52"><rect x="4" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="87" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">НАЧАЛО РАУНДА</text><path d="M180 26h56m-8-6 8 6-8 6" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="250" y="8" width="166" height="36" rx="9" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="333" y="31" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">1 РЕАКЦИЯ</text></svg>`
  if (kind === 'bonus') return `<svg viewBox="0 0 420 62" width="420" height="62"><rect x="8" y="10" width="38" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="27" y="34" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">к6</text><rect x="52" y="10" width="38" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="71" y="34" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">к6</text><rect x="102" y="10" width="38" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/><text x="121" y="34" text-anchor="middle" fill="currentColor" font-size="13">к6</text><path d="M154 29h52m-8-6 8 6-8 6" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="220" y="25" fill="currentColor" font-size="13" font-weight="700">Запас +3к6 = 2 атаки</text><text x="220" y="45" fill="currentColor" font-size="12" opacity=".78">2 кости на доп. атаку + 1к6 в запасе</text></svg>`
  if (kind === 'cover') return `<svg viewBox="0 0 420 64" width="420" height="64"><circle cx="28" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="76" y="22" width="12" height="20" fill="currentColor" opacity=".75"/><path d="M40 32h72" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="128" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><text x="78" y="57" text-anchor="middle" fill="currentColor" font-size="11">Частичное: 1 помеха</text><circle cx="236" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="284" y="10" width="14" height="40" fill="currentColor"/><path d="M248 32h34" stroke="currentColor" stroke-width="1.6"/><circle cx="340" cy="32" r="10" fill="none" stroke="currentColor" stroke-width="1.7"/><text x="290" y="57" text-anchor="middle" fill="currentColor" font-size="11">Полное: нет линии видимости</text></svg>`
  if (kind === 'throw') return `<svg viewBox="0 0 420 62" width="420" height="62"><text x="8" y="22" fill="currentColor" font-size="12" font-weight="700">1 рука</text><path d="M68 18h250m-8-5 8 5-8 5" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="330" y="22" fill="currentColor" font-size="12" font-weight="700">10 ярдов</text><text x="8" y="48" fill="currentColor" font-size="12" font-weight="700">2 руки</text><path d="M68 44h125m-8-5 8 5-8 5" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="206" y="48" fill="currentColor" font-size="12" font-weight="700">5 ярдов (аэродинамич. ×2)</text></svg>`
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
