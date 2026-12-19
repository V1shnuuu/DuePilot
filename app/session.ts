import {cookies} from 'next/headers'
import {notFound,redirect} from 'next/navigation'
import {BUYER,STAFF,staff,type Staff} from '../server/session'
import {config,tx} from '../server/db'
import {Problem} from '../domain/core'
export async function current(){
 config()
 const s=staff((await cookies()).get(STAFF)?.value)
 if(!s)redirect('/')
 return s
}
/** One coherent snapshot per page. A missing record becomes the not-found page, never another tenant's data. */
export async function load<T>(read:(s:Staff)=>T):Promise<T>{
 const s=await current()
 try{return tx(()=>read(s),false)}catch(e){if(e instanceof Problem&&e.status===404)notFound();throw e}
}
export const buyerToken=async()=>(await cookies()).get(BUYER)?.value
