import {z} from 'zod'
import {median} from './core'
const vector=z.array(z.number().finite()).length(8)
export const features=['log_matured','smoothed','recent','delay','log_open','term','log_ratio','delay_missing']
export const schema=z.object({version:z.literal('issue-v1'),order:z.array(z.string()).refine(a=>JSON.stringify(a)===JSON.stringify(features)),prior:z.number().min(0).max(1),fill:vector,mean:vector,scale:vector.refine(a=>a.every(n=>n>0)),weights:vector,offset:z.number(),threshold:z.number().min(0).max(1),enabled:z.boolean(),calibrated:z.literal(false),seed:z.number(),windows:z.record(z.string(),z.string())}).strict()
export type Model=z.infer<typeof schema>
export type History={ref:string,due:string,face:number,late:boolean,delay:number|null}
export function transform(history:History[],term:number,face:number,older:number,prior:number){
 const n=history.length,late=history.filter(r=>r.late).length,recent=history.slice(-3).filter(r=>r.late).length
 const typical=n?median(history.map(r=>r.face)):null
 const delays=history.flatMap(r=>r.delay===null?[]:[r.delay])
 const delay=delays.length?median(delays):null
 const x=[Math.log1p(n),(late+5*prior)/(n+5),n?recent/Math.min(n,3):null,delay,Math.log1p(older),term,typical?Math.max(-2,Math.min(2,Math.log(face/typical))):null,Number(delay===null)]
 return {x,n,late,recent,delay,typical,history}
}
export function infer(m:Model,x:(number|null)[]){
 const contributions=x.map((v,i)=>((v??m.fill[i])-m.mean[i])/m.scale[i]*m.weights[i])
 const logit=contributions.reduce((s,v)=>s+v,m.offset)
 if(!Number.isFinite(logit))throw new Error('Invalid model output')
 const score=logit>=0?1/(1+Math.exp(-logit)):Math.exp(logit)/(1+Math.exp(logit))
 return {score,logit,contributions}
}
