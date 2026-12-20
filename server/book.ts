import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import book from '../database/book.json'
import {uid,hash,one,many,run,log,tx,workspace,invoice,type Row} from './db'
import {instant,addDays,civil,distance,paise,money,requireThat} from '../domain/core'
import {schema,transform,infer,type History,type Model} from '../domain/predict'
import {supportsModel} from './evaluation'
export const initial=instant('2026-12-14','10:00')
export function loadModel(dir=resolve(process.env.DUEPILOT_ARTIFACTS||'artifacts')){
 try{
 const raw=readFileSync(resolve(dir,'weights.json'),'utf8')
 const model=schema.parse(JSON.parse(raw))
 const report=JSON.parse(readFileSync(resolve(dir,'report.json'),'utf8'))
 if(report.artifact!==hash(raw)||report.enabled!==model.enabled||report.version!==model.version||!supportsModel(report,model))throw Error()
 return {model,report}
 }catch{return {model:null,report:null}}
}
export const {model,report}=loadModel()
export function snapshot(t:string,ref:string,m:Model|null=model){
 const i=invoice(t,ref),at=instant(i.issue,'09:00')
 const prior=many(`SELECT i.ref,i.due,i.face,i.coverage,i.issue,coalesce(sum(a.amount),0) paid,
 coalesce(sum(CASE WHEN a.at < (unixepoch(i.due,'+1 day','-330 minutes')*1000) THEN a.amount ELSE 0 END),0) byClose,
 max(a.at) last FROM invoice i INDEXED BY buyer_dates LEFT JOIN allocation a ON a.t=i.t AND a.ref=i.ref AND a.seen<? AND a.at<?
 WHERE i.t=? AND i.buyer=? AND i.ref<>? AND i.seen<? AND i.void=0 AND i.coverage=1 GROUP BY i.t,i.ref ORDER BY i.due,i.ref`,at,at,t,i.buyer,ref,at)
 const history:History[]=prior.filter(p=>instant(addDays(p.due,1))<at).map(p=>({ref:p.ref,due:p.due,face:p.face,late:p.byClose<p.face,delay:p.face===p.paid?Math.max(0,distance(civil(p.last),p.due)):null}))
 const f=transform(history,distance(i.due,i.issue),i.face,prior.filter(p=>p.paid<p.face).length,m?.prior??0)
 let status=i.batch?'Retrospective import':!i.coverage?'Missing coverage':history.length<3?'Not enough history':!m?'Model unavailable':m.enabled?'Supported':'Predictor preview'
 let result=null
 if(m&&!i.batch&&i.coverage&&history.length>=3){try{result=infer(m,f.x)}catch{status='Model unavailable'}}
 const facts=JSON.stringify({...f,result})
 run('INSERT INTO forecast VALUES(?,?,?,?,?,?,?,?)',t,ref,at,m?.version??'calendar',hash(facts),facts,result?.score??null,status)
 log(t,ref,'system',status,'Issue-time evidence · '+(m?.version??'calendar'),i.seen)
}
export function allocate(t:string,ref:string,settlement:string,amount:number,at:number,seen:number,origin:string){
 const receipt='TP-'+uid().slice(0,10).toUpperCase()
 run('INSERT INTO allocation VALUES(?,?,?,?,?,?,?,?)',t,ref,settlement,amount,at,seen,origin,receipt)
 run('UPDATE invoice SET rev=rev+1 WHERE t=? AND ref=?',t,ref)
 log(t,ref,origin,'Allocated '+money(amount),receipt,seen)
 return receipt
}
export function createTenant(mode='sample',t=uid()){
 run('INSERT INTO tenant(t,clock,created,mode) VALUES(?,?,?,?)',t,initial,Date.now(),mode)
 run("INSERT INTO policy VALUES(?,'09:00','18:00','10:30',0,1)",t)
 for(const role of ['owner','operator'])run('INSERT INTO membership(t,actor,role) VALUES(?,?,?)',t,role,role)
 if(mode==='empty')return t
 const date=(s:string)=>new Date(s+' 2026 12:00 GMT').toISOString().slice(0,10)
 const amount=(s:string)=>paise(s.replaceAll(',',''))
 const rows=[...book.past.map(([ref,name,start,due,paid,value])=>({ref,name,start,due,paid,value})),...book.open.map(([ref,name,start,due,value])=>({ref,name,start,due,paid:'',value}))]
 for(const {ref,name,start,due,paid,value} of rows){
 const buyer=name.split(' ')[0].toLowerCase(), seen=instant(date(start),'09:00')
 run('INSERT OR IGNORE INTO customer(t,buyer,name,alias,consent) VALUES(?,?,?,?,1)',t,buyer,name,buyer+'-demo')
 run('INSERT INTO invoice(t,ref,buyer,issue,due,face,seen,coverage) VALUES(?,?,?,?,?,?,?,1)',t,ref,buyer,date(start),date(due),amount(value),seen)
 log(t,ref,'fixture','Invoice issued',money(amount(value)),seen)
 if(paid){const at=instant(date(paid),ref==='AT-03'?'23:59':'12:00');allocate(t,ref,uid(),amount(value),at,at,'fixture')}
 }
 for(const {ref} of rows)snapshot(t,ref)
 const part=instant(date('10 Dec'),'11:20')
 allocate(t,'DP-1046',uid(),350000,part,part,'fixture')
 log(t,'DP-1046','owner','Residual reviewed','₹16,500 requires a new approval',instant(date('11 Dec'),'11:20'))
 for(const [ref,kind,d] of [['DP-1043','Promise','11 Dec'],['DP-1044','Quantity dispute','10 Dec'],['DP-1049','Payment reported','13 Dec']]){
 const at=instant(date(d),'12:00')
 run('INSERT INTO hold(t,id,ref,kind,untilDate,created) VALUES(?,?,?,?,?,?)',t,uid(),ref,kind,kind==='Promise'?'2026-12-17':null,at)
 log(t,ref,'buyer',kind,kind==='Promise'?'Through 17 Dec':'Review required',at)
 }
 run("UPDATE customer SET consent=0 WHERE t=? AND buyer='kiln'",t)
 log(t,'DP-1048','buyer','Opted out','Reminders stopped',instant(date('9 Dec'),'12:00'))
 const decline=instant(date('11 Dec'),'12:00'),link=uid()
 run("INSERT INTO access VALUES(?,?,'DP-1047',980000,?,NULL)",t,link,decline+86400000)
 run("INSERT INTO intent VALUES(?,?,'DP-1047',?,?,'UPI',980000,'declined',?,?,NULL)",t,uid(),link,uid(),decline,decline+600000)
 log(t,'DP-1047','simulator','Test payment declined','No balance changed',decline)
 return t
}
export function prepare(){
 return tx(()=>{
 if(!one("SELECT 1 FROM tenant WHERE t='fixture'"))createTenant('template','fixture')
 const r=one("SELECT count(*) n,sum(remaining) total FROM ledger WHERE t='fixture'")!
 requireThat(r.n===24&&r.total===14200000&&workspace('fixture').version===1,'Fixture failed integrity check.')
 return {invoices:r.n,open:money(r.total),model:model?.version??'calendar',ordering:model?.enabled?'Recommended':'Due date'}
 })
}
export function holds(t:string,ref:string,now:number){
 return many('SELECT * FROM hold WHERE t=? AND ref=? AND resolved IS NULL AND (untilDate IS NULL OR untilDate>=?) ORDER BY created',t,ref,civil(now))
}
export function blockers(i:Row,h:Row[]){
 return [...h.map(r=>r.kind+(r.untilDate?' through '+r.untilDate:'')),...(!i.alias?['Add a demo contact']:!i.consent?['Contact permission withdrawn']:[]),...(i.void?['Void']:[])]
}
