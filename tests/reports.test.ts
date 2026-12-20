import test from 'node:test'
import assert from 'node:assert/strict'
import {attempt,deliver,pay,sample,blank,bill,open} from './helpers'
import {reportData,statement} from '../server/reports'
import {age,bands,calendar,clear,filterRows,groupBalances,minimum,reportCsv,scenario,total} from '../domain/reports'
import {addDays} from '../domain/core'
import {parse} from 'csv-parse/sync'

test('Aging assigns every boundary to one band in India time',()=>{
 for(const [i,values] of [[-1],[0],[1,7],[8,30],[31,60],[61,90],[91,1000]].entries()){
  for(const days of values)assert.equal(age(addDays('2026-12-14',-days),'2026-12-14'),bands[i])
 }
})
test('The three portfolio breakdowns reconcile including held balances',()=>{
 const t=sample(),d=reportData(t)
 for(const axis of ['Aging','Due calendar','Buyer share'] as const){
  const groups=groupBalances(d.rows,axis,d.today)
  assert.equal(groups.reduce((n,g)=>n+g.sum,0),open(t))
  assert.equal(groups.flatMap(g=>g.items).length,8)
 }
 assert.equal(groupBalances(d.rows,'Due calendar',d.today).find(g=>g.key==='2026-12-18')?.sum,6380000)
 assert.equal(groupBalances(d.rows,'Buyer share',d.today)[0].key,'ashwood')
 assert.equal(groupBalances(d.rows,'Promises',d.today)[0].sum,1250000)
})
test('Buyer statements and receipt history respect workspace and partial allocations',()=>{
 const t=sample(),other=sample(),a=attempt(t,'DP-1042',1)
 const event=pay.simulate(t,a.id,'confirmed')
 deliver(event);deliver(event)
 assert.equal(reportData(t).payments.length,1)
 assert.equal(reportData(other).payments.length,0)
 assert.equal(statement(t,'ashwood').rows[0].remaining,4279999)
 assert.equal(statement(other,'ashwood').rows[0].remaining,4280000)
 assert.throws(()=>statement(blank(),'ashwood'))
})
test('Filtering is inclusive, exact to a paisa and covers more than one page',()=>{
 const t=blank()
 for(let i=0;i<405;i++)bill(t,'B'+i,15001)
 const rows=reportData(t).rows
 const f={...clear,from:'2026-12-18',to:'2026-12-18',min:'150.01'}
 assert.equal(filterRows(rows,f).length,405)
 assert.equal(filterRows(rows,{...f,min:'150.02'}).length,0)
 assert.equal(total(filterRows(rows,{...f,search:'b404'})),15001)
 assert.equal(minimum('1.009'),null)
 assert.equal(minimum('-1'),null)
})
test('Scenario rounds to nearest paisa and conserves the selected total',()=>{
 for(const n of [0,1,101,500000000000000])for(const p of [0,1,33,50,99,100]){
  const {left,collected}=scenario(n,p)
  assert.equal(left+collected,n)
  if(p===100)assert.equal(left,0)
 }
 assert.equal(scenario(1,50).collected,1)
})
test('Downloads guard spreadsheet cells, fold UTF-8 correctly and omit contact details',()=>{
 const d=reportData(sample()),rows=[{...d.rows[0],ref:'ச'.repeat(55),name:'=SUM(1)'}]
 const csv=reportCsv(rows,d.today)
 assert.equal((parse(csv,{columns:true}) as {customer_name:string}[])[0].customer_name,"'=SUM(1)")
 const ics=calendar(rows,d.scope)
 assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
 assert.ok(ics.replaceAll('\r\n ','').includes(rows[0].ref))
 assert.match(ics,/DTSTART;VALUE=DATE:20261211/)
 assert.doesNotMatch(ics,/=SUM\(1\)|ATTENDEE|VALARM|https?:/)
 assert.notEqual(d.scope,reportData(sample()).scope)
})
