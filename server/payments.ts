import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {z} from 'zod'
import {one,many,run,hash,uid,workspace,invoice,found,check,log,file,type Row} from './db'
import {allocate,holds} from './book'
import {addHold,stop} from './jobs'
import {requireThat,paise} from '../domain/core'

// A promise or a staff pause stops reminders. Only an open question about the bill stops a payment.
const underReview=/dispute|exception|reported|mismatch/i
export const questions=(t:string,ref:string)=>holds(t,ref,workspace(t).clock).filter(h=>underReview.test(h.kind))
const inactive='This payment link is no longer active. Ask the business for an updated link.'
export function grant(t:string,id:string){
 const g=one('SELECT * FROM access WHERE t=? AND id=?',t,id)
 requireThat(g&&!g.revoked&&g.expires>workspace(t).clock&&invoice(t,g.ref).remaining===g.amount,inactive,410,'expired')
 return g
}
export function exchange(t:string,id:string,secret:string){
 grant(t,id)
 run('INSERT INTO payer VALUES(?,?,?,?,NULL)',hash(secret),t,id,Date.now()+1800000)
}
// Public selector, never an access credential. A replaced browser cookie must
// not cause an already open checkout tab to read or change a different bill.
export const viewId=(grantId:string)=>hash('bill:'+grantId).slice(0,24)
export function payer(secret:string,expectedView?:string|null){
 const s=one('SELECT p.*,a.ref FROM payer p JOIN access a ON a.t=p.t AND a.id=p.grantId JOIN tenant w ON w.t=p.t WHERE p.token=? AND w.closed=0 AND p.expires>?',hash(secret),Date.now())
 requireThat(s&&(expectedView==null||expectedView===viewId(s.grantId)),inactive,410,'expired')
 if(!s.receipt)grant(s.t,s.grantId)
 return s
}
export function buyerView(s:Row){
 const {t,ref,grantId}=s
 const i=invoice(t,ref),now=workspace(t).clock
 const basic={merchant:'Harborline Industrial Supplies',ref,due:i.due,view:viewId(grantId)}
 if(s.receipt){
 const a=found(one('SELECT amount,receipt,at FROM allocation WHERE t=? AND receipt=? AND ref=?',t,s.receipt,ref))
 const r=found(one("SELECT reason FROM audit WHERE t=? AND ref=? AND kind='Test receipt' AND reason LIKE ?",t,ref,s.receipt+' %'))
 return {...basic,receipt:a,remaining:Number(r.reason.split(' ')[1])}
 }
 const attempt=one("SELECT id,method,state,amount FROM intent WHERE t=? AND grantId=? ORDER BY rowid DESC LIMIT 1",t,grantId)
 const reports=holds(t,ref,now).filter(h=>['Payment reported','Promise','Quantity dispute','Price dispute','Delivery dispute'].includes(h.kind))
 return {...basic,remaining:i.remaining,attempt,stopped:!i.consent,blocked:questions(t,ref).length>0,report:reports.map(h=>({kind:h.kind,until:h.untilDate,id:h.id.slice(0,8)})),pending:!!i.pending,now}
}
export function startIntent(s:Row,method:string,value?:string){
 const {t,ref,grantId}=s,now=workspace(t).clock
 check(!s.receipt)
 const g=grant(t,grantId)
 check(!questions(t,ref).length&&!invoice(t,ref).void,'This bill is under review. No payment started.')
 const amount=value===undefined?g.amount:paise(value)
 check(amount<=g.amount,'Enter an amount no higher than the balance.')
 expireIntents(t)
 const old=one("SELECT * FROM intent WHERE t=? AND ref=? AND state='pending'",t,ref)
 if(old){check(old.grantId===grantId&&old.amount===amount&&old.method===method,'A payment is pending. Check status first.');return {id:old.id}}
 const id=uid()
 run("INSERT INTO intent VALUES(?,?,?,?,?,?,?,'pending',?,?,NULL)",t,id,ref,grantId,uid(),method,amount,now,now+1800000)
 log(t,ref,'buyer','Payment pending',method+' · '+id.slice(0,8))
 return {id}
}
const event=z.object({t:z.string(),id:z.string(),intent:z.string(),provider:z.string(),ref:z.string(),merchant:z.string(),env:z.string(),currency:z.string(),amount:z.number().int().positive().max(100000000001),settlement:z.string(),at:z.number().int(),status:z.enum(['confirmed','pending','declined'])}).strict()
export type Event=z.infer<typeof event>
// The simulator's own key lives beside the private database so a restart can still verify a delayed event.
let secret:Buffer|undefined
function key(){
 if(secret)return secret
 const path=file()+'.simulator-key'
 if(!existsSync(path)){mkdirSync(dirname(path),{recursive:true});try{writeFileSync(path,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})}catch(e){if((e as Row).code!=='EEXIST')throw e}}
 return secret=Buffer.from(readFileSync(path,'utf8'),'hex')
}
export function sign(bytes:string|Buffer){return createHmac('sha256',key()).update(bytes).digest('hex')}
export function simulate(t:string,id:string,status:Event['status']):Event{
 const p=found(one('SELECT * FROM intent WHERE t=? AND id=?',t,id))
 return {t,id:uid(),intent:id,provider:p.provider,ref:p.ref,merchant:'harborline',env:'test',currency:'INR',amount:p.amount,settlement:p.settlement||uid(),at:workspace(t).clock,status}
}
/** An attempt that outlived its window stops counting as pending. A late capture is still kept for review. */
export function expireIntents(t:string){
 const now=workspace(t).clock
 for(const p of many("SELECT id,ref FROM intent WHERE t=? AND state='pending' AND expires<?",t,now)){
 run("UPDATE intent SET state='expired' WHERE t=? AND id=?",t,p.id)
 log(t,p.ref,'simulator','Payment attempt expired','No balance changed')
 }
}
/** Rebuilds the provider's original bytes, so a replay exercises the same signature and duplicate checks. */
export function replay(t:string,receipt:string){
 const a=found(one('SELECT * FROM allocation WHERE t=? AND receipt=?',t,receipt))
 const n=found(one("SELECT * FROM notification WHERE t=? AND settlement=? AND result='applied'",t,a.settlement))
 const p=found(one('SELECT provider FROM intent WHERE t=? AND id=?',t,n.intent))
 const e:Event={t,id:n.id,intent:n.intent,provider:p.provider,ref:n.ref,merchant:'harborline',env:'test',currency:n.currency,amount:n.amount,settlement:n.settlement,at:n.at,status:'confirmed'}
 const raw=Buffer.from(JSON.stringify(e))
 return reconcile(raw,sign(raw))
}
function record(e:Event,p:Row){
 const t=e.t,ref=p.ref,seen=workspace(t).clock
 const receipt=allocate(t,ref,e.settlement,e.amount,e.at,seen,'simulator')
 const remaining=invoice(t,ref).remaining
 run("UPDATE intent SET state='confirmed',settlement=? WHERE t=? AND id=?",e.settlement,t,p.id)
 run("UPDATE intent SET state='superseded' WHERE t=? AND ref=? AND state='pending'",t,ref)
 run('UPDATE payer SET receipt=? WHERE t=? AND grantId=? AND receipt IS NULL',receipt,t,p.grantId)
 log(t,ref,'simulator','Test receipt',receipt+' '+remaining)
 stop(t,ref,'simulator',remaining?'The balance changed since approval':'Paid in sandbox',!remaining,true)
 return receipt
}
export function reconcile(bytes:Buffer,signature:string){
 requireThat(/^[a-f0-9]{64}$/.test(signature)&&timingSafeEqual(Buffer.from(signature,'hex'),Buffer.from(sign(bytes),'hex')),'Unverified simulator event.',401,'invalid_signature')
 const e=event.parse(JSON.parse(bytes.toString('utf8')))
 const t=e.t,now=workspace(t).clock,digest=hash(JSON.stringify(e))
 const prev=one('SELECT * FROM notification WHERE t=? AND id=?',t,e.id)
 const p=one('SELECT * FROM intent WHERE t=? AND id=?',t,e.intent)
 const alloc=one('SELECT * FROM allocation WHERE t=? AND settlement=?',t,e.settlement)
 if(prev?.digest===digest){
 if(prev.result==='applied')log(t,prev.ref,'simulator','Repeat event ignored',alloc?.receipt+' was already recorded. No balance changed.')
 return {status:prev.result,repeated:true,receipt:prev.result==='applied'?alloc?.receipt:undefined}
 }
 // A conflicting payload must not replace the original notification. Identify
 // each distinct conflict by its digest, even after manual reconciliation.
 const conflictId=prev?'conflict-'+digest:null
 if(conflictId&&one('SELECT 1 FROM exception WHERE t=? AND id=?',t,conflictId))return {status:'review',repeated:true}
 const exception=(reason:string)=>{
 const ref=p?.ref??null
 run('INSERT INTO exception(t,id,ref,event,reason,at) VALUES(?,?,?,?,?,?)',t,conflictId??uid(),ref,e.id,reason,now)
 if(ref){log(t,ref,'simulator','Payment exception',reason);addHold(t,ref,'simulator','Payment exception')}
 if(p&&p.state!=='confirmed')run("UPDATE intent SET state='exception' WHERE t=? AND id=?",t,p.id)
 return 'review'
 }
 if(prev)return {status:exception('Conflicting event identifier')}
 let result:string,receipt
 if(e.env!=='test'||e.merchant!=='harborline')result=exception('Unknown merchant or environment')
 else if(!p||p.provider!==e.provider||p.ref!==e.ref)result=exception('Unknown reference')
 else if(e.currency!=='INR')result=exception('Currency mismatch')
 else if(e.amount!==p.amount)result=exception('Amount mismatch')
 else if(e.at<p.at||e.at>now)result=exception('Capture time mismatch')
 else if(e.status!=='confirmed'){
 result=p.state==='pending'?e.status:'stale'
 if(result==='declined'){run("UPDATE intent SET state='declined' WHERE t=? AND id=?",t,p.id);log(t,p.ref,'simulator','Test payment declined','No balance changed')}
 }else if(alloc){
 if(alloc.ref===p.ref&&alloc.amount===e.amount&&p.settlement===e.settlement){result='duplicate';receipt=alloc.receipt}
 else result=exception('Capture reference mismatch')
 }else if(e.amount>invoice(t,p.ref).remaining||p.state==='confirmed')result=exception('Excess capture')
 else if(questions(t,p.ref).length)result=exception('Capture during review')
 else if(e.at>p.expires||p.state!=='pending')result=exception('Unexpected capture')
 else{result='applied';receipt=record(e,p)}
 run('INSERT INTO notification VALUES(?,?,?,?,?,?,?,?,?,?,?)',t,e.id,digest,e.settlement,p?.ref??null,e.intent,e.amount,e.currency,e.at,now,result)
 return {status:result,receipt}
}
export function resolveException(t:string,id:string,apply:boolean,actor:string){
 const x=found(one('SELECT * FROM exception WHERE t=? AND id=? AND disposition IS NULL',t,id))
 if(apply){
 check(['Capture during review','Unexpected capture'].includes(x.reason),'Only a verified capture that was held back can be applied.')
 const n=found(one('SELECT * FROM notification WHERE t=? AND id=?',t,x.event))
 const p=found(one('SELECT * FROM intent WHERE t=? AND id=?',t,n.intent))
 check(!questions(t,x.ref).some(h=>h.kind!=='Payment exception')&&n.amount<=invoice(t,x.ref).remaining&&p.state==='exception'&&!one('SELECT 1 FROM allocation WHERE t=? AND settlement=?',t,n.settlement),'Resolve any dispute first and recheck the balance.')
 record(n as Event,p)
 run("UPDATE notification SET result='applied' WHERE t=? AND id=?",t,x.event)
 }
 run("UPDATE exception SET disposition=? WHERE t=? AND id=?",apply?'allocated':'external review',t,id)
 if(x.ref&&!one('SELECT 1 FROM exception WHERE t=? AND ref=? AND disposition IS NULL',t,x.ref)){
 run("UPDATE hold SET resolved=?,disposition='Reconciled' WHERE t=? AND ref=? AND kind='Payment exception' AND resolved IS NULL",workspace(t).clock,t,x.ref)
 run('UPDATE invoice SET rev=rev+1 WHERE t=? AND ref=?',t,x.ref)
 }
 log(t,x.ref,actor,apply?'Verified capture applied':'Referred for manual reconciliation',x.reason)
}
