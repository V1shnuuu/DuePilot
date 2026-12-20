import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {after} from 'node:test'
const dir=mkdtempSync(join(tmpdir(),'duepilot-'))
process.env.DUEPILOT_DB=join(dir,'test.sqlite')
// Tests separate their visitors by address, as a host behind one proxy would.
process.env.DUEPILOT_PROXY_HOPS='1'
const db=await import('../server/db')
const book=await import('../server/book')
const jobs=await import('../server/jobs')
const pay=await import('../server/payments')
const {handle}=await import('../server/api')
after(()=>{db.disconnect();rmSync(dir,{recursive:true,force:true,maxRetries:5})})
export {db,book,jobs,pay,handle,dir}
export const {one,many,run,tx}=db

export const paise=(s:string)=>{const [a,b='']=s.replace(/[₹,\s]/g,'').split('.');return Number(a)*100+Number(b.padEnd(2,'0'))}
export const ist=(s:string)=>Date.parse(s.replace(' ','T')+':00+05:30')
export const reference=readFileSync('tests/reference.md','utf8').replaceAll('\r','')
/** Sections such as "#### B1 · title" with their prose and table rows. */
export function suite(letter:string){
 return reference.split(/^#### /m).slice(1).filter(s=>new RegExp('^'+letter+'\\d+ ').test(s)).map(s=>{
  const lines=s.split('\n'),id=lines[0].split(' ')[0]
  return {id,title:lines[0],text:lines.filter(l=>l&&!l.startsWith('|')).join(' '),rows:lines.filter(l=>l.startsWith('| '+id+'.')).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()))}
 })
}
export function blank(clock?:number){
 const t=tx(()=>book.createTenant('empty'))
 if(clock)run('UPDATE tenant SET clock=? WHERE t=?',clock,t)
 return t
}
export const sample=()=>tx(()=>book.createTenant('sample'))
export function buyer(t:string,id='buyer',name='Fixture Buyer'){run('INSERT OR IGNORE INTO customer(t,buyer,name,alias,consent) VALUES(?,?,?,?,1)',t,id,name,id+'-demo')}
export function bill(t:string,ref:string,face:number,o:{issue?:string,due?:string,buyer?:string,coverage?:number,seen?:number}={}){
 const issue=o.issue??'2026-12-01'
 buyer(t,o.buyer)
 run('INSERT INTO invoice(t,ref,buyer,issue,due,face,seen,coverage) VALUES(?,?,?,?,?,?,?,?)',t,ref,o.buyer??'buyer',issue,o.due??'2026-12-18',face,o.seen??ist(issue+' 09:00'),o.coverage??1)
}
export const open=(t:string)=>one('SELECT coalesce(sum(remaining),0) n FROM ledger WHERE t=?',t)!.n as number
export const left=(t:string,ref:string)=>one('SELECT remaining n FROM ledger WHERE t=? AND ref=?',t,ref)!.n as number
/** A fresh link, buyer session and pending attempt, through the same services the app uses. */
export function attempt(t:string,ref:string,amount?:number){
 const secret=db.uid()+db.uid()
 return tx(()=>{
  const grant=jobs.link(t,ref,db.workspace(t).clock,left(t,ref))
  pay.exchange(t,grant,secret)
  const {id}=pay.startIntent(pay.payer(secret),'UPI',amount===undefined?undefined:Math.floor(amount/100)+'.'+String(amount%100).padStart(2,'0'))
  return {id,grant,secret}
 })
}
export type Event=ReturnType<typeof pay.simulate>
export const deliver=(e:Event)=>tx(()=>{const raw=Buffer.from(JSON.stringify(e));return pay.reconcile(raw,pay.sign(raw))})
/** An approved job at an instant, without going through office-hour normalisation. */
export function approved(t:string,ref:string,slot:string,at:number){
 const i=db.invoice(t,ref),p=jobs.policy(t),id=db.uid()
 run("INSERT INTO job(t,id,ref,series,slot,nominal,at,approved,amount,invoiceRev,policyRev,contactRev,body,state) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'Approved text','planned')",t,id,ref,db.uid(),slot,at,at,at-60000,i.remaining,i.rev,p.rev,i.contactRev)
 return id
}
export const job=(t:string,id:string)=>one('SELECT * FROM job WHERE t=? AND id=?',t,id)!
export const inbox=(t:string)=>one('SELECT count(*) n FROM delivery WHERE t=?',t)!.n as number

/** Talks to the real route handlers with a cookie jar, without a browser. */
export function client(){
 const jar=new Map<string,string>()
 async function call(method:string,path:string,body?:unknown){
  const form=body instanceof FormData
  const req=new Request('http://localhost/api/v1/'+path,{method,headers:{cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),...(body&&!form?{'content-type':'application/json'}:{})},body:form?body:body===undefined?undefined:JSON.stringify(body)})
  const res=await handle(req)
  for(const c of res.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar.set(k,v);else jar.delete(k)}
  const text=await res.text()
  const json=res.headers.get('content-type')?.includes('json')?JSON.parse(text):null
  return {status:res.status,data:json?.data,error:json?.error,text}
 }
 return {jar,get:(p:string)=>call('GET',p),post:(p:string,b:unknown={})=>call('POST',p,b),
  upload:(csv:string|Uint8Array,extra:Record<string,string>={})=>{const f=new FormData();f.set('file',new File([csv as BlobPart],'invoices.csv'));for(const [k,v] of Object.entries(extra))f.set(k,v);return call('POST','imports/preview',f)}}
}
export async function staffed(mode:'sample'|'empty'='sample'){
 const c=client();await c.post('demo/sessions',{mode})
 const t=one('SELECT t FROM staff WHERE token=?',db.hash(c.jar.get('dp_staff')!))!.t as string
 return Object.assign(c,{t})
}
