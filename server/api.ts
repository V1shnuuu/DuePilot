import {z} from 'zod'
import {Problem,csv,requireThat} from '../domain/core'
import {check,config,found,hash,one,repeat,run,tx,uid,workspace} from './db'
import {BUYER,STAFF,enter,limit,need,secret,staff,type Staff} from './session'
import * as view from './view'
import * as command from './commands'
import {approve,addHold,contact,preview,stop} from './jobs'
import {buyerView,exchange,payer,reconcile,replay,resolveException,sign,simulate,startIntent,viewId} from './payments'
import {commitCsv,previewCsv,readCsv} from './import'
import {report} from './book'
import * as sequence from './sequence'

type Ctx={req:Request,url:URL,id:string,s:Staff|null,buyer?:string,body:unknown}
type Reply={data?:unknown,cookies?:string[],text?:string,file?:string}
type Route={method:'GET'|'POST',path:string,who:'anyone'|'staff'|'owner'|'buyer',about:string,run:(c:Ctx)=>Reply|Promise<Reply>}
const key=z.string().min(8).max(80),slot=z.enum(['early4','early2','first','last']),mode=z.enum(['sample','empty']).default('sample')
function read<T extends z.ZodType>(schema:T,body:unknown):z.output<T>{
 const r=schema.safeParse(body)
 if(!r.success)throw new Problem(422,'invalid','Check the highlighted details and try again.',r.error.issues.map(i=>({field:i.path.join('.'),message:i.message})))
 return r.data
}
const cookie=(name:string,value:string,age:number)=>`${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}`
const staffCookie=(token:string)=>cookie(STAFF,token,43200)
/** One command, one write transaction. Access is read again inside it, because a role can change while a form is open. */
function act<T>(c:Ctx,op:string,apply:(s:Staff)=>T,{owner=false,requestKey='',body=null as unknown}={}):T{
 return tx(()=>{
  const s=need(staff(c.s?.token),owner)
  return requestKey?repeat(s.t,s.actor,op,requestKey,body,()=>apply(s)):apply(s)
 })
}
const snap=<T>(f:()=>T)=>tx(f,false)
const bearer=(c:Ctx)=>{requireThat(c.buyer,'This payment link is no longer active. Ask the business for an updated link.',410,'expired');return c.buyer}
const query=(u:URL)=>{const o=Object.fromEntries(u.searchParams);return {q:o.q,ref:o.ref,kind:o.kind,status:o.status,cursor:o.cursor,limit:/^\d{1,3}$/.test(o.limit??'')?Number(o.limit):undefined}}
/** Reads a body with a hard byte limit. The length header is optional and can be wrong, so count what arrives. */
async function capped(req:Request,max:number,message:string){
 const parts:Uint8Array[]=[],reader=req.body?.getReader();let size=0
 while(reader){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.byteLength
  if(size<=max){parts.push(value);continue}
  // Read the rest and throw it away, so the sender gets the reply instead of a reset. Give up past 10 MB.
  if(size>max+10_000_000){await reader.cancel();break}
 }
 if(size>max)throw new Problem(413,'too_large',message)
 return Buffer.concat(parts)
}
/** Who to rate limit. A visitor can write anything into x-forwarded-for, so it counts only when the host says how many
    proxies add to it, and then from the right. Without that, everyone shares one allowance. */
function address(r:Request){
 const hops=Number(process.env.DUEPILOT_PROXY_HOPS)||0
 return (hops>0&&r.headers.get('x-forwarded-for')?.split(',').at(-hops)?.trim())||'local'
}

export const routes:Route[]=[
 {method:'POST',path:'demo/sessions',who:'anyone',about:'Open a new isolated sample workspace.',run:c=>{
  const b=read(z.object({mode}),c.body??{})
  limit(address(c.req),'session',60)
  return {data:{opened:true,mode:b.mode,fixture:1},cookies:[staffCookie(enter(b.mode))]}
 }},
 {method:'POST',path:'demo/advance',who:'owner',about:'Move the sample clock forward by minutes, or to an instant.',run:c=>{
  const b=read(z.object({minutes:z.number().int().min(1).max(132480).default(30),to:z.number().int().optional()}),c.body??{})
  return {data:act(c,'advance',s=>command.advance(s.t,b.to??workspace(s.t).clock+b.minutes*60000,s.actor),{owner:true})}
 }},
 {method:'POST',path:'demo/process',who:'staff',about:'Ask for the same guarded worker pass now.',run:c=>({data:command.processDue(need(c.s).t)})},
 {method:'POST',path:'demo/reset',who:'owner',about:'Close this workspace and open a fresh one.',run:c=>{
  const b=read(z.object({confirm:z.literal(true),mode}),c.body)
  return {data:{reset:true},cookies:[staffCookie(act(c,'reset',s=>command.reset(s,b.mode),{owner:true})),cookie(BUYER,'',0)]}
 }},
 {method:'POST',path:'demo/role',who:'staff',about:'Sample only. View the workspace as the owner or the operator.',run:c=>{
  const {role}=read(z.object({role:z.enum(['owner','operator'])}),c.body)
  act(c,'role',s=>run('UPDATE staff SET actor=? WHERE token=?',role,hash(s.token)))
  return {data:{role}}
 }},
 {method:'GET',path:'health',who:'anyone',about:'App and worker status.',run:()=>({data:{app:'running',...view.health()}})},
 {method:'GET',path:'ready',who:'anyone',about:'Ready for visitors: the database answers and the worker has reported in the last 6 seconds. 503 otherwise.',run:()=>{const h=view.health();if(h.worker!=='running')throw new Problem(503,'starting','DuePilot is starting. Try again in a few seconds.');return {data:{ready:true,...h}}}},
 {method:'GET',path:'revision',who:'staff',about:'A small change marker for open pages.',run:c=>{const w=workspace(need(c.s).t);return {data:{rev:w.rev,clock:w.clock,...view.health()}}}},
 {method:'GET',path:'collections',who:'staff',about:'Portfolio totals and seven dates. Filter the first 400 results per list by q, day and sort before pagination.',run:c=>{
  const {q,day,sort}=Object.fromEntries(c.url.searchParams)
  return {data:snap(()=>view.collections(need(c.s).t,{q,day,sort}))}
 }},
 {method:'GET',path:'invoices',who:'staff',about:'Search invoices. Filters: q, status, cursor.',run:c=>({data:snap(()=>view.invoices(need(c.s).t,query(c.url)))})},
 {method:'GET',path:'invoices/:id',who:'staff',about:'One invoice with evidence, reminders and recent history.',run:c=>({data:snap(()=>view.detail(need(c.s).t,c.id,need(c.s).role))})},
 {method:'GET',path:'invoices/:id/assumptions',who:'staff',about:'Compare with the buyer median in memory. Nothing is saved.',run:c=>({data:view.assumptions(need(c.s).t,c.id)})},
 {method:'POST',path:'invoices/:id/reminder-preview',who:'staff',about:'Exact message and times for review.',run:c=>{
  const b=read(z.object({slotKeys:z.array(slot).min(1).max(3),time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional()}),c.body)
  return {data:act(c,'preview',s=>{const {alias,...p}=preview(s.t,s.actor,c.id,b.slotKeys,b.time);return {...p,to:view.mask(alias)}})}
 }},
 {method:'POST',path:'invoices/:id/schedules',who:'staff',about:'Approve a preview. Creates durable reminders.',run:c=>{
  const b=read(z.object({previewId:z.string(),requestKey:key}),c.body)
  return {data:act(c,'schedule',s=>approve(s.t,s.actor,c.id,b.previewId),{requestKey:b.requestKey,body:[c.id,b.previewId]})}
 }},
 {method:'POST',path:'invoices/:id/cancel',who:'staff',about:'Cancel upcoming reminders.',run:c=>({data:act(c,'cancel',s=>{stop(s.t,c.id,s.actor,'Cancelled by staff',true);return {cancelled:true}})})},
 {method:'POST',path:'invoices/:id/holds',who:'staff',about:'Pause follow-up, or record a promise or a dispute.',run:c=>{
  const b=read(z.object({kind:z.enum(['paused','promise','paid','quantity','price','missing']),until:z.string().optional()}),c.body)
  return {data:act(c,'hold',s=>{
   check(view.detail(s.t,c.id,s.role).remaining>0,'This invoice is already settled.')
   return b.kind==='paused'?{id:String(addHold(s.t,c.id,s.actor,'Paused')).slice(0,8),kind:'Paused'}:command.concern(s.t,c.id,s.actor,b.kind,b.until)
  })}
 }},
 {method:'POST',path:'invoices/:id/revoke-links',who:'owner',about:'Close every active payment link for an invoice.',run:c=>({data:act(c,'revoke',s=>command.revoke(s.t,c.id,s.actor),{owner:true})})},
 {method:'POST',path:'holds/:id/resolve',who:'owner',about:'Resolve a hold once, with a decision.',run:c=>{
  const b=read(z.object({disposition:z.enum(command.dispositions),note:z.string().max(240).default('')}),c.body)
  return {data:act(c,'resolve',s=>command.resolveHold(s.t,c.id,s.actor,b.disposition,b.note),{owner:true})}
 }},
 {method:'POST',path:'exceptions/:id/resolve',who:'owner',about:'Apply a verified held capture once, or refer it for outside review.',run:c=>{
  const b=read(z.object({apply:z.boolean()}),c.body)
  return {data:act(c,'exception',s=>{resolveException(s.t,c.id,b.apply,s.actor);return {applied:b.apply}},{owner:true})}
 }},
 {method:'GET',path:'customers',who:'staff',about:'Buyers with balances and holds.',run:c=>({data:view.customers(need(c.s).t)})},
 {method:'GET',path:'customers/:id',who:'staff',about:'One buyer, open balances and past outcomes.',run:c=>({data:snap(()=>view.customer(need(c.s).t,c.id))})},
 {method:'POST',path:'customers/:id/contact',who:'staff',about:'Stop reminders, or approve a sample contact. Approval is for the owner.',run:c=>{
  const b=read(z.object({consent:z.boolean(),alias:z.string().regex(/^[a-z0-9-]{1,48}-demo$/i,'Use a sample alias ending in -demo.').optional(),rev:z.number().int()}),c.body)
  return {data:act(c,'contact',s=>{
   const r=found(one('SELECT rev,alias FROM customer WHERE t=? AND buyer=?',s.t,c.id))
   check(r.rev===b.rev,'Contact permission changed in another tab. Reload permissions before you save.')
   requireThat(!b.consent||b.alias||r.alias,'Add a sample alias first.')
   contact(s.t,c.id,s.actor,b.consent,b.alias)
   return {consent:b.consent}
  },{owner:b.consent})}
 }},
 {method:'POST',path:'policy',who:'owner',about:'Save reminder hours or pause every reminder.',run:c=>{
  const b=read(z.object({opens:z.string(),closes:z.string(),slot:z.string(),paused:z.boolean(),rev:z.number().int()}),c.body)
  return {data:act(c,'policy',s=>command.savePolicy(s.t,s.actor,b),{owner:true})}
 }},
 {method:'GET',path:'sequence',who:'staff',about:'Automatic follow-up settings and today\'s list.',run:c=>({data:snap(()=>sequence.view(need(c.s).t))})},
 {method:'POST',path:'sequence/preview',who:'owner',about:'What automatic follow-up would do now. Nothing is kept.',run:c=>{
  const b=read(z.object({steps:z.array(slot),ceiling:z.string()}),c.body)
  return {data:act(c,'sequence-preview',s=>sequence.trial(s.t,b.steps,b.ceiling),{owner:true})}
 }},
 {method:'POST',path:'sequence',who:'owner',about:'Turn automatic follow-up on or off, or change it.',run:c=>{
  const b=read(z.object({enabled:z.boolean(),steps:z.array(slot),ceiling:z.string(),rev:z.number().int()}),c.body)
  return {data:act(c,'sequence',s=>sequence.save(s.t,s.actor,b),{owner:true})}
 }},
 {method:'POST',path:'templates/check',who:'staff',about:'Check draft wording for unknown variables. Nothing is saved or sent.',run:c=>({data:command.checkWording(read(z.object({text:z.string()}),c.body).text)})},
 {method:'POST',path:'imports/preview',who:'staff',about:'Multipart CSV preview. Nothing is saved to the ledger.',run:async c=>{
  const form=c.body as FormData,f=form.get('file')
  requireThat(f instanceof File,'Choose a CSV file.')
  requireThat(f.size<=2000000,'File exceeds 2,000,000 bytes. Split it into smaller CSVs.',413,'too_large')
  const parsed=readCsv(new Uint8Array(await f.arrayBuffer()))
  let columns:unknown;try{columns=JSON.parse(String(form.get('mapping')??'{}'))}catch{throw new Problem(422,'invalid','The column choices could not be read. Match the columns again.')}
  const mapping=read(z.record(z.string(),z.string()),columns)
  return {data:act(c,'import-preview',s=>previewCsv(s.t,s.actor,parsed,mapping,form.get('history')==='true'))}
 }},
 {method:'POST',path:'imports/:id/commit',who:'staff',about:'Save a preview in one step. Safe to retry with the same key.',run:c=>{
  const b=read(z.object({acceptedOnly:z.boolean().default(false),requestKey:key}),c.body)
  return {data:act(c,'import',s=>commitCsv(s.t,s.actor,c.id,b.acceptedOnly),{requestKey:b.requestKey,body:[c.id,b.acceptedOnly]})}
 }},
 {method:'GET',path:'imports/:id/issues.csv',who:'staff',about:'Rows that need attention, safe to open in a spreadsheet.',run:c=>{
  const s=need(c.s),d=found(one("SELECT data FROM draft WHERE t=? AND id=? AND actor=? AND op='csv' AND expires>?",s.t,c.id,s.actor,Date.now()))
  const rows=(JSON.parse(d.data).view as Record<string,unknown>[]).filter(r=>r.status!=='insertable')
  return {text:csv([['record','line','invoice_ref','status','issue'],...rows.map(r=>[r.number,r.line,r.ref,r.status,r.error])]),file:'import-issues.csv'}
 }},
 {method:'GET',path:'exports/ledger.csv',who:'staff',about:'This workspace only. Contacts are left out.',run:c=>({text:view.exportLedger(need(c.s).t),file:'duepilot-sample-ledger.csv'})},
 {method:'GET',path:'inbox',who:'staff',about:'Messages the worker wrote inside the sandbox.',run:c=>({data:view.inbox(need(c.s).t)})},
 {method:'POST',path:'inbox/:id/open',who:'staff',about:'Exchange a delivered action for a short buyer session.',run:c=>{
  const token=secret()
  act(c,'open',s=>{found(one('SELECT 1 FROM delivery WHERE t=? AND id=?',s.t,c.id));exchange(s.t,c.id,token)})
  return {data:{url:'/pay/'+viewId(c.id)},cookies:[cookie(BUYER,token,1800)]}
 }},
 {method:'GET',path:'activity',who:'staff',about:'Business events, newest first. Filters: ref, kind, cursor.',run:c=>({data:view.activity(need(c.s).t,query(c.url))})},
 {method:'POST',path:'receipts/:id/replay',who:'staff',about:'Deliver the same payment event again to show it is counted once.',run:c=>({data:act(c,'replay',s=>{
  const total=()=>one('SELECT sum(remaining) total FROM ledger WHERE t=?',s.t)!.total as number
  const before=total(),r=replay(s.t,c.id)
  return {...r,before,after:total()}
 })})},
 {method:'GET',path:'model/report',who:'staff',about:'The frozen synthetic evaluation.',run:()=>{requireThat(report,'The evaluation report is unavailable. Rebuild it with: npm run model',503,'unavailable');return {data:report}}},
 {method:'GET',path:'buyer/invoice',who:'buyer',about:'One bill for one buyer session.',run:c=>({data:snap(()=>buyerView(payer(bearer(c),c.req.headers.get('X-Invoice-View'))))})},
 {method:'POST',path:'buyer/intents',who:'buyer',about:'Start or resume one test payment.',run:c=>{
  const b=read(z.object({method:z.enum(['UPI','Hosted checkout']),amount:z.string().max(20).optional()}).strict(),c.body)
  return {data:tx(()=>startIntent(payer(bearer(c),c.req.headers.get('X-Invoice-View')),b.method,b.amount))}
 }},
 {method:'POST',path:'buyer/concerns',who:'buyer',about:'Report a payment, a promise or a problem, or stop reminders.',run:c=>{
  const b=read(z.object({kind:z.enum(['paid','promise','quantity','price','missing','stop']),until:z.string().optional()}),c.body)
  return {data:tx(()=>{
   const p=payer(bearer(c),c.req.headers.get('X-Invoice-View'))
   check(!p.receipt,'This bill already has a receipt.')
   if(b.kind!=='stop')return command.concern(p.t,p.ref,'buyer',b.kind,b.until)
   contact(p.t,found(one('SELECT buyer FROM invoice WHERE t=? AND ref=?',p.t,p.ref)).buyer,'buyer',false)
   return {kind:'Reminders stopped'}
  })}
 }},
 {method:'POST',path:'simulator/intents/:id/outcomes',who:'buyer',about:'Ask the test provider for an outcome. The server builds and signs the event.',run:c=>{
  const b=read(z.object({outcome:z.enum(['confirmed','declined','pending'])}),c.body)
  return {data:tx(()=>{
   const p=payer(bearer(c),c.req.headers.get('X-Invoice-View'))
   check(!p.receipt,'This bill already has a receipt.')
   found(one('SELECT 1 FROM intent WHERE t=? AND id=? AND grantId=?',p.t,c.id,p.grantId))
   const raw=Buffer.from(JSON.stringify(simulate(p.t,c.id,b.outcome)))
   return reconcile(raw,sign(raw))
  })}
 }},
]
export const readCookie=(r:Request,name:string)=>r.headers.get('cookie')?.split(/;\s*/).find(p=>p.startsWith(name+'='))?.slice(name.length+1)||undefined
const compiled=routes.map(r=>({r,re:new RegExp('^'+r.path.replaceAll('.','\\.').replace(':id','([^/]+)')+'$')}))
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}

export async function handle(req:Request):Promise<Response>{
 const reference=uid().slice(0,10),url=new URL(req.url),path=url.pathname.replace(/^\/api\/v1\//,'')
 const fail=(status:number,code:string,message:string,fields?:unknown)=>Response.json({error:{code,message,fields,reference,retry:status===503||status===429}},{status,headers:{...headers,...(status===503||status===429?{'Retry-After':'5'}:{}),...(status===413?{Connection:'close'}:{})}})
 try{
  config()
  const hit=compiled.map(({r,re})=>({r,m:re.exec(path)})).filter(x=>x.m),route=hit.find(x=>x.r.method===req.method)
  if(!route)return fail(hit.length?405:404,hit.length?'method':'unavailable','Nothing is available at this address.')
  if(req.method==='POST'){
   const origin=req.headers.get('origin'),host=req.headers.get('x-forwarded-host')??req.headers.get('host')??url.host
   if(origin&&URL.parse(origin)?.host!==host)return fail(403,'origin','Open DuePilot directly and try again.')
  }
  const s=route.r.who==='staff'||route.r.who==='owner'?need(staff(readCookie(req,STAFF)),route.r.who==='owner'):null
  let body:unknown=null
  if(req.method==='POST'){
   if(path==='imports/preview'){
    const raw=await capped(req,2100000,'File exceeds 2,000,000 bytes. Split it into smaller CSVs.')
    try{body=await new Response(raw,{headers:{'content-type':req.headers.get('content-type')??''}}).formData()}catch{throw new Problem(400,'form','Choose a CSV file and try again.')}
   }else{
    const raw=(await capped(req,20000,'That request is too large.')).toString('utf8')
    try{body=raw?JSON.parse(raw):null}catch{throw new Problem(400,'json','The request could not be read. Reload and try again.')}
   }
  }
  let id='';try{id=decodeURIComponent(route.m![1]??'')}catch{return fail(404,'unavailable','Nothing is available at this address.')}
  const out=await route.r.run({req,url,id,s,buyer:readCookie(req,BUYER),body})
  const h=new Headers(headers)
  const secure=(req.headers.get('x-forwarded-proto')??url.protocol.slice(0,-1))==='https'?'; Secure':''
  for(const c of out.cookies??[])h.append('Set-Cookie',c+secure)
  if(out.text!==undefined){
   h.set('Content-Type','text/csv; charset=utf-8');h.set('Content-Disposition','attachment; filename="'+out.file+'"')
   return new Response('\ufeff'+out.text,{headers:h})
  }
  return Response.json({data:out.data??null},{headers:h})
 }catch(e){
  if(e instanceof Problem)return fail(e.status,e.code,e.message,e.fields)
  console.error('Request failed',reference,path.split('/')[0],e instanceof Error?e.name:'error')
  return fail(500,'failed','Something went wrong on our side. Nothing was saved. Try again.')
 }
}
