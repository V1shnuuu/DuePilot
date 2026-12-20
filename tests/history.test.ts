import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {bill,blank,book,db,ist,one,run,suite,tx,sample} from './helpers'
import {addDays,instant} from '../domain/core'
import {infer,schema,transform,type Model} from '../domain/predict'
import {explain,assumptions,detail} from '../server/view'

const real=book.model!,toy:Model={...real,prior:.3}
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<=1e-6,a+' is not '+b)
/** Builds dated invoices and settlements, then takes the same issue-time snapshot the app takes. */
function score(seq:string,opts:{exact?:boolean,paisa?:boolean,gap?:boolean,future?:boolean}={},m:Model|null=toy){
 const t=blank(),base='2025-01-01'
 ;[...seq].forEach((c,k)=>{
  const issue=addDays(base,k*14),due=addDays(issue,7),end=instant(addDays(due,1)),ref='H-'+String(k).padStart(3,'0'),last=k===seq.length-1
  bill(t,ref,100000,{issue,due,coverage:opts.gap&&k===0?0:1})
  const settle=(amount:number,at:number)=>run("INSERT INTO allocation VALUES(?,?,?,?,?,?,'fixture',?)",t,ref,db.uid(),amount,at,at,db.uid())
  if(c==='T')settle(100000,last&&opts.exact?end-1:instant(due,'12:00'))
  else if(last&&opts.paisa){settle(99999,instant(due,'12:00'));settle(1,end+36000000)}
  else settle(100000,end+36000000)
 })
 bill(t,'TARGET',120000,{issue:'2026-10-01',due:'2026-10-15'})
 if(opts.future)run("INSERT INTO allocation VALUES(?,'TARGET',?,120000,?,?,'fixture',?)",t,db.uid(),ist('2026-10-20 12:00'),ist('2026-10-20 12:00'),db.uid())
 tx(()=>book.snapshot(t,'TARGET',m))
 const f=one("SELECT * FROM forecast WHERE t=? AND ref='TARGET'",t)!
 return {...f,facts:JSON.parse(f.facts)} as any
}
const cases=suite('D')
test('D · every history case was found in the reference file',()=>assert.equal(cases.flatMap(c=>c.rows).length,72))
for(const c of cases){
 const base=c.rows[0][1].replace('—','')
 for(const [head,eligible,share,recent,smoothed,shown] of c.rows){
  const id=head.split(' ')[0],kind=Number(id.split('.')[1])
  test(id+' · '+head.slice(id.length+1),()=>{
   const seq=kind===2?base+'T':kind===3?base+'L':kind===6?'TT'+base:kind===7?base+'LT':kind===8?base+'LL':base
   const {facts,status,signal}=score(seq,{exact:kind===2,paisa:kind===3,gap:kind===5,future:kind===4})
   const want=eligible.replace('—',''),late=[...want].filter(x=>x==='L').length
   assert.equal(facts.history.map((h:any)=>h.late?'L':'T').join(''),want)
   assert.equal(facts.n?`${facts.late} / ${facts.n}`:'Unavailable',share)
   assert.equal(facts.n?`${facts.recent} of ${Math.min(3,facts.n)}`:'None',recent)
   close(facts.x[1],Number(smoothed))
   if(/^Limited/.test(shown)){assert.equal(status,'Not enough history');assert.equal(signal,null)}
   else{assert.equal(shown,`Explain ${late} late out of ${facts.n} prior invoices`);assert.equal(status,'Supported');assert.match(explain(facts,120000)[0],/paid after/)}
  })
 }
}
test('DP-050 · TypeScript inference matches the Python export before rounding',()=>{
 for(const g of JSON.parse(readFileSync('artifacts/golden.json','utf8'))){
  const r=infer(real,g.x);close(r.logit,g.logit);close(r.score,g.score)
  g.contributions.forEach((v:number,i:number)=>close(r.contributions[i],v));close(r.contributions.reduce((a,b)=>a+b,real.offset),r.logit)
 }
})
test('DP-043 DP-046 · a later payment changes the label but never the features',()=>{
 const a=score('LTLL'),b=score('LTLL',{future:true})
 assert.equal(a.digest,b.digest);assert.equal(a.signal,b.signal)
})
test('DP-043 · moving an older payment across the cutoff changes only the permitted inputs',()=>{
 const make=(at:string)=>{
  const t=blank()
  for(const k of [1,2,3])bill(t,'P'+k,100000,{issue:`2026-0${k}-01`,due:`2026-0${k}-15`})
  for(const k of [1,2])run("INSERT INTO allocation VALUES(?,?,?,100000,?,?,'fixture',?)",t,'P'+k,db.uid(),ist(`2026-0${k}-${15+k*2} 12:00`),ist(`2026-0${k}-${15+k*2} 12:00`),db.uid())
  run("INSERT INTO allocation VALUES(?,'P3',?,100000,?,?,'fixture',?)",t,db.uid(),ist(at),ist(at),db.uid())
  bill(t,'X',100000,{issue:'2026-05-01',due:'2026-05-15'});tx(()=>book.snapshot(t,'X',toy))
  return JSON.parse(one("SELECT facts FROM forecast WHERE t=? AND ref='X'",t)!.facts).x as number[]
 }
 const known=make('2026-04-24 12:00'),unknown=make('2026-05-02 12:00')
 assert.deepEqual(known.map((v,i)=>v===unknown[i]?'same':i).filter(v=>v!=='same'),[3,4])
})
test('DP-039 DP-040 DP-042 · labels follow the IST due boundary',()=>{
 const f=score('LT',{exact:true}).facts.history;assert.deepEqual(f.map((h:any)=>h.late),[true,false])
 assert.equal(score('TTL',{paisa:true}).facts.history[2].late,true)
})
test('DP-044 DP-045 · two outcomes abstain, three are supported',()=>{
 assert.equal(score('').status,'Not enough history');assert.equal(score('LL').signal,null);assert.ok(score('LLL').signal>0)
})
test('DP-049 · names and aliases never reach the model',()=>{
 const t=sample(),before=one("SELECT signal,digest FROM forecast WHERE t=? AND ref='DP-1042'",t)!
 run("UPDATE customer SET name='Renamed Works',alias='other-demo' WHERE t=? AND buyer='ashwood'",t)
 run("INSERT INTO invoice(t,ref,buyer,issue,due,face,seen,coverage) SELECT t,'COPY',buyer,issue,due,face,seen,coverage FROM invoice WHERE t=? AND ref='DP-1042'",t)
 run("UPDATE invoice SET seen=seen+1 WHERE t=? AND ref='COPY'",t)
 tx(()=>book.snapshot(t,'COPY'));assert.equal(one("SELECT signal FROM forecast WHERE t=? AND ref='COPY'",t)!.signal,before.signal)
 assert.deepEqual(real.order.filter(f=>/name|phone|city|tenant|alias/.test(f)),[])
})
test('DP-051 DP-109 · a damaged or missing artifact disables ranking without a crash',()=>{
 const dir=mkdtempSync(join(tmpdir(),'artifact-')),good=JSON.parse(readFileSync('artifacts/weights.json','utf8'))
 for(const bad of [{...good,version:'issue-v9'},{...good,weights:good.weights.slice(1)},{...good,scale:good.scale.map(()=>0)},{...good,offset:null},{...good,extra:1}]){
  assert.equal(schema.safeParse(bad).success,false);writeFileSync(join(dir,'weights.json'),JSON.stringify(bad));cpSync('artifacts/report.json',join(dir,'report.json'))
  assert.deepEqual(book.loadModel(dir),{model:null,report:null})
 }
 cpSync('artifacts/weights.json',join(dir,'weights.json'))
 const report=JSON.parse(readFileSync('artifacts/report.json','utf8'))
 for(const bad of [{...report,stress:{}},{...report,policy:{...report.policy,dayCI:[-.05,.12]}},{...report,test:{...report.test,numeric:null}}]){
  writeFileSync(join(dir,'report.json'),JSON.stringify(bad))
  assert.deepEqual(book.loadModel(dir),{model:null,report:null})
 }
 writeFileSync(join(dir,'weights.json'),'{broken');assert.equal(book.loadModel(dir).model,null);rmSync(dir,{recursive:true})
 const none=score('LLL',{},null);assert.equal(none.status,'Model unavailable');assert.equal(none.signal,null)
})
test('D · the illustrative Ashwood example from the brief',()=>{
 const h=[['L',28000,2],['T',30000,0],['T',32000,0],['L',34000,5],['L',36000,3]].map(([r,f,d],i)=>({ref:'A'+i,due:'2026-0'+(i+1)+'-01',face:Number(f)*100,late:r==='L',delay:Number(d)}))
 const f=transform(h,14,4280000,0,.3)
 close(f.x[1]!,.45);assert.equal(f.recent,2);assert.equal(f.delay,2);close(f.x[6]!,Math.log(1.3375));assert.equal(f.typical,3200000)
})
test('DP-055 DP-056 · reasons keep their sign and no percentage is exposed',()=>{
 const t=sample(),d=detail(t,'DP-1042','owner')
 assert.equal(d.forecast!.reasons[0],'Three of five previous invoices were paid after their due dates.');assert.equal(d.forecast!.reasons[1],'Two of the latest three were late.')
 assert.ok(d.forecast!.factors.some(f=>f.value>0)&&d.forecast!.factors.some(f=>f.value<0))
 assert.ok(!JSON.stringify(d).includes('%'));assert.ok(!('signal' in d.forecast!))
})
test('A07.4 · comparing assumptions leaves the stored estimate untouched',()=>{
 const t=sample(),before=one("SELECT * FROM forecast WHERE t=? AND ref='DP-1042'",t),r=assumptions(t,'DP-1042')
 assert.equal(r.comparison,3200000);assert.equal(r.direction,'lower');assert.equal(r.of,2)
 assert.deepEqual(one("SELECT * FROM forecast WHERE t=? AND ref='DP-1042'",t),before);assert.throws(()=>assumptions(t,'DP-1045'),/at least three/)
})
test('DP-057 · the issue-time estimate stays fixed when the clock moves',()=>{
 const t=sample(),a=detail(t,'DP-1042','owner');run('UPDATE tenant SET clock=clock+172800000 WHERE t=?',t)
 const b=detail(t,'DP-1042','owner');assert.equal(a.forecast!.digest,b.forecast!.digest);assert.equal(b.dueText,'Due in 2 days')
 assert.throws(()=>run("UPDATE forecast SET signal=1 WHERE t=?",t),/immutable/)
})
