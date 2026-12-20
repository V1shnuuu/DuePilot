import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync,spawn} from 'node:child_process'
import {join} from 'node:path'
import {approved,attempt,bill,blank,book,buyer,db,deliver,dir,inbox,ist,job,jobs,left,many,one,open,pay,run,sample,staffed,tx} from './helpers'
import {money,paise,safeCell,validDate} from '../domain/core'
import {message} from '../domain/policy'
import {collections,customer,detail} from '../server/view'
import * as command from '../server/commands'

test('A legacy queue with both early slots can only deliver one',()=>{
 const t=blank(ist('2026-12-14 10:30'))
 bill(t,'ONE',10000)
 approved(t,'ONE','early4',ist('2026-12-14 10:30'))
 const later=approved(t,'ONE','early2',ist('2026-12-16 10:30'))
 jobs.tick(t)
 assert.equal(inbox(t),1)
 tx(()=>command.advance(t,ist('2026-12-16 10:30'),'owner'))
 jobs.tick(t)
 assert.equal(job(t,later).state,'expired')
 assert.equal(inbox(t),1)
})

const at=(t:string,s:string)=>run('UPDATE tenant SET clock=? WHERE t=?',ist(s),t)
const sheet=(t:string)=>{const c=collections(t);return [c.total,c.weekTotal,c.week[4].total,c.overdue,c.beyond,c.held,c.reviewable,c.count,c.paid]}
const schedule=(t:string,ref='DP-1042',slots:any[]=['early4','first'])=>tx(()=>jobs.approve(t,'owner',ref,jobs.preview(t,'owner',ref,slots).previewId))
const settle=(t:string,ref:string,amount?:number)=>deliver(pay.simulate(t,attempt(t,ref,amount).id,'confirmed'))

test('DP-058 DP-018 A01 · opening sheet from stored records',()=>{
 const t=sample(),c=collections(t)
 assert.deepEqual(sheet(t),[14200000,10925000,6380000,875000,2400000,5190000,9010000,8,16])
 assert.deepEqual(c.week.map(d=>d.total),[980000,1250000,1650000,0,6380000,0,665000]);assert.equal(c.weekCount,6)
 const raw=many('SELECT face-coalesce((SELECT sum(amount) FROM allocation a WHERE a.t=i.t AND a.ref=i.ref),0) n FROM invoice i WHERE t=?',t)
 assert.equal(raw.reduce((s,r)=>s+r.n,0),c.total);assert.equal(many('SELECT 1 FROM job WHERE t=?',t).length,0)
 assert.deepEqual(new Set(c.candidates.map(r=>r.ref)),new Set(['DP-1042','DP-1045','DP-1046','DP-1047']))
 assert.deepEqual(new Set(c.onHold.map(r=>r.ref)),new Set(['DP-1043','DP-1044','DP-1048','DP-1049']))
})
test('A24 DP-087 · full payment sheet, applied once',()=>{const t=sample();settle(t,'DP-1042');assert.deepEqual(sheet(t),[9920000,6645000,2100000,875000,2400000,5190000,4730000,7,17])})
test('A23 DP-098 · 18,000 partial sheet',()=>{const t=sample();settle(t,'DP-1042',1800000);assert.deepEqual(sheet(t).slice(0,3),[12400000,9125000,4580000]);assert.equal(left(t,'DP-1042'),2480000);assert.equal(detail(t,'DP-1042','owner').label,'Part paid')})
test('Canonical · one paisa moves exactly the affected totals, a rename moves none',()=>{
 const t=sample(),a=collections(t);run("UPDATE invoice SET face=face+1 WHERE t=? AND ref='DP-1042'",t);const b=collections(t)
 assert.deepEqual([b.total-a.total,b.weekTotal-a.weekTotal,b.week[4].total-a.week[4].total,b.reviewable-a.reviewable,b.held-a.held,b.overdue-a.overdue,b.beyond-a.beyond],[1,1,1,1,0,0,0])
 run("UPDATE customer SET name='Another Name' WHERE t=? AND buyer='ashwood'",t);const c=collections(t)
 assert.deepEqual([c.total,c.week.map(d=>d.total),c.candidates.map(r=>r.ref)],[b.total,b.week.map(d=>d.total),b.candidates.map(r=>r.ref)])
})
test('DP-002 · preparing twice keeps one template',()=>{book.prepare();const n=one("SELECT count(*) n FROM invoice WHERE t='fixture'")!.n;book.prepare();assert.equal(n,24);assert.equal(one("SELECT count(*) n FROM invoice WHERE t='fixture'")!.n,24)})
test('DP-003 · live configuration is refused',()=>{
 for(const env of [{PAYMENTS:'stripe'},{DELIVERY:'smtp'},{LIVE_MODE:'true'}]){
  const r=spawnSync(process.execPath,['scripts/run.mjs','demo'],{env:{...process.env,...env},encoding:'utf8'});assert.equal(r.status,1);assert.match(r.stderr,/refused to start/)
 }
})
test('DP-006 DP-007 · tenants share references but never records',()=>{
 const a=sample(),b=sample();settle(a,'DP-1042');assert.equal(left(b,'DP-1042'),4280000);assert.equal(open(b),14200000)
 buyer(a,'private-a');assert.throws(()=>run("INSERT INTO invoice(t,ref,buyer,issue,due,face) VALUES(?,'X','private-a','2026-12-01','2026-12-02',1)",b),/FOREIGN KEY/)
})
test('DP-008 DP-009 DP-010 DP-011 DP-012 DP-013 · exact amount parsing',()=>{
 assert.equal(paise('1250.35'),125035);assert.equal(paise('0.01'),1);assert.equal(paise('1000000000'),100000000000)
 for(const s of ['-700.00','9999999999999','10000000000','1e3','5.009','0','0.00','1,000','',' 5','٣'])assert.throws(()=>paise(s),Error,s)
 assert.deepEqual([1,100000,10000000,1000000000,125035].map(money),['₹0.01','₹1,000','₹1,00,000','₹1,00,00,000','₹1,250.35'])
 const t=blank();bill(t,'TINY',1);assert.equal(settle(t,'TINY').status,'applied');assert.equal(open(t),0)
})
test('DP-015 · only real calendar days',()=>{assert.ok(validDate('2028-02-29'));assert.ok(!validDate('2026-02-29'));assert.ok(!validDate('2026-11-31'))})
test('DP-016 DP-017 DP-040 · overdue begins at local midnight',()=>{
 const t=blank(ist('2026-12-20 23:59'));bill(t,'TEST-MIDNIGHT',100000,{due:'2026-12-20'})
 assert.equal(collections(t).candidates[0].dueText,'Due today');assert.equal(collections(t).overdue,0)
 at(t,'2026-12-21 00:00');assert.equal(collections(t).candidates[0].dueText,'1 day overdue');assert.equal(collections(t).overdue,100000)
 assert.equal(customer(sample(),'ashwood').past.find(p=>p.ref==='AT-03')!.outcome,'On time')
})
test('DP-032 DP-106 · exports neutralise spreadsheet formulas',()=>{for(const s of ['=1+1','+1','-1','@x',' =1','\t=1'])assert.ok(safeCell(s).startsWith('"\''),s);assert.equal(safeCell('Pine, Co'),'"Pine, Co"')})
test('DP-054 · equal records keep a stable order',()=>{
 const t=blank();for(const r of ['C','A','B'])bill(t,r,100000,{due:'2026-12-18'})
 assert.deepEqual(collections(t).candidates.map(r=>r.ref),['A','B','C']);assert.deepEqual(collections(t).candidates.map(r=>r.ref),['A','B','C'])
})
test('DP-059 · a held buyer keeps its estimate but leaves the review list',()=>{
 const t=sample(),c=collections(t);assert.ok(one("SELECT signal FROM forecast WHERE t=? AND ref='DP-1043'",t)!.signal>0)
 assert.ok(!c.candidates.some(r=>r.ref==='DP-1043'));assert.deepEqual(c.onHold.find(r=>r.ref==='DP-1043')!.why,['Promise through 17 Dec'])
})
test('DP-075 A13 · the approved pair lands on the canonical instants',()=>{
 const t=sample(),p=tx(()=>jobs.preview(t,'owner','DP-1042',['early4','first']))
 assert.deepEqual(p.proposals.map(x=>new Date(x.at).toISOString()),['2026-12-14T05:00:00.000Z','2026-12-21T05:00:00.000Z'])
 assert.match(p.proposals[0].body,/Invoice DP-1042 for ₹42,800 is due on 18 Dec 2026/);assert.doesNotMatch(p.proposals[0].body,/risk|score|late/i)
})
test('DP-076 · unknown variables are reported and create nothing',()=>{
 assert.throws(()=>command.checkWording('Pay {{secret_score}} now'),/Unknown variable: secret_score/);assert.match(command.checkWording('Hello {{customer}}, {{balance}}').preview,/Ashwood Bearings, ₹42,800/)
 assert.throws(()=>message({name:'{x}',ref:'A',remaining:1,face:1,due:'2026-12-18'},'first'),/template characters/)
})
test('A18 DP-078 DP-079 DP-080 DP-077 · the worker rechecks at delivery',()=>{
 const go=(change:(t:string)=>void)=>{const t=sample();schedule(t);change(t);at(t,'2026-12-14 10:30');jobs.tick(t);return {t,n:inbox(t),states:many('SELECT state FROM job WHERE t=? ORDER BY at',t).map(j=>j.state)}}
 const ok=go(()=>{});assert.equal(ok.n,1);assert.deepEqual(ok.states,['delivered','planned']);jobs.tick(ok.t);assert.equal(inbox(ok.t),1)
 assert.deepEqual(go(t=>tx(()=>command.concern(t,'DP-1042','buyer','quantity'))).states,['review','review'])
 assert.deepEqual(go(t=>settle(t,'DP-1042')).states,['cancelled','cancelled'])
 assert.deepEqual(go(t=>settle(t,'DP-1042',1800000)).states,['review','review'])
 const out=go(t=>tx(()=>jobs.contact(t,'ashwood','buyer',false)));assert.equal(out.n,0);assert.ok(one("SELECT 1 FROM audit WHERE t=? AND kind='Reminders stopped'",out.t))
 assert.throws(()=>schedule(out.t),/Contact permission withdrawn/)
})
test('Canonical step 7 · after 21 December there is one delivery and one cancellation',()=>{
 const t=sample();schedule(t);at(t,'2026-12-14 10:30');jobs.tick(t);settle(t,'DP-1042');at(t,'2026-12-21 10:30');jobs.tick(t)
 assert.equal(inbox(t),1);assert.deepEqual(many('SELECT state FROM job WHERE t=? ORDER BY at',t).map(j=>j.state),['delivered','cancelled'])
})
test('Worker race · payment after claim wins, and a delivered message stays a fact',()=>{
 const t=sample();schedule(t);at(t,'2026-12-14 10:30');const [claimed]=jobs.claim(Date.now(),t);settle(t,'DP-1042');assert.equal(jobs.deliver(claimed),'lost');assert.equal(inbox(t),0)
 const u=sample();schedule(u);at(u,'2026-12-14 10:30');jobs.tick(u);settle(u,'DP-1042');assert.equal(inbox(u),1)
})
test('DP-081 · a time outside office hours is refused with the reason',()=>{const t=sample();assert.throws(()=>tx(()=>jobs.preview(t,'owner','DP-1042',['early4'],'20:00')),/inside office hours/)})
test('DP-083 · a temporary fault leaves one message after retry',()=>{
 const t=sample();schedule(t);at(t,'2026-12-14 10:30');const real=Date.now(),[j]=jobs.claim(real,t)
 assert.equal(jobs.deliver(j,real,()=>{throw Error('disk')}),'deferred');assert.equal(inbox(t),0);assert.equal(jobs.claim(real+59000,t).length,0)
 const [k]=jobs.claim(real+60001,t);assert.equal(k.attempts,1);assert.equal(jobs.deliver(k,real+60001),'delivered');assert.equal(inbox(t),1)
})
test('DP-084 · a permanent fault ends in a readable failed state',()=>{
 const t=sample();schedule(t);at(t,'2026-12-14 10:30');let real=Date.now()
 for(let n=0;n<4;n++){const [j]=jobs.claim(real,t);jobs.deliver(j,real,()=>{throw Error('disk')});real+=16*60000}
 assert.equal(jobs.claim(real,t).length,0);assert.ok(one("SELECT 1 FROM job WHERE t=? AND state='failed' AND reason='Delivery unavailable'",t));assert.equal(inbox(t),0)
})
test('DP-082 DP-004 DP-085 · two worker processes and a restart deliver once',async()=>{
 const t=sample();schedule(t);db.disconnect();at(t,'2026-12-14 10:30')
 const workers=[0,1].map(()=>spawn(process.execPath,['--import','tsx','worker/main.ts'],{env:process.env,stdio:'ignore'}))
 const until=Date.now()+15000;while(Date.now()<until&&!inbox(t))await new Promise(r=>setTimeout(r,100))
 await new Promise(r=>setTimeout(r,1800));workers.forEach(w=>w.kill())
 assert.equal(inbox(t),1);assert.equal(one("SELECT count(*) n FROM audit WHERE t=? AND kind='Delivered to sandbox inbox'",t)!.n,1)
})
test('DP-086 · a link is created at delivery, so it cannot expire before the reminder',()=>{
 const t=sample();schedule(t);assert.equal(one("SELECT count(*) n FROM access a WHERE t=? AND ref='DP-1042'",t)!.n,0);at(t,'2026-12-21 10:30');jobs.tick(t)
 assert.equal(one("SELECT expires-? n FROM access WHERE t=? AND ref='DP-1042'",ist('2026-12-21 10:30'),t)!.n,7*86400000)
})
test('Buyer cooldown · two invoices for one buyer never produce two messages',()=>{
 const t=blank(ist('2026-12-14 10:00'));bill(t,'A',100,{due:'2026-12-13'});bill(t,'B',200,{due:'2026-12-13'});const b=approved(t,'B','first',ist('2026-12-14 10:00')),a=approved(t,'A','first',ist('2026-12-14 10:00'))
 jobs.tick(t);assert.equal(inbox(t),1);assert.equal(job(t,b).state,'delivered');assert.equal(job(t,a).state,'deferred')
})
test('Pending payment · a reminder waits while a payment is being confirmed',()=>{
 const t=sample();schedule(t);const a=attempt(t,'DP-1042');at(t,'2026-12-14 10:30');jobs.tick(t);assert.equal(inbox(t),0);assert.match(one("SELECT reason FROM job WHERE t=? AND slot='early4'",t)!.reason,/Payment pending/)
 deliver(pay.simulate(t,a.id,'declined'));run('UPDATE job SET retry=0 WHERE t=?',t);jobs.tick(t);assert.equal(inbox(t),1)
})
test('DP-089 DP-090 · pending and declined events move no money',()=>{
 const t=sample(),a=attempt(t,'DP-1042');assert.equal(deliver(pay.simulate(t,a.id,'pending')).status,'pending');assert.equal(open(t),14200000)
 deliver(pay.simulate(t,a.id,'declined'));assert.equal(open(t),14200000);const b=attempt(t,'DP-1042');assert.notEqual(a.id,b.id);deliver(pay.simulate(t,b.id,'confirmed'));assert.equal(open(t),9920000)
})
test('DP-091 DP-092 A25 · replay keeps the receipt and the total',()=>{const t=sample(),r=settle(t,'DP-1042');const again=tx(()=>pay.replay(t,r.receipt!));assert.equal(again.receipt,r.receipt);assert.equal(open(t),9920000);assert.ok(one("SELECT 1 FROM audit WHERE t=? AND kind='Repeat event ignored'",t))})
test('DP-093 DP-094 DP-095 DP-099 · unmatched events go to review without allocation',()=>{
 for(const [change,reason] of [[{provider:'elsewhere'},'Unknown reference'],[{amount:4280001},'Amount mismatch'],[{currency:'USD'},'Currency mismatch'],[{merchant:'other'},'Unknown merchant or environment'],[{env:'live'},'Unknown merchant or environment']] as const){
  const t=sample(),a=attempt(t,'DP-1042');assert.equal(deliver({...pay.simulate(t,a.id,'confirmed'),...change}).status,'review');assert.equal(open(t),14200000);assert.equal(one('SELECT reason FROM exception WHERE t=?',t)!.reason,reason)
 }
})
test('DP-101 · an unsigned event is refused before parsing',()=>{assert.throws(()=>tx(()=>pay.reconcile(Buffer.from('{bad'),'0'.repeat(64))),/Unverified/);assert.throws(()=>tx(()=>pay.reconcile(Buffer.from('{}'),'short')),/Unverified/)})
test('DP-102 · a pending attempt reconciles after a restart',()=>{const t=sample(),a=attempt(t,'DP-1042'),raw=Buffer.from(JSON.stringify(pay.simulate(t,a.id,'confirmed'))),sig=pay.sign(raw);db.disconnect();assert.equal(tx(()=>pay.reconcile(raw,sig)).status,'applied');assert.equal(open(t),9920000)})
test('DP-100 · a capture during a dispute waits for the owner and applies once',()=>{
 const t=sample(),a=attempt(t,'DP-1042');tx(()=>command.concern(t,'DP-1042','buyer','quantity'))
 assert.throws(()=>attempt(t,'DP-1042'),/under review/);assert.equal(deliver(pay.simulate(t,a.id,'confirmed')).status,'review');assert.equal(open(t),14200000)
 const x=one('SELECT id FROM exception WHERE t=?',t)!.id;assert.throws(()=>tx(()=>pay.resolveException(t,x,true,'owner')),/Resolve any dispute/)
 tx(()=>command.resolveHold(t,one("SELECT id FROM hold WHERE t=? AND ref='DP-1042' AND kind='Quantity dispute'",t)!.id,'owner','Amount confirmed'))
 tx(()=>pay.resolveException(t,x,true,'owner'));assert.equal(open(t),9920000);assert.throws(()=>tx(()=>pay.resolveException(t,x,true,'owner')));assert.equal(open(t),9920000)
})
test('Late capture · an attempt that expired is kept for review, not dropped',()=>{const t=sample(),a=attempt(t,'DP-1042');tx(()=>command.advance(t,ist('2026-12-14 12:00'),'owner'));assert.equal(deliver(pay.simulate(t,a.id,'confirmed')).status,'review');const x=one('SELECT * FROM exception WHERE t=?',t)!;assert.equal(x.reason,'Unexpected capture');tx(()=>pay.resolveException(t,x.id,true,'owner'));assert.equal(open(t),9920000)})
test('A21 A16 · a claim or a promise never reduces the balance, and a promise still allows payment',()=>{
 const t=sample();tx(()=>command.concern(t,'DP-1042','buyer','paid'));assert.equal(open(t),14200000);assert.equal(left(t,'DP-1043'),1250000);assert.equal(settle(t,'DP-1043').status,'applied')
})
test('DP-105 A17 · resolving a dispute is accepted once and never restarts old reminders',()=>{
 const t=sample();schedule(t);tx(()=>command.concern(t,'DP-1042','operator','quantity'));const id=one("SELECT id FROM hold WHERE t=? AND ref='DP-1042'",t)!.id
 tx(()=>command.resolveHold(t,id,'owner','Amount confirmed','Count checked'));assert.throws(()=>tx(()=>command.resolveHold(t,id,'owner','Amount confirmed')),/already resolved/)
 at(t,'2026-12-21 10:30');jobs.tick(t);assert.equal(inbox(t),0);assert.ok(schedule(t,'DP-1042',['last']))
})
test('DP-103 DP-107 · the trail is ordered and cannot be edited',()=>{
 const t=sample();schedule(t);at(t,'2026-12-14 10:30');jobs.tick(t);settle(t,'DP-1042');const kinds=detail(t,'DP-1042','owner').events.map(e=>e.kind)
 assert.deepEqual(kinds.slice(0,4),['Upcoming reminder cancelled','Test receipt issued','Payment recorded ₹42,800','Payment pending']);assert.throws(()=>run('DELETE FROM audit WHERE t=?',t),/immutable/);assert.throws(()=>run('UPDATE allocation SET amount=1 WHERE t=?',t),/immutable/)
})
test('A12 · a buyer total includes held balances and leaves out settled ones',()=>{const t=sample();run("INSERT INTO invoice(t,ref,buyer,issue,due,face,seen,coverage) VALUES(?,'DP-2000','palm','2026-12-01','2026-12-30',100,0,1)",t);assert.equal(customer(t,'palm').total,1250100);assert.equal(customer(t,'palm').past.length,3)})
test('DP-035 · a saved policy is durable and invalidates older approvals',()=>{const t=sample();schedule(t);const p=jobs.policy(t);tx(()=>command.savePolicy(t,'owner',{opens:'10:00',closes:'16:00',slot:'11:00',paused:false,rev:p.rev}));db.disconnect();assert.equal(jobs.policy(t).slot,'11:00');assert.equal(many("SELECT 1 FROM job WHERE t=? AND state='review'",t).length,2);assert.throws(()=>tx(()=>command.savePolicy(t,'owner',{opens:'10:00',closes:'16:00',slot:'11:00',paused:false,rev:p.rev})),/another tab/)})
test('DP-104 · nothing sensitive reaches the logs',async()=>{
 const lines:string[]=[],keep=console.error;console.error=(...a)=>{lines.push(a.join(' '))}
 try{const c=await staffed();await c.get('invoices/UNKNOWN');await c.post('invoices/DP-1042/reminder-preview',{slotKeys:['nope']});run('DROP TABLE IF EXISTS scratch');const a=attempt(c.t,'DP-1042');assert.ok(a.secret);assert.ok(!lines.join().includes(a.secret)&&!lines.join().includes(c.jar.get('dp_staff')!))}finally{console.error=keep}
})
test('DP-033 · settings, jobs and database stay inside the private folder',()=>{assert.ok(db.file().startsWith(join(dir)));assert.throws(()=>db.open('public/x.sqlite'),/private/)})
test('DP-058 · paid, void, disputed, open and part-paid bills each count once, in the right place',()=>{
 const t=blank();for(const [ref,face] of [['PAID',1000],['VOID',2000],['DISPUTED',4000],['OPEN',8000],['PART',16000]] as const)bill(t,ref,face,{due:'2026-12-18'})
 settle(t,'PAID');settle(t,'PART',6000);run("UPDATE invoice SET void=1 WHERE t=? AND ref='VOID'",t);tx(()=>jobs.addHold(t,'DISPUTED','Quantity dispute','owner'))
 const c=collections(t);assert.equal(c.total,22000);assert.equal(c.week.find(d=>d.date==='2026-12-18')!.total,22000)
 assert.deepEqual(c.candidates.map(r=>r.ref).sort(),['OPEN','PART']);assert.deepEqual(c.onHold.map(r=>r.ref),['DISPUTED'])
})
test('DP-107 · a renamed buyer never rewrites a delivered message or a receipt',()=>{
 const t=sample();schedule(t);at(t,'2026-12-14 10:30');jobs.tick(t);settle(t,'DP-1042')
 const past=()=>[many('SELECT body FROM delivery WHERE t=?',t),many('SELECT receipt,amount,at FROM allocation WHERE t=? ORDER BY settlement',t),many('SELECT seq,kind,reason FROM audit WHERE t=? ORDER BY seq',t)],before=past()
 run("UPDATE customer SET name='Renamed Works' WHERE t=? AND buyer='ashwood'",t);assert.deepEqual(past(),before);assert.match(String((before[0][0] as {body:string}).body),/Ashwood Bearings/)
})
