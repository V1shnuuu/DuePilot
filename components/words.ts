export {money,clockLabel,dateLabel} from '../domain/core'
export const plural=(n:number,s:string)=>n+' '+s+(n===1?'':'s')
const places=['zeroth','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth']
export const place=(n:number)=>places[n]??n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]??'th')
const counts=['no','one','two','three','four','five','six','seven','eight','nine','ten']
export const count=(n:number)=>counts[n]??String(n)
