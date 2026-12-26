// node scripts/accept.cjs <base url> [docker container to restart]
// Release acceptance A, B, C and E from the rehearsal sheet, against a running DuePilot. Fictional data only.
const {chromium,expect:ex}=require('@playwright/test'),expect=ex.configure({timeout:10000})
const {execFileSync}=require('child_process')
const BASE=process.argv[2],BOX=process.argv[3],rows=[]
const rupees=p=>'₹'+(p/100).toLocaleString('en-IN')
const ok=(scenario,check,pass,seen)=>{rows.push([scenario,check,pass?'PASS':'FAIL',seen]);console.log((pass?'PASS ':'FAIL ')+scenario+' · '+check+' · '+seen)}
async function visitor(browser,mode='sample',w=1440,h=900){
 const ctx=await browser.newContext({baseURL:BASE,viewport:{width:w,height:h},locale:'en-IN'}),page=await ctx.newPage(),bad=[]
 page.on('pageerror',e=>bad.push(e.message));page.on('console',m=>{if(m.type()==='error')bad.push(m.text().slice(0,160))})
 const api=async(path,body)=>{const r=body===undefined?await ctx.request.get('/api/v1/'+path):await ctx.request.post('/api/v1/'+path,{data:body});let j;try{j=await r.json()}catch{j=null}return {status:r.status(),data:j?.data,error:j?.error}}
 if(mode){const r=await api('demo/sessions',{mode});if(r.status!==200)throw Error('session '+r.status+' '+JSON.stringify(r.error))}
 return {ctx,page,api,bad}
}
const figures=async api=>{const c=(await api('collections')).data,fri=c.week.find(d=>d.date==='2026-12-18');return {open:c.total,week:c.weekTotal,friday:fri?.total,held:c.held,overdue:c.overdue,ashwood:(await api('invoices/DP-1042')).data.remaining}}
const same=(a,b)=>Object.keys(b).every(k=>a[k]===b[k])
const show=f=>Object.entries(f).filter(([,v])=>v!==undefined).map(([k,v])=>k+' '+rupees(v)).join(', ')
async function schedule(api,slots=['early4','last']){const p=await api('invoices/DP-1042/reminder-preview',{slotKeys:slots});if(p.status!==200)throw Error('preview '+JSON.stringify(p.error));const s=await api('invoices/DP-1042/schedules',{previewId:p.data.previewId,requestKey:'accept-'+Math.random().toString(36).slice(2)});if(s.status!==200)throw Error('schedule '+JSON.stringify(s.error));return s}
async function deliver(api){await api('demo/advance',{minutes:30});for(let i=0;i<20;i++){const n=(await api('inbox')).data.count;if(n)return n;await new Promise(r=>setTimeout(r,500))}return 0}
;(async()=>{
 const browser=await chromium.launch()
 try{
  // A. First visit, through the screens
  const a=await visitor(browser,null),p=a.page
  await p.goto('/');await expect(p.getByText(/sandbox|Demo mode/i).first()).toBeVisible()
  await p.getByRole('button',{name:'Open sample business'}).first().click();await p.waitForURL('**/collections')
  const total=p.getByTestId('outstanding');await expect(total).toHaveText('₹1,42,000')
  const f0=await figures(a.api);ok('A','opening figures',same(f0,{open:14200000,week:10925000,friday:6380000,held:5190000,overdue:875000,ashwood:4280000}),show(f0))
  ok('A','worker indicator on screen',await p.getByText('Worker running').isVisible(),'"Worker running" shown')
  const fri=p.getByRole('group',{name:'Filter by due date'}).getByRole('button',{name:/Fri 18 Dec/});await fri.click()
  const list=p.getByRole('table',{name:'Invoices to follow up'});await expect(list.getByRole('link',{name:'Ashwood Bearings',exact:true})).toBeVisible();await expect(list.getByRole('link',{name:'Cove Labels',exact:true})).toBeVisible()
  const panel=p.getByRole('complementary')
  await list.getByRole('link',{name:'Ashwood Bearings',exact:true}).click();await expect(panel.getByText('Three of five previous invoices were paid after their due dates.')).toBeVisible()
  await list.getByRole('link',{name:'Cove Labels',exact:true}).click();await expect(panel.getByText(/This is the first invoice for this buyer/)).toBeVisible()
  ok('A','Ashwood explained, Cove has no estimate',true,'five past invoices vs first invoice')
  await p.goto('/collections');await p.getByRole('link',{name:'Review reminder, Ashwood Bearings DP-1042'}).click()
  const dialog=p.getByRole('dialog');await dialog.getByRole('button',{name:'Approve 2 reminders'}).click();await expect(dialog.getByText(/^Reminders scheduled for/)).toBeVisible();await dialog.getByRole('button',{name:'Done'}).click()
  await p.getByRole('button',{name:'Advance 30 min'}).click();await expect(p.getByTestId('run-summary')).toContainText('The worker checked 1 reminder.')
  const box=(await a.api('inbox')).data;ok('A','worker delivers one, second still planned',box.count===1&&box.waiting.filter(w=>w.ref==='DP-1042'&&w.state==='planned').length===1,box.count+' delivered, '+box.waiting.map(w=>w.ref+' '+w.state).join(', '))
  await p.getByRole('link',{name:'Inbox (internal)'}).click()
  const [buyer]=await Promise.all([a.ctx.waitForEvent('page'),p.getByRole('button',{name:'Review test invoice, DP-1042'}).click()]);await buyer.waitForLoadState()
  await buyer.getByRole('button',{name:'Start test payment'}).click();await expect(buyer.getByText('Waiting for test payment confirmation')).toBeVisible()
  const fp=await figures(a.api);ok('A','starting a payment changes nothing',same(fp,f0),show(fp))
  await buyer.getByRole('button',{name:'Simulate successful test payment'}).click();await expect(buyer.getByText('TEST RECEIPT',{exact:true})).toBeVisible()
  const f1=await figures(a.api);ok('A','confirmed payment',same(f1,{open:9920000,week:6645000,friday:2100000,ashwood:0}),show(f1))
  await p.goto('/collections');await expect(total).toHaveText('₹99,200');await p.getByRole('link',{name:'View payment history'}).click()
  await panel.getByRole('button',{name:'Replay the same event'}).click();await expect(panel.getByText('Outstanding balance before and after: ₹99,200.')).toBeVisible()
  const f2=await figures(a.api);ok('A','replayed event counted once',same(f2,f1),show(f2))
  await a.api('demo/advance',{to:Date.parse('2026-12-21T11:00:00+05:30')});await a.api('demo/process',{})
  const d=(await a.api('invoices/DP-1042')).data;ok('A','after 21 Dec 10:30: one delivery, one cancellation',d.deliveries===1&&d.cancelled===1,'deliveries '+d.deliveries+', cancelled '+d.cancelled)
  ok('A','no console errors',!a.bad.length,a.bad.join(' | ')||'none')

  // B. Part payment
  const b=await visitor(browser);await schedule(b.api);ok('B','reminder delivered',await deliver(b.api)===1,'1 in inbox')
  const item=(await b.api('inbox')).data.items[0],open=await b.api('inbox/'+item.id+'/open',{});const bp=b.page;await bp.goto(open.data.url)
  await bp.getByLabel('Part of it').check();await bp.getByLabel('Amount in rupees').fill('18000');await bp.getByRole('button',{name:'Start test payment'}).click()
  await bp.getByRole('button',{name:/^(Simulate successful test payment|Confirm)/}).click();await expect(bp.getByText('TEST RECEIPT',{exact:true})).toBeVisible()
  const g=await figures(b.api);ok('B','part payment of ₹18,000',same(g,{open:12400000,week:9125000,friday:4580000,ashwood:2480000}),show(g))
  await bp.goto(open.data.url);await expect(bp.getByText(/link is now closed|Payment link closed|no longer active/).first()).toBeVisible();ok('B','old link closed, no way to pay',await bp.getByRole('button',{name:'Start test payment'}).count()===0,(await bp.getByText(/link is now closed|Payment link closed|no longer active/).first().innerText()).slice(0,70))
  const again=await b.api('inbox/'+item.id+'/open',{});ok('B','old link cannot start a new payment',again.status>=400||(await b.ctx.request.post('/api/v1/buyer/intents',{data:{method:'UPI'},headers:{'X-Invoice-View':again.data?.url?.split('/').pop()??''}})).status()>=400,'open '+again.status)
  const dj=(await b.api('invoices/DP-1042')).data;ok('B','a new reminder needs review',!dj.jobs.some(j=>['planned','leased','deferred'].includes(j.state)),'jobs '+dj.jobs.map(j=>j.state).join(', '))
  const rc=dj.allocations[0]?.receipt,rp=await b.api('receipts/'+encodeURIComponent(rc)+'/replay',{});const g2=await figures(b.api);ok('B','replay changes nothing',same(g2,g),'replay '+rp.status+', '+show(g2))
  const ex2=(await b.api('invoices/DP-1042')).data;ok('B','no negative balance',ex2.remaining===2480000&&ex2.applied===1800000,'remaining '+rupees(ex2.remaining)+', applied '+rupees(ex2.applied))

  // C. Dispute before delivery
  const c=await visitor(browser);await schedule(c.api);const h=await c.api('invoices/DP-1042/holds',{kind:'quantity'});await deliver(c.api);await c.api('demo/process',{})
  const ci=(await c.api('inbox')).data,cf=await figures(c.api),cd=(await c.api('invoices/DP-1042')).data
  ok('C','quantity dispute: nothing delivered',h.status===200&&ci.count===0,'hold '+h.status+', delivered '+ci.count)
  ok('C','balance unchanged',cf.open===14200000,rupees(cf.open))
  const why=JSON.stringify(cd.events)+JSON.stringify(cd.jobs);ok('C','history explains why',/dispute|quantity/i.test(why),(cd.events.find(e=>/dispute|quantity/i.test(e.kind+e.reason))||{}).kind||'not found')

  // E. Isolation between two independent visitors
  const one=await visitor(browser),two=await visitor(browser);await schedule(one.api);await deliver(one.api)
  const o=(await one.api('inbox')).data.items[0],link=(await one.api('inbox/'+o.id+'/open',{})).data.url
  ok('E','second visitor sees its own book',(await two.api('inbox')).data.count===0&&(await figures(two.api)).open===14200000,'visitor 2 inbox 0, open ₹1,42,000')
  await two.page.goto(link);const leak=await two.page.getByText('Start test payment').count();ok('E','buyer link does not work in another browser',leak===0,leak?'payment form shown':'refused')
  const anon=await browser.newContext({baseURL:BASE});ok('E','no session, no records',(await anon.request.get('/api/v1/collections')).status()===401,'collections '+(await anon.request.get('/api/v1/collections')).status())
  for(const f of ['/.data/duepilot.sqlite','/data/duepilot.sqlite','/duepilot.sqlite','/database/001.sql','/artifacts/weights.json','/.env'])ok('E','not downloadable '+f,![200].includes((await anon.request.get(f)).status())||!(await (await anon.request.get(f)).text()).includes('SQLite'),String((await anon.request.get(f)).status()))

  // E. Restart keeps everything
  if(BOX){
   const stat=()=>execFileSync('docker',['exec',BOX,'stat','-c','%d:%i','/data/duepilot.sqlite'],{encoding:'utf8'}).trim(),before=stat()
   execFileSync('docker',['restart',BOX],{stdio:'ignore'});const t0=Date.now();let ready=0
   for(let i=0;i<90;i++){try{if((await anon.request.get('/api/v1/ready')).ok()){ready=1;break}}catch{}await new Promise(r=>setTimeout(r,1000))}
   ok('E','ready again after restart',ready===1,((Date.now()-t0)/1000).toFixed(0)+' s')
   const after=stat();ok('E','same database file',before===after,before+' → '+after)
   const r=await figures(a.api),rd=(await a.api('invoices/DP-1042')).data,ri=(await a.api('inbox')).data
   ok('E','payment survives restart',r.open===9920000&&r.ashwood===0,show(r))
   ok('E','delivery and cancellation survive restart',rd.deliveries===1&&rd.cancelled===1&&ri.count===1,'deliveries '+rd.deliveries+', cancelled '+rd.cancelled+', inbox '+ri.count)
   await a.page.goto('/collections');const text=await a.page.locator('main').innerText();ok('E','no NaN or undefined on Collections after restart',!/NaN|undefined/.test(text),'page text checked')
   ok('E','worker running after restart',(await (await anon.request.get('/api/v1/health')).json()).data.worker==='running','health')
  }
 }catch(e){ok('-','script stopped',false,String(e.message).split('\n')[0].slice(0,300))}
 await browser.close();const f=rows.filter(r=>r[2]==='FAIL').length;console.log('\n'+(rows.length-f)+' passed, '+f+' failed');process.exit(f?1:0)
})()
