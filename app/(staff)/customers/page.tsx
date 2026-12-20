import type {Metadata} from 'next'
import Link from 'next/link'
import {load} from '../../session'
import {customers,plural} from '../../../server/view'
import {money} from '../../../domain/core'
import s from '../../../components/pages.module.css'
export const metadata:Metadata={title:'Customers'}
export default async function Page(){
 const list=await load(x=>customers(x.t)),total=list.reduce((n,c)=>n+c.total,0)
 return <div className={s.page}>
  <header className={s.head}><h1>Customers</h1><p className="soft">{plural(list.length,'buyer')} · <span className="num">{money(total)}</span> outstanding, including balances on hold</p></header>
  {list.length?<div className={s.stacked}><table className={s.paper}><caption className="sr">Customers by outstanding balance</caption><thead><tr><th>Buyer</th><th>Contact</th><th>On hold</th><th className="right">Open invoices</th><th className="right">Overdue</th><th className="right">Outstanding</th></tr></thead>
   <tbody>{list.slice(0,500).map(c=><tr key={c.buyer}><td><Link tabIndex={0} href={'/customers/'+encodeURIComponent(c.buyer)} aria-label={'View customer '+c.name}>{c.name}</Link></td><td>{c.contact}</td><td data-l="On hold">{c.held.join(', ')||<span className="soft">None</span>}</td><td className="right num" data-l="Open">{c.open}</td><td className="right num" data-l="Overdue">{money(c.overdue)}</td><td className="right num" data-l="Outstanding"><b>{money(c.total)}</b></td></tr>)}</tbody></table>{list.length>500&&<p className="small" style={{paddingTop:12}}>The 500 largest balances are listed here. <Link tabIndex={0} href="/invoices">Search invoices for any buyer</Link></p>}</div>
  :<div className="empty"><p>Buyers appear here after you import invoices.</p><Link tabIndex={0} className="btn primary" href="/imports">Import invoices</Link></div>}
 </div>
}
