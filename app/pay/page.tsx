import type {Metadata} from 'next'
import Pay,{Inactive} from '../../components/Pay'
import {buyerToken} from '../session'
import {config,tx} from '../../server/db'
import {buyerView,payer} from '../../server/payments'
import {Problem} from '../../domain/core'
export const metadata:Metadata={title:{absolute:'Test invoice · Harborline Industrial Supplies'}}
function read(token:string){try{return JSON.parse(JSON.stringify(tx(()=>buyerView(payer(token)),false)))}catch(e){if(e instanceof Problem)return null;throw e}}
/** Reads the buyer cookie only. A staff session in the same browser changes nothing here. */
export default async function Page(){
 config()
 const token=await buyerToken()
 const bill=token?read(token):null
 return bill?<Pay first={bill}/>:<Inactive/>
}
