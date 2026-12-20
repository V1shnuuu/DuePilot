import {buyerToken} from '../../session'
import {buyerView,payer} from '../../../server/payments'
import {config,tx} from '../../../server/db'
import {Problem} from '../../../domain/core'
import Pay,{Inactive} from '../../../components/Pay'

export const metadata={title:{absolute:'Test invoice · Harborline Industrial Supplies'}}

export default async function Page({params}:{params:Promise<{view:string}>}){
 config()
 const [{view},token]=await Promise.all([params,buyerToken()])
 if(!token)return <Inactive/>
 let bill
 try{
  bill=tx(()=>buyerView(payer(token,view)),false)
 }catch(e){
  if(e instanceof Problem)return <Inactive/>
  throw e
 }
 return <Pay key={view} first={JSON.parse(JSON.stringify(bill))}/>
}
