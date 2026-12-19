export class Problem extends Error {
 constructor(public status:number,public code:string,message:string,public fields?:unknown){super(message)}
}
export function requireThat(test:unknown,message:string,status=422,code="invalid"): asserts test {
 if(!test)throw new Problem(status,code,message)
}
export const stale="This record changed. Review the latest details before confirming."
export function paise(value:string){
 requireThat(typeof value==='string'&&/^\d{1,10}(?:\.\d{1,2})?$/.test(value),"Enter a positive INR amount with at most two decimal places, like 1250.35.")
 const [whole,part=""]=value.split('.')
 const n=BigInt(whole)*100n+BigInt(part.padEnd(2,"0"))
 requireThat(n>0n&&n<=100000000000n,"Amount must be between ₹0.01 and ₹1,00,00,00,000.")
 return Number(n)
}
export function money(value:number|string|bigint){
 const n=BigInt(value)
 return '₹'+(n/100n).toLocaleString('en-IN')+(n%100n?'.'+String(n%100n).padStart(2,'0'):'')
}
export const shifted=(millis:number)=>new Date(millis+19800000).toISOString()
export const civil=(t:number)=>shifted(t).slice(0,10)
export const instant=(d:string,time="00:00")=>Date.parse(d+'T'+time+':00+05:30')
export function validDate(d:string){
 return /^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(instant(d))&&civil(instant(d))===d
}
export const addDays=(d:string,n:number)=>civil(instant(d)+n*86400000)
export const distance=(a:string,b:string)=>(instant(a)-instant(b))/86400000
export const dateLabel=(d:string,weekday=false)=>new Date(instant(d)).toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',weekday:weekday?'short':undefined,day:'numeric',month:'short'})
export const clockLabel=(t:number)=>dateLabel(civil(t),true)+' · '+shifted(t).slice(11,16)+' IST'
export const median=(v:number[])=>{const a=v.slice().sort((x,y)=>x-y);return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2}
export const compareRef=(a:string,b:string)=>a===b?0:a<b?-1:1
export function safeCell(s:unknown){
 let v=String(s??'')
 if(/^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(v))v="'"+v
 return '"'+v.replaceAll('"','""')+'"'
}
export const csv=(rows:unknown[][])=>rows.map(r=>r.map(safeCell).join(',')).join('\r\n')
