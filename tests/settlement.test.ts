import test from 'node:test'
import assert from 'node:assert/strict'
import {attempt,approved,bill,blank,db,deliver,job,jobs,left,many,one,open,paise,pay,run,suite,tx,inbox} from './helpers'
import {money} from '../domain/core'
import {collections} from '../server/view'

const cases=suite('B')
test('Conflicting notification retries do not duplicate or reopen an exception',()=>{
 const t=blank()
 bill(t,'MAIN',10000)
 const a=attempt(t,'MAIN',5000),event=pay.simulate(t,a.id,'confirmed')
 deliver(event)
 const changed={...event,amount:5001}
 assert.equal(deliver(changed).status,'review')
 assert.equal(deliver(changed).repeated,true)
 const rows=many('SELECT id FROM exception WHERE t=?',t)
 assert.equal(rows.length,1)
 tx(()=>pay.resolveException(t,rows[0].id,false,'owner'))
 assert.equal(deliver(changed).repeated,true)
 assert.equal(pay.questions(t,'MAIN').length,0)
 assert.equal(left(t,'MAIN'),5000)
})
test('B · every settlement case was found in the reference file',()=>assert.equal(cases.flatMap(c=>c.rows).length,64))
for(const c of cases){
 const m=/Issue (₹[\d,.]+\d) and leave (₹[\d,.]*\d) open elsewhere\. The initial book must show (₹[\d,.]*\d)\. The split-payment path uses (₹[\d,.]*\d) followed by (₹[\d,.]*\d)/.exec(c.text)!
 const [face,other,start,first,second]=m.slice(1).map(paise)
 for(const [head] of c.rows){
  const id=head.split(' ')[0],kind=Number(id.split('.')[1])
  test(id+' · '+head.slice(id.length+1),()=>{
   const t=blank()
   bill(t,'MAIN',face)
   if(other)bill(t,'OTHER',other)
   assert.equal(open(t),start);assert.equal(face,first+second)
   assert.equal(paise(money(face)),face)
   const later=approved(t,'MAIN','first',db.workspace(t).clock+7*86400000)
   const refs=()=>many('SELECT receipt FROM allocation WHERE t=?',t)
   const settled=(remaining:number,entries:number)=>{
    assert.equal(left(t,'MAIN'),remaining);assert.equal(open(t),remaining+other);assert.equal(refs().length,entries)
    if(other)assert.equal(left(t,'OTHER'),other)
   }
   const held=(reason:string)=>{
    assert.equal(one('SELECT reason FROM exception WHERE t=? ORDER BY rowid DESC LIMIT 1',t)!.reason,reason)
    assert.ok(one("SELECT 1 FROM hold WHERE t=? AND ref='MAIN' AND kind='Payment exception' AND resolved IS NULL",t))
   }
   if(kind===1){
    const a=attempt(t,'MAIN'),v=tx(()=>pay.buyerView(pay.payer(a.secret)))
    assert.ok('attempt' in v&&v.attempt?.state==='pending'&&v.attempt.id===a.id);settled(face,0)
   }else if(kind===2||kind===3||kind===4){
    const a=attempt(t,'MAIN',first),e=pay.simulate(t,a.id,'confirmed'),r=deliver(e)
    assert.equal(r.status,'applied')
    if(kind===3){const again=deliver(e);assert.equal(again.receipt,r.receipt)}
    if(kind===4){const again=deliver({...pay.simulate(t,a.id,'confirmed')});assert.equal(again.status,'duplicate');assert.equal(again.receipt,r.receipt);assert.equal(one('SELECT count(*) n FROM notification WHERE t=?',t)!.n,2)}
    settled(second,1);assert.equal(job(t,later).state,'review')
    assert.ok(one("SELECT 1 FROM audit WHERE t=? AND kind='Test receipt'",t))
   }else if(kind===5){
    const a=attempt(t,'MAIN',first);deliver(pay.simulate(t,a.id,'confirmed'))
    const b=attempt(t,'MAIN');deliver(pay.simulate(t,b.id,'confirmed'))
    assert.deepEqual(collections(t).settled.map(r=>r.afterReceipt),[0,second])
    settled(0,2);assert.equal(new Set(refs().map(r=>r.receipt)).size,2)
    assert.equal(one('SELECT count(*) n FROM access WHERE t=? AND revoked IS NULL',t)!.n,0)
   }else if(kind===6){
    const a=attempt(t,'MAIN');deliver(pay.simulate(t,a.id,'confirmed'))
    assert.equal(deliver(pay.simulate(t,a.id,'declined')).status,'stale');settled(0,1)
    assert.equal(one('SELECT state FROM intent WHERE t=? AND id=?',t,a.id)!.state,'confirmed');assert.equal(job(t,later).state,'cancelled')
   }else if(kind===7||kind===8){
    const a=attempt(t,'MAIN'),e=pay.simulate(t,a.id,'confirmed')
    assert.equal(deliver(kind===7?{...e,amount:face+1}:{...e,currency:'USD'}).status,'review')
    settled(face,0);held(kind===7?'Amount mismatch':'Currency mismatch')
   }else if(kind===9){
    const a=attempt(t,'MAIN');run("UPDATE intent SET state='superseded' WHERE t=? AND id=?",t,a.id)
    const b=attempt(t,'MAIN')
    assert.equal(deliver(pay.simulate(t,b.id,'confirmed')).status,'applied')
    assert.equal(deliver(pay.simulate(t,a.id,'confirmed')).status,'review');settled(0,1);held('Excess capture')
   }else if(kind===10){
    const old=tx(()=>jobs.link(t,'MAIN',db.workspace(t).clock,face)),a=attempt(t,'MAIN',first)
    deliver(pay.simulate(t,a.id,'confirmed'))
    assert.throws(()=>tx(()=>pay.exchange(t,old,db.uid())),/no longer active/);settled(second,1)
    assert.equal(one('SELECT count(*) n FROM intent WHERE t=?',t)!.n,1)
   }else if(kind===11){
    const a=attempt(t,'MAIN'),e=pay.simulate(t,a.id,'confirmed'),r=deliver(e)
    db.disconnect()
    assert.equal(deliver(e).receipt,r.receipt);settled(0,1)
    run('UPDATE tenant SET clock=? WHERE t=?',db.workspace(t).clock+8*86400000,t);jobs.tick(t);assert.equal(inbox(t),0)
   }else if(kind===12){
    const a=attempt(t,'MAIN',first),e=pay.simulate(t,a.id,'confirmed'),raw=Buffer.from(JSON.stringify(e))
    assert.throws(()=>tx(()=>{pay.reconcile(raw,pay.sign(raw));throw new Error('power cut')}),/power cut/)
    settled(face,0);assert.equal(job(t,later).state,'planned');assert.ok(!one("SELECT 1 FROM audit WHERE t=? AND kind='Test receipt'",t))
    assert.equal(deliver(e).status,'applied');settled(second,1)
   }else assert.fail('Unhandled variation '+id)
  })
 }
}
