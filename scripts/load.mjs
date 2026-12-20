// Larger-book check: 400 buyers, 3,000 paid and 5,000 open invoices, through the real server, worker and browser.
// Local numbers from one machine. They say whether the app stays usable, not how fast a hosted copy would be.
import {chromium} from '@playwright/test'
import {spawn,spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join} from 'node:path'
const port='3223',base='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'duepilot-load-')),server=spawn(process.execPath,['scripts/run.mjs','demo'],{env:{...process.env,PORT:port,DUEPILOT_DB:join(dir,'load.sqlite')}});let out='';server.stdout.on('data',d=>out+=d);server.stderr.on('data',d=>out+=d)
for(let i=0;i<120&&!/DuePilot is ready/.test(out);i++)await new Promise(r=>setTimeout(r,500))
const times={},clock=async(name,f,n=1)=>{const all=[];let r;for(let i=0;i<n;i++){const t=performance.now();r=await f(i);all.push(performance.now()-t)}all.sort((a,b)=>a-b);times[name]=Math.round(all[Math.floor(all.length/2)]);return r}
const iso=n=>new Date(Date.UTC(2026,0,1)+n*86400000).toISOString().slice(0,10),head='invoice_ref,customer_ref,customer_name,issue_date,due_date,currency,amount,contact_alias',buyer=i=>`C${i%400},Buyer ${i%400} Trading`
let browser
try{
 if(!/DuePilot is ready/.test(out))throw new Error(out.slice(-800))
 browser=await chromium.launch();const c=await browser.newContext({viewport:{width:1440,height:960}}),page=await c.newPage()
 const post=async(p,o)=>{const r=await page.request.post(base+'/api/v1/'+p,{timeout:60000,...o}),j=await r.json();if(!r.ok())throw new Error(p+' '+JSON.stringify(j).slice(0,400));return j.data}
 await post('demo/sessions',{data:{mode:'empty'}})
 const load=async(name,text,history)=>{const p=await clock('Preview '+name,()=>post('imports/preview',{multipart:{file:{name:'x.csv',mimeType:'text/csv',buffer:Buffer.from(text)},history:String(history),mapping:'{}'}}));return clock('Commit '+name,()=>post('imports/'+p.previewId+'/commit',{data:{acceptedOnly:true,requestKey:crypto.randomUUID()}}))}
 const paid=await load('3,000 paid',[head+',paid_amount,paid_date',...Array.from({length:3000},(_,i)=>{const d=i%300,a=(1000+i*7%9000)+'.00';return `H${i},${buyer(i)},${iso(d)},${iso(d+14)},INR,${a},,${a},${iso(Math.min(340,d+14+(i*13%9)-4))}`})].join('\n'),true)
 const done=await load('5,000 open',[head,...Array.from({length:5000},(_,i)=>`N${i},${buyer(i)},${iso(330+i%10)},${iso(340+i%40)},INR,${1000+i*37%90000}.50,`)].join('\n'),false)
 if(paid.inserted!==3000||done.inserted!==5000)throw new Error(`Expected 3000 paid and 5000 open. Imported ${paid.inserted} and ${done.inserted}.`)
 const get=p=>async()=>{const r=await page.request.get(base+'/api/v1/'+p);if(!r.ok())throw new Error(p+' '+r.status());return r.body()}
 const list=await clock('GET collections',get('collections'),5);await clock('GET invoices, search',get('invoices?q=N49'),5);await clock('GET one invoice',get('invoices/N4999'),5);await clock('GET one buyer',get('customers/C7'),5)
 await clock('Open Collections',async()=>{await page.goto(base+'/collections');await page.getByTestId('outstanding').waitFor()},3)
 const rows=await page.locator('[data-ref]').count()
 if(rows!==50||JSON.parse(list).data.count!==5000)throw new Error(`Expected 50 rendered rows and 5000 open. Saw ${rows} and ${JSON.parse(list).data.count}.`)
 await clock('Search as typed, until filtered',async i=>{await page.getByLabel('Search invoices').fill('N499'+i);await page.waitForFunction(q=>{const a=[...document.querySelectorAll('[data-ref]')];return a.length===1&&a[0].dataset.ref===q&&a[0].getClientRects().length>0},'N499'+i);await page.evaluate(()=>new Promise(requestAnimationFrame))},3)
 await clock('Clear search',async()=>{await page.getByRole('button',{name:'Clear search'}).first().click();await page.waitForFunction(n=>document.querySelectorAll('[data-ref]').length>=n,rows)},1)
 console.log(JSON.stringify({inserted:done.inserted,payloadKB:Math.round(list.length/1024),rowsDrawn:rows}));console.table(times)
 const slow=Object.entries(times).filter(([k,v])=>v>(/Preview|Commit/.test(k)?8000:/Open/.test(k)?3000:1000));if(slow.length){console.log('Over the limit: '+slow.map(x=>x.join(' ')+' ms').join(', '));process.exitCode=1}
 mkdirSync('output',{recursive:true});writeFileSync('output/load.json',JSON.stringify({cpu:cpus()[0].model.trim(),threads:cpus().length,node:process.version,invoices:8000,buyers:400,rowsDrawn:rows,payloadKB:Math.round(list.length/1024),milliseconds:times},null,1))
}catch(e){console.error(e);process.exitCode=1}
finally{await browser?.close();if(process.platform==='win32')spawnSync('taskkill',['/PID',String(server.pid),'/T','/F'],{stdio:'ignore'});else server.kill('SIGTERM');await new Promise(r=>setTimeout(r,1200));try{rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:300})}catch{console.log('Left behind: '+dir)}}
