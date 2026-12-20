// Records the real demo, from a fresh database and the current build, with captions burned in below the app.
// The recording stops with an error if any amount on screen is not the expected one. Silent: narration is for the team.
import {chromium,expect} from '@playwright/test'
import {spawn,spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const port='3221',base='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'duepilot-film-')),frames=join(dir,'frames');mkdirSync(frames)
const report=JSON.parse(readFileSync('artifacts/report.json','utf8')),pc=k=>(report.test.budget['5+'].stats[k].precision*100).toFixed(1)+'%'
const server=spawn(process.execPath,['scripts/run.mjs','demo'],{env:{...process.env,PORT:port,DUEPILOT_DB:join(dir,'film.sqlite')}});let out='';server.stdout.on('data',d=>out+=d);server.stderr.on('data',d=>out+=d)
for(let i=0;i<120&&!/DuePilot is ready/.test(out);i++)await new Promise(r=>setTimeout(r,500))
const stop=()=>{if(process.platform==='win32')spawnSync('taskkill',['/PID',String(server.pid),'/T','/F'],{stdio:'ignore'});else server.kill('SIGTERM')}
let browser
try{
 if(!/DuePilot is ready/.test(out))throw new Error('The demo did not start.\n'+out.slice(-800))
 browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1440,height:810},locale:'en-IN',reducedMotion:'no-preference'}),page=await context.newPage()
 await context.addInitScript(()=>{
  // The buyer page normally opens in a new tab. One tab keeps the film in one frame.
  window.open=()=>({opener:null,location:{set href(u){window.location.assign(u)}}})
  const dot=()=>{const d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:fixed;z-index:99999;width:22px;height:22px;margin:-11px 0 0 -11px;border:2.5px solid #865010;border-radius:50%;pointer-events:none;left:-40px;top:0';document.documentElement.append(d);addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'},true);addEventListener('mousedown',()=>{d.style.background='#86501055'},true);addEventListener('mouseup',()=>{d.style.background=''},true)}
  if(document.documentElement)dot();else addEventListener('DOMContentLoaded',dot)
 })
 const cdp=await context.newCDPSession(page),shots=[];let zero=0
 cdp.on('Page.screencastFrame',f=>{const n=String(shots.length).padStart(5,'0')+'.jpg';writeFileSync(join(frames,n),Buffer.from(f.data,'base64'));shots.push([n,f.metadata.timestamp]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})})
 const now=()=>Date.now()/1000,cues=[],wait=ms=>page.waitForTimeout(ms)
 async function say(text,doing){const from=now(),hold=Math.max(3.2,text.split(/\s+/).length*.34+.6);await doing?.();const left=hold-(now()-from);if(left>0)await wait(left*1000);cues.push([from,now(),text])}
 async function click(l){await l.scrollIntoViewIfNeeded();const b=await l.boundingBox();await page.mouse.move(b.x+Math.min(b.width/2,140),b.y+b.height/2,{steps:16});await wait(260);await l.click({position:{x:Math.min(b.width/2,140),y:b.height/2}})}
 const button=(name,at=page)=>at.getByRole('button',{name}),total=page.getByTestId('outstanding'),row=n=>page.getByRole('table',{name:'Invoices to follow up'}).getByRole('link',{name:n,exact:true}),panel=page.getByRole('complementary'),dialog=page.getByRole('dialog')
 const down=async(y,at)=>{const b=await at.boundingBox();await page.mouse.move(b.x+b.width/2,Math.min(700,Math.max(120,b.y+200)),{steps:8});for(let i=0;i<8;i++){await page.mouse.wheel(0,y/8);await wait(45)}}

 await page.goto(base);await page.evaluate(()=>document.fonts.ready);await wait(600)
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1440,maxHeight:810});zero=now()
 await say('This is DuePilot, running locally with a fictional distributor. No real message or payment leaves it.')
 await say('₹1,42,000 is open across eight invoices. Who needs a conversation before Friday?',async()=>{await click(button('Open sample business'));await expect(total).toHaveText('₹1,42,000')})
 await say('Ashwood Bearings and Cove Labels owe ₹63,800 between them on Friday.',async()=>{await click(page.getByRole('group',{name:'Filter by due date'}).getByRole('button',{name:/Fri 18 Dec, ₹63,800/}))})
 await say('Ashwood paid three of its last five invoices late. These are the five records behind that sentence.',async()=>{await click(row('Ashwood Bearings'));await expect(panel.getByRole('heading',{name:'Ashwood Bearings'})).toBeVisible();await wait(900);await click(panel.getByText('View five invoices'));const records=panel.getByRole('table',{name:/Earlier invoices for Ashwood/});await expect(records.locator('tbody tr')).toHaveCount(5);await records.evaluate(e=>e.scrollIntoView({block:'center',behavior:'smooth'}));await expect(records).toBeInViewport({ratio:0.99})})
 await say('Cove is a first-time buyer. Without enough history for an estimate, DuePilot leaves this decision to the operator.',async()=>{await click(row('Cove Labels'));await expect(panel.getByRole('heading',{name:'Cove Labels'})).toBeVisible()})
 await say('Using payment history moves Ashwood from third to second. A promise or a dispute keeps a buyer off this list.',async()=>{await click(button(/^Clear/).first());await click(button('Compare ordering'));await expect(page.getByText('From third to second')).toBeVisible()})
 await say('Before anything is sent, the operator reads the exact message and both times. The second moved off a weekend.',async()=>{await click(button('Compare ordering'));await click(page.getByRole('link',{name:'Review reminder, Ashwood Bearings DP-1042'}));await expect(button('Approve 2 reminders',dialog)).toBeVisible()})
 await say('Approved. The sample clock moves to 10:30, and a separate worker checks everything again before delivering one message.',async()=>{await click(button('Approve 2 reminders',dialog));await expect(dialog.getByText(/^Reminders scheduled for/)).toBeVisible();await wait(1100);await click(button('Done',dialog));await click(button('Advance 30 min'));await expect(page.getByTestId('run-summary')).toContainText('The worker checked 1 reminder.')})
 await say('The message is in an internal inbox. It never left this computer.',async()=>{await click(page.getByRole('link',{name:'Inbox (internal)'}));await expect(page.getByText('Hello Ashwood Bearings, Harborline Industrial Supplies here.')).toBeVisible()})
 await say('The buyer sees one bill, and can pay, promise a date, or report a problem.',async()=>{await click(button('Review test invoice, DP-1042'));await expect(button('Start test payment')).toBeVisible()})
 await say('The payment has a reference. While confirmation is pending, the balance stays exactly the same.',async()=>{await click(button('Start test payment'));await expect(page.getByText('Payment reference')).toBeVisible()})
 await say('Only a confirmed test event creates a receipt.',async()=>{await click(button('Simulate successful test payment'));await expect(page.getByText('TEST RECEIPT',{exact:true})).toBeVisible()})
 await say('Back at the supplier, the open balance fell once, by ₹42,800, to ₹99,200. The later reminder is cancelled.',async()=>{await page.goto(base+'/collections');await expect(total).toHaveText('₹99,200');await expect(page.getByTestId('settled')).toContainText('1 upcoming reminder cancelled')})
 await say('Replaying the same payment event leaves the balance at ₹99,200. The receipt counts only once.',async()=>{await click(page.getByRole('link',{name:'View payment history'}));const b=button('Replay the same event',panel);await expect(b).toBeVisible();await click(b);const replay=panel.getByText('Outstanding balance before and after: ₹99,200.');await expect(replay).toBeVisible();await replay.scrollIntoViewIfNeeded();await expect(replay).toBeInViewport()})
 await say('Does the order help? On synthetic test data, five daily picks found late invoices '+pc('model')+' of the time, against '+pc('calendar')+' by due date.',async()=>{await click(page.getByRole('link',{name:'Model evidence'}));await expect(page.getByRole('heading',{name:'If you could contact five buyers a day'})).toBeVisible()})
 await say('Against payment history alone the gain is unclear, and the model loses when habits reverse. Both results are shown.',async()=>{await down(420,page.getByRole('main'))})
 await say('Next comes a pilot with businesses that agree to it, to learn whether this saves time and shortens payment delays.',async()=>{await click(page.getByRole('link',{name:'Collections',exact:true}));await expect(total).toHaveText('₹99,200')})
 await page.mouse.move(5,400);await wait(400);const end=now();await cdp.send('Page.stopScreencast');await wait(200)

 const t=s=>{const ms=Math.max(0,Math.round(s*1000)),p=(n,l=2)=>String(n).padStart(l,'0');return p(Math.floor(ms/3600000))+':'+p(Math.floor(ms/60000)%60)+':'+p(Math.floor(ms/1000)%60)+'.'+p(ms%1000,3)}
 const vtt='WEBVTT\n\n'+cues.map(([a,b,x],i)=>(i+1)+'\n'+t(a-zero)+' --> '+t(Math.min(b,cues[i+1]?.[0]??b)-zero-.04)+'\n'+x+'\n').join('\n')
 writeFileSync(join(dir,'captions.vtt'),vtt);writeFileSync('submission/captions.vtt',vtt)
 const first=Math.min(zero,shots[0][1]),list=shots.map(([n,at],i)=>`file 'frames/${n}'\nduration ${Math.max(.001,(shots[i+1]?.[1]??end)-(i?at:first)).toFixed(4)}`).join('\n')+`\nfile 'frames/${shots.at(-1)[0]}'\n`
 writeFileSync(join(dir,'list.txt'),list)
 const py=process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python',ff=spawnSync(py,['-c','import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())'],{encoding:'utf8'}).stdout.trim(),target=resolve('submission/walkthrough.mp4')
 const style="FontName=Segoe UI,FontSize=8.4,PrimaryColour=&H00ED F4F6,Outline=0,Shadow=0,BorderStyle=1,Alignment=2,MarginV=8,MarginL=12,MarginR=12".replace('ED F4','EDF4')
 const r=spawnSync(ff,['-y','-f','concat','-safe','0','-i','list.txt','-vf',`scale=1440:810:flags=lanczos,pad=1440:910:0:0:0x152C27,subtitles=captions.vtt:force_style='${style}',fps=25,format=yuv420p`,'-c:v','libx264','-preset','medium','-crf','17','-movflags','+faststart',target],{cwd:dir,encoding:'utf8'})
 if(r.status)throw new Error(r.stderr.slice(-1500))
 mkdirSync('output',{recursive:true});const seconds=Math.round(end-zero);writeFileSync('output/record.json',JSON.stringify({status:'passed',build:readFileSync('.next/BUILD_ID','utf8').trim(),seconds,cues:cues.length,finished:new Date().toISOString()}))
 console.log('submission/walkthrough.mp4 · '+seconds+' s · '+cues.length+' captions · '+shots.length+' frames')
}catch(e){console.error(e);process.exitCode=1}
finally{await browser?.close();stop();await new Promise(r=>setTimeout(r,1200));try{rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:300})}catch{console.log('Left behind: '+dir)}}
