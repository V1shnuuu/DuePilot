import type {Metadata} from 'next'
import Invoices from '../../../components/Invoices'
import {load} from '../../session'
import {invoices} from '../../../server/view'
export const metadata:Metadata={title:'Invoices'}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const p=await searchParams,q=String(p.q??''),status=String(p.status??'')
 return <Invoices first={await load(s=>invoices(s.t,{q,status}))} start={{q,status}}/>
}
