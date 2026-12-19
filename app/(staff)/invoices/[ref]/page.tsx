import type {Metadata} from 'next'
import InvoicePage from '../../../../components/InvoicePage'
import {load} from '../../../session'
import {detail} from '../../../../server/view'
type Props={params:Promise<{ref:string}>,searchParams:Promise<Record<string,string|string[]|undefined>>}
export async function generateMetadata({params}:Props):Promise<Metadata>{return {title:decodeURIComponent((await params).ref)}}
export default async function Page({params,searchParams}:Props){
 const ref=decodeURIComponent((await params).ref),q=await searchParams
 return <InvoicePage d={await load(s=>detail(s.t,ref,s.role))} review={q.review==='1'}/>
}
