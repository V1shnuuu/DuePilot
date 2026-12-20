import Link from 'next/link'
import {money} from '../domain/core'
import {slotNames} from '../domain/policy'
import type {Plan} from '../server/sequence'
import s from './pages.module.css'

export const counts=(p:Plan,future=false)=>p.scheduled.length+(future?' to schedule':' scheduled')+' · '+p.waiting.length+' waiting for you · '+p.held.length+' held'

export function PlanLists({plan,future=false}:{plan:Plan,future?:boolean}){
 const groups=[['scheduled',future?'Would be scheduled':'Scheduled'],['waiting','Waiting for you'],['held','Held']] as const
 return <>{groups.map(([key,label])=>plan[key].length>0&&<details key={key}><summary>{label} ({plan[key].length})</summary><ul className={s.lines}>{plan[key].slice(0,50).map(l=><li key={l.ref}>
  <span><Link tabIndex={0} href={'/invoices/'+encodeURIComponent(l.ref)}>{l.ref}</Link> {l.name}</span><span className="num">{money(l.amount)}</span>
  <span className="small">{slotNames[l.step]}{l.reason&&' · '+l.reason}</span></li>)}</ul>{plan[key].length>50&&<p className="small">{plan[key].length-50} more are not listed here. Every one is on the Collections and Invoices screens.</p>}</details>)}</>
}
