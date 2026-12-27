import React from 'react'

function AppHeader() {
 return (
<header className="mast">
 <div className="mast-inner">
  <button type="button" className="brand" id="brandHome" aria-label="На главную">
   <svg className="brand-seal" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="24" cy="24" r="20"/>
    <path d="M24 6l4.8 13.2L42 24l-13.2 4.8L24 42l-4.8-13.2L6 24l13.2-4.8z"/>
    <circle cx="24" cy="24" r="4"/>
   </svg>
   <span className="brand-text">
    <h1>Гримуар Странного Волшебника</h1>
    <small id="mastSub"></small>
   </span>
  </button>
  <div className="mast-actions">
   <button type="button" className="btn-icon" id="omniBtn" aria-label="Глобальный поиск" title="Поиск по всему Гримуару (/)">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
   </button>
   <button type="button" className="btn-icon" id="themeBtn" aria-label="Переключить тему" title="Светлая / тёмная тема">☾</button>
   <button type="button" className="btn-icon" id="infoBtn" aria-label="Настройки и резервная копия" title="Настройки и копия">ⓘ</button>
  </div>
 </div>
</header>
 )
}

function CatalogScreen() {
 return (
<section id="view-catalog" className="view-section" aria-label="Каталог способностей">
  <div className="search-bar">
   <div className="search-field">
    <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
    <input id="catSearch" type="search" maxLength={160} placeholder="Заклинание, талант, традиция, путь..." aria-label="Поиск в каталоге"/>
    <button type="button" className="search-clear" id="catSearchClear" aria-label="Очистить поиск" hidden>×</button>
   </div>
   <button type="button" className="filter-btn" id="catFilterBtn" aria-label="Фильтры каталога">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
    <span className="filter-lbl">Фильтры</span>
    <span className="badge" id="catFilterBadge"></span>
   </button>
  </div>
  <div id="catRecent" className="recent-strip" hidden></div>
  <div id="catCrossHints" className="cross-hints" hidden></div>
  <div id="catGroups" className="quick-row" role="group" aria-label="Категории способностей"></div>
  <div id="catUsage" className="usage-row" role="group" aria-label="Способ применения"></div>
  <div id="effectFiltersWrap" hidden>
   <div id="effectFilters"/>
   <div id="catEffectModeRow" className="mode-row" hidden>
    <span>Совпадение эффектов:</span>
    <div className="seg-pair" role="group" aria-label="Режим совпадения эффектов">
     <button type="button" data-cat-tag-mode="any" aria-pressed="false">Один из</button>
     <button type="button" data-cat-tag-mode="all" aria-pressed="true">Все сразу</button>
    </div>
   </div>
  </div>
  <div id="catActiveChips" className="active-chips" hidden></div>
  <div className="toolbar">
   <span id="catCount" className="result-count" role="status" aria-live="polite"></span>
   <div className="toolbar-actions">
    <button type="button" id="catEffectsToggleBtn" aria-pressed="false">Эффекты ▾</button>
    <button type="button" id="browsePathsBtn">Пути</button>
    <button type="button" id="browseTraditionsBtn">Традиции</button>
    <button type="button" className="btn-link" id="catResetBtn" hidden>Сбросить</button>
   </div>
  </div>
  <div id="catGrid" className="grid"></div>
  <div className="more-wrap"><button type="button" id="catMoreBtn" hidden>Показать ещё</button></div>
 </section>
 )
}

function EquipmentScreen() {
 return (
<section id="view-equipment" className="view-section" aria-label="Снаряжение" hidden>
  <div className="search-bar">
   <div className="search-field">
    <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
    <input id="eqSearch" type="search" maxLength={160} placeholder="Оружие, доспех, зелье, свойство..." aria-label="Поиск снаряжения"/>
    <button type="button" className="search-clear" id="eqSearchClear" aria-label="Очистить поиск" hidden>×</button>
   </div>
   <button type="button" className="filter-btn" id="eqFilterBtn" aria-label="Фильтры снаряжения">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
    <span className="filter-lbl">Фильтры</span>
    <span className="badge" id="eqFilterBadge"></span>
   </button>
  </div>
  <div id="eqCrossHints" className="cross-hints" hidden></div>
  <div id="eqQuick" className="quick-row" role="group" aria-label="Быстрые категории снаряжения"></div>
  <div id="eqQuickMore" className="chip-panel" role="group" aria-label="Дополнительные категории снаряжения" hidden></div>
  <div id="eqPropsStrip" className="chip-strip" role="group" aria-label="Свойства оружия и доспехов" hidden></div>
  <div id="eqPropsModeRow" className="mode-row" hidden>
   <span>Предмет должен иметь:</span>
   <div className="seg-pair" role="group" aria-label="Режим совпадения свойств">
    <button type="button" data-eq-prop-mode="any" aria-pressed="true">Одно из</button>
    <button type="button" data-eq-prop-mode="all" aria-pressed="false">Все сразу</button>
   </div>
  </div>
  <div id="eqActiveChips" className="active-chips" hidden></div>
  <div className="toolbar">
   <span id="eqCount" className="result-count" role="status" aria-live="polite"></span>
   <div className="toolbar-actions">
    <button type="button" id="eqRulesBtn">Свойства и правила</button>
    <button type="button" className="btn-link" id="eqResetBtn" hidden>Сбросить</button>
   </div>
  </div>
  <div id="eqGrid" className="grid"></div>
 </section>
 )
}

function ReferenceScreen() {
 return (
<section id="view-reference" className="view-section" aria-label="Памятка, состояния и божества" hidden>
  <div className="subtabs" role="tablist" aria-label="Разделы памятки">
   <button type="button" role="tab" data-ref-tab="conditions" aria-pressed="true">Состояния</button>
   <button type="button" role="tab" data-ref-tab="deities" aria-pressed="false">Божества</button>
   <button type="button" role="tab" data-ref-tab="monsters" aria-pressed="false">Монстры</button>
   <button type="button" role="tab" data-ref-tab="combat" aria-pressed="false">Правила</button>
   <button type="button" role="tab" data-ref-tab="map" aria-pressed="false">Мир</button>
  </div>

  
  <div id="ref-conditions">
   <div className="search-bar">
    <div className="search-field">
     <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
     <input id="condSearch" type="search" maxLength={100} placeholder="Найти состояние или штраф..." aria-label="Поиск состояний"/>
     <button type="button" className="search-clear" id="condSearchClear" aria-label="Очистить поиск" hidden>×</button>
    </div>
   </div>
   <div className="toolbar"><span id="condCount" className="result-count" role="status"></span></div>
   <div id="condGrid" className="cond-grid"></div>
  </div>

  
  <div id="ref-deities" hidden>
   <div className="search-bar">
    <div className="search-field">
     <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
     <input id="deitySearch" type="search" maxLength={100} placeholder="Имя бога, символ, культ, сфера..." aria-label="Поиск божеств"/>
     <button type="button" className="search-clear" id="deitySearchClear" aria-label="Очистить поиск" hidden>×</button>
    </div>
   </div>
   <div id="deityGroups" className="quick-row" role="group" aria-label="Группы верований"></div>
   <div className="toolbar">
    <span id="deityCount" className="result-count" role="status"></span>
    <div className="toolbar-actions">
     <button type="button" id="deityRelationsBtn">Связи пантеона (59)</button>
    </div>
   </div>
   <div id="deityGrid" className="deity-grid"></div>
  </div>

  <div id="ref-monsters" hidden>
   <div className="search-bar">
    <div className="search-field">
     <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
     <input id="monsterSearch" type="search" maxLength={100} placeholder="Найти монстра по названию..." aria-label="Поиск монстров"/>
     <button type="button" className="search-clear" id="monsterSearchClear" aria-label="Очистить поиск" hidden>×</button>
    </div>
   </div>
   <div className="toolbar"><span id="monsterCount" className="result-count" role="status"></span></div>
   <div id="monsterGrid" className="monster-grid"></div>
   <div className="more-wrap"><button type="button" id="monsterMoreBtn" hidden>Показать ещё</button></div>
  </div>

  
  <div id="ref-combat" hidden>
   <div id="combatQuick" className="chip-strip" role="navigation" aria-label="Разделы правил"></div>
   <div id="combatRollBar" className="roll-bar" style={{"position": "static", "border": "1px solid var(--accent)", "borderRadius": "10px", "marginBottom": "12px"}} hidden></div>
   <div id="combatStack" className="ref-stack"></div>
  </div>

  
  <div id="ref-map" hidden>
   <div className="deity-mode-bar">
    <div id="mapModeSeg" className="seg-tabs" role="group" aria-label="Карта и путеводитель">
     <button type="button" data-map-mode="map" aria-pressed="true">Карта</button>
     <button type="button" data-map-mode="guide" aria-pressed="false">Путеводитель</button>
    </div>
   </div>
   <div id="mapViewWrap">
    <div className="map-shell">
     <div id="mapStage" className="map-stage" aria-label="Интерактивная карта Пограничья">
      <canvas id="mapRenderCanvas" className="map-render-canvas" aria-hidden="true"></canvas>
      <img id="mapImg" className="map-src-img" alt="Карта Пограничья" draggable="false"/>
      <svg id="mapHotspots" className="map-hotspots" preserveAspectRatio="none" aria-label="Места на карте"></svg>
      <div id="mapSearchPop" className="map-search-pop" data-no-swipe="1" hidden>
       <div className="map-search-head">
        <svg className="map-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
        <input id="mapSearchInput" type="search" maxLength={80} placeholder="Найти место: Эджвуд, Кость, Башни..." aria-label="Поиск места на карте"/>
        <button type="button" id="mapSearchClose" className="btn-icon" aria-label="Закрыть поиск по карте">×</button>
       </div>
       <div id="mapSearchList" className="map-search-list" role="listbox" aria-label="Места на карте"></div>
      </div>
      <div className="map-float-bar" data-no-swipe="1">
       <button type="button" id="mapSearchBtn" aria-label="Найти место на карте" title="Найти место на карте">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
       </button>
       <button type="button" id="mapJourneyBtn" aria-pressed="true" title="Путь отряда">Путь</button>
       <button type="button" id="mapHintsBtn" aria-pressed="false">Места</button>
       <button type="button" id="mapZoomOut" aria-label="Уменьшить карту">−</button>
       <button type="button" id="mapZoomIn" aria-label="Увеличить карту">+</button>
       <button type="button" id="mapZoomReset">Сброс</button>
       <button type="button" id="mapFullBtn">Крупно</button>
      </div>
      <aside id="mapLocSheet" className="map-loc-sheet" aria-label="Описание места на карте" aria-hidden="true" data-no-swipe="1">
       <button type="button" id="mapSheetHandle" className="map-sheet-drag" aria-label="Изменить высоту карточки">
        <span className="map-sheet-bar" aria-hidden="true"></span>
       </button>
       <div className="map-sheet-head">
        <div className="map-sheet-titles">
         <div id="mapLocKind" className="map-sheet-kind"></div>
         <h3 id="mapLocTitle" className="map-sheet-title"></h3>
        </div>
        <div className="map-sheet-actions">
         <button type="button" id="mapLocFocusBtn">Приблизить</button>
         <button type="button" id="mapLocCloseBtn" className="btn-icon" aria-label="Закрыть описание места">×</button>
        </div>
       </div>
       <div id="mapLocBody" className="map-sheet-body"></div>
      </aside>
     </div>
    </div>
   </div>
   <div id="guideViewWrap" hidden>
    <div className="guide-section" style={{"marginTop": "0"}}>
     <div className="search-bar">
      <div className="search-field">
       <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
       <input id="guideSearch" type="search" maxLength={100} placeholder="Дороги, города, ведьмы, климат..." aria-label="Поиск по путеводителю"/>
       <button type="button" className="search-clear" id="guideSearchClear" aria-label="Очистить поиск" hidden>×</button>
      </div>
     </div>
     <div id="guideStack" className="ref-stack"></div>
    </div>
   </div>
  </div>
 </section>
 )
}

function FavoritesScreen() {
 return (
<section id="view-favorites" className="view-section" aria-label="Избранное" hidden>
  <div className="fav-header">
   <div className="fav-list-row">
    <select id="favListSelect" aria-label="Выбрать список избранного"></select>
    <button type="button" id="favMarkersToggle" aria-pressed="false" title="Отметки применений">Отметки</button>
    <button type="button" className="btn-icon" id="favAddCustomBtn" aria-label="Своя карточка" title="Своя карточка">+</button>
    <button type="button" className="btn-icon" id="favListMenuBtn" aria-label="Управление списком" title="Управление списком">⋯</button>
   </div>
   <div id="favResetRow" className="fav-actions" hidden>
    <button type="button" id="favMarkersReset" hidden>Сбросить отметки</button>
   </div>
  </div>
  <div id="favSearchWrap" className="search-bar">
   <div className="search-field">
    <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
    <input id="favSearch" type="search" maxLength={140} placeholder="Поиск в текущем списке..." aria-label="Поиск в избранном"/>
    <button type="button" className="search-clear" id="favSearchClear" aria-label="Очистить поиск" hidden>×</button>
   </div>
  </div>
  <div id="favTypeFilter" className="chip-strip" role="group" aria-label="Фильтр по типу в избранном"></div>
  <div id="favToolbar" className="toolbar">
   <span id="favCount" className="result-count" role="status"></span>
   <div className="toolbar-actions">
    <select id="favSort" aria-label="Сортировка избранного" style={{"width": "auto", "minHeight": "36px", "padding": "4px 10px", "fontSize": "12px"}}>
     <option value="order">По порядку</option>
     <option value="name">По названию</option>
     <option value="kind">По типу</option>
    </select>
   </div>
  </div>
  <div id="favGrid" className="grid"></div>
 </section>
 )
}

function DetailDialog() {
 return (
<dialog id="detailDialog" aria-labelledby="detailTitle">
 <div className="sheet-handle" aria-hidden="true"></div>
 <div className="dialog-head">
  <div className="dialog-head-left">
   <button type="button" className="btn-link" id="detailBackBtn" hidden>← Назад</button>
   <p className="dialog-head-title" id="detailCrumb"></p>
  </div>
  <div className="dialog-head-actions">
   <button type="button" className="btn-icon" id="detailStarBtn" aria-label="В избранное" aria-pressed="false">☆</button>
   <button type="button" className="btn-icon" data-close="detailDialog" aria-label="Закрыть">×</button>
  </div>
 </div>
 <div id="detailRollBar" className="roll-bar" hidden></div>
 <div className="detail-tools-bar">
  <button type="button" id="detailCompareBtn" title="Сравнить с другой карточкой">Сравнить</button>
  <button type="button" id="detailCopyBtn">Копировать</button>
  <button type="button" id="shareCard" hidden>Поделиться</button>
 </div>
 <div id="detailBody" className="dialog-content"></div>
</dialog>
 )
}

function OmniDialog() {
 return (
<dialog id="omniDialog" aria-label="Поиск по всему Гримуару">
 <div className="dialog-head">
  <div className="search-field" style={{"flex": "1"}}>
   <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
   <input id="omniInput" type="search" maxLength={140} placeholder="Искать везде: заклинания, предметы, состояния, боги, правила..." aria-label="Глобальный поиск"/>
   <button type="button" className="search-clear" id="omniClear" aria-label="Очистить" hidden>×</button>
  </div>
  <button type="button" className="btn-icon" data-close="omniDialog" aria-label="Закрыть поиск">×</button>
 </div>
 <div id="omniBody" className="dialog-content"></div>
</dialog>
 )
}

function BrowseDialog() {
 return (
<dialog id="browseDialog" aria-label="Обзор путей и традиций">
 <div className="dialog-head">
  <div className="dialog-head-left">
   <button type="button" className="btn-link" id="browseBackBtn" hidden>← Все</button>
   <p className="dialog-head-title" id="browseTitle">Пути и традиции</p>
  </div>
  <button type="button" className="btn-icon" data-close="browseDialog" aria-label="Закрыть">×</button>
 </div>
 <div id="browseBody" className="dialog-content"></div>
</dialog>
 )
}

function CompareDialog() {
 return (
<dialog id="compareDialog" aria-label="Сравнение карточек">
 <div className="dialog-head">
  <p className="dialog-head-title">Сравнение карточек</p>
  <div className="dialog-head-actions">
   <button type="button" id="compareSwapBtn" style={{"minHeight": "38px", "padding": "5px 10px", "fontSize": "12px"}}>Поменять</button>
   <button type="button" id="compareResetBtn" style={{"minHeight": "38px", "padding": "5px 10px", "fontSize": "12px"}}>Очистить</button>
   <button type="button" className="btn-icon" data-close="compareDialog" aria-label="Закрыть сравнение">×</button>
  </div>
 </div>
 <div id="compareRollBar" className="roll-bar" hidden></div>
 <div id="compareBody" className="dialog-content"></div>
</dialog>
 )
}

function DeityRelationsDialog() {
 return (
<dialog id="deityRelationsDialog" aria-label="Связи и вражда божеств">
 <div className="sheet-handle" aria-hidden="true"></div>
 <div className="dialog-head">
  <p className="dialog-head-title" style={{"fontSize": "14px", "fontWeight": "700", "color": "var(--ink)"}}>Связи и вражда пантеона</p>
  <button type="button" className="btn-icon" data-close="deityRelationsDialog" aria-label="Закрыть связи пантеона">×</button>
 </div>
 <div id="deityRelationsBody" className="dialog-content"></div>
</dialog>
 )
}

function ArtLightbox() {
 return (
<dialog id="artLightbox" aria-label="Увеличенная иллюстрация">
 <div className="dialog-head">
  <p className="dialog-head-title" id="artLightboxTitle"></p>
  <div className="dialog-head-actions">
   <button type="button" className="btn-icon" id="artLightboxRotate" aria-label="Повернуть к игрокам (180°)" title="Повернуть к игрокам (180°)" aria-pressed="false">↻</button>
   <button type="button" className="btn-icon" id="artLightboxStar" aria-label="В избранное" aria-pressed="false" hidden>☆</button>
   <button type="button" className="btn-icon" data-close="artLightbox" aria-label="Закрыть иллюстрацию">×</button>
  </div>
 </div>
 <div className="dialog-content">
  <img id="artLightboxImg" alt=""/>
  <div id="artLightboxNav" className="lightbox-nav" hidden>
   <button type="button" id="artLightboxPrev" aria-label="Предыдущий монстр">‹</button>
   <span id="artLightboxPos"></span>
   <button type="button" id="artLightboxNext" aria-label="Следующий монстр">›</button>
  </div>
  <div id="artLightboxDesc" className="lightbox-desc" hidden></div>
  <p id="artLightboxNote" className="tiny muted" style={{"margin": "10px 0 0"}}></p>
 </div>
</dialog>
 )
}

function CatFilterSheet() {
 return (
<dialog id="catFilterSheet" className="sheet" aria-label="Фильтры каталога">
 <div className="sheet-handle" aria-hidden="true"></div>
 <div className="dialog-head">
  <p className="dialog-head-title">Фильтры каталога</p>
  <button type="button" className="btn-icon" data-close="catFilterSheet" aria-label="Закрыть фильтры">×</button>
 </div>
 <div className="dialog-content form-stack">
  <div className="form-grid">
   <label className="field">Традиция / божество<select id="fTradition"><option value="">Все традиции</option></select></label>
   <label className="field">Путь<select id="fPath"><option value="">Все пути</option></select></label>
   <label className="field">Ступень пути<select id="fPathRank"><option value="">Любая ступень</option><option>Новичок</option><option>Эксперт</option><option>Мастер</option></select></label>
   <label className="field">Происхождение<select id="fAncestry"><option value="">Все происхождения</option></select></label>
   <label className="field">Доступно до уровня<select id="fLevel"><option value="">Любой уровень</option><option value="0">Свойства происхождения (0)</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option><option value="6">6</option><option value="7">7</option><option value="8">8</option><option value="9">9</option><option value="10">10</option></select></label>
   <label className="field">Вид записи<select id="fKind"><option value="">Заклинания и таланты</option><option>Заклинание</option><option>Талант</option></select></label>
   <label className="field">Ранг заклинания<select id="fRank"><option value="">Любой ранг</option><option>Новичок</option><option>Эксперт</option><option>Мастер</option><option value="talent">Таланты без ранга</option></select></label>
   <label className="field">Книга-источник<select id="fSource"><option value="">Все книги</option></select></label>
   <label className="field">Сортировка<select id="fSort"><option value="name">По названию</option><option value="tradition">По традиции</option><option value="rank">По рангу / уровню</option></select></label>
  </div>
 </div>
 <div className="sheet-actions">
  <button type="button" id="catSheetReset">Сбросить</button>
  <button type="button" className="btn-primary" id="catSheetApply">Показать</button>
 </div>
</dialog>
 )
}

function EqFilterSheet() {
 return (
<dialog id="eqFilterSheet" className="sheet" aria-label="Фильтры снаряжения">
 <div className="sheet-handle" aria-hidden="true"></div>
 <div className="dialog-head">
  <p className="dialog-head-title">Фильтры снаряжения</p>
  <button type="button" className="btn-icon" data-close="eqFilterSheet" aria-label="Закрыть фильтры">×</button>
 </div>
 <div className="dialog-content form-stack">
  <div className="form-grid">
   <label className="field">Категория<select id="eqCategory"><option value="">Все категории</option></select></label>
   <label className="field">Редкость<select id="eqRarity"><option value="">Любая</option></select></label>
   <label className="field">Тип<select id="eqMagic"><option value="all">Все предметы</option><option value="mundane">Обычные</option><option value="magic">Магические / особые</option></select></label>
   <label className="field">Источник<select id="eqSource"><option value="">Все источники</option></select></label>
   <label className="field">Цена от, мм<input id="eqPriceMin" type="number" min="0" max="99999999" inputMode="numeric"/></label>
   <label className="field">Цена до, мм<input id="eqPriceMax" type="number" min="0" max="99999999" inputMode="numeric"/></label>
   <label className="field">Сортировка<select id="eqSort"><option value="name">По названию</option><option value="priceAsc">Сначала дешевле</option><option value="priceDesc">Сначала дороже</option></select></label>
  </div>
  <div>
   <p className="tiny muted" style={{"margin": "0 0 6px", "fontWeight": "600"}}>Свойства оружия и доспехов</p>
   <div id="eqSheetProps" className="chip-strip"></div>
  </div>
 </div>
 <div className="sheet-actions">
  <button type="button" id="eqSheetReset">Сбросить</button>
  <button type="button" className="btn-primary" id="eqSheetApply">Показать</button>
 </div>
</dialog>
 )
}

function FavAssignDialog() {
 return (
<dialog id="favAssignDialog" className="sheet" aria-label="Выбор списков избранного">
 <div className="dialog-head">
  <p className="dialog-head-title" id="favAssignTitle">Списки избранного</p>
  <button type="button" className="btn-icon" data-close="favAssignDialog" aria-label="Закрыть">×</button>
 </div>
 <div className="dialog-content form-stack">
  <div id="favAssignList" className="form-stack"></div>
 </div>
 <div className="sheet-actions">
  <button type="button" className="btn-primary" data-close="favAssignDialog">Готово</button>
 </div>
</dialog>
 )
}

function FavListMenuDialog() {
 return (
<dialog id="favListMenuDialog" className="sheet" aria-label="Управление списком">
 <div className="dialog-head">
  <p className="dialog-head-title" id="favListMenuTitle">Список</p>
  <button type="button" className="btn-icon" data-close="favListMenuDialog" aria-label="Закрыть">×</button>
 </div>
 <div className="dialog-content form-stack">
  <button type="button" id="favNewListBtn">+ Новый список</button>
  <button type="button" id="favRenameListBtn">Переименовать список</button>
  <button type="button" id="favExportListBtn">Поделиться списком (JSON)</button>
  <button type="button" id="favImportListBtn">Добавить список из файла</button>
  <button type="button" id="favDeleteListBtn" className="btn-danger">Удалить этот список</button>
  <input type="file" id="favImportListFile" accept="application/json,.json" hidden/>
 </div>
</dialog>
 )
}

function CustomCardDialog() {
 return (
<dialog id="customCardDialog" className="sheet" aria-label="Своя карточка">
 <div className="dialog-head">
  <p className="dialog-head-title" id="customCardHeading">Своя карточка</p>
  <button type="button" className="btn-icon" data-close="customCardDialog" aria-label="Закрыть">×</button>
 </div>
 <form id="customCardForm" className="dialog-content form-stack">
  <input type="hidden" id="customCardId"/>
  <label className="field">Название<input id="customCardName" required maxLength={100} placeholder="Например: Клинок лунной росы"/></label>
  <div className="form-grid">
   <label className="field">Тип<select id="customCardCategory"><option>Способность</option><option>Снаряжение</option><option>Правило</option><option>Заметка</option></select></label>
   <label className="field">Отметки за сессию (если нужны)<input id="customCardUses" type="number" min="0" max="20" step="1" placeholder="Например: 1"/></label>
  </div>
  <label className="field">Описание<textarea id="customCardText" required rows={5} maxLength={4000} placeholder="Эффект, свойства, заметки от мастера..."></textarea></label>
  <div className="sheet-actions" style={{"padding": "10px 0 0", "borderTop": "0"}}>
   <button type="button" id="customCardDelete" className="btn-danger" hidden>Удалить</button>
   <button type="submit" className="btn-primary">Сохранить</button>
  </div>
 </form>
</dialog>
 )
}

function TagDialog() {
 return (
<dialog id="tagDialog" className="sheet" aria-label="Изменить теги эффектов">
 <div className="dialog-head">
  <p className="dialog-head-title" id="tagDialogTitle">Теги эффектов</p>
  <button type="button" className="btn-icon" data-close="tagDialog" aria-label="Закрыть">×</button>
 </div>
 <form id="tagForm" className="dialog-content form-stack">
  <p className="tiny muted" style={{"margin": "0"}}>Свои теги сохраняются локально и попадают в резервную копию.</p>
  <div id="tagEditGrid" className="tag-edit-grid"></div>
  <div className="sheet-actions" style={{"padding": "10px 0 0", "borderTop": "0"}}>
   <button type="button" id="tagResetDefault">Вернуть исходные</button>
   <button type="submit" className="btn-primary">Сохранить</button>
  </div>
 </form>
</dialog>
 )
}

function ImportDialog() {
 return (
<dialog id="importDialog" className="sheet" aria-label="Загрузка резервной копии">
 <div className="dialog-head">
  <p className="dialog-head-title">Загрузка копии</p>
  <button type="button" className="btn-icon" data-close="importDialog" aria-label="Закрыть">×</button>
 </div>
 <div className="dialog-content form-stack">
  <p id="importSummary" style={{"margin": "0"}}></p>
  <button type="button" className="btn-primary" id="importMergeBtn">Объединить с текущим</button>
  <button type="button" id="importReplaceBtn" className="btn-danger">Заменить всё содержимое</button>
 </div>
</dialog>
 )
}

function InfoDialog({packages}:{packages:React.ReactNode}) {
 return (
<dialog id="infoDialog" aria-label="О Гримуаре и настройки">
 <div className="dialog-head">
  <p className="dialog-head-title">О Гримуаре и настройки</p>
  <button type="button" className="btn-icon" data-close="infoDialog" aria-label="Закрыть">×</button>
 </div>
 <div className="dialog-content form-stack">
  <div>
   <div className="eyebrow">Офлайн-справочник игрока</div>
   <h2 style={{"marginBottom": "6px"}}>Гримуар Странного Волшебника 3.9.3</h2>
   <p id="aboutCoverage" className="tiny muted" style={{"margin": "0"}}></p>
  </div>
  {packages}
  <div className="form-stack" style={{"padding": "12px", "border": "1px solid var(--line)", "borderRadius": "12px", "background": "var(--bg)"}}>
   <label className="check-row"><input type="checkbox" id="optLargeText"/>Крупнее шрифт описаний</label>
   <label className="check-row"><input type="checkbox" id="optKeepAwake"/>Не гасить экран во время игры</label>
   <label className="check-row"><input type="checkbox" id="optReduceMotion"/>Уменьшить анимации</label>
   <button type="button" id="optThemeToggle">Переключить тему оформления</button>
  </div>
  <div className="form-stack" style={{"padding": "12px", "border": "1px solid var(--line)", "borderRadius": "12px", "background": "var(--bg)"}}>
   <strong style={{"fontSize": "14px"}}>Резервная копия Избранного и настроек</strong>
   <p className="tiny muted" style={{"margin": "0"}}>Данные хранятся локально в браузере или приложении. Сохраняйте копию перед переносом на другое устройство. Поддерживаются также старые копии v1 (переносится Избранное и свои теги).</p>
   <div style={{"display": "flex", "gap": "8px", "flexWrap": "wrap"}}>
    <button type="button" className="btn-primary" id="exportAllBtn">Сохранить копию</button>
    <button type="button" id="importAllBtn">Загрузить копию</button>
    <input type="file" id="importAllFile" accept="application/json,.json" hidden/>
   </div>
   <button type="button" id="restoreBeforeBtn" hidden>Восстановить состояние до импорта</button>
   <p id="infoStatus" role="status" className="tiny muted" style={{"margin": "0"}}></p>
  </div>
  <p className="tiny muted" style={{"margin": "0", "lineHeight": "1.6"}}>Источники указаны в карточках. Книги в приложение не входят.</p>
 </div>
</dialog>
 )
}

export function Views({navigation,packages}:{navigation:React.ReactNode,packages:React.ReactNode}) {
 return <>

<AppHeader/>

<main className="shell">
 <CatalogScreen/>
 <EquipmentScreen/>
 <ReferenceScreen/>
 <FavoritesScreen/>
</main>
{navigation}
<div id="compareDock" className="compare-dock" hidden>
 <span id="compareDockText"></span>
 <div style={{"display": "flex", "gap": "6px"}}>
  <button type="button" id="compareDockClear" aria-label="Отменить сравнение">×</button>
 </div>
</div>
<DetailDialog/>
<OmniDialog/>
<BrowseDialog/>
<CompareDialog/>
<DeityRelationsDialog/>
<ArtLightbox/>
<CatFilterSheet/>
<EqFilterSheet/>
<FavAssignDialog/>
<FavListMenuDialog/>
<CustomCardDialog/>
<TagDialog/>
<ImportDialog/>
<InfoDialog packages={packages}/>

</>
}
