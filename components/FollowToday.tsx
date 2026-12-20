import Link from 'next/link'
import {counts,PlanLists} from './Plan'
import type {View} from '../server/sequence'
import s from './pages.module.css'

export default function FollowToday({data}:{data:View}){
 if(!data.enabled)return null
 return <section className={s.section+' '+s.today} aria-labelledby="today-plan"><h2 id="today-plan" className="ruled">Automatic follow-up today</h2>
  {data.today?<><p>{counts(data.today)}</p><PlanLists plan={data.today}/></>:<p>No list today. One is made on each working day of the sample clock.</p>}
  <p className="small"><Link tabIndex={0} href="/settings">Change or turn off</Link></p>
 </section>
}
