import {addDays,civil,instant,shifted,money,dateLabel,requireThat} from './core'
export const slotNames={early4:'4 days before',early2:'2 days before',first:'1 day after',last:'5 days after'}
export type Slot=keyof typeof slotNames
export const offset={early4:-4,early2:-2,first:1,last:5}
export type Policy={opens:string,closes:string,slot:string,paused:number,rev:number}
export const defaultPolicy:Policy={opens:'09:00',closes:'18:00',slot:'10:30',paused:0,rev:1}
export function weekend(d:string){return [6,0].includes(new Date(d).getUTCDay())}
export function nextOpening(t:number,p:Policy,nominal=false){
 let d=civil(t),time=shifted(t).slice(11,16)
 if(weekend(d)){
 while(weekend(d))d=addDays(d,1)
 return instant(d,nominal?p.slot:p.opens)
 }
 if(time<p.opens)return instant(d,p.opens)
 if(time>=p.closes){do{d=addDays(d,1)}while(weekend(d));return instant(d,p.opens)}
 return t
}
export function appointment(due:string,key:Slot,p:Policy,now:number){
 const nominal=instant(addDays(due,offset[key]),p.slot)
 const at=nextOpening(Math.max(now,nextOpening(nominal,p,true)),p)
 return {nominal,at,expired:offset[key]<0&&civil(at)>=due}
}
export type Guard={now:number,due:string,slot:Slot,policy:Policy,remaining:number,changed:boolean,blockers:string[],count:number,previous?:number,pending?:boolean}
export function guard(g:Guard){
 const reasons=[...g.blockers]
 if(g.policy.paused)reasons.push('Policy paused')
 if(g.count>=3)reasons.push('Three reminders delivered')
 if(g.changed)reasons.push('Approval changed')
 if(!g.remaining)reasons.push('Paid in sandbox')
 const next=nextOpening(Math.max(g.now,(g.previous??0)+48*3600000),g.policy)
 const early=offset[g.slot]<0
 if(g.previous&&g.now-g.previous<48*3600000)reasons.push('Buyer cooldown')
 if(nextOpening(g.now,g.policy)>g.now)reasons.push('Outside office hours')
 if(g.pending)reasons.push('Payment pending')
 const expired=early&&civil(next)>=g.due
 if(expired)reasons.push('Pre-due slot expired')
 const state=!g.remaining?'cancelled':g.blockers.length||g.changed||g.count>=3||g.policy.paused?'review':expired?'expired':next>g.now||g.pending?'deferred':'ready'
 return {state,reasons,next}
}
export function message(i:{name:string,ref:string,remaining:number,due:string,face:number},slot:Slot){
 const due=dateLabel(i.due)+' '+i.due.slice(0,4), amt=money(i.remaining)
 requireThat(!/[{}]/.test(i.name+i.ref),'Review unsupported template characters.')
 const line=i.face>i.remaining?'Thank you for the '+money(i.face-i.remaining)+' payment against '+i.ref+'. The remaining balance is '+amt+'. The due date is '+due+'.':offset[slot]<0?'Invoice '+i.ref+' for '+amt+' is due on '+due+'.':'Our records show a balance of '+amt+' for invoice '+i.ref+', due on '+due+'.'
 return 'Hello '+i.name+', Harborline Industrial Supplies here. '+line+' Please review the details or tell us if you have already paid or something looks wrong. Thank you.'
}
