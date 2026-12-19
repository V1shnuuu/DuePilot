import type {Metadata} from 'next'
import Collections from '../../../components/Collections'
import {load} from '../../session'
import {collections} from '../../../server/view'
export const metadata:Metadata={title:'Collections'}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams,text=(k:string)=>typeof q[k]==='string'?q[k] as string:''
 return <Collections data={await load(s=>collections(s.t))} start={{day:text('day'),q:text('q'),sort:text('sort'),compare:text('compare')==='1',invoice:text('invoice'),review:text('review')==='1',held:text('held')==='1'}}/>
}
