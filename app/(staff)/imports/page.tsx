import type {Metadata} from 'next'
import Imports from '../../../components/Imports'
import {current} from '../../session'
export const metadata:Metadata={title:'Import invoices'}
export default async function Page(){await current();return <Imports/>}
