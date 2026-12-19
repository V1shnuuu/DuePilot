'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {X} from 'lucide-react'
import {api,ApiError,Note} from './ui'
import InvoiceView from './InvoiceView'
import type {Detail} from '../server/view'
import s from './Invoice.module.css'

/** Loads one invoice beside the list. A slow earlier answer can never replace a newer one. */
export default function Panel({invoice,name,rev,review,onClose}:{invoice:string,name:string,rev:number,review:boolean,onClose:()=>void}){
 const [d,setD]=useState<Detail|null>(null),[error,setError]=useState<ApiError|null>(null),call=useRef(0),box=useRef<HTMLElement>(null)
 const load=useCallback(async()=>{
  const mine=++call.current
  try{const next=await api<Detail>('invoices/'+encodeURIComponent(invoice));if(mine===call.current){setD(next);setError(null)}}
  catch(e){if(mine===call.current)setError(e as ApiError)}
 },[invoice])
 // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the request returns
 useEffect(()=>{load()},[load,rev])
 useEffect(()=>{document.getElementById('panel-title')?.focus({preventScroll:true});box.current?.scrollTo(0,0)},[invoice])
 const ready=d?.ref===invoice?d:null
 return <aside ref={box} className={s.panel} aria-labelledby="panel-title" onKeyDown={e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){e.stopPropagation();onClose()}}}>
  <div className={s.panelhead}><h2 id="panel-title" tabIndex={-1}>{ready?.name??(name||invoice)}</h2><button type="button" className="btn quiet" onClick={onClose}><X size={18} aria-hidden/>Close</button></div>
  {error&&<Note tone="critical"><p>{error.message}</p><button type="button" className="link" onClick={load}>Try again</button></Note>}
  {ready?<InvoiceView key={invoice} d={ready} review={review} reload={load} compact/>:!error&&<div className={s.skeleton} aria-busy="true"><p className="small">Loading {invoice}…</p><i/><i/><i/></div>}
 </aside>
}
