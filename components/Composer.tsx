'use client'
import {useEffect,useRef,useState} from 'react'
import {api,ApiError,Dialog,Note,Problem,requestKey,useAction} from './ui'
import {useLive} from './Shell'
import {clockLabel,dateLabel,money,plural} from './words'
import tamil from '../domain/messages.ta.json'
import type {Detail} from '../server/view'
import s from './Invoice.module.css'

type Slot=Detail['slots'][number]['key']
type Preview={previewId:string,amount:number,to:string,proposals:{slot:Slot,at:number,nominal:number,body:string}[]}
const first=(d:Detail):Slot[]=>{const free=d.slots.filter(x=>!x.problem).map(x=>x.key),early=free.find(k=>k==='early4')??free.find(k=>k==='early2');return [early,free.includes('first')?'first' as Slot:early?undefined:free[0]].filter((x):x is Slot=>!!x)}

/** The server writes the message and the times. This dialog only chooses which appointments to ask for. */
export default function Composer({d,onClose,onSaved}:{d:Detail,onClose:()=>void,onSaved:()=>void}){
 const {announce}=useLive(),{busy,error,setError,act}=useAction()
 const [slots,setSlots]=useState<Slot[]>(()=>first(d)),[time,setTime]=useState(''),[custom,setCustom]=useState(false),[p,setP]=useState<Preview|null>(null),[problem,setProblem]=useState<ApiError|null>(null),[round,setRound]=useState(0),[ta,setTa]=useState(false),[done,setDone]=useState('')
 const key=useRef(requestKey()),saved=useRef<HTMLParagraphElement>(null)
 useEffect(()=>{
  if(done)return
  const stop=new AbortController(),wait=setTimeout(async()=>{
   if(!slots.length){setP(null);return}
   try{const r=await api<Preview>('invoices/'+encodeURIComponent(d.ref)+'/reminder-preview',{slotKeys:slots,...(time?{time}:{})},stop.signal);setP(r);setProblem(null);key.current=requestKey()}
   catch(e){if((e as Error).name!=='AbortError'){setP(null);setProblem(e as ApiError)}}
  },120)
  return ()=>{clearTimeout(wait);stop.abort()}
 },[slots,time,round,d.ref,done])
 useEffect(()=>{if(done)saved.current?.focus()},[done])
 function pick(k:Slot){setError(null);setSlots(slots.includes(k)?slots.filter(x=>x!==k):[...slots.filter(x=>!(k.startsWith('early')&&x.startsWith('early'))),k])}
 async function approve(){
  if(!p)return
  const r=await act('approve',()=>api<{first:number}>('invoices/'+encodeURIComponent(d.ref)+'/schedules',{previewId:p.previewId,requestKey:key.current}))
  if(r){const say=(p.proposals.length===1?'Reminder':'Reminders')+' scheduled for '+p.proposals.map(x=>clockLabel(x.at)).join(' and ')+'.';setDone(say);announce(say);onSaved()}
 }
 const changed=error?.status===409||error?.status===410
 if(done)return <Dialog title="Reminder scheduled" onClose={onClose}>
  <p ref={saved} tabIndex={-1}>{done}</p><p className="soft">The worker checks the balance, holds and permission again before it delivers. Use the sandbox clock to reach the first time.</p>
  <button type="button" className="btn primary" style={{justifySelf:'start'}} onClick={onClose}>Done</button></Dialog>
 return <Dialog title={'Review reminder for '+d.name} onClose={onClose}>
  <div className={s.composer}>
   <p><b className="num">{money(p?.amount??d.remaining)}</b> outstanding on {d.ref}, due <span className="num">{dateLabel(d.due,true)}</span>. Reminders are delivered to the sandbox inbox only.</p>
   <fieldset><legend className="label">When should it be delivered?</legend>
    <div className={s.slots}>{d.slots.map(x=>{const at=p?.proposals.find(y=>y.slot===x.key);return <label key={x.key} aria-disabled={!!x.problem}><input type="checkbox" checked={slots.includes(x.key)} disabled={!!x.problem} onChange={()=>pick(x.key)}/><span>{x.name}</span><span className="num">{at?clockLabel(at.at):x.time}</span>{x.problem?<small>{x.problem}</small>:(at?at.at!==at.nominal:x.moved)&&<small>{at?'Moved from '+clockLabel(at.nominal)+' to the next office opening':x.moved}</small>}</label>})}</div>
   </fieldset>
   {custom?<div className={s.time}><label className="field"><span>Time of day (IST)</span><input type="time" min={d.hours.opens} max={d.hours.closes} value={time||d.hours.slot} onChange={e=>setTime(e.target.value)}/></label><button type="button" className="btn" onClick={()=>{setTime('');setCustom(false)}}>Use the usual {d.hours.slot}</button><small>Office hours are {d.hours.opens} to {d.hours.closes}, Monday to Friday.</small></div>
    :<button type="button" className="link" style={{justifySelf:'start'}} onClick={()=>setCustom(true)}>Choose another time</button>}
   <Problem error={problem}><div className="row"><button type="button" className="link" onClick={()=>{setTime('');setCustom(false);setSlots(first(d));setRound(round+1);onSaved()}}>Find next opening</button></div></Problem>
   {!slots.length&&<Note tone="pending">Choose at least one time.</Note>}
   {p?.proposals.map((x,i)=><section key={x.slot} className={s.message} aria-label={'Message '+(i+1)}>
    <dl><dt>From</dt><dd>Harborline Industrial Supplies</dd><dt>To</dt><dd>{p.to}</dd><dt>At</dt><dd className="num">{clockLabel(x.at)}</dd></dl>
    <p>{x.body}</p>
    <small>The message ends with “Review test invoice” and a way to stop reminders.</small>
   </section>)}
   {p&&<details open={ta} onToggle={e=>setTa(e.currentTarget.open)}><summary>Preview a Tamil draft</summary><div className={s.message} style={{marginTop:8}}><p lang="ta">{tamil.before_due.replace('{invoice}',d.ref).replace('{balance}',money(p.amount)).replace('{due}',tamil.months[Number(d.due.slice(5,7))-1]+' '+Number(d.due.slice(8)))}</p><small>Draft only. A Tamil speaker has not reviewed it, so it cannot be scheduled.</small></div></details>}
   <Problem error={error&&changed?{...error,message:'Nothing was scheduled, because this invoice changed while you were reviewing it. Reason: '+error.message.replace(/\.$/,'')+'.'}:error}>{changed&&<button type="button" className="link" onClick={()=>{setError(null);setRound(round+1);onSaved()}}>Refresh preview</button>}</Problem>
   <div className={s.foot}><button type="button" className="btn primary" aria-disabled={!p||!!busy||changed} onClick={()=>{if(p&&!changed)approve()}}>{busy?'Scheduling…':p?'Approve '+plural(p.proposals.length,'reminder'):problem||!slots.length?'Approve reminder':'Preparing preview…'}</button><button type="button" className="btn" onClick={onClose}>Not now</button></div>
  </div>
 </Dialog>
}
