import type {Metadata} from 'next'
import {redirect} from 'next/navigation'
import {Inactive} from '../../components/Pay'
import {buyerToken} from '../session'
import {config,tx} from '../../server/db'
import {payer,viewId} from '../../server/payments'
import {Problem} from '../../domain/core'
export const metadata:Metadata={title:{absolute:'Test invoice · Harborline Industrial Supplies'}}
/** Reads the buyer cookie only. A staff session in the same browser changes nothing here. */
export default async function Page(){
 config()
 const token=await buyerToken()
 if(!token)return <Inactive/>
 let view:string
 try{view=tx(()=>viewId(payer(token).grantId),false)}
 catch(e){if(e instanceof Problem)return <Inactive/>;throw e}
 redirect('/pay/'+view)
}
