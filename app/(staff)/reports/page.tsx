import {load} from '../../session'
import {reportData} from '../../../server/reports'
import Reports from '../../../components/Reports'
export const metadata={title:'Receivables report'}
export default async function Page(){
 const data=await load(s=>reportData(s.t))
 return <Reports key={data.scope} data={data}/>
}
