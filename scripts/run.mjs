// Starts the web app and the separate reminder worker, forwards shutdown, and never resets saved data.
import {spawn,spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
const mode=process.argv[2]==='dev'?'dev':'demo',port=process.env.PORT||'3000',host=process.env.HOST||'127.0.0.1'
const env={...process.env,NODE_ENV:mode==='dev'?'development':'production',NEXT_TELEMETRY_DISABLED:'1'}
const node=process.execPath,tsx=['--import','tsx'],next='node_modules/next/dist/bin/next'
const step=(label,args)=>{const r=spawnSync(node,args,{stdio:'inherit',env});if(r.status){console.error(label+' failed. Nothing was started.');process.exit(r.status??1)}}
if(env.LIVE_MODE==='true'||(env.PAYMENTS??'simulator')!=='simulator'||(env.DELIVERY??'inbox')!=='inbox'){console.error('DuePilot refused to start. Only PAYMENTS=simulator and DELIVERY=inbox are supported. No live mode exists.');process.exit(1)}
step('Preparation',[...tsx,'scripts/setup.ts'])
if(mode==='demo'&&!existsSync('.next/BUILD_ID')){console.log('Building the app once…');step('Build',[next,'build','--webpack'])}
let closing=false
const children=[]
function start(name,args){
 const child=spawn(node,args,{stdio:'inherit',env})
 children.push(child)
 child.on('exit',code=>{
 if(closing)return
 if(name==='Worker'){console.error('Worker stopped. Records stay readable. Restarting it in 2 seconds.');setTimeout(()=>closing||start(name,args),2000);return}
 console.error(name+' stopped.');stop(code??1)
 })
}
function stop(code=0){if(closing)return;closing=true;for(const c of children)if(c.exitCode===null)c.kill();setTimeout(()=>process.exit(code),600)}
for(const s of ['SIGINT','SIGTERM','SIGBREAK'])process.on(s,()=>stop())
start('App',[next,mode==='dev'?'dev':'start',...(mode==='dev'?['--webpack']:[]),'-H',host,'-p',port])
start('Worker',[...tsx,'worker/main.ts'])
const url='http://'+host+':'+port
for(let i=0;i<90&&!closing;i++){
 await new Promise(r=>setTimeout(r,700))
 try{const {data}=await(await fetch(url+'/api/v1/health')).json();if(data.worker==='running'){console.log('\nDuePilot is ready: '+url+'\nApp: running   Worker: running   Payments: simulated   Messages: internal inbox only\nPress Ctrl+C to stop.\n');break}}catch{}
}
