'use client'
import Link from 'next/link'
import {useEffect,useRef} from 'react'
import {useRouter} from 'next/navigation'
import {ArrowLeft} from 'lucide-react'
import {useLive} from './Shell'
import InvoiceView from './InvoiceView'
import type {Detail} from '../server/view'
import s from './Invoice.module.css'
export default function InvoicePage({d,review}:{d:Detail,review:boolean}){
 const router=useRouter(),{refresh}=useLive(),title=useRef<HTMLHeadingElement>(null)
 useEffect(()=>{title.current?.focus({preventScroll:true})},[d.ref])
 // Going back through history restores the list position, filters and scroll.
 const back=(e:React.MouseEvent)=>{if(sessionStorage.getItem('dp-list')==='1'&&!d.holds.length){sessionStorage.removeItem('dp-list');e.preventDefault();router.back()}}
 return <div className={s.full}>
  <p><Link tabIndex={0} href={d.holds.length?'/collections?held=1':'/collections'} onClick={back} style={{display:'inline-flex',gap:6,alignItems:'center',minHeight:32}}><ArrowLeft size={16} aria-hidden/>{d.holds.length?'Return to held list':'Back to Collections'}</Link></p>
  <h1 ref={title} tabIndex={-1} style={{outline:'none'}}>{d.name}</h1>
  <h2 className="sr">Invoice details</h2>
  <InvoiceView d={d} review={review} reload={refresh}/>
 </div>
}
