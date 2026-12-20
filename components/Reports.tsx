'use client'
import Link from 'next/link'
import {useMemo,useState} from 'react'
import {CalendarDays,Download} from 'lucide-react'
import {axes,calendar,clear,filterRows,groupBalances,minimum,reportCsv,scenario,total,type Axis,type Payment} from '../domain/reports'
import {addDays} from '../domain/core'
import {longDate} from './ui'
import {money,plural} from './words'
import type {reportData} from '../server/reports'
import s from './Reports.module.css'
import page from './pages.module.css'

function download(name:string,content:string,type:string){
 const link=document.createElement('a')
 const url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}))
 link.href=url
 link.download=name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
const invoice=(ref:string)=><Link tabIndex={0} href={'/invoices/'+encodeURIComponent(ref)}>{ref}</Link>
const statement=(buyer:string)=><Link tabIndex={0} href={'/statements/'+encodeURIComponent(buyer)}>Buyer statement</Link>
function Payments({payments,today}:{payments:Payment[],today:string}){
 const [days,setDays]=useState(7)
 const selected=payments.filter(r=>r.date>=addDays(today,1-days))
 const dates=new Map<string,Payment[]>()
 for(const r of selected){
  const entries=dates.get(r.date)??[]
  entries.push(r)
  dates.set(r.date,entries)
 }
 const sum=(items:Payment[])=>items.reduce((n,r)=>n+r.amount,0)
 return <section className="stack">
  <div className="between"><h2>Confirmed test payments</h2><label className="field"><span>Payment period</span>
   <select value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,14,30].map(d=><option value={d} key={d}>Last {d} days</option>)}</select>
  </label></div>
  <p>From {longDate(addDays(today,1-days))} through {longDate(today)} · {plural(selected.length,'receipt')} · <strong>{money(sum(selected))}</strong></p>
  <p className="soft">All buyers, grouped by payment date in India. Excludes imported history and pending attempts.</p>
  {!dates.size&&<p>No confirmed test payments in this period.</p>}
  {[...dates].map(([date,items])=><details key={date} className={s.block}><summary>{longDate(date)} · {money(sum(items))}</summary>
   {items.map(r=><div className={s.line} key={r.receipt}><span>{invoice(r.ref)} · {r.name}<small>{r.receipt}</small></span><b>{money(r.amount)}</b></div>)}
  </details>)}
 </section>
}

export default function Reports({data}:{data:ReturnType<typeof reportData>}){
 const [axis,setAxis]=useState<Axis>('Aging'),[filters,setFilters]=useState(clear),[selected,setSelected]=useState(''),[percent,setPercent]=useState(50)
 const [groupLimit,setGroupLimit]=useState(12),[limit,setLimit]=useState(25)
 const {today}=data
 const invalid=minimum(filters.min)===null?'Enter a non-negative amount with up to two decimal places.':filters.to&&filters.from>filters.to?'Choose an end date on or after the start date.':''
 const filtered=useMemo(()=>filterRows(data.rows,filters),[data.rows,filters])
 const groups=useMemo(()=>axis==='Payments'?[]:groupBalances(filtered,axis,today),[filtered,axis,today])
 const active=groups.find(g=>g.key===selected)
 const rows=selected?(active?.items??[]):(axis==='Promises'?filtered.filter(r=>r.promise):filtered)
 const sum=total(rows),base=total(filtered),projection=scenario(sum,percent)
 const peak=groups.reduce((n,g)=>Math.max(n,g.sum),1)
 const title=(key:string)=>axis==='Buyer share'?groups.find(g=>g.key===key)?.items[0].name:axis==='Aging'?key:longDate(key)
 function reset(){setSelected('');setLimit(25);setGroupLimit(12)}
 function edit(key:keyof typeof clear,value:string){setFilters({...filters,[key]:value});reset()}
 return <div className={page.page}>
  <header className="stack" style={{gap:6}}>
   <Link tabIndex={0} href="/invoices">All invoices</Link>
   <div className="between"><h1>Receivables report</h1><p className="soft">Sandbox · {longDate(today)} IST</p></div>
  </header>
  <div role="group" aria-label="Report type" className={s.tabs}>{axes.map(a=><button key={a} aria-pressed={axis===a} onClick={()=>{setAxis(a);reset()}}>{a}</button>)}</div>
  {axis==='Payments'?<Payments payments={data.payments} today={today}/>:<>
   <div className={s.filters}>
    <label className="field"><span>Buyer or invoice</span><input type="search" placeholder="Name or reference" value={filters.search} onChange={e=>edit('search',e.target.value)}/></label>
    <label className="field"><span>Due from</span><input type="date" value={filters.from} onChange={e=>edit('from',e.target.value)}/></label>
    <label className="field"><span>Due through</span><input type="date" value={filters.to} onChange={e=>edit('to',e.target.value)}/></label>
    <label className="field"><span>Minimum balance (₹)</span><input inputMode="decimal" placeholder="0.00" value={filters.min} onChange={e=>edit('min',e.target.value)}/></label>
    <button className="btn" onClick={()=>{setFilters(clear);reset()}}>Reset filters</button>
   </div>
   {invalid?<p role="alert">{invalid}</p>:<>
   <div className={s.grid}>
    <section aria-label={axis+' breakdown'}>
     <h2>{axis==='Aging'?'Days past due':axis==='Buyer share'?'Share of outstanding balance':axis==='Promises'?'Open promises by promised date':'Outstanding by due date'}</h2>
     <p className="small">{axis==='Promises'?'Includes missed dates with a balance. Filters use invoice due dates.':axis==='Due calendar'?'Due dates are contractual. Actual receipts may differ.':'Includes balances on hold. Choose a row to inspect its invoices.'}</p>
     <div className={s.chart}>
      {groups.slice(0,groupLimit).map(({key,sum:amount,items})=><button className={s.bar} key={key} disabled={!items.length} aria-pressed={selected===key} onClick={()=>{setSelected(selected===key?'':key);setLimit(25)}}>
       <span>{axis==='Buyer share'?items[0].name:title(key)}<small>{axis==='Buyer share'?key+' · '+(100*amount/base).toFixed(1)+'% · ':axis==='Promises'?(key<today?'Missed · ':key===today?'Today · ':'Upcoming · '):''}{plural(items.length,'invoice')}</small></span>
       <span className={s.track} aria-hidden><i style={{width:(amount/peak*100)+'%'}}/></span>
       <b>{money(amount)}</b>
      </button>)}
     </div>
     {groups.length>groupLimit&&<button className="btn" onClick={()=>setGroupLimit(groupLimit+25)}>Show more groups</button>}
     {!groups.length&&<p className="empty">{axis==='Promises'?'No open promises match these filters.':'No matching open invoices.'}</p>}
    </section>
    <section className={s.plan}>
     <h2>What if buyers pay?</h2>
     <p>Model a percentage of the selected balance. This estimate leaves invoices and reminders unchanged.</p>
     <label className="field"><span>Share paid · {percent}%</span><input type="range" min="0" max="100" value={percent} onChange={e=>setPercent(Number(e.target.value))}/></label>
     <dl>{[['Selected',sum],['Would collect',projection.collected],['Still open',projection.left]].map(([label,n])=><div className={s.line} key={label}><dt>{label}</dt><dd>{money(n)}</dd></div>)}</dl>
    </section>
   </div>
   <section className="stack">
    <div className="between"><div><h2>{active?title(active.key):selected?'Selection no longer available':axis==='Promises'?'Invoices with promises':'Matching invoices'}</h2>
     <p role="status" data-testid="report-sum">{plural(rows.length,'invoice')} · <b>{money(sum)}</b> outstanding</p></div>
     <div className="row">
      {selected&&<button className="link" onClick={reset}>Clear selection</button>}
      <button disabled={!rows.length} className="btn" onClick={()=>download('balances-'+today+'.csv','\ufeff'+reportCsv(rows,today),'text/csv')}><Download size={16} aria-hidden/>Export selection</button>
      <button disabled={!rows.length} className="btn" onClick={()=>download('due-dates-'+today+'.ics',calendar(rows,data.scope),'text/calendar')}><CalendarDays size={16} aria-hidden/>Save due dates</button>
     </div></div>
    <p className="small">CSV and calendar downloads include all matching rows. The calendar contains all-day events with invoice references and balances at export.</p>
    {!rows.length&&<p>No open invoices to list.</p>}
    <ul>{rows.slice(0,limit).map(r=><li key={r.ref} className={s.line}><span>{invoice(r.ref)} · {r.name}<small>Due {longDate(r.due)}{r.promise?' · Promised '+longDate(r.promise):''}</small></span><span><b>{money(r.remaining)}</b><small>{statement(r.buyer)}</small></span></li>)}</ul>
    {rows.length>limit&&<button className="btn" onClick={()=>setLimit(limit+25)}>Show more invoices</button>}
   </section>
   </>}
  </>}
 </div>
}
