'use client'
import {useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react'
import {CircleAlert,CircleCheck,CalendarDays,Clock3,X} from 'lucide-react'
import Link from 'next/link'
import {money} from '../domain/core'

export class ApiError extends Error{constructor(public code:string,message:string,public status:number,public reference?:string){super(message)}}
export async function api<T=any>(path:string,body?:unknown,signal?:AbortSignal,view?:string):Promise<T>{
 let res:Response
 try{res=await fetch('/api/v1/'+path,{method:body===undefined?'GET':'POST',signal,headers:{...(view?{'X-Invoice-View':view}:{}),...(body===undefined||body instanceof FormData?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)})}
 catch(e){if((e as Error).name==='AbortError')throw e;throw new ApiError('offline','No reply yet, so this may or may not have been saved. Check the latest state before trying again.',0)}
 const json=await res.json().catch(()=>null)
 if(res.ok&&!json)throw new ApiError('offline','The reply was cut off, so this may or may not have been saved. Check the latest state before trying again.',0)
 if(!res.ok)throw new ApiError(json?.error?.code??'failed',json?.error?.message??'Something went wrong. Try again.',res.status,json?.error?.reference)
 return json.data
}
/** One action at a time. Errors stay beside the control that caused them. */
export function useAction(){
 const [busy,setBusy]=useState(''),[error,setError]=useState<ApiError|null>(null),lock=useRef(false)
 async function act<T>(name:string,f:()=>Promise<T>):Promise<T|undefined>{
  if(lock.current)return
  lock.current=true;setBusy(name);setError(null)
  try{return await f()}catch(e){setError(e instanceof ApiError?e:new ApiError('failed','Something went wrong. Try again.',500))}
  finally{lock.current=false;setBusy('')}
 }
 return {busy,error,setError,act}
}
const watchers=new Set<()=>void>(),stored=(key:string)=>{try{return sessionStorage.getItem(key)??'[]'}catch{return '[]'}}
/** Small per-tab lists, such as receipts already announced or dismissed. Never money or permission. */
export const remembered=(key:string)=>JSON.parse(stored(key)) as string[]
export function remember(key:string,list:string[]){try{sessionStorage.setItem(key,JSON.stringify(list.slice(-60)))}catch{/* storage is blocked, so the note returns after a reload */}watchers.forEach(f=>f())}
export function useRemembered(key:string){const raw=useSyncExternalStore(f=>{watchers.add(f);return ()=>{watchers.delete(f)}},()=>stored(key),()=>'[]');return useMemo(()=>JSON.parse(raw) as string[],[raw])}
/** False until the page can respond. A button enabled before then would ignore the tap, or reload the page. */
export const useReady=()=>useSyncExternalStore(()=>()=>{},()=>true,()=>false)
/** Keeps local state in step with new server data without an extra painted frame. */
export function useFresh<T>(value:T,apply:(v:T)=>void){const [seen,setSeen]=useState(value);if(seen!==value){setSeen(value);apply(value)}}
export const requestKey=()=>crypto.randomUUID()
export function Money({value,className=''}:{value:number,className?:string}){return <span className={'num '+className}>{money(value)}</span>}
const icons={ok:CircleCheck,pending:Clock3,critical:CircleAlert,plain:CalendarDays}
export function State({tone,children}:{tone:keyof typeof icons,children:React.ReactNode}){const I=icons[tone];return <span className={'state '+tone}><I size={16} aria-hidden/>{children}</span>}
export function Note({tone='ok',children,id}:{tone?:'ok'|'pending'|'critical',children:React.ReactNode,id?:string}){const I=icons[tone];return <div id={id} className={'note '+(tone==='ok'?'':tone)}><I size={18} aria-hidden/><div>{children}</div></div>}
export function Problem({error,children}:{error:ApiError|null,children?:React.ReactNode}){
 return <div role="alert">{error&&<Note tone="critical"><p>{error.message}</p>{children}{error.code==='session'&&<p><Link tabIndex={0} href="/">Open the sample business</Link></p>}{error.reference&&<p className="small">Reference {error.reference}</p>}</Note>}</div>
}
/** Native modal. The browser traps focus, closes on Escape and returns focus to the opener. */
export function Dialog({title,children,onClose}:{title:string,children:React.ReactNode,onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const d=ref.current!,back=document.activeElement as HTMLElement|null
  if(!d.open)d.showModal()
  return ()=>{d.close();back?.isConnected&&back.focus()}
 },[])
 return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===ref.current)onClose()}}>
  <div style={{padding:'20px 24px 24px'}} className="stack">
   <div className="ruled" style={{display:'flex',justifyContent:'space-between',gap:16,alignItems:'flex-start'}}>
    <h2 id="dialog-title" tabIndex={-1}>{title}</h2>
    <button type="button" className="btn quiet" style={{margin:'-6px -8px -4px 0'}} onClick={onClose}><X size={18} aria-hidden/>Close</button>
   </div>
   {children}
  </div>
 </dialog>
}
export function Mark({size=24}:{size?:number}){
 return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><path d="M4 2.5h10.5L20 8v13.5H4z" fill="#0F5D4B"/><path d="M14.5 2.5 20 8h-5.5z" fill="#A9CDB9"/><path d="m8 14.2 2.8 2.8 5.2-6" fill="none" stroke="#FFFDF8" strokeWidth="2"/></svg>
}
export const longDate=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
export const shortDate=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short'})
