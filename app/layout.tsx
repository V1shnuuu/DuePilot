import '@fontsource-variable/source-sans-3/wght.css'
import '@fontsource-variable/source-serif-4/opsz.css'
import './globals.css'
import type {Metadata,Viewport} from 'next'
export const metadata:Metadata={title:{default:'DuePilot',template:'%s · DuePilot'},description:'Know whom to follow up with before an invoice goes late. A sandbox for small suppliers.',robots:{index:false}}
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#F6F4ED'}
export default function Root({children}:{children:React.ReactNode}){return <html lang="en-IN"><body>{children}</body></html>}
