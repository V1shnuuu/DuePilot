import {one,many,workspace,invoice,found,hash,type Row} from './db'
import {holds,blockers,model} from './book'
import {gap,policy,scheduled,timing} from './jobs'
import {addDays,civil,clockLabel,compareRef,csv,dateLabel,distance,instant,money,requireThat} from '../domain/core'
import {appointment,guard,slotNames,offset,type Slot} from '../domain/policy'
import {infer,type Model} from '../domain/predict'

const words=['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten']
const word=(n:number)=>words[n]??String(n)
export const plural=(n:number,s:string)=>n+' '+s+(n===1?'':'s')
export function dueText(due:string,today:string){
 const d=distance(due,today)
 return d===0?'Due today':d===1?'Due tomorrow':d>1?'Due in '+d+' days':plural(-d,'day')+' overdue'
}
export const byDate=(a:Row,b:Row)=>compareRef(a.due,b.due)||b.remaining-a.remaining||compareRef(a.ref,b.ref)
const usable=()=>!!model?.enabled
const mask=(alias:string|null)=>alias?alias.slice(0,2)+'•••-demo':null
export {mask}
function say(reason:string){
 return reason.replace(/through (\d{4}-\d\d-\d\d)/i,(_,d)=>'through '+dateLabel(d)).replace('Contact permission withdrawn','Buyer opted out of reminders')
}

/** Everything the review list, strip and totals show comes from this one coherent read. */
export function collections(t:string,filter:{q?:string,day?:string,sort?:string}={}){
 const w=workspace(t),now=w.clock,today=civil(now),end=addDays(today,6)
 const open=many(`SELECT l.t,l.ref,l.buyer,l.name,l.alias,l.consent,l.issue,l.due,l.face,l.remaining,l.pending,l.signal,l.status,l.batch,l.void,
 json_extract(f.facts,'$.n') n,json_extract(f.facts,'$.late') late FROM ledger l LEFT JOIN forecast f USING(t,ref) WHERE l.t=? AND l.void=0 AND l.remaining>0`,t)
 const held=new Map<string,Row[]>(),jobs=new Map<string,Row[]>()
 const push=(m:Map<string,Row[]>,k:string,r:Row)=>{const list=m.get(k);if(list)list.push(r);else m.set(k,[r])}
 for(const h of many('SELECT * FROM hold WHERE t=? AND resolved IS NULL AND (untilDate IS NULL OR untilDate>=?) ORDER BY created',t,today))push(held,h.ref,h)
 for(const j of many("SELECT ref,slot,state,at,reason,approved,completed FROM job WHERE t=? AND state<>'cancelled' ORDER BY at",t))push(jobs,j.ref,j)
 const perBuyer=new Map<string,number>()
 for(const i of open)perBuyer.set(i.buyer,(perBuyer.get(i.buyer)??0)+1)
 const rows=open.map(i=>{
  const hs=held.get(i.ref)??[],why=blockers(i,hs),js=jobs.get(i.ref)??[]
  const planned=js.filter(j=>['planned','leased','deferred'].includes(j.state)),last=js.filter(j=>j.state==='delivered').at(-1),review=js.findLast(j=>j.state==='review'||j.state==='failed')
  const supported=i.due>today&&usable()&&i.status==='Supported'&&i.signal!==null
  const group=i.due<today?0:i.due===today?1:supported?2:3
  const history=i.due<=today?{text:i.n?i.late+' of '+i.n+' past invoices paid late':i.batch?'Imported after issue. Sorted by date':'No earlier invoices',state:'observed'}
   :i.status==='Supported'||i.status==='Predictor preview'?{text:i.late+' of '+i.n+' past invoices paid late',state:supported?'supported':'preview'}
   :{text:i.status==='Retrospective import'?'Imported after issue. Sorted by date':i.status==='Model unavailable'?'Estimate unavailable. Sorted by date':'Not enough payment history',state:'limited'}
  return {ref:i.ref as string,buyer:i.buyer as string,name:i.name as string,due:i.due as string,dueText:dueText(i.due,today),face:i.face as number,remaining:i.remaining as number,partial:i.remaining<i.face,pending:!!i.pending,
   held:why.length>0,why:why.map(say),hold:hs[0]?{id:hs[0].id as string,kind:hs[0].kind as string}:i.alias&&!i.consent?{id:null,kind:'Opted out'}:null,
   group,signal:supported?i.signal as number:-1,high:supported&&!!model&&i.signal>=model.threshold,history,
   reminders:{planned:planned.length,next:planned[0]?clockLabel(planned[0].at):null,delivered:last?clockLabel(last.completed):null,review:!planned.length&&review&&(!last||review.completed>=last.completed)?review.reason as string:null},
   others:perBuyer.get(i.buyer)!-1}
 })
 const total=(list:{remaining:number}[])=>list.reduce((s,r)=>s+r.remaining,0)
 const ready=rows.filter(r=>!r.held),onHold=rows.filter(r=>r.held).sort(byDate)
 const calendar=[...ready].sort(byDate)
 const recommended=[...ready].sort((a,b)=>a.group-b.group||(a.group===2?b.signal-a.signal:0)||byDate(a,b))
 // Filter and rank before applying the response cap. The portfolio and strip
 // always cover the entire workspace even when the reviewer narrows the list.
 const term=filter.q?.trim().toLowerCase()??''
 const matches=(r:typeof rows[number])=>(!filter.day||r.due===filter.day)&&(!term||(r.name+' '+r.ref).toLowerCase().includes(term))
 const byCalendar=calendar.filter(matches),byModel=recommended.filter(matches),heldMatches=onHold.filter(matches)
 const place=new Map(byCalendar.map((r,i)=>[r.ref,i+1])),rank=new Map(byModel.map((r,i)=>[r.ref,i+1]))
 const selected=filter.sort==='outstanding'?[...byCalendar].sort((a,b)=>b.remaining-a.remaining):filter.sort==='due'?byCalendar:byModel
 const week=Array.from({length:7},(_,k)=>{
  const d=addDays(today,k),on=rows.filter(r=>r.due===d)
  return {date:d,label:dateLabel(d,true),total:total(on),held:total(on.filter(r=>r.held)),high:total(on.filter(r=>r.high&&!r.held)),count:on.length}
 })
 const inWeek=rows.filter(r=>r.due>=today&&r.due<=end),late=rows.filter(r=>r.due<today)
 const settled=many(`SELECT a.ref,l.name,a.amount,a.receipt,a.at,l.remaining,l.due,
  l.face-(SELECT sum(b.amount) FROM allocation b WHERE b.t=a.t AND b.ref=a.ref AND b.rowid<=a.rowid) afterReceipt
  FROM allocation a JOIN ledger l USING(t,ref) WHERE a.t=? AND a.origin='simulator' AND a.seen>=? ORDER BY a.rowid DESC LIMIT 5`,t,instant(today))
  .map(a=>({ref:a.ref as string,name:a.name as string,amount:a.amount as number,receipt:a.receipt as string,remaining:a.remaining as number,afterReceipt:a.afterReceipt as number,due:a.due as string,time:clockLabel(a.at),
   cancelled:one("SELECT count(*) n FROM job WHERE t=? AND ref=? AND state='cancelled' AND reason='Paid in sandbox' AND completed>=?",t,a.ref,a.at)!.n as number,
   importedAfter:!!one("SELECT 1 FROM audit WHERE t=? AND kind='Import complete' AND seq>(SELECT max(seq) FROM audit WHERE t=? AND ref=? AND kind='Test receipt' AND reason LIKE ?)",t,t,a.ref,a.receipt+' %')}))
 const all=one('SELECT count(*) n FROM invoice WHERE t=?',t)!.n as number
 const expose=({signal:_signal,...r}:typeof rows[number])=>({...r,from:place.get(r.ref)??0,to:rank.get(r.ref)??0})
 return {rev:w.rev as number,now:now as number,nowText:clockLabel(now),today,end,total:total(rows),count:rows.length,paid:all-rows.length,invoices:all,
  week,weekTotal:total(inWeek),weekCount:inWeek.length,overdue:total(late),overdueCount:late.length,
  beyond:total(rows.filter(r=>r.due>end)),held:total(onHold),heldCount:onHold.length,reviewable:total(ready),reviewableCount:ready.length,
  ordering:(usable()?'model':model?'preview':'unavailable') as 'model'|'preview'|'unavailable',
  matches:{count:byModel.length+heldMatches.length,total:total(byModel)+total(heldMatches),heldCount:heldMatches.length,held:total(heldMatches)},
  candidates:selected.slice(0,400).map(expose),onHold:heldMatches.slice(0,400).map(expose),settled}
}
export type Collections=ReturnType<typeof collections>
export type QueueRow=Collections['candidates'][number]

export function health(){
 const p=one('SELECT * FROM pulse WHERE id=1'),age=p?Date.now()-p.at:Infinity
 return {worker:(age<6000?'running':'stopped') as 'running'|'stopped',lastRun:(p?.at??null) as number|null,handled:(p?.handled??0) as number,failed:(p?.errors??0) as number}
}

const groups:[string,number[]][]=[['Payment history',[0,1,2,3,7]],['Older unpaid invoices',[4]],['Payment term',[5]],['Invoice value',[6]]]
export function explain(facts:Row,face:number){
 const {n,late,recent,delay,typical}=facts,out:string[]=[]
 if(n)out.push(word(late)+' of '+word(n).toLowerCase()+' previous invoice'+(n===1?' was':'s were')+' paid after '+(n===1?'its due date':'their due dates')+'.')
 if(n>3)out.push(word(recent)+' of the latest three '+(recent===1?'was':'were')+' late.')
 if(typical&&face!==typical)out.push('This invoice is '+money(Math.round(Math.abs(face-typical)))+(face>typical?' above':' below')+' the previous median of '+money(Math.round(typical))+'.')
 else if(typical)out.push('This invoice matches the previous median of '+money(Math.round(typical))+'.')
 if(delay!==null&&delay!==undefined)out.push('The median delay across those invoices was '+plural(delay,'day')+'.')
 return out
}
export const factors=(contributions:number[])=>groups.map(([label,ix])=>({label,value:ix.reduce((s,k)=>s+contributions[k],0)})).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value))

export function detail(t:string,ref:string,role:string){
 const i=invoice(t,ref),w=workspace(t),now=w.clock as number,today=civil(now),hs=holds(t,ref,now),why=blockers(i,hs),p=policy(t)
 const f=one('SELECT * FROM forecast WHERE t=? AND ref=?',t,ref),facts=f?JSON.parse(f.facts):null
 const allocations=many('SELECT amount,at,seen,origin,receipt FROM allocation WHERE t=? AND ref=? ORDER BY at,rowid',t,ref)
  .map(a=>({amount:a.amount as number,origin:a.origin as string,receipt:a.receipt as string,at:a.at as number,time:clockLabel(a.at)}))
 const jobs=many('SELECT id,slot,state,at,nominal,approved,amount,reason,attempts,completed FROM job WHERE t=? AND ref=? ORDER BY at,rowid',t,ref)
  .map(j=>({id:j.id as string,slot:j.slot as Slot,state:j.state as string,amount:j.amount as number,reason:j.reason?say(j.reason):null,attempts:j.attempts as number,slotName:slotNames[j.slot as Slot],time:clockLabel(j.at),done:j.completed?clockLabel(j.completed):null}))
 const {count,previous}=timing(t,i),live=scheduled(t,ref)
 const slots=(Object.keys(slotNames) as Slot[]).map(key=>{
  const a=appointment(i.due,key,p,now),used=jobs.find(j=>j.slot===key&&['planned','leased','deferred','delivered'].includes(j.state))
  const g=guard({now:a.at,due:i.due,slot:key,policy:{...p,paused:0},remaining:i.remaining,changed:false,blockers:[],count,previous})
  const earlyTaken=offset[key]<0&&jobs.some(j=>offset[j.slot]<0&&['planned','leased','deferred','delivered'].includes(j.state))
  const problem=used?(used.state==='delivered'?'Already delivered':'Already scheduled'):earlyTaken?'Another early reminder was scheduled or delivered':a.expired?'No office day left before the due date':count+live.length>=3?'Three reminders is the limit':g.state!=='ready'?g.reasons[0]+'. Next possible '+clockLabel(g.next):live.some(j=>Math.abs(j.at-a.at)<gap)?'Within 48 hours of a scheduled reminder':null
  return {key,name:slotNames[key],early:offset[key]<0,time:clockLabel(a.at),moved:a.at!==a.nominal?'Moved from '+clockLabel(a.nominal):null,problem}
 })
 const simulated=allocations.some(a=>a.origin==='simulator')
 const state=i.void?'void':!i.remaining?'paid':i.pending?'pending':why.length?'held':i.remaining<i.face?'partial':i.due<today?'overdue':'open'
 const label:Record<string,string>={void:'Void',paid:simulated?'Paid in sandbox':'Settled',pending:'Waiting for test payment confirmation',held:say(why[0]??''),partial:'Part paid',overdue:dueText(i.due,today),open:dueText(i.due,today)}
 const exceptions=many('SELECT x.id,x.reason,x.at,x.disposition,n.amount,n.currency FROM exception x LEFT JOIN notification n ON n.t=x.t AND n.id=x.event WHERE x.t=? AND x.ref=? ORDER BY x.at DESC,x.rowid DESC',t,ref)
  .map(x=>({id:x.id as string,reason:x.reason as string,disposition:x.disposition as string|null,amount:x.amount as number|null,currency:x.currency as string|null,time:clockLabel(x.at),canApply:!x.disposition&&['Capture during review','Unexpected capture'].includes(x.reason)}))
 return {ref:i.ref as string,buyer:i.buyer as string,name:i.name as string,issue:i.issue as string,due:i.due as string,dueText:dueText(i.due,today),face:i.face as number,remaining:i.remaining as number,applied:(i.face-i.remaining) as number,
  rev:i.rev as number,workspaceRev:w.rev as number,now,nowText:clockLabel(now),today,state,label:label[state],role,
  imported:!!i.batch,alias:mask(i.alias),consent:!!i.consent,paused:!!p.paused,
  holds:hs.map(h=>({id:h.id as string,kind:h.kind as string,until:h.untilDate as string|null,created:clockLabel(h.created)})),why:why.map(say),
  forecast:f&&facts?{status:f.status as string,cutoff:clockLabel(f.cutoff),version:f.version as string,n:facts.n as number,late:facts.late as number,recent:facts.recent as number,delay:facts.delay as number|null,typical:facts.typical as number|null,
   history:facts.history as {ref:string,due:string,face:number,late:boolean,delay:number|null}[],reasons:explain(facts,i.face),
   factors:facts.result?factors(facts.result.contributions):[],high:!!model&&f.signal!==null&&f.signal>=model.threshold,enabled:usable(),current:i.due>today,digest:String(f.digest).slice(0,12)}:null,
  allocations,jobs,slots,deliveries:count as number,exceptions,links:one('SELECT count(*) n FROM access WHERE t=? AND ref=? AND revoked IS NULL AND expires>? AND amount=?',t,ref,now,i.remaining)!.n as number,
  others:many('SELECT ref,remaining,due FROM ledger WHERE t=? AND buyer=? AND ref<>? AND remaining>0 AND void=0 ORDER BY due LIMIT 10',t,i.buyer,ref) as {ref:string,remaining:number,due:string}[],
  hours:{opens:p.opens,closes:p.closes,slot:p.slot},cancelled:one("SELECT count(*) n FROM job WHERE t=? AND ref=? AND state='cancelled' AND reason='Paid in sandbox'",t,ref)!.n as number,
  eventCount:one('SELECT count(*) n FROM audit WHERE t=? AND ref=?',t,ref)!.n as number,
  ...activity(t,{ref,limit:8})}
}
export type Detail=ReturnType<typeof detail>

/** In-memory only. Replaces this invoice's value with the buyer's median and ranks the same frozen group again. */
export function assumptions(t:string,ref:string,m:Model|null=model){
 const i=invoice(t,ref),f=found(one('SELECT * FROM forecast WHERE t=? AND ref=?',t,ref)),facts=JSON.parse(f.facts)
 requireThat(m&&facts.result&&facts.typical,'A comparison needs at least three earlier outcomes and a working model.')
 const x=[...facts.x];x[6]=0
 const changed=infer(m,x),today=civil(workspace(t).clock)
 const listed=new Set(collections(t).candidates.filter(r=>r.group===2).map(r=>r.ref))
 const others=many("SELECT ref,signal,due,remaining FROM ledger WHERE t=? AND status='Supported' AND remaining>0 AND void=0 AND due>? AND ref<>?",t,today,ref).filter(r=>listed.has(r.ref))
 const position=(signal:number)=>[...others,{ref,signal,due:i.due,remaining:i.remaining} as Row].sort((a,b)=>b.signal-a.signal||byDate(a,b)).findIndex(r=>r.ref===ref)+1
 return {ref,actual:i.face as number,comparison:Math.round(facts.typical),before:position(f.signal),after:position(changed.score),of:others.length+1,
  direction:(Math.abs(changed.score-f.signal)<1e-9?'same':changed.score<f.signal?'lower':'higher') as 'same'|'lower'|'higher',change:changed.logit-facts.result.logit}
}

const who:Record<string,string>={owner:'Owner',operator:'Operator',buyer:'Buyer',worker:'Worker',simulator:'Payment simulator',system:'Forecast',fixture:'Opening record',import:'Import',sequence:'Automatic follow-up'}
const eventText=(e:Row)=>e.kind==='Test receipt'?e.reason.split(' ')[0]+' · '+money(e.reason.split(' ')[1])+' remaining':say(e.reason??'').replace('Issue-time evidence · ','Model version ').replace(/\b\d{4}-\d\d-\d\d\b/g,(d:string)=>dateLabel(d))
const kinds:Record<string,string>={
 payments:"actor='simulator' OR kind LIKE 'Allocated%' OR kind LIKE '%ayment%'",
 reminders:"kind LIKE '%eminder%' OR kind LIKE 'Delivered%'",
 holds:"kind IN ('Promise','Opted out','Payment reported','Contact approved','Paused') OR kind LIKE '%ispute%' OR kind LIKE '%resolved'",
 imports:"kind LIKE 'Import%' OR kind='Invoice imported'",
}
const estimates:Record<string,string>={'Residual reviewed':'Remaining balance reviewed','Test receipt':'Test receipt issued','Supported':'Estimate recorded at issue','Predictor preview':'Estimate recorded at issue','Not enough history':'No estimate. Too few past invoices','Missing coverage':'No estimate. History is incomplete','Retrospective import':'No estimate. Imported after issue','Model unavailable':'No estimate. Model unavailable'}
export function activity(t:string,q:{ref?:string,kind?:string,cursor?:string,limit?:number}={}){
 const size=Math.min(Math.max(q.limit??30,1),100),filter=Object.hasOwn(kinds,q.kind??'')?kinds[q.kind!]:'1'
 const key=hash(JSON.stringify([q.ref??'',q.kind??''])).slice(0,8)
 let after:[number,number]|null=null
 if(q.cursor){
  const [k,at,seq]=q.cursor.split('.')
  requireThat(k===key&&/^-?\d+$/.test(at??'')&&/^\d+$/.test(seq??''),'That page belongs to a different filter. Start again.')
  after=[Number(at),Number(seq)]
 }
 const rows=many(`SELECT seq,ref,actor,kind,reason,at FROM audit WHERE t=? AND (? IS NULL OR ref=?) AND (${filter}) AND (? IS NULL OR at<? OR (at=? AND seq<?)) ORDER BY at DESC,seq DESC LIMIT ?`,
  t,q.ref??null,q.ref??null,after?.[0]??null,after?.[0]??0,after?.[0]??0,after?.[1]??0,size+1)
 const page=rows.slice(0,size),last=page.at(-1)
 return {events:page.map(e=>({seq:e.seq as number,ref:e.ref as string|null,actor:who[e.actor]??e.actor as string,kind:(estimates[e.kind]??e.kind.replace(/^Allocated /,'Payment recorded ')) as string,reason:eventText(e),time:clockLabel(e.at)})),
  next:rows.length>size&&last?key+'.'+last.at+'.'+last.seq:null}
}
export type Activity=ReturnType<typeof activity>

export function invoices(t:string,q:{q?:string,status?:string,cursor?:string,limit?:number}={}){
 const today=civil(workspace(t).clock),size=Math.min(Math.max(q.limit??25,1),100),term='%'+(q.q??'').trim().slice(0,80).replace(/[\\%_]/g,c=>'\\'+c)+'%'
 const filters:Record<string,string>={all:'1',open:'remaining>0 AND void=0',overdue:"remaining>0 AND void=0 AND due<'"+today+"'",partial:'remaining>0 AND remaining<face',paid:'remaining=0'}
 const status=q.status&&Object.hasOwn(filters,q.status)?q.status:'all',key=hash(term+status).slice(0,8)
 let after:string[]|null=null
 if(q.cursor){after=q.cursor.split('~');requireThat(after.length===3&&after[0]===key,'That page belongs to a different search. Start again.')}
 const base=`FROM ledger WHERE t=? AND ${filters[status]} AND (ref LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\')`
 const sum=one('SELECT count(*) n,coalesce(sum(remaining),0) total '+base,t,term,term)!
 const rows=many('SELECT ref,buyer,name,issue,due,face,remaining,void '+base+' AND (? IS NULL OR due<? OR (due=? AND ref>?)) ORDER BY due DESC,ref LIMIT ?',t,term,term,after?.[1]??null,after?.[1]??'',after?.[1]??'',after?.[2]??'',size+1)
 const page=rows.slice(0,size),last=page.at(-1)
 return {status,count:sum.n as number,total:sum.total as number,
  rows:page.map(r=>({ref:r.ref as string,buyer:r.buyer as string,name:r.name as string,issue:r.issue as string,due:r.due as string,face:r.face as number,remaining:r.remaining as number,label:r.void?'Void':!r.remaining?'Settled':dueText(r.due,today),partial:r.remaining>0&&r.remaining<r.face})),
  next:rows.length>size&&last?[key,last.due,last.ref].join('~'):null}
}

export function customers(t:string){
 const today=civil(workspace(t).clock),held=new Map<string,Set<string>>()
 for(const h of many('SELECT i.buyer,h.kind FROM hold h JOIN invoice i USING(t,ref) WHERE h.t=? AND h.resolved IS NULL AND (h.untilDate IS NULL OR h.untilDate>=?)',t,today))held.set(h.buyer,(held.get(h.buyer)??new Set()).add(h.kind))
 return many(`SELECT buyer,name,alias,consent,count(*) n,sum(remaining>0) open,sum(remaining) total,sum(CASE WHEN due<? THEN remaining ELSE 0 END) overdue FROM ledger WHERE t=? AND void=0 GROUP BY buyer ORDER BY total DESC,name`,today,t)
  .map(c=>({buyer:c.buyer as string,name:c.name as string,n:c.n as number,open:c.open as number,total:c.total as number,overdue:c.overdue as number,
   contact:!c.alias?'No sample contact':c.consent?'Reminders allowed':'Opted out',held:[...(held.get(c.buyer)??[])]}))
}
export function customer(t:string,buyer:string){
 const c=found(one('SELECT * FROM customer WHERE t=? AND buyer=?',t,buyer)),now=workspace(t).clock,today=civil(now)
 const rows=many('SELECT l.ref,l.issue,l.due,l.face,l.remaining,l.status,l.signal,(SELECT max(at) FROM allocation a WHERE a.t=l.t AND a.ref=l.ref) last FROM ledger l WHERE l.t=? AND l.buyer=? AND l.void=0 ORDER BY l.due DESC,l.ref',t,buyer)
 // Totals count every invoice. Only the lists are cut to 200: the oldest open bills and the latest settled ones.
 const unpaid=rows.filter(r=>r.remaining>0).reverse(),settled=rows.filter(r=>!r.remaining),open=unpaid.slice(0,200),past=settled.slice(0,200)
 return {buyer,name:c.name as string,alias:mask(c.alias),consent:!!c.consent,rev:c.rev as number,today,total:unpaid.reduce((s,r)=>s+r.remaining,0) as number,openCount:unpaid.length,pastCount:settled.length,pastLate:settled.filter(r=>civil(r.last)>r.due).length,
  open:open.map(r=>({ref:r.ref as string,due:r.due as string,face:r.face as number,remaining:r.remaining as number,dueText:dueText(r.due,today),why:blockers({...r,alias:c.alias,consent:c.consent},holds(t,r.ref,now)).map(say)})),
  past:past.map(r=>{const days=distance(civil(r.last),r.due);return {ref:r.ref as string,issue:r.issue as string,due:r.due as string,face:r.face as number,paid:civil(r.last),late:days>0,outcome:days>0?'Late by '+plural(days,'day'):'On time'}}),
  top:unpaid.filter(r=>r.status==='Supported'&&r.due>today).sort((a,b)=>b.signal-a.signal)[0]?.ref as string|undefined}
}
export type Customer=ReturnType<typeof customer>

export function inbox(t:string){
 const now=workspace(t).clock as number
 return {nowText:clockLabel(now),count:one('SELECT count(*) n FROM delivery WHERE t=?',t)!.n as number,items:many('SELECT d.*,c.name,l.remaining FROM delivery d JOIN customer c USING(t,buyer) JOIN ledger l ON l.t=d.t AND l.ref=d.ref WHERE d.t=? ORDER BY d.at DESC,d.rowid DESC LIMIT 100',t).map(d=>{
  const a=found(one('SELECT * FROM access WHERE t=? AND id=?',t,d.id))
  return {id:d.id as string,ref:d.ref as string,name:d.name as string,to:mask(d.alias),body:d.body as string,time:clockLabel(d.at),expires:clockLabel(a.expires),paid:!d.remaining,link:(a.revoked?'closed':a.expires<=now?'expired':a.amount!==d.remaining?'outdated':'active') as 'closed'|'expired'|'outdated'|'active'}
 }),waiting:many(`SELECT j.ref,j.at,j.state,j.reason,j.slot,c.name FROM job j JOIN invoice i USING(t,ref) JOIN customer c ON c.t=i.t AND c.buyer=i.buyer WHERE j.t=? AND (j.state IN ('planned','leased','deferred') OR j.state IN ('review','failed','expired')
  AND (SELECT remaining FROM ledger l WHERE l.t=j.t AND l.ref=j.ref)>0 AND NOT EXISTS(SELECT 1 FROM job n WHERE n.t=j.t AND n.ref=j.ref AND n.series<>j.series AND n.rowid>j.rowid)) ORDER BY j.state IN ('planned','leased','deferred') DESC,j.at LIMIT 50`,t)
  .map(j=>({ref:j.ref as string,name:j.name as string,state:j.state as string,reason:j.reason?say(j.reason):null,time:clockLabel(j.at),slotName:slotNames[j.slot as Slot]}))}
}
export type Inbox=ReturnType<typeof inbox>

export const plain=(n:number)=>Math.floor(n/100)+'.'+String(n%100).padStart(2,'0')
export function exportLedger(t:string){
 const today=civil(workspace(t).clock)
 return csv([['invoice_ref','customer_ref','customer_name','issue_date','due_date','currency','amount','outstanding','status'],
  ...many('SELECT ref,buyer,name,issue,due,face,remaining,void FROM ledger WHERE t=? ORDER BY due,ref',t).map(r=>[r.ref,r.buyer,r.name,r.issue,r.due,'INR',plain(r.face),plain(r.remaining),r.void?'void':!r.remaining?'settled':r.due<today?'overdue':'open'])])
}

export const upcoming=(t:string)=>(one("SELECT min(at) at FROM job WHERE t=? AND state IN ('planned','deferred')",t)?.at??null) as number|null
