'use client'
import {useState} from 'react'
import {useLive} from './Shell'
import {api,Problem,State,useAction} from './ui'
/** Buyers can stop reminders at any time. Only the owner can allow them again. */
export default function Contact({c,owner}:{c:{buyer:string,name:string,alias:string|null,consent:boolean,rev:number},owner:boolean}){
 const {refresh,announce}=useLive(),{busy,error,setError,act}=useAction(),[alias,setAlias]=useState(''),[note,setNote]=useState('')
 async function save(consent:boolean){
  const r=await act('save',()=>api('customers/'+encodeURIComponent(c.buyer)+'/contact',{consent,rev:c.rev,...(alias.trim()?{alias:alias.trim()}:{})}))
  if(r){const say=consent?'Reminders allowed. Earlier approvals need a new review.':'Reminders stopped. Any scheduled reminders for this buyer need a new review.';setNote(say);announce(say);setAlias('');refresh()}
 }
 return <section className="stack" aria-labelledby="contact"><h2 id="contact" className="ruled">Contact permission</h2>
  {!c.alias?<p>No sample contact yet.</p>:c.consent?<State tone="ok">Reminders allowed, to {c.alias}</State>:<State tone="pending">Opted out. No reminders</State>}
  <p className="small">Applies to every invoice for {c.name}. Balances do not change.</p>
  {c.consent?<button type="button" className="btn" style={{justifySelf:'start'}} aria-disabled={!!busy} onClick={()=>save(false)}>{busy?'Saving…':'Stop reminders'}</button>
  :!owner?<p>Only the owner can allow reminders.</p>
  :<form className="stack" onSubmit={e=>{e.preventDefault();save(true)}}>{!c.alias&&<label className="field"><span>Sample contact</span><input required pattern="[A-Za-z0-9\-]{1,48}-demo" placeholder="pine-demo" value={alias} onChange={e=>setAlias(e.target.value)}/><small>A made-up name ending in -demo. Never a real address.</small></label>}<button className="btn" style={{justifySelf:'start'}} aria-disabled={!!busy}>{busy?'Saving…':'Allow reminders'}</button>{c.alias&&<p className="small">Only do this if the buyer asked to hear from you again.</p>}</form>}
  <div role="status">{note&&<p>{note}</p>}</div>
  <Problem error={error}>{error?.status===409&&<button type="button" className="link" onClick={()=>{setError(null);refresh()}}>Reload permissions</button>}</Problem>
 </section>
}
