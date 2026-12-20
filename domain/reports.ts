import {csv,distance,money} from './core'

export type Balance={ref:string,buyer:string,name:string,due:string,face:number,remaining:number,promise:string|null}
export type Payment={ref:string,name:string,date:string,amount:number,receipt:string}
export const axes=['Aging','Due calendar','Buyer share','Promises','Payments'] as const
export type Axis=typeof axes[number]
export type Filters={search:string,from:string,to:string,min:string}
export const clear:Filters={search:'',from:'',to:'',min:''}
export function minimum(value:string){
 if(!value)return 0
 if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(value))return null
 const [whole,part='']=value.split('.')
 return Number(whole)*100+Number(part.padEnd(2,'0'))
}
export function filterRows(rows:Balance[],f:Filters){
 const min=minimum(f.min),term=f.search.trim().toLowerCase()
 return rows.filter(r=>min!==null&&r.remaining>=min&&(!f.from||r.due>=f.from)&&(!f.to||r.due<=f.to)&&
  (r.name+' '+r.ref+' '+r.buyer).toLowerCase().includes(term))
}
export const total=(rows:Balance[])=>rows.reduce((sum,r)=>sum+r.remaining,0)
export const bands=['Not yet due','Due today','1–7 days late','8–30 days late','31–60 days late','61–90 days late','Over 90 days late']
export function age(due:string,today:string){
 const n=distance(today,due)
 return bands[n<0?0:n===0?1:n<=7?2:n<=30?3:n<=60?4:n<=90?5:6]
}
export function groupBalances(rows:Balance[],axis:Exclude<Axis,'Payments'>,today:string){
 const groups=new Map<string,Balance[]>()
 if(axis==='Aging')for(const band of bands)groups.set(band,[])
 for(const r of rows){
  const key=axis==='Aging'?age(r.due,today):axis==='Buyer share'?r.buyer:axis==='Promises'?r.promise:r.due
  if(!key)continue
  const list=groups.get(key)??[]
  list.push(r)
  groups.set(key,list)
 }
 const entries=Array.from(groups,([key,items])=>({key,items,sum:total(items)}))
 return axis==='Aging'?entries:entries.sort((a,b)=>(axis==='Buyer share'?b.sum-a.sum:0)||a.key.localeCompare(b.key))
}
export function scenario(sum:number,percent:number){
 const collected=Number((BigInt(sum)*BigInt(percent)+50n)/100n)
 return {collected,left:sum-collected}
}
const plain=(n:number)=>Math.floor(n/100)+'.'+String(n%100).padStart(2,'0')
export function reportCsv(rows:Balance[],today:string){
 return csv([['invoice_ref','customer_ref','customer_name','due_date','outstanding_inr','aging','promised_date','as_of'],
  ...rows.map(r=>[r.ref,r.buyer,r.name,r.due,plain(r.remaining),age(r.due,today),r.promise??'',today])])
}
// Fold at 75 UTF-8 octets including the continuation space, preserving multibyte letters.
function fold(line:string){
 let output='',length=0
 const encoder=new TextEncoder()
 for(const c of line){
  const bytes=encoder.encode(c).length
  if(length+bytes>75){output+='\r\n ';length=1}
  output+=c
  length+=bytes
 }
 return output
}
export function calendar(rows:Balance[],scope:string,now=new Date()){
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DuePilot//Sandbox due dates//EN',
  ...rows.flatMap(r=>['BEGIN:VEVENT','UID:'+scope+'-'+encodeURIComponent(r.ref)+'@duepilot.invalid','DTSTAMP:'+stamp,
   'DTSTART;VALUE=DATE:'+r.due.replaceAll('-',''),'SUMMARY:Sandbox invoice '+r.ref+' due',
   'DESCRIPTION:Outstanding '+money(r.remaining).replaceAll(',','\\,')+' at export. Test data only.',
   'TRANSP:TRANSPARENT','END:VEVENT']),'END:VCALENDAR',''].map(fold).join('\r\n')
}
