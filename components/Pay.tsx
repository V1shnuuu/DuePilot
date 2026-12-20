'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {CircleCheck} from 'lucide-react'
import {api,ApiError,longDate,Note,Problem,State,useAction,useReady} from './ui'
import {clockLabel,dateLabel,money} from './words'
import s from './Pay.module.css'

type Bill={view:string,pending?:boolean,merchant:string,ref:string,due:string,remaining:number,receipt?:{amount:number,receipt:string,at:number},attempt?:{id:string,method:string,state:string,amount:number},stopped?:boolean,blocked?:boolean,report?:{kind:string,until:string|null,id:string}[],now?:number}
type Method='UPI'|'Hosted checkout'
const rupees=(text:string)=>/^\d{1,10}(\.\d{1,2})?$/.test(text.trim())?Math.round(Number(text.trim())*100):NaN
const today=(now:number)=>new Date(now+19800000).toISOString().slice(0,10)

export function Inactive(){return <Frame><section className="stack"><h1>Payment link closed</h1><p>This payment link is no longer active. Ask the business for an updated link.</p><p className="small">This can happen when the balance changed, the link expired, another invoice opened in this browser, or the sample was reset.</p></section></Frame>}
function Frame({children}:{children:React.ReactNode}){return <div className={s.page}><header className={s.banner}>Demo only. No real money moves.</header><main className={s.body}>{children}</main></div>}

export default function Pay({first}:{first:Bill}){
 const [bill,setBill]=useState(first),[gone,setGone]=useState(false),[method,setMethod]=useState<Method>(first.attempt?.method==='Hosted checkout'?'Hosted checkout':'UPI'),[part,setPart]=useState(false),[amount,setAmount]=useState(''),[fieldError,setFieldError]=useState(''),[slowId,setSlow]=useState(''),[said,setSaid]=useState('')
 const {busy,error,setError,act}=useAction(),ready=useReady(),head=useRef<HTMLHeadingElement>(null),input=useRef<HTMLInputElement>(null)
 const attempt=bill.attempt?.state==='pending'?bill.attempt:null
 const reading=useRef(0)
 const load=useCallback(async()=>{
  const id=++reading.current
  try{
   const b=await api<Bill>('buyer/invoice',undefined,undefined,first.view)
   if(id===reading.current)setBill(b)
   return b
  }
  catch(e){if(e instanceof ApiError&&e.status===410){setGone(true);return}throw e}
 },[first.view])
 const waiting=attempt?.id,paid=!!bill.receipt
 useEffect(()=>{if(waiting||paid)head.current?.focus()},[waiting,paid])
 // Three spaced reads, then the buyer decides when to look again.
 useEffect(()=>{
  if(!waiting)return
  const timers=[3000,8000,18000].map((ms,i)=>setTimeout(()=>{load().catch(()=>{});if(i===2)setSlow(waiting)},ms))
  return ()=>timers.forEach(clearTimeout)
 },[waiting,load])
 useEffect(()=>{const look=()=>{if(document.visibilityState==='visible')load().catch(()=>{})};document.addEventListener('visibilitychange',look);return ()=>document.removeEventListener('visibilitychange',look)},[load])
 if(gone)return <Inactive/>
 if(bill.receipt)return <Receipt bill={bill} head={head}/>

 async function start(e:React.FormEvent){
  e.preventDefault();setFieldError('');setSaid('')
  if(part){const n=rupees(amount);if(!(n>0)||n>bill.remaining){setFieldError(n>bill.remaining?'Enter '+money(bill.remaining)+' or less.':'Enter an amount like 18000 or 1250.35.');input.current?.focus();return}}
  await act('start',async()=>{await api('buyer/intents',{method,...(part?{amount:amount.trim()}:{})},undefined,bill.view);await load()})
 }
 async function outcome(kind:'confirmed'|'declined'){
  const r=await act(kind,async()=>{const x=await api<{status:string}>('simulator/intents/'+attempt!.id+'/outcomes',{outcome:kind},undefined,bill.view);await load();return x})
  if(r?.status==='declined')setSaid('Test payment declined. No balance changed.')
  if(r?.status==='review')setSaid('The business needs to check this test payment. The balance has not changed.')
 }
 const check=()=>act('check',async()=>{const b=await load();if(b&&!b.receipt)setSaid(b.pending?'Still waiting for test payment confirmation.':'Latest status loaded.')})
 return <Frame>
  <header className={s.bill}>
   <p className={s.merchant}>{bill.merchant}</p>
   <h1 ref={attempt?undefined:head} tabIndex={-1}><span className="sr">Invoice {bill.ref}, </span><span className="num">{money(bill.remaining)}</span></h1>
   <p>Invoice <b>{bill.ref}</b> · due <span className="num">{longDate(bill.due)}</span></p>
  </header>
  <div role="status">{said&&<p className={s.said}>{said}</p>}</div>
  {bill.blocked?<Note tone="pending"><p><b>This bill is under review.</b> You cannot pay it here until {bill.merchant} has checked it. The balance is unchanged.</p></Note>
  :attempt?<section className={s.attempt} aria-labelledby="waiting">
   <h2 id="waiting" ref={head} tabIndex={-1}>{attempt.method==='UPI'?'Test UPI request':'Review test checkout'}</h2>
   <State tone="pending">Waiting for test payment confirmation</State>
   <dl><div><dt>To</dt><dd>{bill.merchant}</dd></div><div><dt>Amount</dt><dd className="num"><b>{money(attempt.amount)}</b></dd></div><div><dt>Payment reference</dt><dd className="num">{attempt.id.slice(0,8)}</dd></div></dl>
   {slowId===attempt.id&&<p>Confirmation is taking longer than expected. Check status before trying again.</p>}
   <div className={s.actions}>
    <button type="button" className="btn primary" aria-disabled={!!busy} onClick={()=>outcome('confirmed')}>{busy==='confirmed'?'Confirming…':attempt.method==='UPI'&&attempt.amount===bill.remaining?'Simulate successful test payment':'Confirm test amount'}</button>
    <button type="button" className="btn" aria-disabled={!!busy} onClick={check}>{busy==='check'?'Checking…':'Check payment status'}</button>
    <button type="button" className="btn quiet" aria-disabled={!!busy} onClick={()=>outcome('declined')}>{busy==='declined'?'Declining…':'Simulate a declined payment'}</button>
   </div>
   <p className="small">These buttons stand in for your bank or UPI app. Nothing is marked paid until the test provider confirms it.</p>
   <Problem error={error}>{error?.code==='offline'&&<button type="button" className="link" onClick={()=>{setError(null);check()}}>Check receipt</button>}</Problem>
  </section>
  :bill.pending?<section className={s.attempt}>
   <h2>Payment already pending</h2><p>Another link for this invoice has a payment in progress. Check its status before starting again.</p>
   <button type="button" className="btn" aria-disabled={!!busy} onClick={check}>Check payment status</button>
   <Problem error={error}/>
  </section>
  :<form className={s.form} onSubmit={start} noValidate>
   {bill.attempt?.state==='declined'&&!said&&<Note tone="pending">The last test payment was declined. No balance changed. You can try again.</Note>}
   {bill.attempt?.state==='expired'&&<Note tone="pending">The last test payment expired. No balance changed.</Note>}
   <fieldset className={s.methods}><legend className="label">Review payment</legend>
    {([['UPI','UPI','A test request. No UPI app opens.'],['Hosted checkout','Checkout page','A test page with the same amount.']] as const).map(([v,label,hint])=><label key={v}><input type="radio" name="method" checked={method===v} onChange={()=>setMethod(v)}/><span><b>{label}</b><small>{hint}</small></span></label>)}
   </fieldset>
   <fieldset className={s.amounts}><legend className="label">Amount</legend>
    <label><input type="radio" name="part" checked={!part} onChange={()=>{setPart(false);setFieldError('')}}/>Full balance <span className="num">{money(bill.remaining)}</span></label>
    <label><input type="radio" name="part" checked={part} onChange={()=>{setPart(true);requestAnimationFrame(()=>input.current?.focus())}}/>Part of it</label>
    {part&&<label className="field" style={{paddingLeft:30}}><span>Amount in rupees</span><input ref={input} inputMode="decimal" autoComplete="off" value={amount} aria-invalid={!!fieldError} aria-describedby={fieldError?'amount-error':undefined} onChange={e=>{setAmount(e.target.value);setFieldError('')}}/>{fieldError&&<b id="amount-error" className={s.bad}>{fieldError}</b>}</label>}
   </fieldset>
   <button className="btn primary" disabled={!ready} data-wait={!ready||undefined} aria-disabled={!!busy}>{busy==='start'?'Starting…':'Start test payment'}</button>
   <p className="small">No fee in this demo. Never enter real bank or card details here.</p>
   <Problem error={error}>{error&&(error.status===409||error.code==='offline')&&<button type="button" className="link" onClick={()=>{setError(null);check()}}>Check payment status</button>}</Problem>
  </form>}
  <Concerns bill={bill} reload={load}/>
 </Frame>
}

const words:Record<string,string>={'Payment reported':'You told us this is already paid','Promise':'You promised to pay','Quantity dispute':'You reported a wrong quantity','Price dispute':'You reported a wrong price','Delivery dispute':'You reported missing goods'}
function Concerns({bill,reload}:{bill:Bill,reload:()=>Promise<unknown>}){
 const [open,setOpen]=useState<''|'paid'|'promise'|'problem'|'stop'>(''),[until,setUntil]=useState(''),[kind,setKind]=useState(''),[done,setDone]=useState(''),{busy,error,setError,act}=useAction(),told=useRef<HTMLParagraphElement>(null),from=useRef<HTMLElement|null>(null)
 const now=bill.now??0,reports=(bill.report??[]).filter(r=>words[r.kind])
 useEffect(()=>{if(done)told.current?.focus()},[done])
 function toggle(next:typeof open,e:React.MouseEvent<HTMLElement>){from.current=e.currentTarget;setError(null);setDone('');setOpen(open===next?'':next)}
 async function send(body:{kind:string,until?:string},say:(id?:string)=>string){
  const r=await act('send',async()=>{const x=await api<{id?:string}>('buyer/concerns',body,undefined,bill.view);await reload();return x})
  if(r){setOpen('');setDone(say(r.id))}
 }
 const back=()=>{setOpen('');from.current?.focus()}
 const item=(key:'paid'|'promise'|'problem'|'stop',label:string,body:React.ReactNode)=><div className={s.concern}><button type="button" aria-expanded={open===key} onClick={e=>toggle(key,e)}>{label}</button>{open===key&&<div className="stack">{body}<Problem error={error}>{error?.code==='offline'&&<button type="button" className="link" onClick={()=>{setError(null);reload()}}>Check report status</button>}</Problem></div>}</div>
 const buttons=(label:string)=><div className="row"><button className="btn primary" aria-disabled={!!busy}>{busy?'Sending…':label}</button><button type="button" className="btn" onClick={back}>Back</button></div>
 return <section className={s.concerns} aria-label="Tell the business something else">
  {done&&<p ref={told} tabIndex={-1} className={s.said}><CircleCheck size={18} aria-hidden/>{done}</p>}
  {reports.map(r=><p key={r.id} className="small">{words[r.kind]}{r.until&&' by '+dateLabel(r.until,true)}. Report {r.id}. The balance stays open until {bill.merchant} confirms.</p>)}
  {item('paid','Already paid',<form className="stack" onSubmit={e=>{e.preventDefault();send({kind:'paid'},id=>'Thank you. Report '+id+' is waiting for the business to check. Reminders are paused and the balance stays open.')}}><p>We will pause reminders and ask {bill.merchant} to look for your payment. The balance stays open until they find it.</p>{buttons('Report as paid')}</form>)}
  {item('promise','Promise a date',<form className="stack" onSubmit={e=>{e.preventDefault();if(until)send({kind:'promise',until},()=>'Thank you. Reminders wait until after '+dateLabel(until,true)+'. You can still pay here at any time.')}}><label className="field"><span>I will pay by</span><input type="date" required min={today(now)} max={today(now+60*86400000)} value={until} onChange={e=>setUntil(e.target.value)}/></label><p>Reminders wait until after this date. This is not a payment.</p>{buttons('Send promise')}</form>)}
  {item('problem','Something wrong with this invoice?',<form className="stack" onSubmit={e=>{e.preventDefault();if(kind)send({kind},id=>'Thank you. Report '+id+' was recorded. Reminders and payment are paused while the business checks.')}}><fieldset className={s.amounts}><legend className="label">What is wrong?</legend>{([['quantity','The quantity is wrong'],['price','The price is wrong'],['missing','Goods are missing']] as const).map(([v,l])=><label key={v}><input type="radio" name="problem" required checked={kind===v} onChange={()=>setKind(v)}/>{l}</label>)}</fieldset>{buttons('Report a problem')}</form>)}
  {bill.stopped?<p className="small">You have stopped reminders from {bill.merchant}.</p>:item('stop','Stop reminders',<form className="stack" onSubmit={e=>{e.preventDefault();send({kind:'stop'},()=>'Reminders are stopped. The invoice is still open.')}}><p>You will get no more reminders about any invoice from {bill.merchant}. The balance stays open.</p>{buttons('Stop reminders now')}</form>)}
 </section>
}

function Receipt({bill,head}:{bill:Bill,head:React.Ref<HTMLHeadingElement>}){
 const r=bill.receipt!
 return <Frame><article className={s.receipt} aria-labelledby="paid">
  <p className={s.mast}>TEST RECEIPT</p>
  <h1 id="paid" ref={head} tabIndex={-1}>{bill.remaining?'Part payment confirmed in sandbox':'Paid in sandbox'}</h1>
  <p className={s.big+' num'}>{money(r.amount)}</p>
  <dl><div><dt>Paid to</dt><dd>{bill.merchant}</dd></div><div><dt>Invoice</dt><dd>{bill.ref}</dd></div><div><dt>Receipt</dt><dd className="num">{r.receipt}</dd></div><div><dt>Time</dt><dd className="num">{clockLabel(r.at)}</dd></div><div><dt>Remaining balance</dt><dd className="num"><b>{money(bill.remaining)}</b></dd></div></dl>
  <p className="small">{bill.remaining?'This link is now closed. '+bill.merchant+' will share an updated one for the rest.':'Nothing more is due on this invoice.'} This is a test receipt, not proof of a real payment.</p>
 </article><p className="noprint"><button type="button" className="btn" onClick={()=>print()}>Print test receipt</button></p></Frame>
}
