import {parse} from 'csv-parse/sync'
import {civil,instant,paise,validDate,Problem,requireThat} from '../domain/core'
import {allocate,snapshot} from './book'
import {draft,consume,one,run,uid,log,hash,workspace,check,type Row} from './db'
export const columns=['invoice_ref','customer_ref','customer_name','issue_date','due_date','currency','amount','contact_alias','paid_amount','paid_date']
export function readCsv(bytes:Uint8Array){
 requireThat(bytes.length<=2000000,'File exceeds 2,000,000 bytes. Split it into smaller CSVs.')
 let source=''
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw new Problem(422,'encoding','Save the file as UTF-8 CSV.')}
 try{
 const rows=parse(source,{bom:true,info:true,skip_empty_lines:true,skip_records_with_empty_values:true,max_record_size:8192,to:5002}) as unknown as {record:string[],info:{lines:number}}[]
 requireThat(rows.length<=5001,'Split into files of 5,000 data rows or fewer.')
 requireThat(rows.length>1,'Add a header and at least one invoice.')
 const headers=rows.shift()!.record.map(h=>h.trim().normalize().toLowerCase())
 requireThat(headers.length>1||!headers[0].includes(';'),'This file separates columns with semicolons. Save it again as a comma-separated CSV.')
 requireThat(headers.length<=32&&headers.every(h=>h.length>0&&h.length<=80)&&new Set(headers).size===headers.length,'Use distinct column names with no duplicate or empty headers.')
 return {headers,rows}
 }catch(e){
 if(e instanceof Problem)throw e
 throw new Problem(422,'csv','Check quotes and column count near physical line '+((e as Row).lines??1)+'.')
 }
}
function classify(t:string,v:Row,history:boolean,today:string){
 const {invoice_ref:ref,customer_ref:buyer,customer_name:name,contact_alias:alias='',issue_date:issue,due_date:due,amount,currency,paid_amount:paid,paid_date:date}=v
 requireThat(/^[\p{L}\d][\p{L}\p{M}\d ._-]{0,59}$/u.test(ref),'invoice_ref · use a short reference like EX-001.')
 requireThat(/^[\p{L}\d][\p{L}\p{M}\d ._-]{0,59}$/u.test(buyer),'customer_ref · add a buyer key like B-01.')
 requireThat(name&&name.length<=140&&!/[{}\0]/.test(name),'customer_name · enter 1 to 140 characters without braces.')
 requireThat(!alias||/^[a-z0-9-]{1,48}-demo$/i.test(alias),'contact_alias · use a fictional alias like pine-demo or leave blank.')
 requireThat(currency==='INR','currency · only INR is supported.')
 requireThat(validDate(issue)&&issue<=today,'issue_date · use YYYY-MM-DD through '+today+'.')
 requireThat(validDate(due)&&due>=issue,'due_date · use a valid date on or after issue, like 2026-12-18.')
 const face=paise(amount)
 requireThat(!(paid||date)||history&&paid&&date&&validDate(date)&&date>=issue&&date<=today,'paid_date · declare history and supply both payment fields within the observed period.')
 const applied=paid?paise(paid):0
 requireThat(applied<=face,'paid_amount · cannot exceed the invoice amount.')
 const row={ref,buyer,name,alias,issue,due,face,applied,date:date||''}
 const old=one('SELECT * FROM ledger WHERE t=? AND ref=?',t,ref),customer=one('SELECT name,alias FROM customer WHERE t=? AND buyer=?',t,buyer)
 if(customer&&(customer.name!==name||alias&&customer.alias!==alias))return {...row,status:'conflict',error:'customer_ref · review changed customer details.'}
 if(old){
 const original=one("SELECT amount,at FROM allocation WHERE t=? AND ref=? AND origin='import'",t,ref)
 if(old.buyer!==buyer||old.due!==due||old.issue!==issue||old.face!==face||applied!==(original?.amount??0)||original&&civil(original.at)!==date)
 return {...row,status:'conflict',error:'invoice_ref · existing invoice differs. Check the original.'}
 return {...row,status:'repeat',error:'Identical invoice already recorded.'}
 }
 return {...row,status:'insertable',error:''}
}
export function previewCsv(t:string,actor:string,file:ReturnType<typeof readCsv>,mapping:Record<string,string>,history=false){
 const {rows,headers}=file,now=workspace(t)
 const names=headers.map(h=>mapping[h]??h)
 const mapped=names.filter(n=>columns.includes(n))
 requireThat(mapped.length===new Set(mapped).size,'Map each destination field once.')
 if(!columns.slice(0,7).every(n=>mapped.includes(n)))return {headers,columns,needsMapping:true}
 const refs=new Map<string,Row[]>(),buyers=new Map<string,Row[]>()
 const view:Row[]=rows.map(({record,info},r)=>{
 const v=Object.fromEntries(names.map((h,j)=>[h,record[j].trim().normalize()]))
 const position={number:r+1,line:info.lines,ref:v.invoice_ref.slice(0,60),name:v.customer_name.slice(0,140)}
 try{
 const row={...position,...classify(t,v,history,civil(now.clock))}
 for(const [key,map] of [[row.ref,refs],[row.buyer,buyers]] as const){if(!map.has(key))map.set(key,[]);map.get(key)!.push(row)}
 return row
 }catch(e){if(!(e instanceof Problem))throw e;return {...position,status:'invalid',error:e.message}}
 })
 for(const group of refs.values()){
 if(group.length<2)continue
 const keys=group.map(r=>JSON.stringify([r.buyer,r.name,r.face,r.due,r.issue,r.alias,r.applied,r.date]))
 if(new Set(keys).size>1)for(const r of group)Object.assign(r,{status:'conflict',error:'invoice_ref · two versions in this file.'})
 else if(group[0].status==='insertable')for(const r of group.slice(1))Object.assign(r,{status:'repeat',error:'Repeated in this file.'})
 }
 for(const group of buyers.values())if(new Set(group.map(r=>JSON.stringify([r.name,r.alias]))).size>1)for(const r of group)Object.assign(r,{status:'conflict',error:'customer_ref · inconsistent names or aliases.'})
 const previewId=draft(t,actor,'csv',{view,history,mapping,rev:now.rev})
 return {headers,columns,previewId,view}
}
export function commitCsv(t:string,actor:string,id:string,acceptedOnly:boolean){
 const {view,rev,history}=consume(t,id,actor,'csv') as {view:Row[],rev:number,history:boolean}
 const now=workspace(t)
 check(now.rev===rev,'Ledger changed. Preview the file again.')
 check(acceptedOnly||!view.some(r=>['invalid','conflict'].includes(r.status)),'Correct issues or explicitly exclude rejected rows.')
 let count=0,total=0
 for(const r of view)if(r.status==='insertable'){
 run('INSERT OR IGNORE INTO customer(t,buyer,name,alias,consent) VALUES(?,?,?,?,0)',t,r.buyer,r.name,r.alias)
 run('INSERT INTO invoice(t,ref,buyer,issue,due,face,seen,coverage,batch) VALUES(?,?,?,?,?,?,?,?,?)',t,r.ref,r.buyer,r.issue,r.due,r.face,now.clock,Number(history),id)
 log(t,r.ref,actor,'Invoice imported','Record '+r.number)
 if(r.applied)allocate(t,r.ref,uid(),r.applied,instant(r.date),now.clock,'import')
 snapshot(t,r.ref)
 count++;total+=r.face-r.applied
 }
 run('INSERT INTO batch VALUES(?,?,?,?,?,?)',t,id,count,view.length-count,now.clock,hash(JSON.stringify(view)))
 log(t,null,actor,'Import complete',count+' inserted · '+(view.length-count)+' skipped')
 const tally=(status:string)=>view.filter(row=>row.status===status).length
 return {batch:id,inserted:count,skipped:view.length-count,total,
  repeats:tally('repeat'),conflicts:tally('conflict'),invalid:tally('invalid')}
}
