'use client'
import {useState} from 'react'
import {useLive} from './Shell'
import {api,Dialog,Problem,State,useAction,useFresh,useReady} from './ui'
import {counts,PlanLists} from './Plan'
import {slotNames,type Slot} from '../domain/policy'
import type {Plan,View} from '../server/sequence'
import s from './pages.module.css'

export default function FollowUp({data,owner}:{data:View,owner:boolean}){
 const ready=useReady(),{refresh}=useLive(),a=useAction()
 const saved={steps:data.steps,ceiling:String(data.ceiling/100)}
 const [steps,setSteps]=useState(saved.steps),[ceiling,setCeiling]=useState(saved.ceiling),[trial,setTrial]=useState<Plan|null>(null),[note,setNote]=useState('')
 useFresh(data.rev,()=>{setSteps(data.steps);setCeiling(String(data.ceiling/100))})
 const dirty=ceiling!==saved.ceiling||[...steps].sort().join()!==[...saved.steps].sort().join()
 const pick=(k:Slot)=>{setNote('');setSteps(steps.includes(k)?steps.filter(x=>x!==k):[...steps.filter(x=>!(k.startsWith('early')&&x.startsWith('early'))),k])}
 async function review(){
  setNote('')
  const r=await a.act('trial',()=>api<Plan>('sequence/preview',{steps,ceiling:ceiling.trim()}))
  if(r)setTrial(r)
 }
 async function save(enabled:boolean,values:{steps:Slot[],ceiling:string}){
  const r=await a.act('save',()=>api<{cancelled:number,plan:Plan|null}>('sequence',{enabled,...values,rev:data.rev}))
  if(!r)return
  setTrial(null)
  setNote(r.plan?'Automatic follow-up is on. Today: '+counts(r.plan)+'.':'Automatic follow-up is off. '+(r.cancelled?r.cancelled+' of its upcoming reminders cancelled.':'It had nothing queued.'))
  refresh()
 }
 return <section className={s.section} aria-labelledby="follow"><h2 id="follow" className="ruled">Automatic follow-up</h2>
  <div>{data.enabled?<State tone="ok">On. Due reminders are scheduled each working day</State>:<State tone="plain">Off. Every reminder waits for you</State>}</div>
  <p>Schedules the reminders you choose, using the same checks and wording as your own approval. A buyer you have never approved a reminder for waits for you, and so does anything that changed since you approved it.</p>
  <form className={s.form} onSubmit={e=>{e.preventDefault();if(data.enabled){if(dirty)save(true,{steps,ceiling:ceiling.trim()})}else review()}}>
   <fieldset className={s.choices}><legend className="label">When to remind</legend>{(Object.keys(slotNames) as Slot[]).map(k=><label key={k}><input type="checkbox" disabled={!owner||!ready} checked={steps.includes(k)} onChange={()=>pick(k)}/> {slotNames[k]} the due date</label>)}</fieldset>
   <label className="field"><span>Ask me first above (₹)</span><input inputMode="decimal" autoComplete="off" disabled={!owner||!ready} value={ceiling} onChange={e=>{setCeiling(e.target.value);setNote('')}}/></label>
   {owner?<div className="row">{data.enabled?<><button className="btn primary" disabled={!dirty} aria-disabled={!dirty||!!a.busy}>{a.busy==='save'?'Saving…':'Save follow-up'}</button><button type="button" className="btn" aria-disabled={!!a.busy} onClick={()=>save(false,saved)}>Turn off</button></>
    :<button className="btn primary" aria-disabled={!ready||!!a.busy}>{a.busy==='trial'?'Checking…':'Review and turn on'}</button>}</div>:<p>Only the owner can change this.</p>}
   <div role="status">{note&&<p>{note}</p>}</div>
   {!trial&&<Problem error={a.error}>{a.error?.status===409&&<button type="button" className="link" onClick={()=>{a.setError(null);refresh()}}>Reload follow-up</button>}</Problem>}
  </form>
  {trial&&<Dialog title="Turn on automatic follow-up?" onClose={()=>setTrial(null)}>
   <p><b>{counts(trial,true)}</b></p>
   <PlanLists plan={trial} future/>
   <p className="small">Nothing is sent now. Messages are written to the sandbox inbox at their time, and you can cancel any of them first.</p>
   <Problem error={a.error}/>
   <div className="row"><button type="button" className="btn primary" aria-disabled={!!a.busy} onClick={()=>save(true,{steps,ceiling:ceiling.trim()})}>{a.busy?'Turning on…':'Turn on'}</button><button type="button" className="btn" onClick={()=>setTrial(null)}>Not now</button></div>
  </Dialog>}
 </section>
}
