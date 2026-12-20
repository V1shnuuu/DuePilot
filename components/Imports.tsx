'use client'
import Link from 'next/link'
import {useEffect,useRef,useState} from 'react'
import {useLive} from './Shell'
import {api,longDate,Note,Problem,requestKey,State,useAction,useReady} from './ui'
import {money,plural} from './words'
import s from './pages.module.css'
type Row={number:number,line:number,ref:string,name:string,status:'insertable'|'repeat'|'conflict'|'invalid',error:string,due?:string,face?:number,applied?:number}
type Preview={headers:string[],columns:string[],needsMapping?:boolean,previewId?:string,view?:Row[]}
type Done={inserted:number,skipped:number,total:number,repeats:number,conflicts:number,invalid:number}
const labels:Record<string,string>={invoice_ref:'Invoice reference',customer_ref:'Customer code',customer_name:'Customer name',issue_date:'Issue date',due_date:'Due date',currency:'Currency',amount:'Amount',contact_alias:'Sample contact',paid_amount:'Amount paid',paid_date:'Date paid'}
const guesses:Record<string,RegExp>={invoice_ref:/^(invoice|inv|bill).*(no|num|ref|id)|^invoice$/,customer_ref:/(customer|buyer|party).*(code|ref|id|no)/,customer_name:/(customer|buyer|party).*name|^(customer|buyer|party)$/,issue_date:/(issue|invoice|bill).*date/,due_date:/due/,currency:/curr/,amount:/amount|total|value/,contact_alias:/contact|alias/,paid_amount:/paid.*(amount|value)/,paid_date:/paid.*date|date.*paid/}
const state:Record<Row['status'],string>={insertable:'Ready',repeat:'Already recorded',conflict:'Conflict',invalid:'Needs a fix'}
export default function Imports(){
 const loaded=useReady(),{announce,refresh}=useLive(),{busy,error,setError,act}=useAction()
 const [file,setFile]=useState<File|null>(null),[history,setHistory]=useState(false),[p,setP]=useState<Preview|null>(null),[map,setMap]=useState<Record<string,string>>({}),[mapping,setMapping]=useState(false),[only,setOnly]=useState(false),[rejected,setRejected]=useState(false),[shown,setShown]=useState(100),[done,setDone]=useState<Done|null>(null)
 const key=useRef(''),title=useRef<HTMLHeadingElement>(null),first=useRef<HTMLSelectElement>(null)
 const summary=useRef<HTMLParagraphElement>(null)
 useEffect(()=>{if(p||done)(summary.current??title.current)?.focus()},[p,done])
 useEffect(()=>{if(mapping)first.current?.focus()},[mapping])
 function choose(f:File|null){setFile(f);setP(null);setMap({});setMapping(false);setOnly(false);setRejected(false);setDone(null);setError(null)}
 async function preview(m=map){
  if(!file||busy)return
  if(file.size>2_000_000){setError({message:'File exceeds 2,000,000 bytes. Split it into smaller CSVs.',code:'too_large',status:413} as NonNullable<typeof error>);return}
  const form=new FormData(),out:Record<string,string>={}
  for(const h of p?.headers??[]){const to=Object.keys(m).find(c=>m[c]===h);if(to)out[h]=to;else if(Object.keys(m).length)out[h]='ignored:'+h}
  form.set('file',file);form.set('history',String(history));form.set('mapping',JSON.stringify(out))
  const r=await act('preview',()=>api<Preview>('imports/preview',form))
  if(!r)return
  key.current=requestKey();setOnly(false);setRejected(false);setShown(100);setP(r);setMapping(!!r.needsMapping)
  if(!Object.keys(m).length){const taken=new Set<string>();setMap(Object.fromEntries(r.columns.map(c=>{const h=r.headers.find(h=>h===c)??r.headers.find(h=>!taken.has(h)&&!r.columns.includes(h)&&guesses[c].test(h.replace(/[_-]/g,' ')))??'';if(h)taken.add(h);return [c,h]})))}
 }
 async function commit(){
  const r=await act('commit',()=>api<Done>('imports/'+p!.previewId+'/commit',{acceptedOnly:only,requestKey:key.current}))
  if(r){setDone(r);announce(plural(r.inserted,'invoice')+' imported, '+money(r.total)+' outstanding added.');refresh()}
 }
 const rows=p?.view??[],ready=rows.filter(r=>r.status==='insertable'),repeats=rows.filter(r=>r.status==='repeat'),bad=rows.filter(r=>r.status==='invalid'||r.status==='conflict'),invalid=bad.filter(r=>r.status==='invalid').length,list=rejected?bad:rows,total=ready.reduce((n,r)=>n+(r.face??0)-(r.applied??0),0)
 if(done)return <div className={s.page+' '+s.narrow}><h1 ref={title} tabIndex={-1}>{done.inserted?plural(done.inserted,'invoice')+' imported':'Nothing new to import'}</h1><p>{done.inserted?<><span className="num">{money(done.total)}</span> was added to your outstanding balance.</>:'Every row was already recorded.'}{done.skipped>0&&' '+plural(done.skipped,'row')+' left out.'}</p>{done.skipped>0&&<p>Already recorded {done.repeats} · Conflicts {done.conflicts} · Invalid rows {done.invalid}</p>}{done.inserted>0&&<p>New buyers need contact permission. Existing buyers keep their settings. Imported invoices follow their due dates. No reminders were scheduled.</p>}<div className="row"><Link tabIndex={0} className="btn primary" href="/collections">Go to Collections</Link><button type="button" className="btn" onClick={()=>choose(null)}>Import another file</button></div></div>
 return <div className={s.page}>
  <header className={s.head}><h1>Import invoices</h1><p className="soft">Check every row first. Nothing is saved until you confirm.</p></header>
  <form className={s.drop} onSubmit={e=>{e.preventDefault();preview()}}>
   <label className="field"><span>CSV file</span><input key={file?'set':'none'} type="file" accept=".csv,text/csv" disabled={!loaded||!!busy} onChange={e=>e.target.files?.[0]&&choose(e.target.files[0])} hidden={!!file}/></label>
   {file&&<p><b>{file.name}</b> · {Math.max(1,Math.round(file.size/1024)).toLocaleString('en-IN')} KB <button type="button" className="link" disabled={!!busy} onClick={()=>choose(null)}>Choose a different file</button></p>}
   <p className="small">UTF-8 CSV in INR, up to 5,000 rows and 2 MB. Use fictional names only. Try the <a tabIndex={0} href="/samples/clean.csv" download>clean sample</a> or the <a tabIndex={0} href="/samples/mixed.csv" download>sample with mistakes</a>.</p>
   <label className={s.check}><input type="checkbox" disabled={!!busy} checked={history} onChange={e=>{setHistory(e.target.checked);setP(null);setMapping(false);setMap({});setError(null)}}/><span>This file includes invoices that are already paid<small style={{display:'block'}}>Needs the amount and date paid. They are used as payment history for later invoices.</small></span></label>
   <button className={'btn '+(p?'':'primary')} style={{justifySelf:'start'}} aria-disabled={!file||!!busy}>{busy==='preview'?'Checking rows…':p?'Preview again':'Match columns'}</button>
   {!file&&<p className="small">Choose a file to continue.</p>}
  </form>
  <Problem error={error}>{error&&(error.status===409||error.status===410||error.status===404)&&p?<button type="button" className="link" onClick={()=>{setError(null);preview()}}>Preview again</button>:error?.code==='offline'&&p?.previewId?<button type="button" className="link" onClick={()=>{setError(null);commit()}}>Check import status</button>:null}</Problem>
  {p&&mapping&&<form className={s.section} aria-labelledby="map-title" onSubmit={e=>{e.preventDefault();preview()}}>
   <h2 id="map-title" className="ruled">Match columns</h2><p>{p.needsMapping?'Some column names were not recognised. Choose the column in your file for each field.':'Choose the column in your file for each field.'}</p>
   <div className={s.map}>{p.columns.map((c,i)=><label key={c} className="field"><span>{labels[c]}{i<7?'':' (optional)'}</span><select ref={p.columns.slice(0,7).find(x=>!map[x])===c||(i===0&&p.columns.slice(0,7).every(x=>map[x]))?first:undefined} disabled={!!busy} required={i<7} value={map[c]??''} onChange={e=>setMap({...map,[c]:e.target.value})}><option value="">{i<7?'Choose a column':'Not in this file'}</option>{p.headers.map(h=><option key={h} value={h}>{h}</option>)}</select></label>)}</div>
   <div><button className="btn primary" aria-disabled={!!busy}>{busy?'Checking rows…':'Preview rows'}</button></div>
  </form>}
  {p?.view&&!mapping&&<section className={s.section} aria-labelledby="preview-title">
   <div className="ruled between"><h2 id="preview-title" ref={title} tabIndex={-1} style={{outline:'none'}}>Preview of {file?.name}</h2><button type="button" className="link" disabled={!!busy} onClick={()=>setMapping(true)}>Change mapping</button></div>
   <dl className={s.counts}><div><dt>Ready to import</dt><dd className="num">{ready.length}</dd></div><div><dt>Outstanding to add</dt><dd className="num">{money(total)}</dd></div><div><dt>Already recorded</dt><dd className="num">{repeats.length}</dd></div><div><dt>Conflicts</dt><dd className="num">{bad.length-invalid}</dd></div><div><dt>Invalid rows</dt><dd className="num">{invalid}</dd></div></dl>
   {bad.length>0&&<Note tone="critical"><p ref={summary} tabIndex={-1} style={{outline:'none'}}><b>{plural(bad.length,'row')} cannot be imported as written.</b></p><ul style={{margin:'6px 0'}}>{bad.slice(0,8).map(r=><li key={r.number}><a tabIndex={0} href={'#row-'+r.number} onClick={()=>setShown(n=>Math.max(n,r.number+1))}>Line {r.line}{r.ref&&', '+r.ref}</a>: {r.error}</li>)}</ul>{bad.length>8&&<p>And {bad.length-8} more below.</p>}<div className="row"><button type="button" className="link" aria-pressed={rejected} onClick={()=>setRejected(!rejected)}>{rejected?'Show all rows':'Show rejected rows'}</button><a tabIndex={0} href={'/api/v1/imports/'+p.previewId+'/issues.csv'} download>Download the issues as CSV</a></div></Note>}
   <div className={s.stacked}><table className={s.paper}><caption className="sr">Rows in this file</caption><thead><tr><th>Line</th><th>Invoice</th><th>Customer</th><th>Due</th><th className="right">Outstanding</th><th>Result</th></tr></thead><tbody>{list.slice(0,shown).map(r=><tr key={r.number} id={'row-'+r.number} tabIndex={-1}><td className="num" data-l="Line">{r.line}</td><td>{r.ref||<span className="soft">Missing</span>}</td><td>{r.name}</td><td className="num">{r.due?longDate(r.due):''}</td><td className="right num">{r.face!==undefined?money(r.face-(r.applied??0)):''}</td><td><State tone={r.status==='insertable'?'ok':r.status==='repeat'?'plain':'critical'}>{state[r.status]}</State>{r.error&&<div className="small">{r.error}</div>}</td></tr>)}</tbody></table></div>
   {list.length>shown&&<p><button type="button" className="btn" onClick={()=>setShown(shown+200)}>Show 200 more rows</button> <span className="small">Showing {shown} of {list.length}</span></p>}
   {bad.length>0&&ready.length>0&&<label className={s.check}><input type="checkbox" disabled={!!busy} checked={only} onChange={e=>setOnly(e.target.checked)}/><span>Leave out the {plural(bad.length,'row')} that {bad.length===1?'needs':'need'} attention and import the rest</span></label>}
   <div className="row"><button type="button" className="btn primary" aria-disabled={!!busy||!ready.length||(bad.length>0&&!only)} onClick={()=>{if(ready.length&&(!bad.length||only))commit()}}>{busy==='commit'?'Importing…':'Import '+plural(ready.length,'invoice')}</button>{!ready.length?<span className="small">No new rows to import.</span>:bad.length>0&&!only&&<span className="small">Fix the file, or tick the box above to leave those rows out.</span>}</div>
  </section>}
 </div>
}
