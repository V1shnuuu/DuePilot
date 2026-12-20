import type {Metadata} from 'next'
import Link from 'next/link'
import {current} from '../../session'
import {model,report} from '../../../server/book'
import {addDays,dateLabel,money} from '../../../domain/core'
import s from '../../../components/pages.module.css'
export const metadata:Metadata={title:'Model evidence'}
type Stat={tp:number,selected:number,precision:number,recall:number,exposurePaise:string}
type Block={counts:Record<string,number>,coveredPositive:number,budget:Record<string,{days:number,candidates:number,positives:number,stats:Record<'model'|'history'|'calendar',Stat>}>,numeric:Record<string,{brier:number,ap:number|null,bins:number[][]}>,dayCI:number[],blockCI:number[],historyCI:number[],errors:{ref:string,review:string,due:string,amount:number,y:number,issue:string,place:number,pool:number,history:number,x:(number|null)[]}[],buyers:number}
const pc=(n:number)=>(n*100).toFixed(1)+'%',points=(ci:number[])=>ci.map(v=>(v<0?'−':'+')+Math.abs(v*100).toFixed(1)).join(' to ')+' points',n=(x:number)=>x.toLocaleString('en-IN')
const names={model:'Model',history:'Payment history only',calendar:'Due date only'} as const,keys=['model','history','calendar'] as const
const tests:[string,string][]=[['replicate','Same rules, new random buyers'],['delayed','Payments recorded late'],['terms','Changed payment terms'],['gaps','Missing records'],['drift','Buyer habits reverse'],['thin','Very little history'],['low_delay','Almost nobody pays late']]
const long=(d:string)=>dateLabel(d)+' '+d.slice(0,4)
export default async function Page(){
 await current()
 if(!report||!model)return <div className={s.page+' '+s.narrow}><h1>Model evidence</h1><div className="empty"><p><b>The evaluation report is unavailable.</b> Invoices follow their due dates until it is restored. No result is shown, because none can be checked.</p><p className="small">Rebuild it with <code>npm run model</code>.</p><Link tabIndex={0} className="btn" href="/settings">View model metadata</Link></div></div>
 const t=report.test as Block,b=t.budget['5+'],w=report.config.windows as Record<string,string>,minimum=report.config.decision.minDays as number
 const drift=report.stress.drift as Block,d=drift.budget['5+'].stats,wrong=t.errors.find(e=>!e.y),missed=t.errors.find(e=>e.y)
 return <div className={s.page} style={{gap:32}}>
  <header className={s.section}><h1>Model evidence</h1>
   <p className={s.lead}>The model answers one question: of the future invoices that could get a reminder today, which are most likely to be paid late? It only sets the order of the list. It never decides whether a buyer is contacted.</p>
   <p className="small">Synthetic data · version {report.version} · tested on invoices issued {long(w.policy)} to {long(addDays(w.test,-1))} · {model.enabled?'in use for ordering':'not in use'}</p></header>

  <section className={s.section} aria-labelledby="result"><h2 id="result" className="ruled">If you could contact five buyers a day</h2>
   <p className={s.lead}>On {b.days} test days with more than five invoices to choose from, how many of the five chosen were then paid late?</p>
   <div className={s.bars} aria-hidden>{keys.map(k=><div key={k} data-model={k==='model'||undefined}><span>{names[k]}</span><span className={s.track}><i style={{width:pc(b.stats[k].precision)}}/></span><b className="num right">{pc(b.stats[k].precision)}</b></div>)}</div>
   <div className="scroll" tabIndex={0}><table className={s.paper}><caption className="sr">Ordering results on the test period</caption><thead><tr><th>Order by</th><th className="right">Chosen</th><th className="right">Paid late</th><th className="right">Share late</th><th className="right">Of all late invoices</th><th className="right">Late value chosen</th></tr></thead>
    <tbody>{keys.map(k=><tr key={k}><td><b>{names[k]}</b></td><td className="right num">{b.stats[k].selected}</td><td className="right num">{b.stats[k].tp}</td><td className="right num"><b>{pc(b.stats[k].precision)}</b></td><td className="right num">{pc(b.stats[k].recall)}</td><td className="right num">{money(Math.round(Number(b.stats[k].exposurePaise)/100)*100)}</td></tr>)}</tbody></table></div>
   <p className="small">{n(b.candidates)} candidate rows, {n(b.positives)} of them paid late. Each invoice appears on one review day. Each buyer contributes at most one invoice that day. “Late value chosen” totals the balances of selected invoices that went late.{Number(b.stats.calendar.exposurePaise)>Number(b.stats.model.exposurePaise)&&' Due date order chose fewer late invoices but larger ones, because it breaks ties by value.'}</p>
   <div className={s.fact}>
    <div><h3>Against due date order</h3><p>{t.dayCI[0]>0?'Better':'Not clearly better'}. The difference is {points(t.dayCI)} (95% interval, resampled by day).</p></div>
    <div><h3>Against payment history alone</h3><p>{t.historyCI[0]>0?'Better':'About the same'}. The difference is {points(t.historyCI)}{t.historyCI[0]<=0&&', which includes zero. Most of the gain comes from using payment history at all'}.</p></div>
   </div>
  </section>

  <details><summary>Compare other daily limits and shorter lists</summary>
   <p className={s.lead}>Each row uses the same eligible invoices for all three methods. On short days each method selects only as many as are available.</p>
   <div className="scroll" tabIndex={0}><table className={s.paper}>
    <caption className="sr">Share late by review budget</caption>
    <thead><tr><th>Daily limit</th><th>Days</th><th>Candidates</th><th>Selected</th>{keys.map(k=><th key={k}>{names[k]}</th>)}</tr></thead>
    <tbody>{['1+','3+','5+','5'].map(key=>{
     const x=t.budget[key]
     return <tr key={key}><th scope="row">{key[0]} {key.endsWith('+')?'on longer lists':'on all days'}</th><td>{x.days}</td><td>{n(x.candidates)}</td><td>{n(x.stats.model.selected)}</td>{keys.map(k=><td key={k}>{pc(x.stats[k].precision)}</td>)}</tr>
    })}</tbody>
   </table></div>
   <p className="small">Longer lists have more invoices than the daily limit. Buyers can recur across days. Resampling two-week blocks gives {points(t.blockCI)} against due date for the five daily picks on longer lists.</p>
  </details>

  <section className={s.section} aria-labelledby="stress"><h2 id="stress" className="ruled">When conditions change</h2>
   <p className={s.lead}>{d.model.precision<d.calendar.precision?'If buyers’ habits reverse, the model does worse than due date order: '+pc(d.model.precision)+' against '+pc(d.calendar.precision)+'. It would need retraining, or switching off.':'The model held up in each supported test.'}</p>
   <div className="scroll" tabIndex={0}><table className={s.paper}><caption className="sr">Stress tests at five contacts a day</caption><thead><tr><th>Test</th><th className="right">Days</th><th className="right">Model</th><th className="right">History</th><th className="right">Due date</th><th style={{paddingLeft:24}}>Model against due date</th></tr></thead>
    <tbody>{tests.map(([k,label])=>{const r=report.stress[k] as Block,x=r.budget['5+'],ok=x.days>=minimum;return <tr key={k}><td>{label}</td><td className="right num">{x.days}</td>{keys.map(m=><td key={m} className="right num">{ok?pc(x.stats[m].precision):<span className="soft">Not shown</span>}</td>)}<td style={{paddingLeft:24}}>{!ok?'Insufficient. Needs '+minimum+' days':r.dayCI[0]>0?'Better':r.dayCI[1]<0?<b>Worse</b>:'No clear difference'}</td></tr>})}</tbody></table></div>
  </section>

  <section className={s.section} aria-labelledby="mistakes"><h2 id="mistakes" className="ruled">Two mistakes it made</h2>
   <div className={s.fact}>
    {[wrong,missed].map((e,i)=>e?<details key={e.ref}>
     <summary>{i?'Ranked low, then paid late':'Ranked high, then paid on time'}</summary>
     <p>Synthetic invoice {e.ref} for {money(e.amount)}. The model used history available at issue on {long(e.issue)}.</p>
     <p>On {long(e.review)} it ranked {e.place} of {e.pool}. {i?'It fell outside the five picks and still had a balance after':'It took a review slot and the buyer paid in full by'} the due date of {long(e.due)}.</p>
    </details>:<p key={i}>No matching example in this test.</p>)}
   </div>
  </section>

  <section className={s.section} aria-labelledby="coverage"><h2 id="coverage" className="ruled">What it covers</h2>
   <div className={s.fact}>
    <dl className={s.counts}><div><dt>Test invoices issued</dt><dd className="num">{n(t.counts.issued)}</dd></div><div><dt>With a known outcome</dt><dd className="num">{n(t.counts.mature)}</dd></div><div><dt>Enough history to score</dt><dd className="num">{n(t.counts.covered)}</dd></div><div><dt>Paid late</dt><dd className="num">{n(t.coveredPositive)}</dd></div></dl>
    <p>{t.counts.unseenBuyersCovered} buyers excluded from training had enough history to score {t.counts.unseenInvoicesCovered} invoices. A buyer needs three earlier outcomes before the model is used. New buyers, invoices imported after their issue date, and records with gaps follow their due dates instead, and the list says so.</p>
   </div>
   <details><summary>Why this order is the default</summary>
    <p>We require at least {minimum} days with more than five choices, {report.config.decision.minCovered} candidates and examples of both outcomes. The model must beat due date across the 95% interval and at least match payment history by share late.</p>
    <p>The policy period had {report.policy.budget['5+'].days} qualifying days and {n(report.policy.budget['5+'].candidates)} candidates. {model.enabled?'The rule passed there, on the later test and on a fresh group of fictional buyers.':'The rule did not pass. Collections uses due dates.'}</p>
   </details>
   <details><summary>How close the raw scores are</summary><div className="stack" style={{paddingTop:12}}><p className={s.lead}>The scores were not calibrated, so DuePilot never shows them as a chance of late payment. This table compares them with what happened.</p>
    <div className="scroll" tabIndex={0}><table className={s.paper}><thead><tr><th>Score band</th><th className="right">Invoices</th><th className="right">Average score</th><th className="right">Actually late</th></tr></thead><tbody>{t.numeric.model.bins.map(([band,count,mean,seen])=><tr key={band}><td className="num">{((band-1)*.2).toFixed(1)} to {(band*.2).toFixed(1)}</td><td className="right num">{n(count)}</td><td className="right num">{mean.toFixed(2)}</td><td className="right num">{seen.toFixed(2)}</td></tr>)}</tbody></table></div>
    <div className="scroll" tabIndex={0}><table className={s.paper}><thead><tr><th>Score quality</th><th className="right">Brier score, lower is better</th><th className="right">Average precision, higher is better</th></tr></thead><tbody>{([['model','Model'],['history','Payment history only'],['prevalence','Same score for everyone']] as const).map(([k,l])=><tr key={k}><td>{l}</td><td className="right num">{t.numeric[k].brier.toFixed(4)}</td><td className="right num">{t.numeric[k].ap===null?'Unavailable':t.numeric[k].ap!.toFixed(3)}</td></tr>)}</tbody></table></div></div></details>
   <details><summary>How it was built and checked</summary><div className="stack" style={{paddingTop:12}}><p className={s.lead}>A logistic regression reads eight facts fixed when each invoice is issued: the buyer’s past late payments, recent ones, typical delay, older unpaid invoices, payment term and how the amount compares with their usual one. It never reads what happened later, or who the buyer is.</p><p className={s.lead}>It was trained on invoices issued before {long(w.train)}, tuned on the next three months, and the rule for using it was written down before the test period was opened. The review band on the Collections strip marks the top fifth of scores from the policy period. The generator seed is {report.parameters.seed}, so anyone can rebuild the same file with <code>npm run model</code>.</p></div></details>
  </section>

  <section className={s.caution} aria-labelledby="unknown"><h2 id="unknown">What we do not know yet</h2><ul><li>All of these results come from synthetic data. No real business has been measured.</li><li>We have not shown that reminders make buyers pay sooner.</li><li>Real buyers may behave differently, so a pilot should start in due date order and compare.</li></ul></section>
 </div>
}
