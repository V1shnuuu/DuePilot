'use client'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import {api,Mark,Problem,useAction,useReady} from './ui'
import s from './Start.module.css'
export default function Start(){
 const router=useRouter(),{busy,error,act}=useAction(),ready=useReady(),[mode,setMode]=useState<'sample'|'empty'>('sample'),[opened,setOpened]=useState(false)
 async function open(next:'sample'|'empty'){
  if(opened)return
  setMode(next)
  const ok=await act(next,()=>api('demo/sessions',{mode:next}))
  if(ok){setOpened(true);router.replace('/collections');router.refresh()}
 }
 const working=!!busy||opened
 return <main className={s.page}>
  <header className={s.top}><span className={s.brand}><Mark/>DuePilot</span><span className="pill">Demo mode</span></header>
  <div className={s.body}>
   <section className={s.lead}>
    <h1>Know whom to follow up with before an invoice goes late.</h1>
    <p>DuePilot orders a small supplier’s open invoices using each buyer’s payment history, schedules the reminders you approve, and stops them as soon as a payment is confirmed.</p>
    <div className={s.actions}>
     <button className="btn primary" disabled={!ready} data-wait={!ready||undefined} aria-disabled={working} onClick={()=>open(mode)}>{working&&mode==='sample'?'Opening sample business…':error?'Retry opening sample':'Open sample business'}</button>
     <button className="btn quiet" disabled={!ready} data-wait={!ready||undefined} aria-disabled={working} onClick={()=>open('empty')}>{working&&mode==='empty'?'Opening…':'Start with an empty workspace'}</button>
    </div>
    <Problem error={error}/>
    <p className="small">No sign-up. No email, SMS or real payment leaves this sandbox. Your copy is separate from everyone else’s.</p>
   </section>
   <section className={s.morning} aria-labelledby="morning">
    <h2 id="morning" className="ruled">What you can do in the sample</h2>
    <ol>
     <li><b>Decide</b><span>See what is due this week, what is on hold, and which buyer to contact first, with the reasons.</span></li>
     <li><b>Schedule</b><span>Read the exact message, approve its times, then move the sample clock forward.</span></li>
     <li><b>Pay as the buyer</b><span>Open the delivered message and make a test payment.</span></li>
     <li><b>See it settle</b><span>The balance falls once and the remaining reminder is cancelled.</span></li>
    </ol>
   </section>
  </div>
  <footer className={s.foot}>Harborline Industrial Supplies and every buyer in the sample are fictional. The estimate was trained on synthetic data.</footer>
 </main>
}
