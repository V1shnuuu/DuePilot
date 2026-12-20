import type {Metadata} from 'next'
import Settings from '../../../components/Settings'
import {load} from '../../session'
import {policy} from '../../../server/jobs'
import {templates} from '../../../server/commands'
import {workspace} from '../../../server/db'
import {model} from '../../../server/book'
import {view} from '../../../server/sequence'
import FollowUp from '../../../components/FollowUp'
import {dateLabel} from '../../../domain/core'
export const metadata:Metadata={title:'Settings'}
export default async function Page(){
 const x=await load(s=>{const p=policy(s.t);return {p:{opens:p.opens,closes:p.closes,slot:p.slot,paused:!!p.paused,rev:p.rev},owner:s.role==='owner',mode:workspace(s.t).mode as string,follow:view(s.t)}}),until=model?.windows.train??''
 return <Settings followUp={<FollowUp data={x.follow} owner={x.owner}/>} policy={x.p} owner={x.owner} mode={x.mode} templates={templates()} model={model?{version:model.version,enabled:model.enabled,cutoff:until?dateLabel(until)+' '+until.slice(0,4):'the cutoff'}:null}/>
}
