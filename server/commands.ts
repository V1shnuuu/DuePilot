import {one,many,run,workspace,invoice,found,check,log,type Row} from './db'
import {policy,stop,addHold,tick} from './jobs'
import {expireIntents} from './payments'
import {createTenant} from './book'
import {issue,type Staff} from './session'
import {daily} from './sequence'
import {civil,clockLabel,requireThat,validDate,addDays} from '../domain/core'
import {message} from '../domain/policy'

/** Moves the simulated business clock forward. Sessions and worker leases keep using real time. */
export function advance(t:string,to:number,actor:string){
 const was=workspace(t).clock
 requireThat(Number.isSafeInteger(to)&&to>was,'Choose a later time. The sample clock only moves forward.')
 requireThat(to<=was+92*86400000,'Move the sample clock by three months or less at a time.')
 run('UPDATE tenant SET clock=? WHERE t=?',to,t)
 expireIntents(t)
 log(t,null,actor,'Sample clock advanced',clockLabel(was)+' to '+clockLabel(to))
 daily(t)
 return {from:was,to,due:one("SELECT count(*) n FROM job WHERE t=? AND state IN ('planned','deferred') AND at<=?",t,to)!.n}
}
export function reset(s:Staff,mode:'sample'|'empty'='sample'){
 const t=createTenant(mode)
 run('UPDATE tenant SET closed=1 WHERE t=?',s.t)
 run('DELETE FROM staff WHERE t=?',s.t)
 run('DELETE FROM payer WHERE t=?',s.t)
 return issue(t)
}
export const dispositions=['Amount confirmed','Corrected outside DuePilot','Payment not found','Buyer contacted','Ready for a new review'] as const
export function resolveHold(t:string,id:string,actor:string,disposition:string,note=''){
 const h=found(one('SELECT * FROM hold WHERE t=? AND id=?',t,id))
 check(!h.resolved,'Someone already resolved this. Reload to see their decision.')
 check(h.kind!=='Payment exception','Review the held payment below. That decision also clears this hold.')
 const now=workspace(t).clock,clean=note.trim().slice(0,240)
 run('UPDATE hold SET resolved=?,disposition=? WHERE t=? AND id=? AND resolved IS NULL',now,[disposition,clean].filter(Boolean).join(' · '),t,id)
 run('UPDATE invoice SET rev=rev+1 WHERE t=? AND ref=?',t,h.ref)
 log(t,h.ref,actor,h.kind+' resolved',[disposition,clean].filter(Boolean).join(' · ')+'. Reminders need a new review.')
 return {ref:h.ref}
}
export function savePolicy(t:string,actor:string,next:{opens:string,closes:string,slot:string,paused:boolean,rev:number}){
 const p=policy(t)
 check(p.rev===next.rev,'The policy changed in another tab. Reload it before saving.')
 const time=/^([01]\d|2[0-3]):[0-5]\d$/
 requireThat(time.test(next.opens)&&time.test(next.closes)&&time.test(next.slot),'Use 24-hour times, like 09:00.')
 requireThat(next.opens>='08:00'&&next.closes<='20:00'&&next.opens<next.closes,'Keep reminder hours between 08:00 and 20:00, with opening before closing.')
 requireThat(next.slot>=next.opens&&next.slot<next.closes,'The usual reminder time must fall inside office hours.')
 run('UPDATE policy SET opens=?,closes=?,slot=?,paused=?,rev=rev+1 WHERE t=?',next.opens,next.closes,next.slot,Number(next.paused),t)
 for(const r of many("SELECT DISTINCT ref FROM job WHERE t=? AND state IN ('planned','leased','deferred')",t))stop(t,r.ref,actor,'Reminder policy changed')
 log(t,null,actor,next.paused?'Reminder policy paused':'Reminder policy saved',next.opens+' to '+next.closes+' IST, usual time '+next.slot)
 return policy(t)
}
export const reports={paid:'Payment reported',promise:'Promise',quantity:'Quantity dispute',price:'Price dispute',missing:'Delivery dispute'} as const
export function concern(t:string,ref:string,actor:string,kind:keyof typeof reports,until?:string){
 if(kind!=='promise')return {id:String(addHold(t,ref,actor,reports[kind])).slice(0,8),kind:reports[kind]}
 const today=civil(workspace(t).clock)
 requireThat(until&&validDate(until)&&until>=today&&until<=addDays(today,60),'Choose a date from today to 60 days ahead.')
 const old=one("SELECT id FROM hold WHERE t=? AND ref=? AND kind='Promise' AND resolved IS NULL AND untilDate<>?",t,ref,until)
 if(old)run("UPDATE hold SET resolved=?,disposition='Replaced by a new date' WHERE t=? AND id=?",workspace(t).clock,t,old.id)
 return {id:String(addHold(t,ref,actor,'Promise',until)).slice(0,8),kind:'Promise',until}
}
export const variables=['customer','merchant','invoice','balance','due_date']
/** Wording drafts are checked, never sent. The worker only uses the reviewed templates in domain/policy. */
export function checkWording(text:string){
 requireThat(text.trim().length>0&&text.length<=600,'Write between 1 and 600 characters.')
 const used=[...text.matchAll(/\{\{?\s*([^{}]*?)\s*\}?\}/g)].map(m=>m[1])
 const unknown=[...new Set(used.filter(v=>!variables.includes(v)))]
 requireThat(!unknown.length,'Unknown variable: '+unknown.join(', ')+'. Use '+variables.join(', ')+'.')
 requireThat(!/[{}]/.test(text.replace(/\{\{?\s*([^{}]*?)\s*\}?\}/g,'')),'A brace is not closed. Check the variable names.')
 const sample:Row={customer:'Ashwood Bearings',merchant:'Harborline Industrial Supplies',invoice:'DP-1042',balance:'₹42,800',due_date:'18 Dec 2026'}
 return {preview:text.replace(/\{\{?\s*([^{}]*?)\s*\}?\}/g,(_,v)=>sample[v]),saved:false}
}
export function templates(){
 const base={name:'Ashwood Bearings',ref:'DP-1042',face:4280000,due:'2026-12-18'}
 return [{stage:'Before the due date',text:message({...base,remaining:4280000},'early4')},{stage:'After the due date',text:message({...base,remaining:4280000},'first')},{stage:'After a part payment',text:message({...base,remaining:2480000},'first')}]
}
/** Same claim and guard as the background worker, for one workspace. */
export function processDue(t:string){
 const results=tick(t)
 const now=workspace(t).clock
 const next=one("SELECT min(at) at FROM job WHERE t=? AND state IN ('planned','deferred')",t)?.at
 return {checked:results.length,delivered:results.filter(r=>r==='delivered').length,results,next:next?clockLabel(next):null,now:clockLabel(now)}
}
export function revoke(t:string,ref:string,actor:string){
 invoice(t,ref)
 const r=run('UPDATE access SET revoked=1 WHERE t=? AND ref=? AND revoked IS NULL',t,ref)
 if(r.changes)log(t,ref,actor,'Payment links closed',r.changes+' link'+(r.changes===1?'':'s'))
 return {closed:Number(r.changes)}
}
