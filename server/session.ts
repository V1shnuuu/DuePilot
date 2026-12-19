import {randomBytes} from 'node:crypto'
import {one,run,hash,tx,type Row} from './db'
import {Problem} from '../domain/core'
import {createTenant} from './book'
export const STAFF='dp_staff',BUYER='dp_buyer'
export type Staff={t:string,actor:string,role:'owner'|'operator',token:string}
const life=12*3600000
export const secret=()=>randomBytes(32).toString('base64url')
/** Only a digest is stored, so a copy of the database cannot be used to sign in. */
export function issue(t:string,actor='owner'){
 const token=secret()
 run('INSERT INTO staff VALUES(?,?,?,?)',hash(token),t,actor,Date.now()+life)
 return token
}
export function staff(token?:string):Staff|null{
 if(!token)return null
 const r=one('SELECT s.t,s.actor,m.role FROM staff s JOIN membership m ON m.t=s.t AND m.actor=s.actor JOIN tenant w ON w.t=s.t WHERE s.token=? AND s.expires>? AND w.closed=0',hash(token),Date.now())
 return r?{...(r as Row),token} as Staff:null
}
export function need(s:Staff|null,owner=false):Staff{
 if(!s)throw new Problem(401,'session','This session has ended. Open the sample business again. Nothing you saved was lost.')
 if(owner&&s.role!=='owner')throw new Problem(403,'owner_only','Only the owner can do this. Switch to the owner view, or ask them.')
 return s
}
export function limit(who:string,op:string,max:number){
 const bucket=Math.floor(Date.now()/60000)+':'+op+':'+hash(who).slice(0,16)
 run('INSERT INTO throttle VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1',bucket)
 if(one('SELECT n FROM throttle WHERE bucket=?',bucket)!.n>max)throw new Problem(429,'slow_down','Too many requests. Wait a minute, then try again.')
}
export function enter(mode:'sample'|'empty'='sample'){return tx(()=>issue(createTenant(mode)))}
