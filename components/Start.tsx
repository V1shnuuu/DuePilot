'use client'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import {ArrowRight,BellRing,ChartColumn,Check,CircleCheck,FileSpreadsheet,ListChecks,ReceiptText,Smartphone} from 'lucide-react'
import {api,Mark,Problem,useAction,useReady} from './ui'
import s from './Start.module.css'
// Fixed figures from the fictional sample on Mon 14 Dec 2026, the day every new copy starts.
const queue=[['Delta Bushings','Due today','₹9,800','0 of 4 past invoices paid late'],['Ashwood Bearings','Due in 4 days','₹42,800','3 of 5 past invoices paid late'],['Reed Steel','Due in 2 days','₹16,500','1 of 4 past invoices paid late']]
const week=[['Mon',14,'₹9,800',9800,false],['Tue',15,'₹12,500',12500,true],['Wed',16,'₹16,500',16500,false],['Thu',17,'₹0',0,false],['Fri',18,'₹63,800',63800,false],['Sat',19,'₹0',0,false],['Sun',20,'₹6,650',6650,true]] as const
const steps=[['Decide','See what is due this week, what is on hold, and which buyer to contact first, with the reasons.'],['Schedule','Read the exact message, approve its times, then move the sample clock forward.'],['Pay as the buyer','Open the delivered message and make a test payment.'],['See it settle','The balance falls once and the remaining reminder is cancelled.']]
const features=[
 [ListChecks,'A queue that explains itself','Each position comes with the buyer’s payment record. A first invoice says there is not enough history instead of guessing.'],
 [BellRing,'Nothing sends without approval','You read the exact wording and times first. Disputes, promises and missing permission put an invoice on hold.'],
 [Smartphone,'A payment page for the buyer','Pay in full or in part, promise a date, or say it is already paid, from a phone.'],
 [ReceiptText,'One confirmation, one change','A repeated confirmation does not count twice. A settled invoice stops being chased.'],
 [ChartColumn,'Receivables at a glance','Ageing, due dates, buyer share and promises, with printable buyer statements.'],
 [FileSpreadsheet,'Bring your own CSV','Mistakes are listed row by row before anything is saved.'],
] as const
export default function Start(){
 const router=useRouter(),{busy,error,act}=useAction(),ready=useReady(),[mode,setMode]=useState<'sample'|'empty'>('sample'),[opened,setOpened]=useState(false)
 async function open(next:'sample'|'empty'){
  if(opened)return
  setMode(next)
  const ok=await act(next,()=>api('demo/sessions',{mode:next}))
  if(ok){setOpened(true);router.replace('/collections');router.refresh()}
 }
 const working=!!busy||opened
 return <div className={s.page}>
  <header className={s.top}>
   <span className={s.brand}><Mark/>DuePilot</span>
   <nav aria-label="On this page"><a href="#how">How it works</a><a href="#features">Features</a><a href="#limits">Limits</a></nav>
   <span className="pill">Demo mode</span>
  </header>
  <main>
   <section id="start" className={s.hero}>
    <div className={s.lead}>
     <p className={s.kicker}>Collections for small suppliers</p>
     <h1>Know whom to follow up with <em>before</em> an invoice goes late.</h1>
     <p className={s.sub}>DuePilot orders a small supplier’s open invoices using each buyer’s payment history, schedules the reminders you approve, and stops them as soon as a payment is confirmed.</p>
     <div className={s.actions}>
      <button className="btn primary" disabled={!ready} data-wait={!ready||undefined} aria-disabled={working} onClick={()=>open(mode)}>{working&&mode==='sample'?'Opening sample business…':error?'Retry opening sample':'Open sample business'}<ArrowRight size={18} aria-hidden/></button>
      <button className="btn quiet" disabled={!ready} data-wait={!ready||undefined} aria-disabled={working} onClick={()=>open('empty')}>{working&&mode==='empty'?'Opening…':'Start with an empty workspace'}</button>
     </div>
     <Problem error={error}/>
     <ul className={s.assure}>{['No sign-up','No real email, SMS or money','Your own separate copy'].map(x=><li key={x}><Check size={16} aria-hidden/>{x}</li>)}</ul>
    </div>
    <figure className={s.preview}>
     <div className={s.card}>
      <div className={s.total}><div><p>Outstanding balance</p><b className="num">₹1,42,000</b></div><p><span className="num">8</span> open invoices<br/><span className="num">₹51,900</span> on hold</p></div>
      <p className={s.cardTitle}>Next to follow up</p>
      <ol>{queue.map(([name,due,amount,record],i)=><li key={name} className={i===1?s.picked:undefined}><span className="num">{i+1}</span><div><b>{name}</b><small>{record}</small></div><div className="right"><b className="num">{amount}</b><small>{due}</small></div></li>)}</ol>
     </div>
     <div className={s.toast}><CircleCheck size={20} aria-hidden/><p><b>Reminder scheduled</b><small>Ashwood Bearings · Mon 14 Dec, 10:30 IST</small></p></div>
     <figcaption>From the fictional sample business on Monday 14 December 2026.</figcaption>
    </figure>
   </section>

   <section className={s.week} aria-labelledby="week">
    <div><h2 id="week">The week, before it happens</h2><p><b className="num">₹1,09,250</b> falls due from 14 to 20 December. Filled bars can be followed up. Outlined bars are on hold.</p></div>
    <ul>{week.map(([day,date,amount,value,held])=><li key={day}><span className={s.track}><i className={held?s.held:undefined} style={{height:value/638+'%'}}/></span><b className="num">{amount}</b><small>{day} {date}<span className="sr">{held?', on hold':''}</span></small></li>)}</ul>
   </section>

   <section id="how" className={s.how} aria-labelledby="how-title">
    <div className={s.wrap}>
     <h2 id="how-title">What you can do in the sample</h2>
     <ol>{steps.map(([title,text])=><li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
    </div>
   </section>

   <section id="features" className={s.features} aria-labelledby="features-title">
    <h2 id="features-title">Made for the person doing the chasing</h2>
    <ul>{features.map(([Icon,title,text])=><li key={title}><span><Icon size={22} aria-hidden/></span><h3>{title}</h3><p>{text}</p></li>)}</ul>
   </section>

   <section id="limits" className={s.limits} aria-labelledby="limits-title">
    <div><h2 id="limits-title">What this is, plainly</h2>
     <p>A working sandbox, not a live service. Payments are simulated and messages stay in an internal inbox. The late-payment estimate was trained on synthetic data, so it shows how the method works and says nothing yet about real buyers.</p></div>
    <a className="btn primary" href="#start">Try it with the sample<ArrowRight size={18} aria-hidden/></a>
   </section>
  </main>
  <footer className={s.foot}>Harborline Industrial Supplies and every buyer in the sample are fictional. The estimate was trained on synthetic data.</footer>
 </div>
}
