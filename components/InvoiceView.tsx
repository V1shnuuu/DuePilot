'use client'
import Link from 'next/link'
import {useRef,useState} from 'react'
import {useLive} from './Shell'
import {api,Note,Problem,State,useAction,useFresh,longDate} from './ui'
import {count,dateLabel,money,place,plural} from './words'
import Composer from './Composer'
import type {Detail,Activity} from '../server/view'
import s from './Invoice.module.css'

const tones:Record<string,'ok'|'pending'|'critical'|'plain'>={paid:'ok',pending:'pending',held:'pending',partial:'pending',overdue:'pending',open:'plain',void:'plain'}
const meaning:Record<string,string>={Promise:'The buyer promised to pay. The balance stays open and reminders wait until the date passes.','Quantity dispute':'The buyer says the quantity is wrong. Reminders are paused while this is checked.','Price dispute':'The buyer says the price is wrong. Reminders are paused while this is checked.','Delivery dispute':'The buyer says goods are missing. Reminders are paused while this is checked.','Payment reported':'The buyer says they already paid. Nothing is deducted until a payment is found.','Payment exception':'A test payment arrived that could not be applied automatically. Review it below.',Paused:'Your team paused follow-up. The balance stays open.'}
const dispositions=['Amount confirmed','Corrected outside DuePilot','Payment not found','Buyer contacted','Ready for a new review']
const heading=(kind:string)=>/dispute/i.test(kind)?'Resolve dispute':kind==='Promise'?'End promise early':kind==='Paused'?'End pause':'Resolve report'

export default function InvoiceView({d,review=false,reload,compact=false}:{d:Detail,review?:boolean,reload:()=>void,compact?:boolean}){
 const {announce,refresh,online}=useLive(),{busy,error,setError,act}=useAction()
 const open=d.remaining>0&&d.state!=='void',blocked=d.why.length>0||d.paused||d.state==='pending',planned=d.jobs.filter(j=>['planned','leased','deferred'].includes(j.state))
 const canReview=open&&!blocked&&d.slots.some(x=>!x.problem)
 const [composing,setComposing]=useState(review&&canReview),done=()=>{reload();refresh()}
 async function post(name:string,path:string,body:unknown,say:string){
  const r=await act(name,()=>api(path,body))
  if(r!==undefined){announce(say);done()}
  return r!==undefined
 }
 const base='invoices/'+encodeURIComponent(d.ref),last=[...d.allocations].reverse().find(a=>a.origin==='simulator')
 return <div className={s.view+(compact?' '+s.compact:'')}>
  <div className={s.summary}>
   <p className={s.ref}>{d.ref}{!compact&&<> · <Link tabIndex={0} href={'/customers/'+d.buyer}>View customer</Link></>}</p>
   <p className={s.big+' num'}>{money(open?d.remaining:d.state==='paid'&&last?last.amount:d.face)}</p>
   <State tone={tones[d.state]??'plain'}>{d.label}</State>
  </div>
  <Problem error={error}>{error?.status===409&&<button type="button" className="link" onClick={()=>{setError(null);done()}}>Review latest state</button>}</Problem>

  {d.holds.map(h=><Hold key={h.id} h={h} d={d} after={(say)=>{announce(say);done()}}/>)}
  {d.exceptions.filter(x=>!x.disposition).map(x=><section key={x.id} className={s.block}><h3 className="ruled">Held test payment</h3>
   <p>{x.amount?money(x.amount)+' arrived '+x.time+'. ':''}{x.reason}. It has not changed the balance.</p>
   {d.role==='owner'?<div className="row">{x.canApply&&<button type="button" className="btn primary" aria-disabled={!!busy} onClick={()=>post('apply','exceptions/'+x.id+'/resolve',{apply:true},'Verified payment applied.')}>Apply {money(x.amount??0)} to this invoice</button>}<button type="button" className="btn" aria-disabled={!!busy} onClick={()=>post('refer','exceptions/'+x.id+'/resolve',{apply:false},'Referred for outside review.')}>Refer for outside review</button></div>:<p className="small">Only the owner can decide this.</p>}
  </section>)}

  {last&&<Receipt d={d} a={last} busy={busy} replay={async()=>{const r=await act('replay',()=>api<{repeated:boolean,before:number,after:number}>('receipts/'+last.receipt+'/replay',{}));if(r){announce('Repeat event ignored. Outstanding balance is still '+money(r.after)+'.');done()}return r}}/>}

  {last&&<History d={d}/>}
  <section className={s.block}>
   <h3 className="ruled">{d.remaining?'What is open?':'Invoice'}</h3>
   <dl className={s.facts}>
    <div><dt>Invoice total</dt><dd className="num">{money(d.face)}</dd></div>
    {d.applied>0&&<div><dt>Received</dt><dd className="num">{money(d.applied)}</dd></div>}
    <div><dt>Outstanding</dt><dd className="num"><b>{money(d.remaining)}</b></dd></div>
    <div><dt>Due</dt><dd><span className="num">{longDate(d.due)}</span>{open&&<span className="small"> · {d.dueText}</span>}</dd></div>
    {compact&&<div><dt>Buyer</dt><dd><Link tabIndex={0} href={'/customers/'+d.buyer}>View customer</Link></dd></div>}
   </dl>
  </section>

  <Evidence d={d} compact={compact}/>

  {open&&<section className={s.block} aria-labelledby="next-action">
   <h3 id="next-action" className="ruled">What can I do?</h3>
   <p>{!d.alias?'No sample contact yet. Reminders need one.':!d.consent?'This buyer opted out, so reminders cannot be sent.':d.paused?'All reminders are paused in Settings.':d.state==='pending'?'A test payment is waiting for confirmation. Reminders wait too.':d.holds.length?'Reminders stay paused until the hold above is resolved.':planned.length?'The worker delivers these unless the balance, permission or a hold changes first.':'Reminders go to '+d.alias+'.'}</p>
   {planned.length>0&&<ul className={s.jobs}>{planned.map(j=><li key={j.id}><span className="num">{j.time}</span><span className="small">{j.slotName}{j.reason&&' · '+j.reason}</span></li>)}</ul>}
   {!planned.length&&d.jobs.some(j=>j.state==='review')&&<Note tone="pending">Needs review. {d.jobs.filter(j=>j.state==='review').at(-1)?.reason}.</Note>}
   <div className={s.actions}>
    {!d.alias||!d.consent?<Link tabIndex={0} className="btn" href={'/customers/'+d.buyer}>{d.alias?'View contact choice':'Add a demo contact'}</Link>
     :canReview&&<button type="button" className={'btn '+(planned.length?'':'primary')} aria-disabled={!online} onClick={()=>online&&setComposing(true)}>{planned.length?'Add another reminder':'Review reminder'}</button>}
    {planned.length>0&&<button type="button" className="btn" aria-disabled={!!busy||!online} onClick={()=>online&&post('cancel',base+'/cancel',{},'Upcoming reminders cancelled.')}>Cancel {planned.length===1?'reminder':'reminders'}</button>}
    {!d.holds.length&&<button type="button" className="btn" aria-disabled={!!busy||!online} onClick={()=>online&&post('pause',base+'/holds',{kind:'paused'},'Follow-up paused for '+d.ref+'. The balance stays open.')}>Pause follow-up</button>}
   </div>
   {canReview&&<p className="small">Sandbox inbox only. Nothing is sent outside.</p>}
   {!canReview&&!blocked&&open&&<p className="small">{d.deliveries>=3?'Three reminders were delivered. That is the limit.':'No reminder slot is open right now.'}</p>}
   <details className={s.more}><summary>Record something else</summary><div className="stack" style={{paddingTop:8}}>
    <Promise_ d={d} busy={busy} save={until=>post('promise',base+'/holds',{kind:'promise',until},'Promise recorded. Reminders wait until the date passes.')}/>
    <div className="row"><button type="button" className="btn" aria-disabled={!!busy} onClick={()=>post('paid',base+'/holds',{kind:'paid'},'Payment report recorded. The balance stays open.')}>Buyer says it is paid</button><button type="button" className="btn" aria-disabled={!!busy} onClick={()=>post('quantity',base+'/holds',{kind:'quantity'},'Quantity dispute recorded.')}>Buyer disputes the quantity</button></div>
    {d.links>0&&(d.role==='owner'?<button type="button" className="btn danger" style={{justifySelf:'start'}} aria-disabled={!!busy} onClick={()=>post('revoke',base+'/revoke-links',{},'Payment links closed.')}>Close {plural(d.links,'payment link')}</button>:<p className="small">{plural(d.links,'payment link')} active. Only the owner can close them.</p>)}
   </div></details>
  </section>}

  {!last&&<History d={d}/>}
  {compact&&<p><Link tabIndex={0} href={'/invoices/'+encodeURIComponent(d.ref)}>Open full invoice page</Link></p>}
  {composing&&<Composer d={d} onClose={()=>setComposing(false)} onSaved={done}/>}
 </div>
}

function Hold({h,d,after}:{h:Detail['holds'][number],d:Detail,after:(say:string)=>void}){
 const {busy,error,act,setError}=useAction(),[choice,setChoice]=useState(''),[note,setNote]=useState(''),[asking,setAsking]=useState(false),title=heading(h.kind)
 async function save(e:React.FormEvent){
  e.preventDefault();if(!choice)return
  const r=await act('resolve',()=>api('holds/'+h.id+'/resolve',{disposition:choice,note}))
  if(r)after(h.kind+' resolved. Sending stays paused until a new reminder is reviewed.')
 }
 return <section className={s.hold}>
  <h3>{h.kind==='Promise'&&h.until?'Promised by '+dateLabel(h.until,true):h.kind}</h3>
  <p>{meaning[h.kind]??'Reminders are paused.'}</p>
  <p className="small">Recorded {h.created}{h.until&&' · Contact can resume after '+dateLabel(h.until,true)}</p>
  {h.kind!=='Payment exception'&&(d.role!=='owner'?<p className="small">Only the owner can resolve this. Switch to the owner view, or ask them.</p>
   :!asking?<button type="button" className="btn" onClick={()=>setAsking(true)}>{title}</button>
   :<form className="stack" onSubmit={save}>
    <fieldset className={s.choices}><legend className="label">What did you decide?</legend>{dispositions.map(x=><label key={x}><input type="radio" name={'d'+h.id} required checked={choice===x} onChange={()=>setChoice(x)}/>{x}</label>)}</fieldset>
    <label className="field"><span>Note for your team (optional)</span><textarea maxLength={240} value={note} onChange={e=>setNote(e.target.value)}/></label>
    <Problem error={error}>{error?.status===409&&<button type="button" className="link" onClick={()=>{setError(null);after('Latest state loaded.')}}>{/dispute/i.test(h.kind)?'Reload dispute':'Reload'}</button>}</Problem>
    <div className="row"><button className="btn primary" aria-disabled={!!busy}>{busy?'Saving…':'Save decision'}</button><button type="button" className="btn" onClick={()=>setAsking(false)}>Keep the hold</button></div>
    <p className="small">This does not change the balance or send anything. A new reminder needs its own review.</p>
   </form>)}
 </section>
}

function Evidence({d,compact}:{d:Detail,compact:boolean}){
 const f=d.forecast,[records,setRecords]=useState(false),[cmp,setCmp]=useState<{actual:number,comparison:number,before:number,after:number,of:number,direction:string}|null>(null),{busy,error,act}=useAction()
 const title=useRef<HTMLHeadingElement>(null)
 useFresh(d.ref+d.workspaceRev,()=>setCmp(null))
 if(!f)return null
 const enough=f.n>=3,live=f.status==='Supported'&&f.enabled
 return <section className={s.block} aria-labelledby="why">
  <h3 id="why" ref={title} tabIndex={-1} className="ruled">Why this estimate?</h3>
  {!enough&&<p>{f.n?'Only '+plural(f.n,'earlier invoice')+' had an outcome, so this buyer is not ranked by the model. It follows its due date.':d.imported?'This invoice was imported after it was issued, so no estimate was made that day. It follows its due date.':'This is the first invoice for this buyer. There is not enough payment history to rank it with the model, so it follows its due date.'} Check the amount and contact yourself before you approve a reminder.</p>}
  {enough&&!live&&<p>The estimate is not used for this invoice. It follows its due date. The payment history below is still accurate.</p>}
  {f.reasons.length>0&&<ol className={s.evidence}>{f.reasons.slice(0,3).map(r=><li key={r}>{r}</li>)}</ol>}
  {enough&&live&&!f.current&&<p className="small">This invoice is {d.due<d.today?'past its due date':'due today'}, so its place comes from the date, not the estimate.</p>}
  <p className="small">Evidence as of {f.cutoff} · {f.version==='calendar'?'calendar rule':'Model version '+f.version}{!compact&&<> · <Link tabIndex={0} href="/evidence">Model evidence</Link></>}</p>
  <div className={s.inline}>
   {f.n>0&&<button type="button" className="link" aria-expanded={records} onClick={()=>setRecords(!records)}>{records?'Return to estimate':f.n===1?'View one invoice':'View '+count(f.n)+' invoices'}</button>}
   {f.factors.length>0&&live&&(cmp?<button type="button" className="link" onClick={()=>{setCmp(null);title.current?.focus()}}>Reset comparison</button>:<button type="button" className="link" aria-disabled={!!busy} onClick={async()=>{const r=await act('cmp',()=>api('invoices/'+encodeURIComponent(d.ref)+'/assumptions'));if(r)setCmp(r)}}>{busy?'Comparing…':'Compare assumptions'}</button>)}
  </div>
  <Problem error={error}/>
  {cmp&&<div className={s.compare} role="status"><p><b>If this invoice were {money(cmp.comparison)}</b>, the buyer’s usual amount, instead of {money(cmp.actual)}:</p><p>{cmp.before===cmp.after?'it would stay '+place(cmp.after)+' of '+cmp.of+' estimated invoices':'it would move from '+place(cmp.before)+' to '+place(cmp.after)+' of '+cmp.of+' estimated invoices'}, and the estimate would be {cmp.direction==='same'?'the same':cmp.direction}.</p><p className="small">A what-if only. The invoice and its saved estimate are unchanged.</p></div>}
  {records&&<div className="scroll"><table><caption className="sr">Earlier invoices for {d.name} used in this estimate</caption><thead><tr><th>Invoice</th><th>Due</th><th className="right">Amount</th><th>Outcome</th></tr></thead><tbody>{f.history.map(h=><tr key={h.ref}><td>{h.ref}</td><td className="num">{dateLabel(h.due)}</td><td className="right num">{money(h.face)}</td><td>{h.late?h.delay===null?'Late, still open':'Late by '+plural(h.delay,'day'):'On time'}</td></tr>)}</tbody></table></div>}
  {f.factors.length>0&&live&&<details className={s.more}><summary>What contributed to the estimate</summary><ul className={s.factors}>{f.factors.map(x=><li key={x.label}><span>{x.label}</span><span>{Math.abs(x.value)<.005?'No effect':(x.value>0?'Raised it':'Lowered it')+' ('+(x.value>0?'+':'−')+Math.abs(x.value).toFixed(2)+')'}</span></li>)}</ul><p className="small">Values are the model’s own log-odds, compared with an average training invoice. They set the order only and are not a chance of late payment.</p></details>}
 </section>
}

function Receipt({d,a,replay,busy}:{d:Detail,a:Detail['allocations'][number],busy:string,replay:()=>Promise<{repeated:boolean,before:number,after:number}|undefined>}){
 const [out,setOut]=useState('')
 return <section className={s.receipt} aria-labelledby="receipt-title">
  <p className={s.mast}>TEST RECEIPT</p>
  <h3 id="receipt-title">{d.remaining?'Part payment recorded in sandbox':'Paid in sandbox'}</h3>
  <dl className={s.facts}>
   <div><dt>Amount</dt><dd className="num"><b>{money(a.amount)}</b></dd></div><div><dt>Remaining</dt><dd className="num">{money(d.remaining)}</dd></div>
   <div><dt>Receipt</dt><dd className="num">{a.receipt}</dd></div><div><dt>Time</dt><dd className="num">{a.time}</dd></div><div><dt>Source</dt><dd>Payment simulator, verified event</dd></div>
   <div><dt>Follow-up</dt><dd>{d.remaining?'Needs a new review':d.cancelled?plural(d.cancelled,'upcoming reminder')+' cancelled':'Nothing was scheduled'}</dd></div>
  </dl>
  <button type="button" className="link" aria-disabled={!!busy} onClick={async()=>{const r=await replay();if(r)setOut('The same event arrived again and was ignored. Outstanding balance before and after: '+money(r.after)+'.')}}>{busy==='replay'?'Replaying…':'Replay the same event'}</button>
  {out&&<p className="small">{out}</p>}
 </section>
}

function Promise_({d,busy,save}:{d:Detail,busy:string,save:(until:string)=>Promise<boolean>}){
 const [until,setUntil]=useState('')
 return <form className={s.promise} onSubmit={e=>{e.preventDefault();if(until)save(until)}}><label className="field"><span>Buyer promised to pay by</span><input type="date" required min={d.today} value={until} onChange={e=>setUntil(e.target.value)}/></label><button className="btn" aria-disabled={!!busy}>Record promise</button></form>
}

function History({d}:{d:Detail}){
 const [more,setMore]=useState<Activity|null>(null),{busy,error,act}=useAction()
 useFresh(d.ref+d.workspaceRev,()=>setMore(null))
 const events=[...d.events,...(more?.events??[])],next=more?more.next:d.next
 return <section className={s.block} aria-labelledby="history"><h3 id="history" className="ruled">History</h3>
  <ol className={s.timeline}>{events.map((e,i)=><li key={e.seq}><span className={s.mark+' num'} aria-hidden>{d.eventCount-i}</span><div><p><b>{e.kind}</b></p>{e.reason&&<p>{e.reason}</p>}<p className="small"><span className="num">{e.time}</span> · {e.actor}</p></div></li>)}</ol>
  <Problem error={error}/>
  <div className={s.inline}>{next&&<button type="button" className="link" onClick={async()=>{const r=await act('more',()=>api<Activity>('activity?ref='+encodeURIComponent(d.ref)+'&limit=30&cursor='+encodeURIComponent(next)));if(r)setMore({events:[...(more?.events??[]),...r.events],next:r.next})}}>{busy?'Loading…':'Show earlier events'}</button>}<Link tabIndex={0} href={'/activity?ref='+encodeURIComponent(d.ref)}>View activity</Link></div>
 </section>
}
