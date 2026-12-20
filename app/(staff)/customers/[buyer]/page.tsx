import type {Metadata} from 'next'
import Link from 'next/link'
import Contact from '../../../../components/Contact'
import {load} from '../../../session'
import {customer,plural} from '../../../../server/view'
import {dateLabel,money} from '../../../../domain/core'
import s from '../../../../components/pages.module.css'
export const metadata:Metadata={title:'Customer'}
export default async function Page({params}:{params:Promise<{buyer:string}>}){
 const buyer=decodeURIComponent((await params).buyer),{c,role}=await load(x=>({c:customer(x.t,buyer),role:x.role}))
 return <div className={s.page}>
  <header className={s.head}><h1>{c.name}</h1><p className="soft"><span className="num"><b>{money(c.total)}</b></span> outstanding across {plural(c.openCount,'open invoice')}</p><Link tabIndex={0} className="btn" href={'/statements/'+encodeURIComponent(c.buyer)}>Buyer statement</Link></header>
  <div className={s.columns}>
   <div className="stack" style={{gap:28}}>
    <section aria-labelledby="open"><h2 id="open">Open invoices</h2>{c.openCount>c.open.length&&<p className="soft">The {c.open.length} due first are listed.</p>}
     {c.open.length?<div className={s.stacked}><table className={s.paper}><thead><tr><th>Invoice</th><th>Due</th><th>Status</th><th className="right">Outstanding</th></tr></thead><tbody>{c.open.map(i=><tr key={i.ref}><td><Link tabIndex={0} href={'/invoices/'+encodeURIComponent(i.ref)}>{i.ref}</Link></td><td className="num" data-l="Due">{dateLabel(i.due,true)}</td><td>{i.why.length?i.why.join(' · '):i.dueText}{i.ref===c.top&&c.open.length>1&&' · Ranked first for this buyer'}</td><td className="right num"><b>{money(i.remaining)}</b>{i.remaining<i.face&&<div className="small">of {money(i.face)}</div>}</td></tr>)}</tbody></table></div>:<p className={s.quiet}>Nothing is open.</p>}</section>
    <section aria-labelledby="past"><h2 id="past">Past invoices</h2>
     {c.past.length?<><p className="soft">{c.pastLate} of {c.pastCount} were paid after the due date.{c.pastCount>c.past.length&&' The latest '+c.past.length+' are listed.'}</p><div className={s.stacked}><table className={s.paper}><thead><tr><th>Invoice</th><th>Due</th><th>Paid</th><th>Outcome</th><th className="right">Amount</th></tr></thead><tbody>{c.past.map(i=><tr key={i.ref}><td><Link tabIndex={0} href={'/invoices/'+encodeURIComponent(i.ref)}>{i.ref}</Link></td><td className="num" data-l="Due">{dateLabel(i.due)}</td><td className="num" data-l="Paid">{dateLabel(i.paid)}</td><td>{i.outcome}</td><td className="right num">{money(i.face)}</td></tr>)}</tbody></table></div></>:<p className={s.quiet}>No past invoices yet. This buyer’s open invoices follow their due dates.</p>}</section>
   </div>
   <Contact c={{buyer:c.buyer,name:c.name,alias:c.alias,consent:c.consent,rev:c.rev}} owner={role==='owner'}/>
  </div>
 </div>
}
