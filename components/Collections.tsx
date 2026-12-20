'use client'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,CircleCheck,Search,X} from 'lucide-react'
import {useLive} from './Shell'
import {api,Note,longDate,remember,remembered,useRemembered} from './ui'
import {money,place,plural,dateLabel} from './words'
import Strip from './Strip'
import Panel from './Panel'
import type {Collections as Data,QueueRow} from '../server/view'
import s from './Collections.module.css'

type Sort='recommended'|'due'|'outstanding'
type Start={day:string,q:string,sort:string,compare:boolean,invoice:string,review:boolean,held:boolean}
const wide=()=>window.matchMedia('(min-width:1041px)').matches

export function nextAction(r:QueueRow):{label:string,hint:string,review:boolean}{
 const kind=r.hold?.kind??''
 if(r.held)return kind==='Promise'?{label:'View promise',hint:'Reminders wait',review:false}
  :/dispute/i.test(kind)?{label:'Resolve dispute',hint:'Reminders paused',review:false}
  :kind==='Payment reported'?{label:'Check payment report',hint:'Reminders paused',review:false}
  :kind==='Payment exception'?{label:'Review held payment',hint:'Reminders paused',review:false}
  :kind==='Opted out'?{label:'View contact choice',hint:'No reminders',review:false}
  :r.why[0]==='Add a demo contact'?{label:'Add a demo contact',hint:'Needed for reminders',review:false}
  :{label:'View pause',hint:'Reminders paused',review:false}
 if(r.pending)return {label:'Check payment',hint:'Waiting for test payment confirmation',review:false}
 if(r.reminders.planned)return {label:'View reminder plan',hint:'Next '+r.reminders.next,review:false}
 if(r.reminders.review)return {label:'Review again',hint:r.reminders.review,review:true}
 if(r.reminders.delivered)return {label:'View follow-up',hint:'Delivered '+r.reminders.delivered,review:false}
 const first=r.history.state==='limited'&&r.history.text.startsWith('Not enough') // A new buyer: read the details before the message.
 return {label:first?'Review first invoice':'Review reminder',hint:'No reminder set',review:!first}
}

export default function Collections({data,start,plan}:{data:Data,start:Start,plan?:React.ReactNode}){
 const router=useRouter(),{announce}=useLive()
 const [day,setDay]=useState(data.week.some(d=>d.date===start.day)?start.day:''),[q,setQ]=useState(start.q)
 const fallback:Sort=data.ordering==='model'?'recommended':'due'
 const [sort,setSort]=useState<Sort>(start.sort==='due'||start.sort==='outstanding'?start.sort:fallback),[compare,setCompare]=useState(start.compare)
 const [open,setOpen]=useState(start.invoice),[review,setReview]=useState(start.review),[heldOpen,setHeldOpen]=useState(start.held),[shown,setShown]=useState(50),[heldShown,setHeldShown]=useState(50)
 const dismissed=useRemembered('dp-dismissed'),peak=Math.max(...data.week.map(d=>d.total)),[scale,setScale]=useState(peak)
 const opener=useRef<HTMLElement|null>(null),heldRef=useRef<HTMLDetailsElement>(null),search=useRef<HTMLInputElement>(null)
 if(peak>scale)setScale(peak)

 // Keeps anything typed into the search box while the page was still loading.
 useEffect(()=>{const typed=search.current?.value;if(typed&&typed!==start.q)setQ(typed)},[start.q])
 useEffect(()=>{
  const p=new URLSearchParams()
  if(day)p.set('day',day);if(q)p.set('q',q);if(sort!==fallback)p.set('sort',sort);if(compare)p.set('compare','1');if(open)p.set('invoice',open)
  // Next adds its own history state after the first effects run. Writing earlier would break the Back button.
  const wait=setTimeout(()=>{const url='/collections'+(p.size?'?'+p:'');if(window.location.pathname==='/collections'&&url!==window.location.pathname+window.location.search)window.history.replaceState(null,'',url)},0)
  return ()=>clearTimeout(wait)
 },[day,q,sort,compare,open,fallback])
 // A shared link to an open inspector becomes the full page on a small screen.
 useEffect(()=>{if(start.invoice&&!wide())router.replace('/invoices/'+encodeURIComponent(start.invoice)+(start.review?'?review=1':''))},[router,start.invoice,start.review])
 useEffect(()=>{
  const told=remembered('dp-told'),fresh=data.settled.filter(x=>!told.includes(x.receipt))
  if(!fresh.length)return
  remember('dp-told',[...told,...fresh.map(x=>x.receipt)])
  const x=fresh[0]
  announce(money(x.amount)+' recorded in sandbox for '+x.name+', '+x.ref+'. '+(x.remaining?money(x.remaining)+' still open. ':'Paid in full. ')+'Outstanding balance is now '+money(data.total)+'.')
 },[data.settled,data.total,announce])

 const filtered=!!(day||q.trim())
 const large=data.reviewableCount>data.candidates.length||data.heldCount>data.onHold.length
 const request=large&&(filtered||sort!==fallback)?new URLSearchParams({day,q:q.trim(),sort}).toString():''
 const [response,setResponse]=useState<{key:string,value:Data|null}>()
 const [retry,setRetry]=useState(0)
 const key=data.rev+'-'+retry+'-'+request
 useEffect(()=>{
  if(!request)return
  const controller=new AbortController()
  const timer=setTimeout(async()=>{
   try{
    const value=await api<Data>('collections?'+request,undefined,controller.signal)
    if(!controller.signal.aborted)setResponse({key,value})
   }catch{if(!controller.signal.aborted)setResponse({key,value:null})}
  },120)
  return ()=>{clearTimeout(timer);controller.abort()}
 },[request,key])
 const remote=request&&response?.key===key?response.value:undefined
 const pending=!!request&&!remote
 const matches=(r:QueueRow)=>(!day||r.due===day)&&(r.name+' '+r.ref).toLowerCase().includes(q.trim().toLowerCase())
 const list=useMemo(()=>request?remote?.candidates??[]:data.candidates.filter(matches),[request,remote,data.candidates,day,q]) // eslint-disable-line react-hooks/exhaustive-deps
 const held=useMemo(()=>request?remote?.onHold??[]:data.onHold.filter(matches),[request,remote,data.onHold,day,q]) // eslint-disable-line react-hooks/exhaustive-deps
 const calendar=[...list].sort((a,b)=>a.from-b.from),before=new Map(calendar.map((r,i)=>[r.ref,remote?r.from:i+1])),after=new Map(list.map((r,i)=>[r.ref,remote?r.to:i+1]))
 const rows=sort==='recommended'?list:sort==='due'?calendar:[...list].sort((a,b)=>b.remaining-a.remaining||a.from-b.from)
 const moved=list.some(r=>before.get(r.ref)!==after.get(r.ref)),sum=(l:QueueRow[])=>l.reduce((n,r)=>n+r.remaining,0)
 const scope=remote?.matches??(filtered?{count:list.length+held.length,total:sum(list)+sum(held),heldCount:held.length,held:sum(held)}:data.matches)
 const heldScope={count:scope.heldCount,total:scope.held},readyCount=scope.count-heldScope.count
 const cut=!pending&&(readyCount>list.length||heldScope.count>held.length)
 const news=data.settled.filter(x=>!dismissed.includes(x.receipt)),received=news.reduce((n,x)=>n+x.amount,0)
 const showHeld=heldOpen||(filtered&&held.length>0&&!list.length)

 function choose(e:React.MouseEvent<HTMLElement>,r:QueueRow,withReview=false){
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.button)return
  e.preventDefault()
  if(!wide()){try{sessionStorage.setItem('dp-list','1')}catch{/* plain navigation still works */}router.push('/invoices/'+encodeURIComponent(r.ref)+(withReview?'?review=1':''));return}
  opener.current=e.currentTarget;setReview(withReview);setOpen(r.ref)
 }
 function close(){setOpen('');setReview(false);const b=opener.current;requestAnimationFrame(()=>{if(b?.isConnected)b.focus();else document.getElementById('next-title')?.focus()})}
 function dismiss(receipt:string){remember('dp-dismissed',[...remembered('dp-dismissed'),receipt]);setScale(peak);document.getElementById('next-title')?.focus()}
 function showHold(){setHeldOpen(true);requestAnimationFrame(()=>{const el=heldRef.current;el?.scrollIntoView({block:'center'});el?.querySelector('summary')?.focus()})}

 if(!data.invoices)return <><Head data={data}/><div className="empty"><h2>No invoices yet</h2><p>Import your open invoices to see what is due this week. You can check every row before anything is saved.</p><div className="row"><Link tabIndex={0} className="btn primary" href="/imports">Import invoices</Link><a tabIndex={0} href="/samples/clean.csv" download>Download a sample CSV</a></div></div></>
 const line=(r:QueueRow,n:number)=><Row key={r.ref} r={r} n={n} selected={open===r.ref} compare={compare&&!r.held?{from:before.get(r.ref)!,to:after.get(r.ref)!}:null} choose={choose}/>
 return <>
  <Head data={data}/>
  <div className={s.band}>
   <div className={s.figure}>
    <p className={s.label}>Outstanding balance</p>
    <p className={s.total+' num'} data-testid="outstanding">{money(data.total)}</p>
    <p className="small">{plural(data.count,'open invoice')}</p>{received>0&&news.every((x,i)=>!x.importedAfter&&x.receipt===data.settled[i].receipt)&&<p className="small" data-testid="change">Down <span className="num">{money(received)}</span> from <span className="num">{money(data.total+received)}</span></p>}
    <dl className={s.aside}>
     <div><dt>On hold</dt><dd>{data.heldCount?<button type="button" className="link num" onClick={showHold}>{money(data.held)}<span className="sr"> on hold, {plural(data.heldCount,'invoice')}. Show them</span></button>:<span className="num">{money(0)}</span>} <span className="small">{plural(data.heldCount,'invoice')}, not chased</span></dd></div>
     <div><dt>Overdue</dt><dd><span className="num">{money(data.overdue)}</span> <span className="small">{plural(data.overdueCount,'invoice')}</span></dd></div>
    </dl>
   </div>
   <Strip data={data} day={day} onDay={d=>{setDay(d);setShown(50)}} scale={scale} onRescale={()=>setScale(peak)}/>
  </div>
  {plan}

  <div className={s.split+(open?' '+s.withPanel:'')}>
   <section className={s.queue} aria-labelledby="next-title">
    <div className={s.title}>
     <h2 id="next-title" tabIndex={-1}>Next to follow up</h2>
     <p className="small" data-testid="scope">{pending?remote===null?'Results unavailable':'Checking all invoices…':filtered?<>{day&&<>Due {dateLabel(day,true)} · </>}{plural(scope.count,'invoice')} · <span className="num">{money(scope.total)}</span></>:<>{plural(data.reviewableCount,'invoice')} · <span className="num">{money(data.reviewable)}</span></>}</p>
     {day&&<button type="button" className="link small" onClick={()=>setDay('')}>Clear day filter</button>}
    </div>
    <div className={s.tools}>
     <div className={s.search}><Search size={16} aria-hidden/><input ref={search} type="search" aria-label="Search invoices" placeholder="Buyer or invoice" value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button type="button" aria-label="Clear search" onClick={()=>{setQ('');search.current?.focus()}}><X size={16} aria-hidden/></button>}</div>
     <div className={s.sorts} role="group" aria-label="Order invoices by">
      {([['recommended','Recommended'],['due','Due date'],['outstanding','Outstanding']] as const).map(([key,label])=><button key={key} type="button" aria-pressed={sort===key} disabled={key==='recommended'&&data.ordering!=='model'} aria-label={key==='outstanding'?'Sort by outstanding':undefined} onClick={()=>setSort(key)}>{label}</button>)}
     </div>
     <button type="button" className={s.compare} aria-pressed={compare} disabled={data.ordering!=='model'} onClick={()=>setCompare(!compare)}>Compare ordering</button>
    </div>
    {data.ordering!=='model'&&<Note tone="pending">{data.ordering==='preview'?'The estimate did not pass its checks, so this list is sorted by due date.':'The estimate is unavailable, so this list is sorted by due date. Balances and reminders still work.'} <Link tabIndex={0} href="/evidence">Model evidence</Link></Note>}
    {sort==='recommended'&&!compare&&data.ordering==='model'&&<p className={s.say}>Overdue and due today come first, then the buyers most likely to pay late.</p>}
    {sort==='outstanding'&&<p className={s.say}>Largest balance first. <button type="button" className="link" onClick={()=>setSort(fallback)}>Restore default order</button></p>}
    {compare&&!pending&&<div className={s.say}><p>{moved?'Arrows show each invoice’s place by due date, then its recommended place.':'Same order for this selection.'}</p><details><summary>How is the order decided?</summary><p>Overdue first, then due today. Next come future invoices with enough payment history, most likely to be late first. Invoices without enough history follow by due date. Held invoices are left out of both orders. <Link tabIndex={0} href="/evidence">Model evidence</Link></p></details></div>}

    {news.map(x=><div key={x.receipt} className={s.settled} data-testid="settled">
     <CircleCheck size={20} aria-hidden/>
     <div><p><b>{x.afterReceipt?'Part payment recorded in sandbox':'Paid in sandbox'}</b> · {x.name}, {x.ref}</p>
      <p className="small"><span className="num">{money(x.amount)}</span> at {x.time} · Receipt {x.receipt}<br/>{x.afterReceipt!==x.remaining?<>The balance after this receipt was <span className="num">{money(x.afterReceipt)}</span>. It is now <span className="num">{money(x.remaining)}</span>.</>:x.remaining?<><span className="num">{money(x.remaining)}</span> is still open. New reminders need a fresh review.</>:<>No longer counted as open.{x.cancelled>0&&' '+plural(x.cancelled,'upcoming reminder')+' cancelled.'}</>}</p></div>
     <div className={s.settledActions}><a tabIndex={0} className="link" href={'/invoices/'+x.ref} onClick={e=>choose(e,{ref:x.ref} as QueueRow)}>View payment history</a><button type="button" className="link" onClick={()=>dismiss(x.receipt)}>Dismiss</button></div>
    </div>)}

    {rows.length>0&&<div role="table" aria-label="Invoices to follow up" className={s.table}>
     <div role="row" className={s.headrow}><span role="columnheader">Buyer and invoice</span><span role="columnheader">Due</span><span role="columnheader" className="right">Outstanding</span><span role="columnheader">Payment history</span><span role="columnheader">Next action</span></div>
     {rows.slice(0,shown).map((r,i)=>line(r,i+1))}
    </div>}
    {rows.length>shown&&<p><button type="button" className="btn" onClick={()=>setShown(shown+50)}>Show 50 more</button> <span className="small">Showing {shown} of {rows.length}</span></p>}
    {cut&&<p className="small">{readyCount>list.length?'The first '+list.length+' of '+readyCount+' are listed here. ':' '}{heldScope.count>held.length?'The first '+held.length+' of '+heldScope.count+' on hold are listed here. ':''}<Link tabIndex={0} href="/invoices?status=open">Search all open invoices</Link></p>}
    {remote===null&&<div role="alert">Could not check the whole book. <button type="button" className="link" onClick={()=>setRetry(n=>n+1)}>Try again</button></div>}
    {!pending&&!rows.length&&<div className={s.none}>
     {!filtered?<p>Nothing needs a reminder right now.{data.heldCount>0&&' '+plural(data.heldCount,'invoice')+' on hold, '+money(data.held)+'.'}</p>
      :held.length?<p>{day&&!q.trim()?'Everything due '+dateLabel(day,true)+' is on hold.':'Every match is on hold.'} {money(heldScope.total)} stays outstanding but is not chased.</p>
      :<><p>{day&&!q.trim()?'Nothing is due on '+longDate(day)+'.':'No open invoice matches '+[q.trim()&&'“'+q.trim()+'”',day&&'due '+dateLabel(day,true)].filter(Boolean).join(' and ')+'.'}</p><div className="row">{q.trim()&&<button type="button" className="btn" onClick={()=>{setQ('');search.current?.focus()}}>Clear search</button>}{day&&<button type="button" className="btn" onClick={()=>setDay('')}>Clear day filter</button>}{data.weekTotal===0&&<Link tabIndex={0} href="/invoices?status=open">Inspect older balances</Link>}</div></>}
    </div>}

    {held.length>0&&<details ref={heldRef} className={s.held} open={showHeld} onToggle={e=>{const now=e.currentTarget.open;if(now!==showHeld)setHeldOpen(now)}}>
     <summary><span>On hold</span><span className="soft">{plural(heldScope.count,'invoice')} · <span className="num">{money(heldScope.total)}</span></span></summary>
     <div role="table" aria-label="Invoices on hold" className={s.table}>
      <div role="row" className="sr"><span role="columnheader">Buyer and invoice</span><span role="columnheader">Due</span><span role="columnheader">Outstanding</span><span role="columnheader">Reason</span><span role="columnheader">Next action</span></div>
      {held.slice(0,heldShown).map((r,i)=>line(r,i+1))}
     </div>
     {held.length>heldShown&&<p style={{paddingTop:12}}><button type="button" className="btn" onClick={()=>setHeldShown(heldShown+50)}>Show 50 more on hold</button> <span className="small">Showing {heldShown} of {held.length}</span></p>}
    </details>}
   </section>
   {open&&<Panel invoice={open} name={[...list,...held].find(r=>r.ref===open)?.name??''} rev={data.rev} review={review} onClose={close}/>}
  </div>
 </>
}

function Head({data}:{data:Data}){
 return <header className={s.head}><h1>Collections</h1><p>Harborline Industrial Supplies</p><span className="pill">Demo mode</span><p className={s.now+' num'}>{data.nowText}</p><Link tabIndex={0} className="btn" href="/imports">Import invoices</Link></header>
}

function Row({r,n,selected,compare,choose}:{r:QueueRow,n:number,selected:boolean,compare:{from:number,to:number}|null,choose:(e:React.MouseEvent<HTMLElement>,r:QueueRow,review?:boolean)=>void}){
 const a=nextAction(r),href='/invoices/'+encodeURIComponent(r.ref),up=compare&&compare.to<compare.from
 return <div role="row" className={s.row+(selected?' '+s.selected:'')} data-ref={r.ref} aria-current={selected||undefined} onClick={e=>{if(!(e.target as HTMLElement).closest('a,button'))(e.currentTarget.querySelector('a') as HTMLElement).click()}}>
  <div role="cell" className={s.who}><span className={s.n+' num'} aria-hidden>{r.held?'':n}</span><div><a tabIndex={0} href={href} onClick={e=>choose(e,r)}>{r.name}</a><span className={s.sub}>{r.ref}{r.others>0&&' · '+plural(r.others,'other open invoice')}</span></div></div>
  <div role="cell" className={s.due}><span className="num">{dateLabel(r.due,true)}</span><span className={s.sub}>{r.dueText}</span></div>
  <div role="cell" className={s.amount}><b className="num">{money(r.remaining)}</b>{r.partial&&<span className={s.sub}>of {money(r.face)}</span>}</div>
  <div role="cell" className={s.why}>{r.held?<span>{r.why.join(' · ')}</span>:<><span>{r.history.text}</span>{r.high&&<span className={s.sub}>High review band</span>}</>}
   {compare&&<span className={s.move}>{compare.from===compare.to?'Stays '+place(compare.to):<>{up?<ArrowUp size={14} aria-hidden/>:<ArrowDown size={14} aria-hidden/>}From {place(compare.from)} to {place(compare.to)}</>}</span>}</div>
  <div role="cell" className={s.action}><a tabIndex={0} href={href+(a.review?'?review=1':'')} aria-label={a.label+', '+r.name+' '+r.ref} onClick={e=>choose(e,r,a.review)}>{a.label}</a><span className={s.sub}>{a.hint}</span></div>
 </div>
}
