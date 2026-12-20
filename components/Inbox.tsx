'use client'
import Link from 'next/link'
import {useState} from 'react'
import {useLive} from './Shell'
import {api,Problem,State,useAction} from './ui'
import {plural} from './words'
import type {Inbox as Data} from '../server/view'
import s from './pages.module.css'
const links={active:'Payment link active for 7 days',closed:'Payment link closed',expired:'Payment link expired',outdated:'Payment link closed. The balance changed'}
const states:Record<string,string>={planned:'Scheduled',leased:'Being delivered',deferred:'Waiting',review:'Needs review',failed:'Failed. No more tries',expired:'Missed its slot'}
export default function Inbox({data}:{data:Data}){
 const {refresh,announce}=useLive(),{busy,error,act}=useAction(),[url,setUrl]=useState('')
 async function open(id:string,name:string){
  // Open the tab inside the click so the browser allows it, then send it on once the server agrees.
  const tab=window.open('','_blank')
  const r=await act(id,()=>api<{url:string}>('inbox/'+id+'/open',{}))
  if(!r){tab?.close();refresh();return}
  if(tab){tab.opener=null;tab.location.href=r.url;announce('The buyer page for '+name+' opened in a new tab.')}else setUrl(r.url)
 }
 async function process(){const r=await act('process',()=>api<{checked:number,delivered:number,next:string|null}>('demo/process',{}));if(r){announce(r.delivered?plural(r.delivered,'message')+' delivered.':'Nothing was delivered.'+(r.next?' Next: '+r.next+'.':''));refresh()}}
 const soon=data.waiting.filter(w=>['planned','leased','deferred'].includes(w.state)),stopped=data.waiting.filter(w=>!['planned','leased','deferred'].includes(w.state))
 return <div className={s.page}>
  <header className={s.head}><h1>Sandbox inbox</h1><p className="soft">What buyers would receive. Messages are only written here, never sent.</p></header>
  <Problem error={error}>{error&&<Link tabIndex={0} href="/invoices">Review invoice status</Link>}</Problem>
  {url&&<p role="status">Your browser blocked the new tab. <a tabIndex={0} href={url} target="_blank" rel="noreferrer">Open the buyer page</a></p>}
  <div className={s.columns}>
   <section aria-labelledby="delivered"><div className={'ruled between'}><h2 id="delivered">Delivered</h2><span className="small">{plural(data.count,'message')}{data.count>data.items.length&&', latest '+data.items.length+' shown'}</span></div>
    {!data.items.length&&<div className="empty"><p>No messages yet. Approve a reminder in Collections, then move the sandbox clock to its time.</p><Link tabIndex={0} className="btn" href="/collections">Go to Collections</Link></div>}
    <ul>{data.items.map(m=><li key={m.id} className={s.message}>
     <div className="between"><h3>{m.name}</h3><span className="small num">{m.time}</span></div>
     <p className="small">To {m.to} · <Link tabIndex={0} href={'/invoices/'+m.ref}>{m.ref}</Link></p>
     <p className={s.letter}>{m.body}</p>
     <div className="row">{m.link==='active'?<button type="button" className="btn primary" aria-disabled={!!busy} onClick={()=>open(m.id,m.name)} aria-label={'Review test invoice, '+m.ref}>{busy===m.id?'Opening…':'Review test invoice'}</button>:null}
      {m.paid?<State tone="ok">Paid in sandbox</State>:<span className="small">{links[m.link]}</span>}</div>
     {m.link==='active'&&<p className="small">Opens what the buyer sees, in a new tab.</p>}
    </li>)}</ul>
   </section>
   <section aria-labelledby="upcoming"><h2 id="upcoming" className="ruled">Upcoming</h2>
    {!soon.length?<p className={s.quiet}>No reminders are scheduled.</p>:<ul className={s.lines}>{soon.map((w,i)=><li key={i}><Link tabIndex={0} href={'/invoices/'+w.ref}>{w.name}</Link><span className="num">{w.time}</span><span className="small">{w.ref} · {w.slotName} · {states[w.state]}{w.reason&&'. '+w.reason}</span></li>)}</ul>}
    {soon.length>0&&<button type="button" className="btn" aria-disabled={!!busy} onClick={process}>{busy==='process'?'Checking…':'Process due reminders'}</button>}
    {stopped.length>0&&<><h2 className="ruled" style={{marginTop:20}}>Stopped</h2><ul className={s.lines}>{stopped.map((w,i)=><li key={i}><Link tabIndex={0} href={'/invoices/'+w.ref}>{w.name}</Link><span>{states[w.state]}</span><span className="small">{w.ref} · {w.reason}</span></li>)}</ul></>}
   </section>
  </div>
 </div>
}
