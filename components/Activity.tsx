'use client'
import Link from 'next/link'
import {useEffect,useRef,useState} from 'react'
import {api,ApiError,Problem,useFresh} from './ui'
import type {Activity as Page} from '../server/view'
import s from './pages.module.css'
const kinds=[['','Everything'],['payments','Payments'],['reminders','Reminders'],['holds','Holds and permission'],['imports','Imports']] as const
export default function Activity({first,start}:{first:Page,start:{ref:string,kind:string}}){
 const [ref,setRef]=useState(start.ref),[kind,setKind]=useState(start.kind),[page,setPage]=useState(first),[error,setError]=useState<ApiError|null>(null),[busy,setBusy]=useState(false),turn=useRef(0),fresh=useRef(true)
 const path=(cursor='')=>'activity?'+new URLSearchParams({...(ref.trim()?{ref:ref.trim().toUpperCase()}:{}),...(kind?{kind}:{}),...(cursor?{cursor}:{})})
 useFresh(first,setPage)
 useEffect(()=>{
  if(fresh.current){fresh.current=false;return}
  const mine=++turn.current
  const wait=setTimeout(async()=>{
   window.history.replaceState(null,'','/'+path())
   try{const r=await api<Page>(path());if(mine===turn.current){setPage(r);setError(null)}}catch(e){if(mine===turn.current)setError(e as ApiError)}
  },160)
  return ()=>clearTimeout(wait)
 },[ref,kind]) // eslint-disable-line react-hooks/exhaustive-deps
 async function more(){const mine=turn.current;setBusy(true);try{const r=await api<Page>(path(page.next!));if(mine===turn.current)setPage({events:[...page.events,...r.events],next:r.next})}catch(e){setError(e as ApiError)}finally{setBusy(false)}}
 return <div className={s.page}>
  <header className={s.head}><h1>Activity</h1><p className="soft">Every change, newest first. Records cannot be edited or removed.</p></header>
  <div className={s.tools}>
   <label className="field"><span>Show</span><select value={kind} onChange={e=>setKind(e.target.value)}>{kinds.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label className="field"><span>Invoice reference</span><input type="search" value={ref} placeholder="DP-1042" onChange={e=>setRef(e.target.value)}/></label>
   {(ref||kind)&&<button type="button" className="btn quiet" onClick={()=>{setRef('');setKind('')}}>Clear activity filters</button>}
  </div>
  <Problem error={error}/>
  {page.events.length?<ol className={s.events} aria-label="Events">{page.events.map(e=><li key={e.seq}><span className="num soft">{e.time}</span><span>{e.ref?<Link tabIndex={0} href={'/invoices/'+encodeURIComponent(e.ref)}>{e.ref}</Link>:<span className="soft">Workspace</span>}</span><span><b>{e.kind}</b>{e.reason}</span><span className="soft">{e.actor}</span></li>)}</ol>:<div className="empty"><p>No events match{ref.trim()&&' '+ref.trim().toUpperCase()}. Check the full invoice reference, or clear the filters.</p></div>}
  {page.next&&<p><button type="button" className="btn" aria-disabled={busy} onClick={()=>!busy&&more()}>{busy?'Loading…':'Show earlier events'}</button></p>}
 </div>
}
