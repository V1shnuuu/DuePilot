import {DatabaseSync,type SQLInputValue} from 'node:sqlite'
import {readFileSync,mkdirSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {randomBytes,createHash} from 'node:crypto'
import {Problem,requireThat,stale} from '../domain/core'
export const uid=()=>randomBytes(16).toString('hex')
export const hash=(v:string)=>createHash('sha256').update(v).digest('hex')
export function config(){
 if((process.env.PAYMENTS??'simulator')!=='simulator'||(process.env.DELIVERY??'inbox')!=='inbox'||process.env.LIVE_MODE==='true')throw new Error('Only simulated payments and internal delivery are supported.')
}
export const file=()=>resolve(process.env.DUEPILOT_DB||'.data/duepilot.sqlite')
export function open(target=file()){
 config()
 const path=resolve(target)
 requireThat(!path.toLowerCase().startsWith(resolve('public').toLowerCase()),'Database must be private.')
 mkdirSync(dirname(path),{recursive:true})
 const conn=new DatabaseSync(path)
 conn.exec('PRAGMA busy_timeout=2500; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;')
 const version=()=>conn.prepare('PRAGMA user_version').get()?.user_version as number
 if(version()<2){
 conn.exec('BEGIN IMMEDIATE')
 // Read again inside the transaction: the app and the worker open the same file at the same time.
 try{
 if(version()===0){
 conn.exec(readFileSync(resolve('database/001.sql'),'utf8'))
 for(const table of ['audit','allocation','forecast','delivery'])for(const action of ['DELETE','UPDATE'])conn.exec('CREATE TRIGGER lock_'+table+'_'+action+' BEFORE '+action+' ON '+table+" BEGIN SELECT raise(ABORT,'immutable record'); END;")
 }
 if(version()===1)conn.exec(readFileSync(resolve('database/002.sql'),'utf8'))
 conn.exec('COMMIT')}catch(e){conn.exec('ROLLBACK');throw e}
 }
 requireThat(version()===2,'Unsupported schema version.')
 return conn
}
let db:DatabaseSync|undefined
export const connection=()=>db??=open()
export function disconnect(){db?.close();db=undefined}
export type Row=Record<string,any>
// node:sqlite rows have no prototype, and a page cannot pass those to the browser. Copy them once, here.
export const one=(q:string,...v:SQLInputValue[])=>{const r=connection().prepare(q).get(...v);return r&&{...r} as Row}
export const many=(q:string,...v:SQLInputValue[])=>connection().prepare(q).all(...v).map(r=>({...r})) as Row[]
export const run=(q:string,...v:SQLInputValue[])=>connection().prepare(q).run(...v)
export function tx<T>(f:()=>T,write=true):T{
 const c=connection()
 for(let tryNo=0;;tryNo++){
 try{c.exec(write?'BEGIN IMMEDIATE':'BEGIN');const result=f();c.exec('COMMIT');return result}
 catch(e){if(c.isTransaction)c.exec('ROLLBACK')
 if(e instanceof Error&&/database is locked|SQLITE_BUSY/.test(e.message)){
 if(tryNo<2)continue
 throw new Problem(503,'busy','Database busy. Retry this action.')
 }
 throw e}
 }
}
export function found<T>(x:T|undefined):T{requireThat(x,'Record unavailable.',404,'unavailable');return x}
export function check(ok:unknown,reason=stale){requireThat(ok,reason,409,'conflict')}
export function workspace(t:string){return found(one('SELECT * FROM tenant WHERE t=? AND closed=0',t))}
export function invoice(t:string,ref:string){return found(one('SELECT * FROM ledger WHERE t=? AND ref=?',t,ref))}
export function log(t:string,ref:string|null,actor:string,kind:string,reason='',at?:number){
 run('INSERT INTO audit(t,ref,actor,kind,reason,at) VALUES(?,?,?,?,?,?)',t,ref,actor,kind,reason,at??workspace(t).clock)
 run('UPDATE tenant SET rev=rev+1 WHERE t=?',t)
}
export function draft(t:string,actor:string,op:string,data:unknown){
 const id=uid(),raw=JSON.stringify(data)
 run('INSERT INTO draft(t,id,actor,op,digest,data,expires) VALUES(?,?,?,?,?,?,?)',t,id,actor,op,hash(raw),raw,Date.now()+900000)
 return id
}
export function consume(t:string,id:string,actor:string,op:string){
 const r=found(one('SELECT * FROM draft WHERE t=? AND id=? AND actor=? AND op=?',t,id,actor,op))
 check(!r.consumed&&r.expires>Date.now()&&hash(r.data)===r.digest,'Preview expired or changed. Preview again.')
 run('UPDATE draft SET consumed=1 WHERE t=? AND id=?',t,id)
 return JSON.parse(r.data)
}
export function repeat<T>(t:string,actor:string,op:string,key:string,body:unknown,apply:()=>T){
 const args=[t,actor,op,key],fingerprint=hash(JSON.stringify(body))
 const prior=one('SELECT * FROM commands WHERE t=? AND actor=? AND op=? AND key=?',...args)
 if(prior){check(prior.digest===fingerprint,'This request key was already used with different details.');return JSON.parse(prior.result) as T}
 const out=apply()
 run('INSERT INTO commands VALUES(?,?,?,?,?,?)',...args,fingerprint,JSON.stringify(out))
 return out
}
