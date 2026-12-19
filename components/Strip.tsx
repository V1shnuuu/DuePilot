'use client'
import {useId,useRef} from 'react'
import {money,plural} from './words'
import {shortDate} from './ui'
import type {Collections} from '../server/view'
import s from './Strip.module.css'

type Week=Collections['week']
const full=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'})
/** Seven native buttons over one shared scale. The caller owns the scale, so a filter never redraws the bars. */
export default function Strip({data,day,onDay,scale,onRescale}:{data:Collections,day:string,onDay:(d:string)=>void,scale:number,onRescale:()=>void}){
 const id=useId(),box=useRef<HTMLDivElement>(null),week:Week=data.week,current=Math.max(...week.map(d=>d.total)),high=week.some(d=>d.high>0),held=week.some(d=>d.held>0)
 function keys(e:React.KeyboardEvent){
  const step=({ArrowRight:1,ArrowLeft:-1} as Record<string,number>)[e.key],all=[...box.current!.querySelectorAll('button')],at=all.indexOf(document.activeElement as HTMLButtonElement)
  if(at<0)return
  const to=e.key==='Home'?0:e.key==='End'?6:step?(at+step+7)%7:-1
  if(to>=0){e.preventDefault();all[to].focus()}
 }
 const size=(n:number)=>scale?n/scale*100:0
 return <section className={s.strip} aria-labelledby={id}>
  <div className={s.head}>
   <h2 id={id}>Due {shortDate(data.today)} to {shortDate(data.end)}</h2>
   <p><b className="num">{money(data.weekTotal)}</b> <span className="soft">{plural(data.weekCount,'invoice')}</span></p>
  </div>
  <div ref={box} className={s.days} role="group" aria-label="Filter by due date" onKeyDown={keys}>
   {week.map(d=>{
    const [weekday,...date]=d.label.split(', ').join(' ').split(' ')
    return <button key={d.date} type="button" aria-pressed={day===d.date} onClick={()=>onDay(day===d.date?'':d.date)} title={full(d.date)+': '+money(d.total)+(d.held?', '+money(d.held)+' on hold':'')}
     aria-label={weekday+' '+date.join(' ')+', '+money(d.total)+(d.total?' outstanding, '+plural(d.count,'invoice')+(d.held===d.total?', all on hold':d.held?', '+money(d.held)+' on hold':''):', nothing due')}>
     <span className={s.date}><b>{weekday}</b> {date.join(' ')}</span>
     <span className={s.bar} aria-hidden>
      {d.held>0&&<i className={s.held} style={{height:`max(4px,${size(d.held)}%)`}}/>}
      {d.total>d.held&&<i className={s.ready} style={{height:`max(4px,${size(d.total-d.held)}%)`}}>{d.high>0&&<i className={s.high} style={{height:d.high/(d.total-d.held)*100+'%'}}/>}</i>}
     </span>
     <span className={s.amount+' num'+(d.total?'':' '+s.zero)} aria-hidden>{money(d.total)}</span>
    </button>
   })}
  </div>
  <div className={s.foot}>
   <p className={s.legend}><span><i className={s.ready} aria-hidden/>Can follow up</span>{held&&<span><i className={s.held} aria-hidden/>On hold</span>}{high?<span><i className={s.ready} aria-hidden><i className={s.high} style={{height:'100%'}}/></i>High review band</span>:<span className={s.none}>{data.ordering==='model'?'None in the high review band, the top fifth of scores':'No review band without an estimate'}</span>}
    {current!==scale&&current>0&&<span>Bars keep the earlier {money(scale)} scale. <button type="button" className="link" onClick={onRescale}>Rescale</button></span>}</p>
   <details className={s.table}><summary>Show daily amounts</summary>
    <table><caption className="sr">Outstanding amounts by due date</caption><thead><tr><th>Due date</th><th className="right">Invoices</th><th className="right">On hold</th><th className="right">Outstanding</th></tr></thead>
     <tbody>{week.map(d=><tr key={d.date}><td>{d.label}</td><td className="right num">{d.count}</td><td className="right num">{money(d.held)}</td><td className="right num">{money(d.total)}</td></tr>)}</tbody>
     <tfoot><tr><th scope="row">Seven days</th><td className="right num">{data.weekCount}</td><td className="right num">{money(week.reduce((n,d)=>n+d.held,0))}</td><td className="right num"><b>{money(data.weekTotal)}</b></td></tr></tfoot></table>
   </details>
  </div>
 </section>
}
