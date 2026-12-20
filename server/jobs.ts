import {tx,one,many,run,uid,log,found,check,invoice,workspace,draft,consume,type Row} from './db'
import {holds,blockers} from './book'
import {appointment,guard,message,offset,type Policy,type Slot} from '../domain/policy'
import {clockLabel,requireThat} from '../domain/core'
export const policy=(t:string)=>found(one('SELECT * FROM policy WHERE t=?',t)) as Policy
const active="state IN ('planned','leased','deferred')"
export function stop(t:string,ref:string,actor:string,reason:string,cancel=false,revoke=false){
 const r=run("UPDATE job SET state=?,reason=?,completed=?,lease=NULL WHERE t=? AND ref=? AND "+active,cancel?'cancelled':'review',reason,workspace(t).clock,t,ref)
 if(revoke)run('UPDATE access SET revoked=1 WHERE t=? AND ref=? AND revoked IS NULL',t,ref)
 if(r.changes)log(t,ref,actor,cancel?'Upcoming reminder cancelled':'Reminder needs review',reason)
}
export function addHold(t:string,ref:string,actor:string,kind:string,until?:string){
 const now=workspace(t).clock
 invoice(t,ref)
 const existing=one('SELECT * FROM hold WHERE t=? AND ref=? AND kind=? AND resolved IS NULL AND (untilDate IS NULL OR untilDate>=?)',t,ref,kind,new Date(now+19800000).toISOString().slice(0,10))
 if(existing)return existing.id
 const id=uid()
 run('INSERT INTO hold(t,id,ref,kind,untilDate,created) VALUES(?,?,?,?,?,?)',t,id,ref,kind,until??null,now)
 run('UPDATE invoice SET rev=rev+1 WHERE t=? AND ref=?',t,ref)
 log(t,ref,actor,kind,until?'Through '+until:'Reminders paused')
 stop(t,ref,actor,kind,false,/mismatch|exception/i.test(kind))
 return id
}
export function contact(t:string,buyer:string,actor:string,consent:boolean,alias?:string){
 run('UPDATE customer SET alias=coalesce(?,alias),consent=?,rev=rev+1 WHERE t=? AND buyer=?',alias??null,Number(consent),t,buyer)
 for(const r of many('SELECT ref FROM ledger WHERE t=? AND buyer=? AND remaining>0',t,buyer)){
 stop(t,r.ref,actor,'Contact permission changed')
 log(t,r.ref,actor,consent?'Contact approved':'Reminders stopped','New review required')
 }
}
export function link(t:string,ref:string,at:number,amount:number,id=uid()){
 run('INSERT INTO access VALUES(?,?,?,?,?,NULL)',t,id,ref,amount,at+7*86400000)
 return id
}
export function timing(t:string,i:Row){
 return {count:one('SELECT count(*) n FROM delivery WHERE t=? AND ref=?',t,i.ref)!.n,previous:one('SELECT max(at) at FROM delivery WHERE t=? AND buyer=?',t,i.buyer)?.at??undefined}
}
/** Approved and not yet delivered. These count towards the limit and the spacing of a new approval. */
export const scheduled=(t:string,ref:string)=>many('SELECT slot,at FROM job WHERE t=? AND ref=? AND '+active,t,ref)
export const gap=48*3600000
export function preview(t:string,actor:string,ref:string,slots:Slot[],time?:string){
 const i=invoice(t,ref),now=workspace(t).clock,p=policy(t)
 if(time){requireThat(time>=p.opens&&time<p.closes,'Choose a time inside office hours.');p.slot=time}
 requireThat(slots.length>0&&slots.length===new Set(slots).size&&!(slots.includes('early4')&&slots.includes('early2')),'Choose a single early slot and at least one appointment.')
 const {count,previous}=timing(t,i)
 const deny=blockers(i,holds(t,ref,now)),live=scheduled(t,ref)
 check(!deny.length&&!p.paused&&i.remaining&&!i.pending&&slots.length+count<=3,deny[0]??'This invoice cannot receive another reminder right now.')
 check(slots.length+count+live.length<=3,'Three reminders is the limit for one invoice. '+(count+live.length)+' '+(count+live.length===1?'is':'are')+' already delivered or scheduled.')
 const proposals=slots.map(slot=>{
 if(offset[slot]<0)check(!one("SELECT 1 FROM job WHERE t=? AND ref=? AND slot IN ('early4','early2') AND state IN ('planned','leased','deferred','delivered')",t,ref),'An early reminder was already scheduled or delivered.')
 const ap=appointment(i.due,slot,p,now)
 check(!ap.expired,'That early slot has expired. Choose an overdue slot.')
 const g=guard({now:ap.at,due:i.due,slot,policy:p,remaining:i.remaining,changed:false,blockers:[],count,previous})
 check(g.state==='ready','This appointment conflicts with an earlier contact. Review again '+clockLabel(g.next)+'.')
 check(!one("SELECT 1 FROM job WHERE t=? AND ref=? AND slot=? AND state IN ('planned','leased','deferred','delivered')",t,ref,slot),'This slot was already approved.')
 return {...ap,slot,body:message({name:i.name,face:i.face,due:i.due,ref,remaining:i.remaining},slot)}
 }).sort((a,b)=>a.at-b.at)
 check(proposals.every((p,n)=>(!n||p.at-proposals[n-1].at>=gap)&&live.every(j=>Math.abs(j.at-p.at)>=gap)),'Allow at least 48 hours between reminders.')
 const basis={ref,amount:i.remaining,invoiceRev:i.rev,policyRev:p.rev,contactRev:i.contactRev,proposals}
 return {...basis,alias:i.alias,previewId:draft(t,actor,'schedule',{...basis,time,slots})}
}
export function approve(t:string,actor:string,ref:string,id:string){
 const quote=consume(t,id,actor,'schedule')
 check(quote.ref===ref)
 const latest=preview(t,actor,ref,quote.slots,quote.time)
 run('DELETE FROM draft WHERE t=? AND id=?',t,latest.previewId)
 check(latest.invoiceRev===quote.invoiceRev&&latest.policyRev===quote.policyRev&&latest.contactRev===quote.contactRev&&JSON.stringify(latest.proposals)===JSON.stringify(quote.proposals))
 const series=uid()
 for(const a of latest.proposals){
 run(`INSERT INTO job(t,id,ref,series,slot,nominal,at,approved,amount,invoiceRev,policyRev,contactRev,body,state) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'planned')`,t,uid(),ref,series,a.slot,a.nominal,a.at,workspace(t).clock,latest.amount,latest.invoiceRev,latest.policyRev,latest.contactRev,a.body)
 log(t,ref,actor,'Reminder scheduled',clockLabel(a.at)+' · internal inbox')
 }
 return {series,first:latest.proposals[0].at}
}
export function claim(real=Date.now(),only?:string){
 return tx(()=>{
 const jobs=many(`SELECT j.*,i.buyer FROM job j JOIN tenant w USING(t) JOIN ledger i USING(t,ref) WHERE w.closed=0 AND j.at<=w.clock AND ((j.state IN ('planned','deferred') AND j.retry<=?) OR (j.state='leased' AND j.untilReal<=?)) AND (? IS NULL OR j.t=?) ORDER BY i.due,i.remaining DESC,j.ref,j.at DESC LIMIT 80`,real,real,only??null,only??null)
 const tally=new Map<string,number>()
 return jobs.filter(j=>{const n=tally.get(j.t)??0;tally.set(j.t,n+1);return n<20}).map(j=>{
 const lease=uid()
 run("UPDATE job SET state='leased',lease=?,untilReal=? WHERE t=? AND id=?",lease,real+30000,j.t,j.id)
 return {...j,lease} as Row
 })
 })
}
export function deliver(j:Row,real=Date.now(),fault?:()=>void){
 const {t,ref,id,lease}=j
 try{return tx(()=>{
 if(!one("SELECT 1 FROM job WHERE t=? AND id=? AND lease=? AND state='leased' AND untilReal>?",t,id,lease,real))return 'lost'
 const i=invoice(t,ref),p=policy(t),now=workspace(t).clock
 const g=guard({now,due:i.due,slot:j.slot,policy:p,remaining:i.remaining,changed:i.rev!==j.invoiceRev||i.contactRev!==j.contactRev||p.rev!==j.policyRev||j.amount!==i.remaining,blockers:blockers(i,holds(t,ref,now)),pending:i.pending,...timing(t,i)})
 // Also protect work queued before the one-early-reminder rule was enforced.
 if(offset[j.slot as Slot]<0&&i.remaining&&one("SELECT 1 FROM job WHERE t=? AND ref=? AND slot IN ('early4','early2') AND state='delivered'",t,ref)){
  g.state='expired'
  g.reasons.push('Early reminder already delivered')
 }
 const later=one(`SELECT 1 FROM job WHERE t=? AND ref=? AND at>? AND at<=? AND state IN ('planned','leased','deferred','delivered')`,t,ref,j.at,now)
 if(later&&g.state==='ready'){g.state='expired';g.reasons.push('Superseded by later appointment')}
 if(g.state!=='ready'){
 const reason=g.reasons.join(' · ')
 run('UPDATE job SET state=?,reason=?,lease=NULL,at=?,retry=?,completed=? WHERE t=? AND id=?',g.state,reason,g.state==='deferred'?g.next:j.at,i.pending?real+5000:0,g.state==='deferred'?null:now,t,id)
 if(reason!==j.reason)log(t,ref,'worker','Reminder '+g.state,reason)
 return g.state
 }
 const delivery=link(t,ref,now,i.remaining)
 run('INSERT INTO delivery VALUES(?,?,?,?,?,?,?,?)',t,id,ref,i.buyer,i.alias,j.body,now,delivery)
 fault?.()
 run("UPDATE job SET state='delivered',completed=?,attempts=attempts+1,lease=NULL,reason=NULL WHERE t=? AND id=?",now,t,id)
 log(t,ref,'worker','Delivered to sandbox inbox',clockLabel(now))
 return 'delivered'
 })}catch(e){
 if(!fault)console.error('Worker transaction rolled back',e instanceof Error?e.name:'error')
 return tx(()=>{
 if(one('SELECT 1 FROM delivery WHERE t=? AND job=?',t,id))return 'delivered'
 const attempt=j.attempts+1, state=attempt>=4?'failed':'deferred'
 const r=run("UPDATE job SET attempts=?,retry=?,state=?,lease=NULL,reason='Delivery unavailable' WHERE t=? AND id=? AND lease=?",attempt,real+([1,5,15][attempt-1]??0)*60000,state,t,id,lease)
 if(r.changes)log(t,ref,'worker','Reminder '+state,'Delivery attempt '+attempt)
 return state
 })
 }
}
export function tick(only?:string){
 const jobs=claim(Date.now(),only),results=jobs.map(j=>deliver(j))
 run('INSERT OR REPLACE INTO pulse VALUES(1,?,?,?)',Date.now(),jobs.length,results.filter(x=>x==='failed').length)
 return results
}
