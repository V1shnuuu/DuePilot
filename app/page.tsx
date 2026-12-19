import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {STAFF,staff} from '../server/session'
import Start from '../components/Start'
export default async function Entry(){
 if(staff((await cookies()).get(STAFF)?.value))redirect('/collections')
 return <Start/>
}
