import type {Metadata} from 'next'
import Activity from '../../../components/Activity'
import {load} from '../../session'
import {activity} from '../../../server/view'
export const metadata:Metadata={title:'Activity'}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const p=await searchParams,ref=String(p.ref??''),kind=String(p.kind??'')
 return <Activity first={await load(s=>activity(s.t,{ref:ref||undefined,kind}))} start={{ref,kind}}/>
}
