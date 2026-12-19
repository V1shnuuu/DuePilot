import type {Metadata} from 'next'
import Inbox from '../../../components/Inbox'
import {load} from '../../session'
import {inbox} from '../../../server/view'
export const metadata:Metadata={title:'Sandbox inbox'}
export default async function Page(){return <Inbox data={await load(s=>inbox(s.t))}/>}
