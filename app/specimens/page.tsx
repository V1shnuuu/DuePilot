import type {Metadata} from 'next'
import {readFileSync} from 'node:fs'
import Specimens from '../../components/Specimens'
export const metadata:Metadata={title:'Style guide'}
export const dynamic='force-static'
const light=(hex:string)=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
const ratio=(a:string,b:string)=>{const [x,y]=[light(a),light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
/** Contrast is computed from the stylesheet itself, so this page cannot drift from the product. */
export default function Page(){
 const css=readFileSync('app/globals.css','utf8'),raw=Object.fromEntries([...css.matchAll(/--raw-([\w-]+):(#[0-9A-F]{6})/gi)].map(m=>[m[1],m[2]])),name=Object.fromEntries([...css.matchAll(/--([\w-]+):var\(--raw-([\w-]+)\)/g)].map(m=>[m[1],raw[m[2]]]))
 const pairs:[string,string,string,number][]=[['Text','ink','canvas',4.5],['Secondary text','ink-soft','canvas',4.5],['Small labels','ink-muted','canvas',4.5],['Links and buttons','action','surface',4.5],['Pending','pending','pending-bg',4.5],['Critical','critical','critical-bg',4.5],['Positive','action','positive-bg',4.5],['Control border','control','surface',3],['Focus ring','focus','canvas',3]]
 return <Specimens pairs={pairs.map(([use,a,b,need])=>({use,fore:name[a],back:name[b],a,b,ratio:ratio(name[a],name[b]),need}))}/>
}
