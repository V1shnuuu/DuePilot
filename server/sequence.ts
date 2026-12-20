// Automatic follow-up. It only chooses what to ask for; preview() and approve() decide what may be scheduled,
// so every rule that stops a person also stops this, and delivery checks everything again.
import {check,connection,log,many,one,run,workspace,type Row} from './db'
import {approve,policy,preview} from './jobs'
import {blockers,holds} from './book'
import {offset,weekend,type Slot} from '../domain/policy'
import {addDays,civil,money,paise,requireThat,Problem} from '../domain/core'

export type Config={enabled:boolean,steps:Slot[],ceiling:number,rev:number}
export type Line={ref:string,name:string,amount:number,step:Slot,reason:string}
export type Plan={day:string,scheduled:Line[],waiting:Line[],held:Line[]}
const active=['planned','leased','deferred']
const automatic='Automatic follow-up '
/** One day's run holds the write lock, so it is bounded. The rest follow on the next working day. */
export const dailyLimit=200

export function config(t:string):Config{
 const r=one('SELECT * FROM sequence WHERE t=?',t)
 return r?{enabled:!!r.enabled,steps:r.steps.split(',') as Slot[],ceiling:r.ceiling,rev:r.rev}:{enabled:false,steps:['early2','first','last'],ceiling:5000000,rev:0}
}
/** The latest chosen step whose date has arrived, unless it was already used. An early step is only good before the due date. */
export function dueStep(due:string,today:string,steps:Slot[],used:Set<string>):Slot|null{
 const latest=[...steps].sort((a,b)=>offset[a]-offset[b]).filter(s=>addDays(due,offset[s])<=today&&(offset[s]>0||today<due)).at(-1)
 return latest&&!used.has(latest)?latest:null
}
function validate(steps:Slot[],amount:string){
 requireThat(steps.length>0&&steps.length<=3&&new Set(steps).size===steps.length,'Choose one to three times.')
 requireThat(!(steps.includes('early4')&&steps.includes('early2')),'Choose only one time before the due date.')
 const ceiling=paise(amount)
 requireThat(ceiling>0,'Enter an amount above zero.')
 return ceiling
}
/** Run a block and undo it, for a single invoice or for a preview of the whole list. */
function savepoint<T>(name:string,keep:boolean,f:()=>T):T{
 const c=connection()
 c.exec('SAVEPOINT '+name)
 try{const out=f();if(!keep)c.exec('ROLLBACK TO '+name);c.exec('RELEASE '+name);return out}
 catch(e){c.exec('ROLLBACK TO '+name);c.exec('RELEASE '+name);throw e}
}
function plan(t:string,steps:Slot[],ceiling:number):Plan{
 const w=workspace(t),today=civil(w.clock),out:Plan={day:today,scheduled:[],waiting:[],held:[]}
 if(weekend(today))return out
 const paused=policy(t).paused
 for(const i of many('SELECT * FROM ledger WHERE t=? AND void=0 AND remaining>0 ORDER BY due,ref',t)){
  const jobs=many('SELECT rowid,slot,state,reason,auto FROM job WHERE t=? AND ref=?',t,i.ref)
  if(jobs.some(j=>active.includes(j.state)))continue
  // A time is free again if this feature cancelled it itself, or if it was stopped for review, which the check
  // below turns into "waiting for you". One a person cancelled stays used.
  const step=dueStep(i.due,today,steps,new Set(jobs.filter(j=>!(j.state==='review'||j.state==='failed'||j.state==='cancelled'&&String(j.reason).startsWith(automatic))).map(j=>j.slot)))
  if(!step)continue
  const line=(reason=''):Line=>({ref:i.ref,name:i.name,amount:i.remaining,step,reason})
  const stop=paused?'All reminders are paused':blockers(i,holds(t,i.ref,w.clock))[0]??(i.pending?'A test payment is waiting':'')
  if(stop){out.held.push(line(stop));continue}
  const review=Math.max(0,...jobs.filter(j=>j.state==='review'||j.state==='failed').map(j=>j.rowid))
  const approved=one("SELECT 1 FROM job j JOIN invoice i USING(t,ref) WHERE j.t=? AND i.buyer=? AND j.auto=0 AND (j.state<>'cancelled' OR j.reason='Paid in sandbox')",t,i.buyer)
  const wait=i.remaining>ceiling?'Above your limit of '+money(ceiling)
   :!approved?'You have not approved a reminder for this buyer yet'
   :review&&!jobs.some(j=>!j.auto&&j.rowid>review)?'Something changed since it was approved':''
  if(wait){out.waiting.push(line(wait));continue}
  if(out.scheduled.length>=dailyLimit){out.held.push(line('Over '+dailyLimit+' in one day. It is tried again next working day'));continue}
  try{savepoint('one',true,()=>{
   const quote=preview(t,'sequence',i.ref,[step])
   const {series}=approve(t,'sequence',i.ref,quote.previewId)
   run('UPDATE job SET auto=1 WHERE t=? AND series=?',t,series)
  });out.scheduled.push(line())}
  catch(e){if(!(e instanceof Problem))throw e;out.held.push(line(e.message))}
 }
 return out
}
function apply(t:string,cfg:Config){
 const out=plan(t,cfg.steps,cfg.ceiling)
 run('UPDATE sequence SET day=?,plan=? WHERE t=?',out.day,JSON.stringify(out),t)
 if(out.scheduled.length||out.waiting.length||out.held.length)log(t,null,'sequence','Automatic follow-up ran',out.scheduled.length+' scheduled, '+out.waiting.length+' waiting for you, '+out.held.length+' held')
 return out
}
/** Once for each working day of the sample clock. Call inside a write transaction. */
export function daily(t:string){
 const cfg=config(t)
 if(!cfg.enabled)return
 const today=civil(workspace(t).clock)
 if(!weekend(today)&&one('SELECT day FROM sequence WHERE t=?',t)!.day!==today)apply(t,cfg)
}
/** What turning it on would do now. Nothing is kept. */
export function trial(t:string,steps:Slot[],amount:string){
 const ceiling=validate(steps,amount)
 return savepoint('trial',false,()=>plan(t,steps,ceiling))
}
export function save(t:string,actor:string,next:{enabled:boolean,steps:Slot[],ceiling:string,rev:number}){
 const old=config(t)
 check(old.rev===next.rev,'Follow-up settings changed in another tab. Reload them before saving.')
 const ceiling=validate(next.steps,next.ceiling),why=automatic+(next.enabled?'changed':'turned off')
 // Only reminders this feature scheduled are cancelled. Ones a person approved stay.
 const mine=many("SELECT DISTINCT ref FROM job WHERE t=? AND auto=1 AND state IN ('planned','leased','deferred')",t)
 run("UPDATE job SET state='cancelled',reason=?,completed=?,lease=NULL WHERE t=? AND auto=1 AND state IN ('planned','leased','deferred')",why,workspace(t).clock,t)
 for(const r of mine)log(t,r.ref,actor,'Upcoming reminder cancelled',why)
 run(`INSERT INTO sequence(t,enabled,steps,ceiling,rev) VALUES(?,?,?,?,1) ON CONFLICT(t) DO UPDATE SET enabled=excluded.enabled,steps=excluded.steps,ceiling=excluded.ceiling,rev=rev+1,day=NULL,plan=NULL`,t,Number(next.enabled),next.steps.join(','),ceiling)
 log(t,null,actor,next.enabled?'Automatic follow-up on':'Automatic follow-up off',next.enabled?'Asks first above '+money(ceiling):mine.length+' invoices had reminders cancelled')
 return {cancelled:mine.length,plan:next.enabled?apply(t,config(t)):null}
}
/** The settings, and this morning's list without anything that has been dealt with since. */
export function view(t:string){
 const cfg=config(t),r=cfg.enabled?one('SELECT plan FROM sequence WHERE t=?',t):undefined
 let today:Plan|null=r?.plan?JSON.parse(r.plan):null
 if(today&&today.day!==civil(workspace(t).clock))today=null
 if(today){
  // Read once. A lookup for each line is slow on a large book.
  const owed=new Map(many('SELECT ref,remaining FROM ledger WHERE t=? AND remaining>0',t).map(r=>[r.ref,r.remaining as number]))
  const jobs=many("SELECT ref,slot,state,auto FROM job WHERE t=? AND state IN ('planned','leased','deferred','delivered')",t)
  const mine=new Set(jobs.filter(j=>j.auto).map(j=>j.ref+' '+j.slot)),queued=new Set(jobs.filter(j=>active.includes(j.state)).map(j=>j.ref))
  // A line stays only while it is still true, and shows today's balance.
  const current=(list:Line[],keep:(l:Line)=>boolean)=>list.filter(l=>owed.has(l.ref)&&keep(l)).map(l=>({...l,amount:owed.get(l.ref)!}))
  today={...today,scheduled:current(today.scheduled,l=>mine.has(l.ref+' '+l.step)),waiting:current(today.waiting,l=>!queued.has(l.ref)),held:current(today.held,l=>!queued.has(l.ref))}
 }
 return {...cfg,today}
}
export type View=ReturnType<typeof view>
