import React,{useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {translate} from './locale'

type Filters={selected:readonly string[],quick:readonly string[],all:readonly string[],expanded:boolean}
function EffectFilters({selected,quick,all,expanded}:Filters){
 const en=document.documentElement.lang==='en'
 const tr=(s:string)=>en?translate(s):s
 const line=useRef<HTMLDivElement>(null),measure=useRef<HTMLDivElement>(null),toggle=useRef<HTMLButtonElement>(null)
 const primary=[...new Set([...selected,...quick])]
 const [count,setCount]=useState(primary.length)
 const label=tr(expanded?'Свернуть ▴':'Эффекты ▾')
 useLayoutEffect(()=>{
  const row=line.current!,sizer=measure.current!,more=toggle.current!
  function fit(){
   if(!row.clientWidth)return
   const gap=parseFloat(getComputedStyle(row).columnGap)||0
   let room=row.clientWidth-more.getBoundingClientRect().width-1,n=0
   for(const chip of sizer.children){
    room-=chip.getBoundingClientRect().width+gap
    if(room<0)break
    n++
   }
   setCount(n)
  }
  fit()
  const observer=new ResizeObserver(fit)
  for(const el of [row,sizer,more])observer.observe(el)
  return ()=>observer.disconnect()
 },[primary.join('|'),label])
 const first=primary.slice(0,count)
 const rest=[...primary.slice(count),...all.filter(t=>!primary.includes(t))]
 const chip=(tag:string)=><button type="button" key={tag} data-cat-tag={tag} aria-pressed={selected.includes(tag)}>{tr(tag)}</button>
 return <>
  <div className="effect-measure" aria-hidden><div className="effect-line" ref={measure}>{primary.map(t=><span key={t}>{tr(t)}</span>)}</div></div>
  <div id="catEffects" className="chip-strip effect-line" ref={line} role="group" aria-label={tr('Фильтры эффектов')}>
   {first.map(chip)}
   <button type="button" className="chip-more" id="catMoreEffectsBtn" ref={toggle} aria-expanded={expanded}
    aria-label={label} aria-controls="catEffectsMore" title={label}>
    <span className="effects-label">{label}</span><span className="effects-compact" aria-hidden>{expanded?'▴':'•••'}</span>
   </button>
  </div>
  <div id="catEffectsMore" className="chip-panel" role="group" aria-label={tr('Дополнительные эффекты')} hidden={!expanded}>{rest.map(chip)}</div>
 </>
}
export function makeEffects(node:HTMLElement){
 const root=createRoot(node)
 return (filters:Filters)=>flushSync(()=>root.render(<EffectFilters {...filters}/>))
}
