// Proves the README path: copies only the files that would be committed, installs from the lockfile, starts the demo,
// walks the judge path over HTTP, stops the process and checks that the last result is still there after a restart.
import {spawn,spawnSync} from 'node:child_process'
import {cpSync,existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'duepilot-fresh-')),port='3219',base='http://127.0.0.1:'+port+'/api/v1/',started=Date.now()
const env={...process.env,PORT:port,NEXT_TELEMETRY_DISABLED:'1'};for(const k of Object.keys(env))if(/^DUEPILOT_/.test(k))delete env[k]
const log=(...a)=>console.log(((Date.now()-started)/1000).toFixed(0).padStart(4)+' s ',...a)
let child
function stop(){if(!child||child.exitCode!==null)return;if(process.platform==='win32')spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});else child.kill('SIGTERM')}
async function start(){
 let out='';child=spawn(process.execPath,['scripts/run.mjs','demo'],{cwd:dir,env});child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d)
 for(let i=0;i<240;i++){if(/DuePilot is ready/.test(out))return;if(child.exitCode!==null)break;await new Promise(r=>setTimeout(r,500))}
 throw new Error('The demo did not start.\n'+out.slice(-1500))
}
const jar={}
async function call(path,body){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',origin:'http://127.0.0.1:'+port,cookie:Object.entries(jar).map(e=>e.join('=')).join('; ')},body:body===undefined?undefined:JSON.stringify(body)})
 for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');jar[k]=v}
 const j=await r.json();assert.ok(r.ok,path+' '+JSON.stringify(j));return j.data
}
let status='failed',note=''
try{
 const files=spawnSync('git',['ls-files','-co','--exclude-standard','-z'],{encoding:'utf8'}).stdout.split('\0').filter(f=>f&&existsSync(f))
 for(const f of files){mkdirSync(dirname(join(dir,f)),{recursive:true});cpSync(f,join(dir,f))}
 log(files.length+' files copied')
 const npm=process.platform==='win32'?process.execPath.replace(/node\.exe$/i,'node_modules/npm/bin/npm-cli.js'):'npm',args=['ci','--prefer-offline','--no-audit','--no-fund']
 const i=spawnSync(process.platform==='win32'?process.execPath:npm,process.platform==='win32'?[npm,...args]:args,{cwd:dir,env,encoding:'utf8'});assert.equal(i.status,0,i.stderr);log('installed from the lockfile')
 await start();log('built and running')
 await call('demo/sessions',{mode:'sample'})
 const opening=await call('collections')
 assert.equal(opening.total,14200000)
 assert.equal(opening.ordering,'model','The checked-in model did not load')
 assert.deepEqual(opening.candidates.map(i=>i.ref),['DP-1047','DP-1042','DP-1046','DP-1045'])
 log('frozen model loaded, recommended order verified')
 const p=await call('invoices/DP-1042/reminder-preview',{slotKeys:['early4','first']});await call('invoices/DP-1042/schedules',{previewId:p.previewId,requestKey:crypto.randomUUID()});await call('demo/advance',{minutes:30})
 let items=[];for(let n=0;n<40&&!items.length;n++){await new Promise(r=>setTimeout(r,250));items=(await call('inbox')).items}
 assert.equal(items.length,1);log('the separate worker delivered one message')
 await call('inbox/'+items[0].id+'/open',{});const a=await call('buyer/intents',{method:'UPI'}),intent=a.id
 assert.equal((await call('collections')).total,14200000);await call('simulator/intents/'+intent+'/outcomes',{outcome:'confirmed'});assert.equal((await call('collections')).total,9920000);log('payment confirmed, balance 99,200')
 stop();await new Promise(r=>setTimeout(r,1500));await start()
 const c=await call('collections');assert.equal(c.total,9920000);assert.equal((await call('inbox')).items.length,1);log('restarted, nothing lost and nothing repeated')
 status='passed';note='A clean copy installed, built, ran the judge path and kept its records after a restart.'
}catch(e){note=String(e.message??e).slice(0,600);console.error(e);process.exitCode=1}
finally{stop();await new Promise(r=>setTimeout(r,1500));try{rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:400})}catch{console.log('Left behind: '+dir)}}
mkdirSync('output',{recursive:true});writeFileSync('output/fresh.json',JSON.stringify({status,note,build:existsSync('.next/BUILD_ID')?readFileSync('.next/BUILD_ID','utf8').trim():null,seconds:Math.round((Date.now()-started)/1000),finished:new Date().toISOString()}));log(status)
