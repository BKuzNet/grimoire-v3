import React from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {TRAP_LETHALITY_LABEL} from './constants'
import {translate} from './locale'

type Item={id:string;name:string}
type Ability=Item & {group:string;rank?:string;minimumLevel?:number;uses?:string;action?:string;
 range?:string;area?:string;preview?:string;tags:string[]}
type Equipment=Item & {category:string;price:string;rarity:string;text:string;description:string;special?:boolean;properties:string[]}
type Illustrated=Item & {url:string}
type Condition=Illustrated & {svg:string;chips:string[]}
type Deity=Illustrated & {cultCount:number;faithGroup:string;epithets:string;relSummary?:{kind:string;icon:string;count:number}[]}
type Trap=Item & {category:string;categoryLabel:string;lethality:string;summary:string;source?:string;bookPage?:string;page?:number;url?:string}
type Monster=Illustrated & {source?:string;page?:number}
type Custom=Item & {text:string;category:string}
type Entry={kind:'record';row:Ability}|{kind:'equip';row:Equipment}|{kind:'cond';row:Condition}|
 {kind:'deity';row:Deity}|{kind:'trap';row:Trap}|{kind:'monster';row:Monster}|{kind:'custom';row:Custom}|{kind:'missing';row:Item}
interface Position{pinned:boolean;index:number;count:number;canMove:boolean;note?:string;max:number;used:number}
type Card=Entry & {itemKey:string;starred:boolean;position?:Position}
type Section='catalog'|'equipment'|'conditions'|'deities'|'traps'|'monsters'|'favorites'
interface GridModel{
 items:Card[]
 loading?:boolean
 filtered?:boolean
 removed?:[string,{label:string}][]
}
const tr=(ru:string,en?:string)=>document.documentElement.lang==='en'?(en||translate(ru)):ru
function Star({card:c}:{card:Card}){
 const name=c.row.name
 if(c.kind==='custom')return <button type="button" className="btn-icon" data-edit-custom={c.row.id} aria-label={tr('Редактировать')+': '+name} title={tr('Редактировать')} style={{margin:'-4px -4px 0 0'}}>✎</button>
 return <button type="button" className="star-btn" data-star-key={c.itemKey} aria-pressed={c.starred} aria-label={tr(c.starred?'Убрать из избранного':'В избранное')+': '+name}>{c.starred?'★':'☆'}</button>
}
function Markers({card:c}:{card:Card}){
 if(!c.position?.max)return null
 const {max,used}=c.position
 return <div className="marker-row">
  <div className="marker-dots">{Array.from({length:max},(_,i)=>
   <button key={i} type="button" className="marker-dot" data-marker-key={c.itemKey} data-marker-idx={i}
     aria-pressed={i<used} aria-label={tr('Отметка ','Use ')+(i+1)+' / '+max+' · '+(i<used?tr('потрачено','spent'):tr('доступно','available'))}>{i<used?'✓':''}</button>)}</div>
  <span className="marker-label">{max-used}/{max}</span>
  <button type="button" className="marker-max-btn" data-marker-max={c.itemKey} data-delta="-1" aria-label={tr('Меньше отметок','Fewer uses')} disabled={max<=1}>−</button>
  <button type="button" className="marker-max-btn" data-marker-max={c.itemKey} data-delta="1" aria-label={tr('Больше отметок','More uses')} disabled={max>=20}>+</button>
 </div>
}
function PositionBar({card:c}:{card:Card}){
 if(!c.position)return null
 const {pinned,index,count,canMove}=c.position
 const label=pinned?tr('Открепить'):tr('Закрепить сверху','Pin to top')
 return <div className="fav-order-bar">
  <button type="button" className="pin-btn" data-pin-key={c.itemKey} aria-pressed={pinned} title={label} aria-label={label}>
   <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill={pinned?'currentColor':'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M7 3h10l-1 2v5l3 4v1H5v-1l3-4V5zM12 15v7"/></svg>
   {pinned?tr('Закреплено','Pinned'):tr('Закрепить','Pin')}
  </button>
  {canMove&&count>1&&<>
   <button type="button" data-move-fav={c.itemKey} data-dir="-1" aria-label={tr('Выше','Move up')} disabled={index===0}>↑</button>
   <button type="button" data-move-fav={c.itemKey} data-dir="1" aria-label={tr('Ниже','Move down')} disabled={index>=count-1}>↓</button>
  </>}
 </div>
}
function Note({text}:{text?:string}){
 return text?<span className="note-dot" title={text}>✎ {tr('Заметка')}</span>:null
}
function TextCard({card:c}:{card:Extract<Card,{kind:'record'|'equip'|'trap'|'custom'}>}){
 const open={'data-open-kind':c.kind,'data-open-id':c.row.id}
 let subtitle='',tags:string[]=[],meta:React.ReactNode=null,description=''
 if(c.kind==='record'){
  const r=c.row
  const rank=r.rank?tr(r.rank):r.minimumLevel==null?'':r.minimumLevel?tr('Уровень')+' '+r.minimumLevel:tr('Происхождение')
  subtitle=[tr(r.group),rank].filter(Boolean).join(' · ')
  const a=r.action||'По тексту'
  meta=<><span className={'action-pill '+(a==='Реакция'?'is-reaction':a==='Ритуал'?'is-ritual':'')}>{tr(a)}</span>
   {r.uses&&<span>{tr('Применения')+': '+r.uses}</span>}{r.range&&!r.area?.includes(r.range)&&<span>{r.range}</span>}{r.area&&<span>{r.area}</span>}</>
  tags=r.tags.slice(0,5);description=r.preview||''
 }else if(c.kind==='equip'){
  const e=c.row
  const stat=e.text.match(/\d+[кd]6(?:\s*[+−-]\s*\d+)?/i)?.[0]||e.text.match(/Защита\s*\d+(?:\s*или\s*\+\d+)?|\+\d+\s*к\s*Защите/i)?.[0]
  subtitle=e.category
  meta=<><span className="price-pill">{e.price}</span><span>{e.rarity}</span>{stat&&<span className="action-pill">{stat}</span>}</>
  tags=e.properties.slice(0,4);description=e.description
 }else if(c.kind==='trap'){
  const t=c.row
  const lethLabel=TRAP_LETHALITY_LABEL[t.lethality]||t.lethality
  subtitle=t.categoryLabel
  meta=<><span className={'lethality-pill is-'+t.lethality}>{tr(lethLabel)}</span>{t.bookPage&&<span>{'с. '+t.bookPage}</span>}</>
  tags=[];description=t.summary
 }else{
  subtitle=tr('Своя карточка')+' · '+tr(c.row.category)
  tags=[c.row.category];description=c.row.text
 }
 return <>
  <span className="card-type-bar" aria-hidden/>
  <div className="card-head">
   <button type="button" className="card-open" {...open}><div className="card-eyebrow">{subtitle}</div><h3 className="card-title">{c.row.name}</h3></button>
   <Star card={c}/>
  </div>
  <button type="button" className="card-body-btn" {...open}>
   {meta&&<div className="card-meta">{meta}</div>}
   {description&&<p className="card-desc">{description}</p>}
  </button>
  <Markers card={c}/>
  <div className="card-foot">
   {c.position&&<span className="tag tag-type">{tr({record:'Способность',equip:'Снаряжение',trap:'Ловушка',custom:'Своя'}[c.kind])}</span>}
   {c.kind==='equip'&&c.row.special&&<span className="tag tag-accent">{tr('Магическое','Magic')}</span>}
   {tags.map((tag,i)=><span key={i} className="tag">{tr(tag)}</span>)}<Note text={c.position?.note}/>
  </div>
 </>
}
function Icon({svg}:{svg:string}){
 // The pack reader accepts only simple geometric primitives with numerical attributes.
 return <svg viewBox="0 0 64 64">{Array.from(svg.matchAll(/<(path|circle|rect|ellipse) ([^>]+)\/>/g),([,name,attrs],i)=>{
  const props=Object.fromEntries(Array.from(attrs.matchAll(/\b(d|cx|cy|r|rx|ry|x|y|width|height)="([^"]+)"/g),([,k,v])=>[k,v]))
  return React.createElement(name,{...props,key:i})
 })}</svg>
}
function PictureCard({card:c}:{card:Extract<Card,{kind:'cond'|'deity'|'monster'|'trap'}>}){
 const open={'data-open-kind':c.kind,'data-open-id':c.row.id}
 const url=c.kind==='trap'?(c.row.url||''):c.row.url
 return <>
  <button type="button" className={c.kind+'-art-wrap'} {...open} aria-label={tr('Открыть карточку','Open card')+': '+c.row.name}>
   <img src={url} alt={c.row.name} loading="lazy" decoding="async"/>
   {c.kind==='cond'?<span className="cond-svg-badge" aria-hidden><Icon svg={c.row.svg}/></span>:
    c.kind==='deity'&&c.row.cultCount>0?<span className="deity-cult-pill">{tr('Культ','Cult')} · {c.row.cultCount}</span>:
    c.kind==='trap'?<span className={'lethality-pill trap-leth-badge is-'+c.row.lethality}>{tr(TRAP_LETHALITY_LABEL[c.row.lethality]||c.row.lethality)}</span>:null}
  </button>
  <Star card={c}/>
  <button type="button" className={c.kind+'-card-body'} {...open}>
   {c.kind==='deity'&&<span className="deity-faith">{c.row.faithGroup}</span>}
   {c.kind==='trap'&&<span className="trap-cat">{c.row.categoryLabel}</span>}
   <h3>{c.row.name}</h3>
   {c.kind==='cond'?<div className="cond-chips">{c.row.chips.map((s,i)=><span className="cond-chip" key={i}>{s}</span>)}</div>:
    c.kind==='deity'?<><span className="deity-epithet">{c.row.epithets}</span>{!!c.row.relSummary?.length&&<div className="deity-rel-mini">{c.row.relSummary.map(b=><span key={b.kind} className={'is-'+b.kind}>{b.icon} {b.count}</span>)}</div>}</>:
    c.kind==='trap'?<p className="trap-summary">{c.row.summary}</p>:null}
   <Note text={c.position?.note}/>
  </button>
 </>
}
function Tile({card:c}:{card:Card}){
 const art=c.kind==='cond'||c.kind==='deity'||c.kind==='monster'||(c.kind==='trap'&&!!c.row.url)
 return <article className={(art?c.kind+'-card':'card')+(c.position?.pinned?' is-pinned':'')} data-kind={c.kind} data-key={c.itemKey}>
  {c.kind==='missing'?<><div className="card-head"><strong>{tr('Карточка недоступна','Unavailable card')}</strong><Star card={c}/></div>
   <small>{c.itemKey}</small><p className="note-text">{c.position?.note}</p></>:art?<PictureCard card={c as Extract<Card,{kind:'cond'|'deity'|'monster'|'trap'}>}/>:<TextCard card={c as Extract<Card,{kind:'record'|'equip'|'trap'|'custom'}>}/>}
  <PositionBar card={c}/>
 </article>
}
function Empty({section,filtered}:{section:Section;filtered?:boolean}){
 if(section==='conditions'||section==='deities'||section==='traps'||section==='monsters'){
  const msg=section==='conditions'?'Состояния не найдены':section==='deities'?'Божества не найдены':section==='traps'?'Ловушки не найдены':'Монстры не найдены'
  return <div className="empty-box"><h3>{tr(msg)}</h3></div>
 }
 if(section==='favorites')return <div className="empty-box"><h3>{tr(filtered?'Ничего не найдено':'Список пока пуст')}</h3>
  <p>{tr(filtered?'Попробуйте изменить поиск или фильтр по типу.':'Нажимайте ☆ на любых заклинаниях, оружии, состояниях или божествах - всё попадёт сюда.')}</p>
  <div className="empty-actions"><button type="button" className="btn-primary" data-nav="catalog">{tr('Открыть каталог')}</button>
   <button type="button" data-nav="equipment">{tr('Снаряжение')}</button><button type="button" id="favEmptyCustom">{tr('+ Своя карточка')}</button></div></div>
 const catalog=section==='catalog'
 return <div className="empty-box"><h3>{tr(catalog?'В каталоге ничего не найдено':'Предметов не найдено')}</h3>
  <p>{tr(catalog?'Попробуйте смягчить фильтры или поискать в других разделах.':'Сбросьте фильтры или измените запрос.')}</p>
  <div className="empty-actions"><button type="button" className="btn-primary" id={catalog?'catEmptyReset':'eqEmptyReset'}>{tr('Сбросить фильтры')}</button></div></div>
}
export function makeGrid(node:HTMLElement,section:Section){
 const root=createRoot(node)
 return ({items,filtered,removed=[],loading}:GridModel)=>flushSync(()=>root.render(<>
  {removed.map(([k,info])=><div className="undo-inline" key={'undo:'+k} style={{gridColumn:'1/-1'}}><span>{tr('Убрано:')} <strong>{info.label}</strong></span>
   <div style={{display:'flex',gap:6}}><button type="button" className="btn-primary" data-restore-fav={k}>{tr('Вернуть')}</button>
   <button type="button" data-dismiss-fav={k} aria-label={tr('Скрыть')}>×</button></div></div>)}
  {items.map(c=><Tile key={c.itemKey} card={c}/>)}
  {!items.length&&!removed.length&&(loading?<div role="status" className="empty-box">{tr('Поиск…')}</div>:<Empty section={section} filtered={filtered}/>)}
 </>))
}
