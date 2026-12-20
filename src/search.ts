export function searchPlan(query:string,trigram=true,table:'docs'|'docs_plain'='docs'){
 const words=query.trim().split(/\s+/).filter(Boolean)
 const long=words.filter(s=>trigram&&Array.from(s).length>=3)
 const short=words.filter(s=>!long.includes(s))
 const args=long.length?[long.map(s=>'"'+s.replaceAll('"','""')+'"').join(' AND ')]:[]
 const where=[...(args.length?['docs MATCH ?']:[]),...short.map(()=>'instr(body,?)>0')].join(' AND ')||'1'
 return {sql:'SELECT id FROM '+(table==='docs_plain'?'docs_plain':'docs')+' WHERE '+where,params:[...args,...short]}
}
