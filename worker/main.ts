import {run,connection} from '../server/db'
import {tick} from '../server/jobs'
let busy=false
function poll(){if(busy)return;busy=true;try{tick()}catch{console.error('Worker unavailable. Retrying.')}finally{busy=false}}
connection()
poll()
console.log('Internal inbox worker ready')
const loop=setInterval(poll,750)
const cleanup=setInterval(()=>{try{
 for(const table of ['staff','payer','draft'])run('DELETE FROM '+table+' WHERE expires<?',Date.now())
 run("DELETE FROM throttle WHERE bucket NOT LIKE ?",Math.floor(Date.now()/60000)+':%')
 }catch{console.warn('Cleanup deferred')}},60000)
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{clearInterval(loop);clearInterval(cleanup);connection().close();process.exit(0)})
