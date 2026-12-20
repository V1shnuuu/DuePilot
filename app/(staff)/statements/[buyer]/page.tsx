import Link from 'next/link'
import {load} from '../../../session'
import {statement} from '../../../../server/reports'
import {money,dateLabel} from '../../../../domain/core'
import PrintStatement from '../../../../components/PrintStatement'
import s from '../../../../components/pages.module.css'
import r from '../../../../components/Reports.module.css'
export const metadata={title:'Buyer statement'}
const date=(d:string)=>dateLabel(d)+' '+d.slice(0,4)
export default async function Page({params}:{params:Promise<{buyer:string}>}){
 const buyer=decodeURIComponent((await params).buyer)
 const {name,today,rows}=await load(s=>statement(s.t,buyer))
 return <div className={s.page+' '+s.narrow}>
  <div className="between noprint"><Link tabIndex={0} href={'/customers/'+encodeURIComponent(buyer)}>Customer details</Link><PrintStatement/></div>
  <header className="stack"><p>Harborline Industrial Supplies · Sandbox statement</p>
   <h1>{name}</h1><p>Open invoices as of {date(today)} IST · {buyer}</p>
   <p>Fictional data. No payment is requested.</p></header>
  <section><h2 className="ruled">Outstanding balance · {money(rows.reduce((n,i)=>n+i.remaining,0))}</h2>
   {!rows.length&&<p>All invoices are settled.</p>}
   {rows.map(i=><div key={i.ref} className={r.line}><span><b>{i.ref}</b><small>Due {date(i.due)}</small></span><span><b>{money(i.remaining)}</b><small>Invoice {money(i.face)} · Paid {money(i.face-i.remaining)}</small></span></div>)}
  </section>
 </div>
}
