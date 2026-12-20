'use client'
import Link from 'next/link'
import {useRef,useState} from 'react'
import {useLive} from './Shell'
import {api,Dialog,Note,Problem,State,useAction,useFresh,useReady} from './ui'
import s from './pages.module.css'
type P={opens:string,closes:string,slot:string,paused:boolean,rev:number}
type M={version:string,enabled:boolean,cutoff:string}|null
export default function Settings({followUp,policy,owner,templates,model,mode}:{followUp:React.ReactNode,policy:P,owner:boolean,templates:{stage:string,text:string}[],model:M,mode:string}){
 const ready=useReady(),{refresh}=useLive(),a=useAction(),w=useAction(),z=useAction()
 const [p,setP]=useState(policy),[note,setNote]=useState(''),[text,setText]=useState('Hello {customer}, invoice {invoice} for {balance} is due on {due_date}.'),[checked,setChecked]=useState(''),[asking,setAsking]=useState<''|'sample'|'empty'>(''),reset=useRef(false)
 useFresh(policy.rev,()=>setP(policy))
 const dirty=p.opens!==policy.opens||p.closes!==policy.closes||p.slot!==policy.slot
 async function save(next:P){
  const r=await a.act('save',()=>api('policy',{opens:next.opens,closes:next.closes,slot:next.slot,paused:next.paused,rev:policy.rev}))
  if(r){const say=next.paused!==policy.paused?(next.paused?'All reminders are paused.':'Reminders can run again. Each one still needs a fresh review.'):'Reminder hours saved. Scheduled reminders need a new review.';setNote(say);refresh()}
 }
 async function start(){
  if(reset.current)return
  reset.current=true
  const r=await z.act('reset',()=>api('demo/reset',{confirm:true,mode:asking}))
  if(r){try{sessionStorage.clear()}catch{/* nothing stored */}window.location.replace('/collections')}else reset.current=false
 }
 const time=(k:'opens'|'closes'|'slot',label:string)=><label className="field"><span>{label}</span><input type="time" required disabled={!owner||!ready} value={p[k]} onChange={e=>setP({...p,[k]:e.target.value})}/></label>
 return <div className={s.page+' '+s.narrow} style={{gap:32}}>
  <h1>Settings</h1>
  <section className={s.section} aria-labelledby="policy"><h2 id="policy" className="ruled">Reminder rules</h2>
   <div>{policy.paused?<State tone="pending">All reminders are paused</State>:<State tone="ok">Reminders can run after you approve them</State>}</div>
   <form className={s.form} onSubmit={e=>{e.preventDefault();save(p)}}>
    <div className={s.times}>{time('opens','Office opens')}{time('closes','Office closes')}{time('slot','Usual time')}</div>
    <p className="small">India time, Monday to Friday, between 08:00 and 20:00. At most three reminders per invoice, at least 48 hours apart for each buyer.</p>
    {owner?<div className="row"><button className="btn primary" disabled={!dirty} aria-disabled={!dirty||!!a.busy}>{a.busy?'Saving…':'Save reminder hours'}</button><button type="button" className="btn" aria-disabled={!!a.busy} onClick={()=>save({...policy,paused:!policy.paused})}>{policy.paused?'Allow reminders again':'Pause all reminders'}</button>{!dirty&&<span className="small">Change a time to save.</span>}</div>:<p>Only the owner can change these rules.</p>}
    <div role="status">{note&&<p>{note}</p>}</div>
    <Problem error={a.error}>{a.error?.status===409&&<button type="button" className="link" onClick={()=>{a.setError(null);refresh()}}>Reload rules</button>}</Problem>
   </form>
  </section>
  {followUp}
  <section className={s.section} aria-labelledby="words"><h2 id="words" className="ruled">Reminder wording</h2>
   <p>These are the only messages the worker can deliver.</p>
   <dl className={s.section}>{templates.map(t=><div key={t.stage}><dt className="label">{t.stage}</dt><dd className={s.letter} style={{marginTop:4}}>{t.text}</dd></div>)}</dl>
   <details><summary>Try different wording</summary><form className={s.form} style={{paddingTop:12}} onSubmit={async e=>{e.preventDefault();setChecked('');const r=await w.act('check',()=>api<{preview:string}>('templates/check',{text}));if(r)setChecked(r.preview)}}><label className="field"><span>Draft wording</span><textarea value={text} onChange={e=>{setText(e.target.value);setChecked('')}}/></label><p className="small">You can use {'{customer}, {merchant}, {invoice}, {balance} and {due_date}'}. A draft is only checked here. It is never saved or delivered.</p><button className="btn" style={{justifySelf:'start'}} aria-disabled={!!w.busy}>Check wording</button><div role="status">{checked&&<p className={s.letter}>{checked}</p>}</div><Problem error={w.error}/></form></details>
  </section>
  <section className={s.section} aria-labelledby="model"><h2 id="model" className="ruled">Ordering model</h2>
   {model?<><p>{model.enabled?'The model orders future invoices that have enough payment history. Everything else follows its due date.':'The model is not in use. Invoices follow their due dates.'}</p><details><summary>Model details</summary><div style={{paddingTop:8}}><p>Version {model.version}. Trained on synthetic invoices issued before {model.cutoff}.</p><p>Not calibrated, so DuePilot never shows a percentage chance of late payment.</p></div></details></>:<Note tone="pending">The model file is missing or damaged. Invoices follow their due dates, and balances and reminders still work.</Note>}
   <p><Link tabIndex={0} href="/evidence">See the model evidence</Link></p>
  </section>
  <section className={s.section} aria-labelledby="reset"><h2 id="reset" className="ruled">Sample workspace</h2>
   <p>Start again with the original invoices and clock. {mode==='empty'&&'This workspace began empty. '}Other visitors’ workspaces are not affected.</p>
   {owner?<div className="row"><button type="button" className="btn danger" onClick={()=>setAsking('sample')}>Reset sample business</button><button type="button" className="btn" onClick={()=>setAsking('empty')}>Start an empty workspace</button></div>:<p>Only the owner can reset it.</p>}
   <p className="small">Data in this sandbox is fictional and stays on this computer. Export your ledger from Invoices at any time.</p>
  </section>
  {asking&&<Dialog title={asking==='sample'?'Reset sample business?':'Start an empty workspace?'} onClose={()=>setAsking('')}>
   <p>This closes the current workspace. Its changes, reminders and test payments will no longer be available, and its buyer links will stop working.</p>
   <Problem error={z.error}><button type="button" className="link" onClick={()=>{window.location.replace('/collections')}}>Check current workspace</button></Problem>
   <div className="row"><button type="button" className="btn danger" aria-disabled={!!z.busy} onClick={start}>{z.busy?'Resetting…':asking==='sample'?'Reset now':'Start empty'}</button><button type="button" className="btn" onClick={()=>setAsking('')}>Keep working</button></div>
  </Dialog>}
 </div>
}
