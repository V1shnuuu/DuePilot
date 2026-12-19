import Shell from '../../components/Shell'
import {load} from '../session'
import {workspace} from '../../server/db'
import {upcoming} from '../../server/view'
export default async function StaffLayout({children}:{children:React.ReactNode}){
 const w=await load(s=>{const t=workspace(s.t);return {role:s.role,now:t.clock as number,rev:t.rev as number,next:upcoming(s.t),mode:t.mode as string}})
 return <Shell {...w}>{children}</Shell>
}
