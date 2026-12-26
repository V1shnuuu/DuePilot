import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {client,db,many,one,run,staffed,open,jobs,handle} from './helpers'
import {money} from '../domain/core'
import {routes} from '../server/api'

const clean=readFileSync('public/samples/clean.csv','utf8'),mixed=readFileSync('public/samples/mixed.csv','utf8')
const head='invoice_ref,customer_ref,customer_name,issue_date,due_date,currency,amount,contact_alias'
const file=(...rows:string[])=>[head,...rows].join('\n')
const row=(ref:string,amount='100.00',o:Partial<Record<'buyer'|'name'|'issue'|'due'|'cur'|'alias',string>>={})=>[ref,o.buyer??'B-'+ref,o.name??'Name '+ref,o.issue??'2026-12-01',o.due??'2026-12-20',o.cur??'INR',amount,o.alias??''].join(',')
const keyed=(k:string)=>'request-'+k
const status=(d:any)=>d.view.map((r:any)=>r.status)
type C=Awaited<ReturnType<typeof staffed>>
async function buyerSession(c:C){
 const p=await c.post('invoices/DP-1042/reminder-preview',{slotKeys:['early4','first']})
 await c.post('invoices/DP-1042/schedules',{previewId:p.data.previewId,requestKey:keyed('schedule')})
 await c.post('demo/advance',{minutes:30});await c.post('demo/process')
 const item=(await c.get('inbox')).data.items[0];assert.equal((await c.post('inbox/'+item.id+'/open')).status,200)
 const b=client();b.jar.set('dp_buyer',c.jar.get('dp_buyer')!);return {b,item}
}
test('Payment safety · invalid explicit amounts never default to a full payment',async()=>{
 const c=await staffed(),{b}=await buyerSession(c)
 for(const fields of [{amount:''},{amount:' '},{amount:'0'},{amount:'0.001'},{amountPaise:'1'}]){
  assert.equal((await b.post('buyer/intents',{method:'UPI',...fields})).status,422)
 }
 assert.equal(many("SELECT 1 FROM intent WHERE t=? AND ref='DP-1042'",c.t).length,0)
 assert.equal(open(c.t),14200000)
})
test('Payment safety · retries must match the original payment method',async()=>{
 const c=await staffed(),{b}=await buyerSession(c)
 const first=await b.post('buyer/intents',{method:'UPI',amount:'1'})
 assert.equal((await b.post('buyer/intents',{method:'Hosted checkout',amount:'1.00'})).status,409)
 assert.equal((await b.post('buyer/intents',{method:'UPI',amount:'1.00'})).data.id,first.data.id)
})
test('Early alternatives · concurrent previews cannot approve both early slots',async()=>{
 const c=await staffed(),path='invoices/DP-1042/'
 const quote=async(slot:string)=>(await c.post(path+'reminder-preview',{slotKeys:[slot]})).data.previewId
 const first=await quote('early4'),second=await quote('early2')
 const save=(previewId:string)=>c.post(path+'schedules',{previewId,requestKey:keyed(previewId)})
 assert.equal((await save(first)).status,200)
 assert.equal((await save(second)).status,409)
 const detail=await c.get('invoices/DP-1042')
 assert.match(detail.data.slots[1].problem,/early/i)
 await c.post(path+'cancel')
 assert.equal((await save(await quote('early2'))).status,200)
})
test('Early alternatives · a delivered early reminder rules out the other early slot',async()=>{
 const c=await staffed()
 await buyerSession(c)
 assert.equal((await c.post('invoices/DP-1042/reminder-preview',{slotKeys:['early2']})).status,409)
})
test('A01.8 DP-001 DP-033 · each visitor gets an isolated workspace',async()=>{
 const a=await staffed(),b=await staffed();assert.notEqual(a.t,b.t);await a.post('invoices/DP-1042/holds',{kind:'paused'})
 assert.equal((await b.get('collections')).data.heldCount,4);assert.equal((await a.get('collections')).data.heldCount,5)
 assert.notEqual(one('SELECT token FROM staff WHERE t=?',a.t)!.token,a.jar.get('dp_staff'))
})
test('DP-036 A08.8 A16.8 A25.8 · an expired session reveals nothing and keeps the records',async()=>{
 const c=await staffed();run('UPDATE staff SET expires=0 WHERE t=?',c.t)
 for(const p of ['collections','invoices/DP-1042','invoices/DP-1043','activity','customers/cove']){const r=await c.get(p);assert.equal(r.status,401);assert.doesNotMatch(r.text,/Ashwood|Palm|42,?800/)}
 assert.equal((await c.post('invoices/DP-1042/holds',{kind:'paused'})).status,401);assert.equal(open(c.t),14200000)
})
test('DP-034 DP-038 A17.8 · owner rules are checked at the moment of the change',async()=>{
 const c=await staffed(),policy={opens:'09:00',closes:'17:00',slot:'10:30',paused:false,rev:1},hold=one("SELECT id FROM hold WHERE t=? AND ref='DP-1044'",c.t)!.id
 await c.post('demo/role',{role:'operator'})
 assert.equal((await c.post('policy',policy)).error.code,'owner_only');assert.equal((await c.post('holds/'+hold+'/resolve',{disposition:'Amount confirmed'})).status,403);assert.equal((await c.post('demo/reset',{confirm:true})).status,403)
 assert.equal((await c.post('customers/kiln/contact',{consent:true,rev:1})).status,403);assert.equal(jobs.policy(c.t).rev,1)
 await c.post('demo/role',{role:'owner'});run("UPDATE membership SET role='operator' WHERE t=? AND actor='owner'",c.t)
 assert.equal((await c.post('policy',policy)).status,403);assert.equal(jobs.policy(c.t).rev,1)
})
test('DP-007 · another workspace and a missing record look the same',async()=>{
 const a=await staffed(),b=await staffed();run("INSERT INTO customer(t,buyer,name,consent) VALUES(?,'secret','Secret Buyer',0)",a.t)
 const x=await b.get('customers/secret'),y=await b.get('customers/never');assert.deepEqual([x.status,x.error.message],[y.status,y.error.message]);assert.equal(x.status,404)
})
test('DP-019 DP-027 DP-028 DP-030 A11.4 · clean file, mixed file and a retried commit',async()=>{
 const c=await staffed('empty'),p=await c.upload(clean);assert.deepEqual(status(p.data),Array(3).fill('insertable'))
 const key=keyed('one'),a=await c.post('imports/'+p.data.previewId+'/commit',{requestKey:key}),b=await c.post('imports/'+p.data.previewId+'/commit',{requestKey:key})
 assert.deepEqual(a.data,b.data);assert.equal(a.data.inserted,3);assert.equal(open(c.t),1500135)
 const m=await c.upload(mixed);assert.deepEqual(status(m.data),['repeat','conflict','invalid','invalid','insertable'])
 const refused=await c.post('imports/'+m.data.previewId+'/commit',{requestKey:keyed('two')});assert.equal(refused.status,409);assert.equal(open(c.t),1500135)
 const ok=await c.post('imports/'+m.data.previewId+'/commit',{requestKey:keyed('three'),acceptedOnly:true});assert.equal(ok.data.inserted,1);assert.equal(open(c.t),1700135)
 assert.deepEqual([ok.data.total,ok.data.skipped,ok.data.repeats,ok.data.conflicts,ok.data.invalid],[200000,4,1,1,2])
 assert.equal(money(open(c.t)),'₹17,001.35');const csv=await c.get('imports/'+m.data.previewId+'/issues.csv');assert.match(csv.text,/issue_date · use YYYY-MM-DD/);assert.equal((await c.post('imports/'+m.data.previewId+'/commit',{requestKey:key})).status,409)
})
test('DP-020 · byte-order mark, quoted commas and CRLF',async()=>{const c=await staffed('empty'),p=await c.upload('\ufeff'+file('EX-9,B-9,"Harborline, ""Co.""",2026-12-01,2026-12-20,INR,10.00,').replaceAll('\n','\r\n'));assert.equal(p.data.view[0].name,'Harborline, "Co."');assert.equal(p.data.view[0].status,'insertable')})
test('DP-021 A09.4 · duplicate headers are refused and a wrong header can be mapped',async()=>{
 const c=await staffed('empty');assert.match((await c.upload('amount,amount\n1,1')).error.message,/duplicate/)
 const odd=clean.replace('due_date','pay by');const p=await c.upload(odd);assert.ok(p.data.needsMapping);const ok=await c.upload(odd,{mapping:JSON.stringify({'pay by':'due_date'})});assert.equal(ok.data.view.length,3)
 assert.match((await c.upload(odd,{mapping:JSON.stringify({'pay by':'amount'})})).error.message,/once/)
})
test('DP-022 · malformed quotes name the line',async()=>{const c=await staffed('empty'),p=await c.upload(file(row('A'),'B,"broken,x,2026-12-01,2026-12-20,INR,1.00,',row('C')));assert.equal(p.status,422);assert.match(p.error.message,/line \d/);assert.equal(open(c.t),0)})
test('DP-010 DP-012 DP-013 DP-014 DP-015 DP-023 DP-031 · row errors leave the good rows intact',async()=>{
 const c=await staffed('empty'),p=await c.upload(file(row('GOOD'),row('NEG','-700.00'),row('SCI','1e3'),row('FINE','5.009'),row('ORDER','5.00',{issue:'2026-12-12',due:'2026-12-10'}),row('LEAP','5.00',{issue:'2024-02-29'}),row('NOLEAP','5.00',{issue:'2025-02-29'}),row('USD','5.00',{cur:'USD'}),row('GOOD')))
 assert.deepEqual(status(p.data),['insertable','invalid','invalid','invalid','invalid','insertable','invalid','invalid','repeat']);assert.match(p.data.view[4].error,/due_date/);assert.equal(p.data.view[1].number,2)
 const r=await c.post('imports/'+p.data.previewId+'/commit',{requestKey:keyed('rows'),acceptedOnly:true});assert.deepEqual([r.data.inserted,r.data.skipped],[2,7]);assert.equal(open(c.t),10500)
})
test('DP-024 DP-025 · file and row limits explain the remedy',async()=>{
 const c=await staffed('empty');assert.match((await c.upload('x'.repeat(2000001))).error.message,/smaller CSVs/)
 const many5=file(...Array.from({length:5001},(_,i)=>row('R'+i)));assert.match((await c.upload(many5)).error.message,/5,000/);assert.equal(open(c.t),0)
 assert.match((await c.upload(new Uint8Array([0xff,0xfe,0x00,0x41]))).error.message,/UTF-8/)
})
test('DP-026 · an invoice without a contact cannot be scheduled',async()=>{const c=await staffed('empty'),p=await c.upload(clean);await c.post('imports/'+p.data.previewId+'/commit',{requestKey:keyed('c')});const r=await c.post('invoices/EX-003/reminder-preview',{slotKeys:['first']});assert.equal(r.status,409);assert.match(r.error.message,/Add a demo contact/)})
test('DP-029 A10.4 · a ledger change makes an older preview stale',async()=>{const c=await staffed('empty'),a=await c.upload(clean),b=await c.upload(clean);await c.post('imports/'+a.data.previewId+'/commit',{requestKey:keyed('aa')});const r=await c.post('imports/'+b.data.previewId+'/commit',{requestKey:keyed('bb')});assert.equal(r.status,409);assert.match(r.error.message,/Preview the file again/);assert.equal(open(c.t),1500135)})
test('DP-032 DP-106 · ledger export is scoped and safe',async()=>{const c=await staffed('empty');run("INSERT INTO customer(t,buyer,name,alias,consent) VALUES(?,'f','=HYPERLINK(1)','private-demo',0)",c.t);run("INSERT INTO invoice(t,ref,buyer,issue,due,face) VALUES(?,'F-1','f','2026-12-01','2026-12-20',100)",c.t);const r=await c.get('exports/ledger.csv');assert.match(r.text,/"'=HYPERLINK/);assert.doesNotMatch(r.text,/private-demo|Ashwood/)})
test('DP-074 A15.4 A13.4 · a stale tab cannot schedule after a dispute',async()=>{const c=await staffed(),p=await c.post('invoices/DP-1042/reminder-preview',{slotKeys:['early4']});await c.post('invoices/DP-1042/holds',{kind:'quantity'});const r=await c.post('invoices/DP-1042/schedules',{previewId:p.data.previewId,requestKey:keyed('s')});assert.equal(r.status,409);assert.match(r.error.message,/Quantity dispute/);assert.equal(many('SELECT 1 FROM job WHERE t=?',c.t).length,0)})
test('Schedule retry · the same key returns the same series',async()=>{const c=await staffed(),p=await c.post('invoices/DP-1042/reminder-preview',{slotKeys:['early4','first']}),body={previewId:p.data.previewId,requestKey:keyed('same')};const a=await c.post('invoices/DP-1042/schedules',body),b=await c.post('invoices/DP-1042/schedules',body);assert.equal(a.data.series,b.data.series);assert.equal(many('SELECT 1 FROM job WHERE t=?',c.t).length,2)})
test('DP-037 DP-087 DP-088 A20 A24.8 · a buyer sees one bill, and only a confirmed event settles it',async()=>{
 const c=await staffed(),{b}=await buyerSession(c),v=await b.get('buyer/invoice');assert.equal(v.data.remaining,4280000);assert.doesNotMatch(v.text,/score|signal|forecast|DP-1043|owner|alias/i)
 for(const p of ['collections','invoices/DP-1042','activity','inbox'])assert.equal((await b.get(p)).status,401)
 const i=await b.post('buyer/intents',{method:'UPI'}),again=await b.post('buyer/intents',{method:'UPI'});assert.equal(i.data.id,again.data.id)
 assert.equal((await b.get('buyer/invoice')).data.attempt.state,'pending');assert.equal(open(c.t),14200000)
 assert.equal((await client().post('simulator/intents/'+i.data.id+'/outcomes',{outcome:'confirmed'})).status,410)
 const r=await b.post('simulator/intents/'+i.data.id+'/outcomes',{outcome:'confirmed'});assert.equal(r.data.status,'applied');assert.equal(open(c.t),9920000)
 const paid=await b.get('buyer/invoice');assert.equal(paid.data.receipt.receipt,r.data.receipt);assert.equal(paid.data.remaining,0);assert.equal((await b.post('buyer/intents',{method:'UPI'})).status,409)
 assert.equal((await b.post('simulator/intents/'+i.data.id+'/outcomes',{outcome:'confirmed'})).status,409)
 assert.equal((await b.post('buyer/concerns',{kind:'stop'})).status,409)
 const x=await c.post('receipts/'+r.data.receipt+'/replay');assert.equal(x.data.before,x.data.after);assert.equal(x.data.receipt,r.data.receipt)
})
test('DP-096 DP-097 A19.4 A20.4 · expired and revoked links stay closed',async()=>{
 const c=await staffed(),{b,item}=await buyerSession(c);await c.post('invoices/DP-1042/revoke-links');assert.equal((await b.get('buyer/invoice')).status,410);assert.equal((await b.post('buyer/intents',{method:'UPI'})).status,410);assert.equal((await c.post('inbox/'+item.id+'/open')).status,410);assert.equal((await c.get('inbox')).data.items[0].link,'closed')
 const d=await staffed(),s=await buyerSession(d);await d.post('demo/advance',{minutes:8*1440});const r=await s.b.get('buyer/invoice');assert.equal(r.status,410);assert.doesNotMatch(r.text,/Ashwood|42,?800/)
})
test('DP-097 · a receipt stays readable after its link closes',async()=>{const c=await staffed(),{b}=await buyerSession(c),i=await b.post('buyer/intents',{method:'UPI',amount:'18000'});await b.post('simulator/intents/'+i.data.id+'/outcomes',{outcome:'confirmed'});await c.post('demo/advance',{minutes:9*1440});const r=await b.get('buyer/invoice');assert.equal(r.data.receipt.amount,1800000);assert.equal(r.data.remaining,2480000)})
test('A21 A26 · buyer reports and opt-outs stop contact and keep the balance',async()=>{const c=await staffed(),{b}=await buyerSession(c);assert.equal((await b.post('buyer/concerns',{kind:'paid'})).data.kind,'Payment reported');const v=await b.get('buyer/invoice');assert.ok(v.data.blocked);assert.equal((await b.post('buyer/intents',{method:'UPI'})).status,409);assert.equal((await b.post('buyer/concerns',{kind:'stop'})).data.kind,'Reminders stopped');assert.equal(open(c.t),14200000);assert.ok(!one("SELECT 1 FROM job WHERE t=? AND state='planned'",c.t))})
test('A26.4 · permission changes from a stale tab are refused',async()=>{const c=await staffed();await c.post('customers/ashwood/contact',{consent:false,rev:1});const r=await c.post('customers/ashwood/contact',{consent:true,rev:1});assert.equal(r.status,409);assert.match(r.error.message,/Reload permissions/)})
test('A28 DP-002 · reset opens a fresh copy, closes old links and leaves neighbours alone',async()=>{
 const n=await staffed(),c=await staffed(),{b}=await buyerSession(c),i=await b.post('buyer/intents',{method:'UPI'});await b.post('simulator/intents/'+i.data.id+'/outcomes',{outcome:'confirmed'});await n.post('invoices/DP-1042/holds',{kind:'paused'})
 assert.equal((await c.post('demo/reset',{})).status,422);assert.equal((await c.post('demo/reset',{confirm:true})).status,200);const d=(await c.get('collections')).data;assert.equal(d.total,14200000);assert.equal(d.nowText,'Mon 14 Dec · 10:00 IST')
 assert.equal((await b.get('buyer/invoice')).status,410);assert.equal((await n.get('collections')).data.heldCount,5)
})
test('DP-060 DP-062 · search, filters and pages stay in scope',async()=>{const c=await staffed(),a=(await c.get('invoices?limit=10')).data,b=(await c.get('invoices?limit=10&cursor='+encodeURIComponent(a.next))).data;assert.equal(new Set([...a.rows,...b.rows].map((r:any)=>r.ref)).size,20);assert.equal((await c.get('invoices?q=ashwood&status=open')).data.count,1);assert.equal((await c.get('invoices?q=x&cursor='+encodeURIComponent(a.next))).status,422);assert.equal((await c.get('invoices?q=%25')).data.count,0);const p=(await c.get('activity?limit=5')).data;assert.ok(p.next);assert.equal((await c.get('activity?kind=payments&cursor='+p.next)).status,422)})
test('DP-073 · errors carry a code, a reference and no internals',async()=>{const c=await staffed(),r=await c.post('invoices/DP-1042/reminder-preview',{slotKeys:[]});assert.equal(r.error.code,'invalid');assert.match(r.error.reference,/^[a-f0-9]{10}$/);assert.equal((await c.get('nowhere')).status,404);assert.equal((await c.get('demo/advance')).status,405);const x=await handle(new Request('http://localhost/api/v1/demo/sessions',{method:'POST',headers:{origin:'https://elsewhere.example',host:'localhost'}}));assert.equal(x.status,403)})
test('DP-033 · session creation is rate limited within each minute',async t=>{
 // Keep the 60 requests in one clock bucket regardless of wall time or machine speed.
 let now=Date.UTC(2026,11,14,4,30)
 t.mock.method(Date,'now',()=>now)
 const open=()=>client().post('demo/sessions',{mode:'empty'})
 for(let i=0;i<60;i++)assert.equal((await open()).status,200)
 assert.equal((await open()).status,429)
 now+=60000
 assert.equal((await open()).status,200)
})
test('Every documented route exists once and no read route changes state',()=>{const ids=routes.map(r=>r.method+' '+r.path);assert.equal(new Set(ids).size,ids.length);assert.ok(routes.filter(r=>r.method==='GET').every(r=>!/advance|reset|commit|resolve|open|replay/.test(r.path)));assert.ok(db.file())})
test('DP-105 · an operator records a dispute, the owner resolves it, and both stay in the history',async()=>{
 const c=await staffed();await c.post('invoices/DP-1042/schedules',{previewId:(await c.post('invoices/DP-1042/reminder-preview',{slotKeys:['early4','first']})).data.previewId,requestKey:keyed('dispute')})
 await c.post('demo/role',{role:'operator'});assert.equal((await c.post('invoices/DP-1042/holds',{kind:'quantity'})).status,200)
 const hold=(await c.get('invoices/DP-1042')).data.holds[0].id;assert.equal((await c.post('holds/'+hold+'/resolve',{disposition:'Amount confirmed'})).status,403)
 await c.post('demo/role',{role:'owner'});assert.equal((await c.post('holds/'+hold+'/resolve',{disposition:'Amount confirmed'})).status,200)
 const events=(await c.get('activity?ref=DP-1042')).data.events.map((e:any)=>e.kind);assert.ok(events.includes('Quantity dispute resolved'));assert.ok(events.some((k:string)=>/^Quantity dispute/.test(k)&&!/resolved/.test(k)))
 await c.post('demo/advance',{minutes:30});await c.post('demo/process');assert.equal((await c.get('inbox')).data.items.length,0)
})
async function load(c:C,rows:string[],extra:Record<string,string>={},header=head){
 const p=await c.upload([header,...rows].join('\n'),extra),r=await c.post('imports/'+p.data.previewId+'/commit',{requestKey:crypto.randomUUID()})
 assert.equal(r.status,200);return r.data
}
const plan=async(c:C,ref:string,slotKeys:string[],time?:string)=>{const p=await c.post('invoices/'+ref+'/reminder-preview',{slotKeys,...(time?{time}:{})});return p.status===200?c.post('invoices/'+ref+'/schedules',{previewId:p.data.previewId,requestKey:crypto.randomUUID()}):p}
test('Malformed requests are refused clearly and never as a server fault',async()=>{
 const c=await staffed(),one=head+'\n'+row('A1')
 assert.equal((await c.upload(one,{mapping:'{broken'})).status,422);assert.equal((await c.post('imports/preview',{not:'a form'})).status,400)
 for(const p of ['invoices/%','invoices/%E0%A4%A','customers/%'])assert.equal((await c.get(p)).status,404)
 for(const p of ['invoices?status=constructor','activity?kind=constructor','invoices?status=toString'])assert.equal((await c.get(p)).status,200)
})
test('A fourth reminder or one within 48 hours of a scheduled one is refused before approval',async()=>{
 const c=await staffed();assert.equal((await plan(c,'DP-1042',['early4','first'])).status,200);assert.equal((await plan(c,'DP-1042',['last'])).status,200)
 const r=await plan(c,'DP-1042',['early2']);assert.equal(r.status,409);assert.match(r.error.message,/limit/)
 assert.ok((await c.get('invoices/DP-1042')).data.slots.every((s:{problem:string|null})=>s.problem))
 await c.post('invoices/DP-1042/cancel');assert.equal((await plan(c,'DP-1042',['first'],'17:00')).status,200)
 const close=await plan(c,'DP-1042',['last'],'09:00');assert.equal(close.status,409);assert.match(close.error.message,/48 hours/)
})
test('The inbox drops a stopped reminder once it is approved again or the invoice is paid',async()=>{
 const c=await staffed();await plan(c,'DP-1042',['early4','first']);await c.post('invoices/DP-1042/holds',{kind:'paused'})
 const states=async()=>(await c.get('inbox')).data.waiting.map((w:{state:string})=>w.state)
 assert.deepEqual(await states(),['review','review']);const h=(await c.get('invoices/DP-1042')).data.holds[0].id
 await c.post('holds/'+h+'/resolve',{disposition:'Buyer contacted'});await plan(c,'DP-1042',['early4','first']);assert.deepEqual(await states(),['planned','planned'])
})
test('A receipt counts only the reminders that the payment cancelled',async()=>{
 const c=await staffed();await plan(c,'DP-1042',['early2','first']);await c.post('invoices/DP-1042/cancel')
 const {b}=await buyerSession(c),i=await b.post('buyer/intents',{method:'UPI'});await b.post('simulator/intents/'+i.data.id+'/outcomes',{outcome:'confirmed'})
 assert.equal((await c.get('invoices/DP-1042')).data.cancelled,1);const v=(await c.get('collections')).data;assert.equal(v.settled[0].cancelled,1);assert.equal(v.settled[0].importedAfter,false)
 await load(c,[row('NEW-1')]);assert.equal((await c.get('collections')).data.settled[0].importedAfter,true)
})
test('A buyer with more invoices than one page still shows the full balance and history',async()=>{
 const c=await staffed('empty'),h=head+',paid_amount,paid_date'
 await load(c,[...Array.from({length:300},(_,k)=>row('N'+k,'100.00',{buyer:'B 1',name:'Pine'})+',,'),...Array.from({length:210},(_,k)=>row('P'+k,'10.00',{buyer:'B 1',name:'Pine',issue:'2026-10-01',due:'2026-10-20'})+',10.00,'+(k<7?'2026-10-25':'2026-10-19'))],{history:'true'},h)
 const d=(await c.get('customers/'+encodeURIComponent('B 1'))).data
 assert.equal(d.total,3000000);assert.equal(d.openCount,300);assert.equal(d.open.length,200);assert.equal(d.pastCount,210);assert.equal(d.pastLate,7)
 assert.equal((await c.get('customers')).data[0].total,3000000)
})
test('An imported overdue invoice never claims that the buyer has no earlier invoices',async()=>{
 const c=await staffed('empty'),h=head+',paid_amount,paid_date'
 await load(c,[row('OLD','10.00',{buyer:'B1',name:'Pine',issue:'2026-10-01',due:'2026-10-20'})+',10.00,2026-10-25',row('LATE','10.00',{buyer:'B1',name:'Pine',issue:'2026-11-01',due:'2026-12-01'})+',,'],{history:'true'},h)
 const r=(await c.get('collections')).data.onHold[0];assert.equal(r.ref,'LATE');assert.match(r.history.text,/^Imported after issue/)
})
test('Spreadsheet habits: blank trailing rows are skipped, Tamil references load and semicolons are named',async()=>{
 const c=await staffed('empty'),p=await c.upload(file(row('சீ-1'),',,,,,,,',' , ,,,,,,'))
 assert.deepEqual(status(p.data),['insertable']);const s=await c.upload(file(row('A1')).replaceAll(',',';'));assert.equal(s.status,422);assert.match(s.error.message,/semicolons/)
})

test('a body over the limit is refused even when no length is declared',async()=>{
 const stream=new ReadableStream({start(q){q.enqueue(new TextEncoder().encode('{"mode":"sample","pad":"'+'x'.repeat(30000)+'"}'));q.close()}})
 const res=await handle(new Request('http://localhost/api/v1/demo/sessions',{method:'POST',body:stream,duplex:'half'} as RequestInit))
 assert.equal(res.status,413)
 assert.equal(res.headers.get('connection'),'close','the unread body must not stay on a reused connection')
})
test('session cookies are marked Secure behind https and not on local http',async()=>{
 const open=async(headers:Record<string,string>)=>(await handle(new Request('http://localhost/api/v1/demo/sessions',{method:'POST',body:'{}',headers}))).headers.getSetCookie()[0]
 assert.match(await open({'x-forwarded-proto':'https','x-forwarded-for':'secure-case'}),/; Secure$/)
 assert.doesNotMatch(await open({'x-forwarded-for':'plain-case'}),/Secure/)
})
test('the session limit cannot be dodged by inventing addresses',async()=>{
 // The limit counts per clock minute. 125 tries put more than 60 in one of them, even if the minute turns over midway.
 const visit=(xff:string)=>handle(new Request('http://localhost/api/v1/demo/sessions',{method:'POST',body:'{}',headers:{'x-forwarded-for':xff}})).then(r=>r.status)
 const hops=process.env.DUEPILOT_PROXY_HOPS
 try{
  delete process.env.DUEPILOT_PROXY_HOPS
  const open:number[]=[];for(let n=0;n<125;n++)open.push(await visit('invented-'+n))
  assert.ok(open.includes(429),'with no trusted proxy a new address must not give a new allowance')
  process.env.DUEPILOT_PROXY_HOPS='1'
  const behind:number[]=[];for(let n=0;n<125;n++)behind.push(await visit('invented-'+n+', real-proxy-seen'))
  assert.ok(behind.includes(429),'only the address the proxy added may count')
  assert.equal(await visit('someone-else'),200)
 }finally{process.env.DUEPILOT_PROXY_HOPS=hops}
})
test('Hosting · ready answers 503 until the worker reports, then 200',async()=>{
 const c=client(),saved=one('SELECT * FROM pulse WHERE id=1')
 run('DELETE FROM pulse')
 const cold=await c.get('ready');assert.equal(cold.status,503);assert.equal(cold.error.code,'starting')
 assert.equal((await c.get('health')).status,200)
 run('INSERT INTO pulse VALUES(1,?,?,?)',Date.now()-7000,0,0)
 assert.equal((await c.get('ready')).status,503)
 run('INSERT OR REPLACE INTO pulse VALUES(1,?,?,?)',Date.now(),0,0)
 const warm=await c.get('ready');assert.equal(warm.status,200);assert.equal(warm.data.ready,true);assert.equal(warm.data.worker,'running')
 run('DELETE FROM pulse');if(saved)run('INSERT INTO pulse VALUES(1,?,?,?)',saved.at,saved.handled,saved.errors)
})
