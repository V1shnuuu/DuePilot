import test from 'node:test'
import assert from 'node:assert/strict'
import {client,many,one,run,staffed} from './helpers'
import {civil} from '../domain/core'
/** Seeded, so a failure names a seed and a step that can be run again. Set FUZZ_SEEDS and FUZZ_FROM for a longer search. */
const seeds=Number(process.env.FUZZ_SEEDS??6),from=Number(process.env.FUZZ_FROM??1),steps=70
function dice(seed:number){let a=seed*0x9E3779B1>>>0;return ()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const sum=(rows:{remaining:number}[])=>rows.reduce((n,r)=>n+r.remaining,0)
type C=Awaited<ReturnType<typeof staffed>>
async function invariants(c:C,note:string){
 const t=c.t,v=(await c.get('collections')).data,ok=(x:unknown,m:string)=>assert.ok(x,note+' · '+m)
 const book=one('SELECT sum(face) face,(SELECT coalesce(sum(amount),0) FROM allocation WHERE t=?) paid FROM invoice WHERE t=?',t,t)!
 ok(v.total===book.face-book.paid,'the open balance equals invoices minus receipts')
 ok(sum(v.candidates)+sum(v.onHold)===v.total&&v.reviewable+v.held===v.total&&v.count+v.paid===v.invoices,'the lists add up to the total')
 ok(v.weekTotal+v.overdue+v.beyond===v.total&&v.week.reduce((n:number,d:{total:number})=>n+d.total,0)===v.weekTotal,'the dates add up to the total')
 ok(!many('SELECT 1 FROM ledger WHERE t=? AND remaining<0',t).length,'no balance is below zero')
 ok((await c.get('customers')).data.reduce((n:number,x:{total:number})=>n+x.total,0)===v.total,'customers add up to the total')
 const jobs=many("SELECT j.*,l.remaining FROM job j JOIN ledger l USING(t,ref) WHERE j.t=?",t),live=jobs.filter(j=>['planned','leased','deferred'].includes(j.state))
 const held=new Set(v.onHold.map((r:{ref:string})=>r.ref))
 ok(live.every(j=>j.remaining>0&&!held.has(j.ref)),'nothing is scheduled for a paid or held invoice')
 for(const ref of new Set(jobs.map(j=>j.ref)))ok(jobs.filter(j=>j.ref===ref&&(live.includes(j)||j.state==='delivered')).length<=3,'no invoice has more than three reminders, '+ref)
 for(const ref of new Set(jobs.map(j=>j.ref)))ok(jobs.filter(j=>j.ref===ref&&j.slot.startsWith('early')&&(live.includes(j)||j.state==='delivered')).length<=1,'early slots are alternatives for '+ref)
 const sent=many('SELECT ref,buyer,at FROM delivery WHERE t=? ORDER BY buyer,at',t)
 ok(sent.every((d,i)=>!i||sent[i-1].buyer!==d.buyer||d.at-sent[i-1].at>=48*3600000),'a buyer hears at most once in 48 hours')
 ok(sent.every(d=>![0,6].includes(new Date(civil(d.at)).getUTCDay())),'nothing is delivered at a weekend')
 const inbox=(await c.get('inbox')).data,now=new Map<string,number>();for(const w of inbox.waiting)now.set(w.ref+w.slotName,(now.get(w.ref+w.slotName)??0)+1)
 ok([...now.values()].every(n=>n===1),'the inbox lists each reminder once')
 ok(inbox.waiting.every((w:{ref:string})=>jobs.some(j=>j.ref===w.ref&&j.remaining>0)),'the inbox does not ask for a review of a paid invoice')
}
for(let seed=from;seed<from+seeds;seed++)test('Random actions, seed '+seed+', never break the ledger or the contact rules',async()=>{
 run('DELETE FROM throttle') // Many workspaces in one minute are normal here.
 const roll=dice(seed),pick=<T>(a:readonly T[])=>a[Math.floor(roll()*a.length)],c=await staffed(),trail:string[]=[]
 const refs=['DP-1042','DP-1043','DP-1044','DP-1045','DP-1046','DP-1047','DP-1048','DP-1049'],slots=['early4','early2','first','last'],buyers=['ashwood','palm','lake','cove','reed','delta','kiln','fern']
 const payers:ReturnType<typeof client>[]=[],attempts:{b:ReturnType<typeof client>,id:string}[]=[]
 const actions:Record<string,()=>Promise<{status:number,error?:{message:string}}>>={
  schedule:async()=>{const ref=pick(refs),p=await c.post('invoices/'+ref+'/reminder-preview',{slotKeys:[...new Set([pick(slots),pick(slots)])],...(roll()<.3?{time:pick(['09:00','11:15','17:30'])}:{})});return p.status===200?c.post('invoices/'+ref+'/schedules',{previewId:p.data.previewId,requestKey:'fuzz-'+seed+'-'+trail.length+'-key'}):p},
  again:()=>actions.schedule(),advance:()=>c.post('demo/advance',{minutes:pick([10,30,240,1440,2880])}),process:()=>c.post('demo/process'),
  hold:()=>c.post('invoices/'+pick(refs)+'/holds',{kind:pick(['paused','promise','paid','quantity','price','missing']),until:civil(one('SELECT clock FROM tenant WHERE t=?',c.t)!.clock+pick([0,1,3])*86400000)}),
  resolve:async()=>{const h=many('SELECT id FROM hold WHERE t=? AND resolved IS NULL',c.t);return h.length?c.post('holds/'+pick(h).id+'/resolve',{disposition:'Amount confirmed'}):{status:200}},
  exception:async()=>{const x=many('SELECT id FROM exception WHERE t=? AND disposition IS NULL',c.t);return x.length?c.post('exceptions/'+pick(x).id+'/resolve',{apply:roll()<.6}):{status:200}},
  contact:async()=>{const b=pick(buyers),r=(await c.get('customers/'+b)).data.rev;return c.post('customers/'+b+'/contact',{consent:roll()<.75,rev:r})},
  cancel:()=>c.post('invoices/'+pick(refs)+'/cancel'),revoke:()=>c.post('invoices/'+pick(refs)+'/revoke-links'),
  policy:async()=>{const p=one('SELECT * FROM policy WHERE t=?',c.t)!;return c.post('policy',{opens:'09:00',closes:'18:00',slot:pick(['10:30','15:00']),paused:roll()<.2,rev:p.rev})},
  open:async()=>{const m=(await c.get('inbox')).data.items;if(!m.length)return {status:200};const r=await c.post('inbox/'+pick(m as {id:string}[]).id+'/open');if(r.status===200){const b=client();b.jar.set('dp_buyer',c.jar.get('dp_buyer')!);payers.push(b)}return r},
  pay:async()=>{if(!payers.length)return {status:200};const b=pick(payers),r=await b.post('buyer/intents',{method:pick(['UPI','Hosted checkout']),...(roll()<.5?{amount:pick(['0.01','1250.35','5000','99999'])}:{})});if(r.status===200)attempts.push({b,id:r.data.id});return r},
  outcome:async()=>{if(!attempts.length)return {status:200};const a=pick(attempts);return a.b.post('simulator/intents/'+a.id+'/outcomes',{outcome:pick(['confirmed','confirmed','declined','pending'])})},
  settle:()=>actions.outcome(),concern:async()=>payers.length?pick(payers).post('buyer/concerns',{kind:pick(['paid','quantity','stop'])}):{status:200},
  replay:async()=>{const a=many("SELECT receipt FROM allocation WHERE t=? AND origin='simulator'",c.t);return a.length?c.post('receipts/'+pick(a).receipt+'/replay'):{status:200}},
 }
 for(let k=0;k<steps;k++){
  const name=pick(Object.keys(actions)),r=await actions[name]();trail.push(name+' '+r.status)
  assert.ok(r.status<500,'seed '+seed+' step '+k+' '+trail.slice(-6).join(', '))
  await invariants(c,'seed '+seed+' step '+k+' after '+trail.slice(-6).join(', '))
  for(const b of payers)assert.ok((await b.get('buyer/invoice')).status<500,'the buyer page answers')
 }
 const everything=await Promise.all(['invoices','activity','collections','inbox','customers','exports/ledger.csv',...refs.map(r=>'invoices/'+r),...buyers.map(b=>'customers/'+b)].map(p=>c.get(p)))
 assert.ok(everything.every(r=>r.status===200))
})
