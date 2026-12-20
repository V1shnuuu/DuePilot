'use client'
import Link from 'next/link'
import {useEffect,useRef,useState} from 'react'
import {api,ApiError,longDate,Problem,useFresh} from './ui'
import {money,plural} from './words'
import type {invoices} from '../server/view'
import s from './pages.module.css'
type Page=ReturnType<typeof invoices>
const statuses=[['all','All invoices'],['open','Open'],['overdue','Overdue'],['partial','Part paid'],['paid','Settled']] as const
export default function Invoices({first,start}:{first:Page,start:{q:string,status:string}}){
 const [q,setQ]=useState(start.q),[status,setStatus]=useState(first.status),[page,setPage]=useState(first),[error,setError]=useState<ApiError|null>(null),[busy,setBusy]=useState(false),turn=useRef(0),fresh=useRef(true),input=useRef<HTMLInputElement>(null)
 const path=(cursor='')=>'invoices?'+new URLSearchParams({...(q.trim()?{q:q.trim()}:{}),status,...(cursor?{cursor}:{})})
 useFresh(first,setPage)
 // Each change starts a new numbered read. Older answers are dropped, and the last rows stay until the new ones arrive.
 useEffect(()=>{
  if(fresh.current){fresh.current=false;return}
  const mine=++turn.current,p=new URLSearchParams({...(q.trim()?{q:q.trim()}:{}),...(status!=='all'?{status}:{})})
  const wait=setTimeout(async()=>{
   window.history.replaceState(null,'','/invoices'+(p.size?'?'+p:''))
   try{const r=await api<Page>(path());if(mine===turn.current){setPage(r);setError(null)}}catch(e){if(mine===turn.current)setError(e as ApiError)}
  },160)
  return ()=>clearTimeout(wait)
 },[q,status]) // eslint-disable-line react-hooks/exhaustive-deps
 async function more(){
  const mine=turn.current;setBusy(true)
  try{const r=await api<Page>(path(page.next!));if(mine===turn.current)setPage({...r,rows:[...page.rows,...r.rows]})}catch(e){setError(e as ApiError)}finally{setBusy(false)}
 }
 return <div className={s.page}>
  <header className={s.head}><h1>Invoices</h1><p className="soft" role="status" data-testid="invoice-scope">{plural(page.count,'invoice')} · <span className="num">{money(page.total)}</span> outstanding</p><Link tabIndex={0} className="btn primary" href="/reports">Receivables report</Link><a tabIndex={0} className="btn" href="/api/v1/exports/ledger.csv" download>Export ledger CSV</a></header>
  <div className={s.tools}>
   <label className="field"><span>Search invoices</span><input ref={input} type="search" value={q} placeholder="Buyer or invoice" onChange={e=>setQ(e.target.value)}/></label>
   <label className="field"><span>Status</span><select value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   {(q||status!=='all')&&<button type="button" className="btn quiet" onClick={()=>{setQ('');setStatus('all');input.current?.focus()}}>{q&&status==='all'?'Clear search':'Show all invoices'}</button>}
  </div>
  <Problem error={error}/>
  {page.rows.length?<div className={s.stacked}><table className={s.paper}><caption className="sr">Invoices</caption><thead><tr><th>Invoice</th><th>Buyer</th><th>Due</th><th>Status</th><th className="right">Total</th><th className="right">Outstanding</th></tr></thead>
   <tbody>{page.rows.map(r=><tr key={r.ref}><td><Link tabIndex={0} href={'/invoices/'+encodeURIComponent(r.ref)}>{r.ref}</Link></td><td>{r.name}</td><td className="num" data-l="Due">{longDate(r.due)}</td><td>{r.label}{r.partial&&', part paid'}</td><td className="right num" data-l="Total">{money(r.face)}</td><td className="right num" data-l="Outstanding"><b>{money(r.remaining)}</b></td></tr>)}</tbody></table></div>
  :<div className="empty"><p>{q.trim()?'No invoice matches “'+q.trim()+'”'+(status!=='all'?' with this status':'')+'.':status==='all'?'No invoices yet.':'No invoices with this status.'}</p>{!q&&status==='all'&&<Link tabIndex={0} className="btn primary" href="/imports">Import invoices</Link>}</div>}
  {page.next&&<p className="row"><button type="button" className="btn" aria-disabled={busy} onClick={()=>!busy&&more()}>{busy?'Loading…':'Show more'}</button><span className="small">Showing {page.rows.length} of {page.count}</span></p>}
 </div>
}
