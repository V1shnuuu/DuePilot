import type {Metadata} from 'next'
import Collections from '../../../components/Collections'
import {load} from '../../session'
import {collections} from '../../../server/view'
import {view} from '../../../server/sequence'
import FollowToday from '../../../components/FollowToday'
export const metadata:Metadata={title:'Collections'}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams,text=(k:string)=>typeof q[k]==='string'?q[k] as string:''
 const x=await load(s=>({data:collections(s.t),follow:view(s.t)}))
 return <Collections plan={<FollowToday data={x.follow}/>} data={x.data} start={{day:text('day'),q:text('q'),sort:text('sort'),compare:text('compare')==='1',invoice:text('invoice'),review:text('review')==='1',held:text('held')==='1'}}/>
}
