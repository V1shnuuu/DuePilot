'use client'
import Link from 'next/link'
import {usePathname,useRouter} from 'next/navigation'
import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react'
import {ChartNoAxesColumn,ChartPie,FileText,History,Inbox,ListChecks,Menu,SlidersHorizontal,Users,X} from 'lucide-react'
import {api,Mark,Problem,State,useAction} from './ui'
import {clockLabel} from '../domain/core'
import s from './Shell.module.css'

const places=[['/collections','Collections',ListChecks],['/invoices','Invoices',FileText],['/customers','Customers',Users],['/reports','Reports',ChartPie],['/inbox','Inbox (internal)',Inbox],['/activity','Activity',History],['/evidence','Model evidence',ChartNoAxesColumn],['/settings','Settings',SlidersHorizontal]] as const
type Live={announce:(m:string)=>void,refresh:()=>void,role:string,now:number,online:boolean}
const Ctx=createContext<Live>({announce(){},refresh(){},role:'owner',now:0,online:true})
export const useLive=()=>useContext(Ctx)

export default function Shell({children,role,now,rev,next}:{children:React.ReactNode,role:string,now:number,rev:number,next:number|null}){
 const router=useRouter(),path=usePathname(),[menu,setMenu]=useState(false),[said,setSaid]=useState(''),[worker,setWorker]=useState<'running'|'stopped'|'unknown'>('unknown'),[online,setOnline]=useState(true),[ended,setEnded]=useState(false)
 const seen=useRef(rev),toggle=useRef<HTMLButtonElement>(null)
 useEffect(()=>{seen.current=rev},[rev])
 // Overlapping refreshes make Next.js reload the whole page, which closes any open dialog. Ask once for each burst.
 const due=useRef<ReturnType<typeof setTimeout>>(undefined)
 const refresh=useCallback(()=>{clearTimeout(due.current);due.current=setTimeout(()=>router.refresh(),150)},[router])
 const announce=useCallback((m:string)=>{setSaid('');setTimeout(()=>setSaid(m),60)},[])
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>,alive=true
  async function look(){
   clearTimeout(timer)
   if(document.visibilityState==='visible')try{
    const r=await api<{rev:number,worker:'running'|'stopped'}>('revision')
    if(!alive)return
    setOnline(true);setWorker(r.worker)
    if(r.rev!==seen.current){seen.current=r.rev;refresh()}
   }catch(e){if(!alive)return;const x=e as {code?:string};if(x.code==='session')setEnded(true);else if(x.code==='offline')setOnline(false)}
   if(alive)timer=setTimeout(look,2000)
  }
  look()
  const wake=()=>{look()},off=()=>setOnline(false)
  window.addEventListener('focus',wake);window.addEventListener('online',wake);window.addEventListener('offline',off)
  return ()=>{alive=false;clearTimeout(timer);window.removeEventListener('focus',wake);window.removeEventListener('online',wake);window.removeEventListener('offline',off)}
 },[refresh])
 // A page change without a connection ends on the browser's error page and loses the app, so stay put.
 useEffect(()=>{
  const stay=(e:MouseEvent)=>{
   const a=(e.target as Element).closest?.('a[href^="/"]:not([download])')
   if(a&&!navigator.onLine){e.preventDefault();announce('You are offline. That screen opens when the connection returns.')}
  }
  document.addEventListener('click',stay,true)
  return ()=>document.removeEventListener('click',stay,true)
 },[announce])
 return <Ctx.Provider value={{announce,refresh,role,now,online}}>
  {/* Explicit tab stops keep links in keyboard order on Windows WebKit. */}
  <a tabIndex={0} className="skip" href="#main">Skip to content</a>
  <div className={s.frame}>
   <header className={s.bar}><Link tabIndex={0} href="/collections" className={s.brand}><Mark/>DuePilot</Link><button ref={toggle} className="btn" aria-expanded={menu} aria-controls="rail" onClick={()=>setMenu(!menu)}>{menu?<X size={18} aria-hidden/>:<Menu size={18} aria-hidden/>}Menu</button></header>
   <div id="rail" className={s.rail+(menu?' '+s.open:'')} onKeyDown={e=>{if(e.key==='Escape'&&menu){setMenu(false);toggle.current?.focus()}}}>
    <section aria-label="Business">
     <Link tabIndex={0} href="/collections" className={s.brand+' '+s.wide}><Mark/>DuePilot</Link>
     <p className={s.business}><b>Harborline Industrial Supplies</b><span>Fictional sample business</span></p>
    </section>
    <nav aria-label="Main"><ul>{places.map(([href,label,Icon])=><li key={href}><Link tabIndex={0} href={href} onClick={()=>setMenu(false)} aria-current={path.startsWith(href)?'page':undefined}><Icon size={17} strokeWidth={1.75} aria-hidden/>{label}</Link></li>)}</ul></nav>
    <Clock now={now} next={next} role={role} worker={worker}/>
   </div>
   <main id="main" tabIndex={-1} className={s.main}>
    {!online&&<div className={s.strip} role="status">You are offline. Showing the last saved view from {clockLabel(now)}. Changes are paused and other screens will not open until the connection returns.</div>}
    {ended&&<div className={s.strip} role="alert">This session has ended. <Link tabIndex={0} href="/">Open the sample business again</Link>. Saved records are unaffected.</div>}
    {worker==='stopped'&&online&&<div className={s.strip} role="status">The reminder worker is not responding. Due reminders will wait. All records are still readable.</div>}
    {children}
   </main>
  </div>
  <div className="sr" role="status" aria-live="polite" data-testid="announcer">{said}</div>
 </Ctx.Provider>
}

function Clock({now,next,role,worker}:{now:number,next:number|null,role:string,worker:string}){
 const {refresh,announce}=useLive(),{busy,error,act}=useAction(),[to,setTo]=useState(''),[run,setRun]=useState<string|{to:number,due:number}>(''),owner=role==='owner'
 async function move(body:{minutes?:number,to?:number}){
  setRun('')
  const r=await act('clock',()=>api<{to:number,due:number}>('demo/advance',body))
  if(!r)return
  const m='Clock moved to '+clockLabel(r.to)+'. '+(r.due?r.due+(r.due===1?' reminder is':' reminders are')+' due. The worker will check '+(r.due===1?'it':'them')+' now.':'No reminders are due.')
  setRun(r);announce(m);refresh();setTimeout(refresh,1300)
 }
 // The line under the clock follows the saved jobs, so it never says a reminder is waiting after the worker has handled it.
 const waiting=typeof run==='object'&&(now<run.to||(next!==null&&next<=now)),many=typeof run==='object'&&run.due>1
 const line=typeof run==='string'?run:'Clock moved to '+clockLabel(run.to)+'. '+(!run.due?'No reminders were due.':waiting?run.due+(many?' reminders are':' reminder is')+' due. The worker will check '+(many?'them':'it')+' now.':'The worker checked '+run.due+(many?' reminders.':' reminder.'))
 async function process(){
  const r=await act('process',()=>api<{checked:number,delivered:number,next:string|null}>('demo/process',{}))
  if(!r)return
  const m=r.delivered?r.delivered+' delivered to the sandbox inbox.':r.checked?'Checked '+r.checked+'. Nothing was delivered. See Activity for the reason.':'Nothing is due.'+(r.next?' Next: '+r.next+'.':'')
  setRun(m);announce(m);refresh()
 }
 return <section className={s.clock} aria-label="Sandbox clock">
  <h2>Sandbox clock</h2>
  <p className={s.time+' num'}>{clockLabel(now)}</p>
  <button className="btn" aria-disabled={!owner||!!busy} onClick={()=>owner&&move({minutes:30})}>{busy==='clock'?'Moving…':'Advance 30 min'}</button>
  {!owner&&<p className="small">Only the owner can move the clock.</p>}
  <details><summary>More controls</summary><div className="stack" style={{gap:10,paddingTop:8}}>
   {owner&&<>{next!==null&&next>now&&<button className="btn" onClick={()=>move({to:next})}>Go to next reminder</button>}
   <button className="btn" onClick={()=>move({minutes:1440})}>Advance 1 day</button>
   <form className="stack" style={{gap:8}} onSubmit={e=>{e.preventDefault();if(to)move({to:Date.parse(to+':00+05:30')})}}><label className="field"><span>Go to (IST)</span><input type="datetime-local" value={to} onChange={e=>setTo(e.target.value)}/></label><button className="btn">Set clock</button></form></>}
   <button className="btn" onClick={process}>{busy==='process'?'Checking…':'Process due reminders'}</button>
  </div></details>
  <p className="small" data-testid="run-summary">{line}</p>
  <Problem error={error}>{error?.code==='offline'&&<Link tabIndex={0} href="/activity?kind=reminders">View activity</Link>}</Problem>
  <p className={s.worker}>{worker==='running'?<State tone="ok">Worker running</State>:worker==='stopped'?<State tone="critical">Worker stopped</State>:'Checking worker'}</p>
  <p className="small">Nothing leaves this sandbox. No email, SMS or real payment.</p>
  <p className="small">Viewing as <b>{role}</b>. <button type="button" className="link" onClick={async()=>{const next=role==='owner'?'operator':'owner';if(await act('role',()=>api('demo/role',{role:next}))){announce('Now viewing as '+next+'.');refresh()}}}>View as {role==='owner'?'operator':'owner'}</button></p>
 </section>
}
