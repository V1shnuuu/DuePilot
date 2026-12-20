import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {bill,blank,book,db,dir,ist,jobs,many,one,run,staffed,tx} from './helpers'
import * as sequence from '../server/sequence'
import * as command from '../server/commands'
import type {Slot} from '../domain/policy'

const steps:Slot[]=['early2','first','last']
const monday=()=>blank(ist('2026-12-14 10:00'))
const turnOn=(t:string,o:{steps?:Slot[],ceiling?:string,enabled?:boolean}={})=>tx(()=>sequence.save(t,'owner',{enabled:o.enabled??true,steps:o.steps??steps,ceiling:o.ceiling??'50000',rev:sequence.config(t).rev}))
const byPerson=(t:string,ref:string,slot:Slot='first')=>tx(()=>jobs.approve(t,'owner',ref,jobs.preview(t,'owner',ref,[slot]).previewId))
const queued=(t:string)=>many("SELECT ref,slot,auto,state FROM job WHERE t=? AND state IN ('planned','deferred') ORDER BY ref,slot",t).map(j=>j.ref+' '+j.slot+(j.auto?' auto':''))
const to=(t:string,at:string)=>tx(()=>command.advance(t,ist(at),'owner'))
const reasons=(list:{ref:string,reason:string}[])=>Object.fromEntries(list.map(l=>[l.ref,l.reason]))

test('Follow-up · the latest step that has arrived is chosen once, and an early one only before the due date',()=>{
 const pick=(due:string,used:string[]=[])=>sequence.dueStep(due,'2026-12-14',steps,new Set(used))
 assert.equal(pick('2026-12-20'),null,'not yet due for any step')
 assert.equal(pick('2026-12-16'),'early2')
 assert.equal(pick('2026-12-14'),null,'the early step is over on the due date and the later one has not arrived')
 assert.equal(pick('2026-12-13'),'first')
 assert.equal(pick('2026-12-01'),'last')
 assert.equal(pick('2026-12-01',['last']),null,'never falls back to an earlier step')
})
test('Follow-up · off by default, so moving the clock schedules nothing',()=>{
 const t=monday();bill(t,'A',10000,{due:'2026-12-16'});to(t,'2026-12-15 10:00')
 assert.deepEqual(queued(t),[]);assert.equal(sequence.view(t).enabled,false)
})
test('Follow-up · a buyer you never approved waits, and one you did is scheduled for their next invoice',()=>{
 const t=monday();bill(t,'A',10000,{due:'2026-12-11'});bill(t,'B',20000,{due:'2026-12-11'})
 const first=turnOn(t).plan!
 assert.deepEqual(queued(t),[])
 assert.match(reasons(first.waiting).A,/not approved a reminder for this buyer/)
 byPerson(t,'A');to(t,'2026-12-15 10:00')
 assert.deepEqual(queued(t),['A first','B first auto'])
})
test('Follow-up · amounts above the limit, holds, opt-out and pause are never scheduled',()=>{
 const t=monday();bill(t,'OK',10000,{due:'2026-12-11'});bill(t,'BIG',9000000,{due:'2026-12-11'});bill(t,'DISPUTE',10000,{due:'2026-12-11'});bill(t,'OUT',10000,{due:'2026-12-11',buyer:'gone'});bill(t,'SEED',10000,{due:'2026-12-30'})
 byPerson(t,'SEED','early4');run("UPDATE customer SET consent=0 WHERE t=? AND buyer='gone'",t)
 tx(()=>jobs.addHold(t,'DISPUTE','owner','Quantity dispute'))
 const out=turnOn(t).plan!
 assert.deepEqual(out.scheduled.map(l=>l.ref),['OK'])
 assert.match(reasons(out.waiting).BIG,/Above your limit of ₹50,000/)
 assert.match(reasons(out.held).DISPUTE,/Quantity dispute/);assert.match(reasons(out.held).OUT,/permission withdrawn/)
 const p=jobs.policy(t);tx(()=>command.savePolicy(t,'owner',{opens:p.opens,closes:p.closes,slot:p.slot,paused:true,rev:p.rev}))
 assert.match(reasons(turnOn(t,{ceiling:'60000'}).plan!.held).OK,/paused/);assert.ok(!queued(t).some(q=>q.includes('auto')))
})
test('Follow-up · runs once a working day, and not at weekends',()=>{
 const t=monday();bill(t,'SEED',10000,{due:'2026-12-30'});bill(t,'A',10000,{due:'2026-12-11'});byPerson(t,'SEED','early4')
 turnOn(t);const after=queued(t)
 to(t,'2026-12-14 12:00');assert.deepEqual(queued(t),after);assert.equal(many("SELECT 1 FROM audit WHERE t=? AND kind='Automatic follow-up ran'",t).length,1)
 bill(t,'LATE',10000,{due:'2026-12-18'});to(t,'2026-12-19 10:00');assert.ok(!queued(t).some(q=>q.startsWith('LATE')),'Saturday')
 to(t,'2026-12-21 10:00');assert.ok(queued(t).includes('LATE first auto'))
})
test('Follow-up · delivery uses the same checks, and the message is the approved template',()=>{
 const t=monday();bill(t,'SEED',10000,{due:'2026-12-30'});bill(t,'A',10000,{due:'2026-12-11'});byPerson(t,'SEED','early4');turnOn(t)
 const body=one("SELECT body FROM job WHERE t=? AND ref='A'",t)!.body
 to(t,'2026-12-14 10:30');jobs.tick(t)
 assert.equal(one("SELECT body FROM delivery WHERE t=? AND ref='A'",t)!.body,body);assert.match(body,/balance of ₹100 for invoice A/)
})
test('Follow-up · after a change it asks again instead of re-sending by itself',()=>{
 const t=monday();bill(t,'SEED',10000,{due:'2026-12-30'});bill(t,'A',10000,{due:'2026-12-11'});byPerson(t,'SEED','early4');turnOn(t)
 tx(()=>jobs.stop(t,'A','simulator','The balance changed since approval'))
 to(t,'2026-12-16 10:00')
 assert.ok(!queued(t).some(q=>q.startsWith('A ')))
 assert.match(reasons(sequence.view(t).today!.waiting).A,/changed since it was approved/)
 to(t,'2026-12-17 10:00');assert.ok(!queued(t).some(q=>q.startsWith('A ')),'still waiting the next day')
 byPerson(t,'A');assert.ok(!sequence.view(t).today!.waiting.some(l=>l.ref==='A'),'leaves the list once a person deals with it')
})
test('Follow-up · a reminder cancelled by a person is not added back',()=>{
 const t=monday();bill(t,'SEED',10000,{due:'2026-12-30'});bill(t,'A',10000,{due:'2026-12-11'});byPerson(t,'SEED','early4');turnOn(t)
 tx(()=>jobs.stop(t,'A','owner','Cancelled by staff',true));to(t,'2026-12-15 10:00')
 assert.ok(!queued(t).some(q=>q.startsWith('A ')))
})
test('Follow-up · changing it re-plans its own reminders, and turning it off cancels only those',()=>{
 const t=monday();bill(t,'SEED',10000,{due:'2026-12-30'});bill(t,'A',10000,{due:'2026-12-11'});byPerson(t,'SEED','early4');turnOn(t)
 assert.equal(turnOn(t,{ceiling:'40000'}).cancelled,1);assert.deepEqual(queued(t),['A first auto','SEED early4'])
 assert.equal(turnOn(t,{enabled:false}).cancelled,1);assert.deepEqual(queued(t),['SEED early4']);assert.equal(sequence.view(t).today,null)
})
test('Follow-up · the preview keeps nothing, only the owner can change it, and a stale tab is refused',async()=>{
 const c=await staffed(),body={enabled:true,steps,ceiling:'50000',rev:0}
 const snapshot=()=>JSON.stringify([many('SELECT * FROM job WHERE t=?',c.t),many('SELECT * FROM sequence WHERE t=?',c.t),one('SELECT count(*) n FROM audit WHERE t=?',c.t),one('SELECT count(*) n FROM draft WHERE t=?',c.t)])
 const before=snapshot(),trial=await c.post('sequence/preview',{steps,ceiling:'50000'})
 assert.equal(trial.status,200);assert.ok(trial.data.waiting.length>0);assert.equal(snapshot(),before)
 for(const bad of [{steps:[],ceiling:'50000'},{steps:['early4','early2'],ceiling:'50000'},{steps,ceiling:'0'},{steps,ceiling:'-5'}])assert.equal((await c.post('sequence/preview',bad)).status,422)
 assert.equal((await c.post('sequence',body)).status,200)
 assert.equal((await c.post('sequence',body)).status,409)
 await c.post('demo/role',{role:'operator'})
 assert.equal((await c.post('sequence',{...body,rev:1,enabled:false})).status,403);assert.equal((await c.get('sequence')).data.enabled,true)
})
test('Upgrade · a database from the previous version keeps its records and gains the new column',()=>{
 const path=join(dir,'previous.sqlite'),old=new DatabaseSync(path)
 old.exec(readFileSync('database/001.sql','utf8'))
 old.exec("INSERT INTO tenant(t,clock,created,mode) VALUES('kept',1,1,'sample');INSERT INTO customer(t,buyer,name) VALUES('kept','b','B');INSERT INTO invoice(t,ref,buyer,issue,due,face) VALUES('kept','R','b','2026-12-01','2026-12-02',100);INSERT INTO job(t,id,ref,slot,at,state) VALUES('kept','j1','R','first',1,'delivered')")
 old.close()
 const next=db.open(path)
 assert.equal(next.prepare('PRAGMA user_version').get()!.user_version,2)
 assert.equal(next.prepare("SELECT auto FROM job WHERE id='j1'").get()!.auto,0)
 next.close()
})
test('Follow-up · one day schedules at most the limit, and the rest go the next working day',()=>{
 const t=monday()
 tx(()=>{bill(t,'SEED',1000,{due:'2026-12-30'});for(let n=0;n<sequence.dailyLimit+5;n++)bill(t,'I'+String(n).padStart(3,'0'),1000,{due:'2026-12-11'})})
 byPerson(t,'SEED','early4')
 const first=turnOn(t).plan!
 assert.equal(first.scheduled.length,sequence.dailyLimit);assert.equal(first.held.length,5);assert.match(first.held[0].reason,/next working day/)
 to(t,'2026-12-15 10:00');assert.equal(sequence.view(t).today!.scheduled.length,5)
})
test('Follow-up · today’s list drops a scheduled line once it is paid or cancelled',()=>{
 const t=monday();bill(t,'SEED',10000,{due:'2026-12-30'});bill(t,'A',10000,{due:'2026-12-11'});bill(t,'B',10000,{due:'2026-12-11'});byPerson(t,'SEED','early4');turnOn(t)
 const listed=()=>sequence.view(t).today!.scheduled.map(l=>l.ref)
 assert.deepEqual(listed(),['A','B'])
 tx(()=>book.allocate(t,'A','paid-in-full',10000,ist('2026-12-14 10:05'),ist('2026-12-14 10:05'),'simulator'))
 assert.deepEqual(listed(),['B'],'paid')
 tx(()=>jobs.stop(t,'B','owner','Cancelled by staff',true))
 assert.deepEqual(listed(),[],'cancelled by a person')
})
