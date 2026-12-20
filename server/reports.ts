import {civil,addDays} from '../domain/core'
import type {Balance,Payment} from '../domain/reports'
import {many,one,found,workspace,hash} from './db'

export function balances(t:string,buyer?:string):Balance[]{
 return many(`SELECT l.ref,l.buyer,l.name,l.due,l.face,l.remaining,
  (SELECT max(untilDate) FROM hold h WHERE h.t=l.t AND h.ref=l.ref AND h.kind='Promise' AND h.resolved IS NULL) promise
  FROM ledger l WHERE l.t=? AND l.void=0 AND l.remaining>0 AND (? IS NULL OR l.buyer=?) ORDER BY l.due,l.ref`,t,buyer??null,buyer??null) as Balance[]
}
export function reportData(t:string){
 const today=civil(workspace(t).clock)
 const payments=many(`SELECT a.ref,l.name,a.amount,a.receipt,a.at FROM allocation a JOIN ledger l USING(t,ref)
  WHERE a.t=? AND a.origin='simulator' AND l.void=0 ORDER BY a.at DESC,a.rowid DESC`,t)
  .map(a=>({ref:a.ref,name:a.name,amount:a.amount,receipt:a.receipt,date:civil(a.at)}) as Payment)
  .filter(a=>a.date>=addDays(today,-29)&&a.date<=today)
 return {today,scope:hash('report:'+t).slice(0,24),rows:balances(t),payments}
}
export function statement(t:string,buyer:string){
 const name=found(one('SELECT name FROM customer WHERE t=? AND buyer=?',t,buyer)).name as string
 return {name,today:civil(workspace(t).clock),rows:balances(t,buyer).map(({ref,due,face,remaining})=>({ref,due,face,remaining}))}
}
