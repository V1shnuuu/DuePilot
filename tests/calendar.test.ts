import test from 'node:test'
import assert from 'node:assert/strict'
import {approved,attempt,bill,blank,db,deliver,inbox,ist,job,jobs,one,pay,run,suite,tx} from './helpers'
import {civil,distance} from '../domain/core'
import * as command from '../server/commands'

const cases=suite('C')
test('C · every calendar case was found in the reference file',()=>assert.equal(cases.flatMap(c=>c.rows).length,60))
for(const c of cases){
 const now=ist(/Run at (\d{4}-\d\d-\d\d \d\d:\d\d) IST/.exec(c.text)![1]),utc=/equivalent to (\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC/.exec(c.text)!
 const dueDay=/Due on (\d+) December/.exec(c.text)![1],due='2026-12-'+dueDay.padStart(2,'0')
 for(const [head,decision] of c.rows){
  const id=head.split(' ')[0],kind=Number(id.split('.')[1]),when=/(\d{4}-\d\d-\d\d \d\d:\d\d) IST/.exec(head)?.[1]
  test(id+' · '+head.slice(id.length+1),()=>{
   assert.equal(new Date(now).toISOString().slice(0,16),utc[1]+'T'+utc[2])
   const before=when&&kind>=5&&kind!==9?ist(when):now-60000,t=blank(before),days=distance(due,civil(now))
   run('UPDATE policy SET slot=? WHERE t=?',new Date(now+19800000).toISOString().slice(11,16),t)
   bill(t,'MAIN',5000000,{issue:'2026-12-01',due})
   const slot=days>=0?'early2':days>=-3?'first':'last',j=approved(t,'MAIN',slot,now)
   const contacted=(ref:string,at:number)=>{
    const id=db.uid()
    run("INSERT INTO job(t,id,ref,slot,at,state,completed) VALUES(?,?,?,?,?,'delivered',?)",t,id,ref,'past'+id,at,at)
    run("INSERT INTO delivery VALUES(?,?,?,'buyer','buyer-demo','Earlier text',?,?)",t,id,ref,at,db.uid())
   }
   if(kind===2||kind===3){bill(t,'OTHER',100,{due:'2026-12-31'});contacted('OTHER',ist(when!))}
   if(kind===4)run("INSERT INTO hold(t,id,ref,kind,untilDate,created) VALUES(?,?,'MAIN','Promise',?,?)",t,db.uid(),civil(now),before)
   if(kind===5)tx(()=>jobs.contact(t,'buyer','buyer',false))
   if(kind===6||kind===8){const a=attempt(t,'MAIN',kind===8?1000:undefined);deliver(pay.simulate(t,a.id,'confirmed'))}
   if(kind===7)tx(()=>command.concern(t,'MAIN','buyer','quantity'))
   if(kind===9){const last=ist(when!);for(const n of [0,4,8])contacted('MAIN',last-n*86400000)}
   if(kind===10)run('UPDATE customer SET alias=NULL,rev=rev+1 WHERE t=?',t)
   run('UPDATE tenant SET clock=? WHERE t=?',now,t)
   const already=inbox(t)
   jobs.tick(t)
   const expected=/^Capture/.test(decision)?'delivered':/^(Defer|No delivery)/.test(decision)?'deferred':/^Expire/.test(decision)?'expired':/^Cancel/.test(decision)?'cancelled':'review'
   const r=job(t,j)
   assert.equal(r.state,expected,r.reason)
   assert.equal(inbox(t)-already,expected==='delivered'?1:0)
   if(kind===2)assert.ok(r.at>=ist(/boundary is (\S+ \S+) IST/.exec(decision)![1]))
   if(expected==='deferred')assert.equal(r.nominal,now)
   if(kind===7||kind===4||kind===10)assert.equal(one('SELECT remaining n FROM ledger WHERE t=?',t)!.n,5000000)
   jobs.tick(t);assert.equal(inbox(t)-already,expected==='delivered'?1:0)
  })
 }
}
