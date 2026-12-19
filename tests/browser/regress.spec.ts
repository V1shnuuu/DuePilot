import {test,expect,buyer,call,delivered,fits,sample,schedule,total} from './kit'
const head='invoice_ref,customer_ref,customer_name,issue_date,due_date,currency,amount,contact_alias'
async function load(page:import('./kit').Page,rows:string[]){
 const r=await page.request.post('/api/v1/imports/preview',{multipart:{file:{name:'x.csv',mimeType:'text/csv',buffer:Buffer.from([head,...rows].join('\n'))},mapping:'{}',history:'false'}})
 await call(page,'imports/'+(await r.json()).data.previewId+'/commit',{requestKey:crypto.randomUUID()})
}
test('A declined message does not linger beside the next attempt',async({page})=>{
 await sample(page);const pay=await buyer(page),start=pay.getByRole('button',{name:'Start test payment'}),declined=pay.getByText('Test payment declined. No balance changed.')
 await start.click();await pay.getByRole('button',{name:'Simulate a declined payment'}).click();await expect(declined).toBeVisible()
 await start.click();await expect(pay.getByText('Waiting for test payment confirmation')).toBeVisible();await expect(declined).toBeHidden()
})
test('References with spaces and Tamil letters open from every link',async({page})=>{
 await call(page,'demo/sessions',{mode:'empty'});await load(page,['INV 001.,B 01,சென்னை கருவிகள்,2026-12-01,2026-12-20,INR,0.01,tool-demo','சீ-1,வா 2,Other,2026-12-01,2026-12-11,INR,1000000000,'])
 await page.setViewportSize({width:390,height:844})
 for(const [ref,name] of [['INV 001.','சென்னை கருவிகள்'],['சீ-1','Other']]){
  await page.goto('/invoices');await page.getByRole('link',{name:ref}).click();await expect(page.getByRole('heading',{name,level:1})).toBeVisible();await fits(page)
  await page.getByRole('link',{name:'View customer'}).click();await expect(page.getByRole('heading',{name,level:1})).toBeVisible();await fits(page)
  await page.getByRole('link',{name:ref}).click();await expect(page.getByRole('heading',{name,level:1})).toBeVisible();await page.getByRole('link',{name:'View activity'}).click();await expect(page).toHaveURL(/activity\?ref=/);await expect(page.getByText('Invoice imported').first()).toBeVisible()
 }
})
test('A 5,000 invoice import keeps every total true on screen',async({page})=>{
 test.setTimeout(60_000);await call(page,'demo/sessions',{mode:'empty'})
 await load(page,Array.from({length:5000},(_,k)=>`N${k},B${k%700},Buyer ${k%700},2026-12-01,2026-12-${18+k%2},INR,100,`))
 await page.goto('/collections');await expect(total(page)).toHaveText('₹5,00,000');await expect(page.locator('summary').filter({hasText:'On hold'})).toContainText('5000 invoices · ₹5,00,000')
 await expect(page.getByText('The first 400 of 5000 on hold are listed here.')).toBeVisible()
 await page.getByRole('button',{name:/^Fri 18 Dec/}).click();await expect(page.getByTestId('scope')).toContainText('2500 invoices · ₹2,50,000')
 await page.goto('/customers');await expect(page.getByText('700 buyers · ₹5,00,000')).toBeVisible();await expect(page.getByText('The 500 largest balances are listed here.')).toBeVisible()
})
test('An import after a payment never shows a starting balance that did not exist',async({page})=>{
 await sample(page);const pay=await buyer(page);await pay.getByRole('button',{name:'Start test payment'}).click();await pay.getByRole('button',{name:'Simulate successful test payment'}).click();await expect(pay.getByText('TEST RECEIPT',{exact:true})).toBeVisible()
 await page.goto('/collections');await expect(page.getByTestId('change')).toHaveText('Down ₹42,800 from ₹1,42,000')
 await load(page,['NEW-1,N-1,New Buyer,2026-12-01,2026-12-20,INR,100,']);await page.reload();await expect(total(page)).toHaveText('₹99,300');await expect(page.getByTestId('change')).toHaveCount(0)
})
test('No page writes a console error, as the owner or the operator',async({page})=>{
 test.setTimeout(60_000);const seen:string[]=[];page.on('console',m=>{if(['error','warning'].includes(m.type()))seen.push(new URL(page.url()).pathname+' '+m.text().slice(0,200))})
 page.on('response',r=>{if(r.status()>=400)seen.push(r.status()+' '+r.url())})
 await sample(page);await schedule(page)
 for(const role of ['owner','operator']){await call(page,'demo/role',{role});for(const p of ['/collections','/collections?compare=1&invoice=DP-1042','/invoices/DP-1044','/invoices','/customers','/customers/ashwood','/inbox','/activity','/evidence','/settings','/imports']){await page.goto(p);await page.waitForLoadState('networkidle',{timeout:1500}).catch(()=>{})}}
 expect(seen).toEqual([])
})
test('Every sample invoice and customer opens as a full page, settled ones included',async({page})=>{
 await sample(page);const bad:string[]=[]
 const list=(await call(page,'invoices?limit=100')).rows.map((r:{ref:string})=>'/invoices/'+r.ref).concat((await call(page,'customers')).map((c:{buyer:string})=>'/customers/'+c.buyer));expect(list).toHaveLength(32)
 for(const p of list){const r=await page.request.get(p);if(r.status()!==200)bad.push(r.status()+' '+p)}
 expect(bad).toEqual([]);await page.goto('/invoices/AT-04');await expect(page.getByRole('heading',{name:'Ashwood Bearings'})).toBeVisible()
})
test('A tap before the page has finished loading still works, on the first screen, settings and the buyer page',async({page,context})=>{
 test.setTimeout(60_000)
 const slow=()=>context.route('**/_next/static/**/*.js',async r=>{await new Promise(x=>setTimeout(x,1500));await r.continue()})
 await slow();await page.goto('/',{waitUntil:'commit'});await page.getByRole('button',{name:'Open sample business'}).click();await expect(page).toHaveURL(/collections/)
 await page.goto('/settings',{waitUntil:'commit'});await page.getByLabel('Usual time').fill('11:15');await expect(page.getByRole('button',{name:'Save reminder hours'})).toBeEnabled()
 await context.unrouteAll({behavior:'wait'});const id=await delivered(page);await call(page,'inbox/'+id+'/open',{});await slow()
 const pay=await context.newPage();await pay.goto('/pay',{waitUntil:'commit'});await pay.getByRole('button',{name:'Start test payment'}).click()
 await expect(pay.getByText('Waiting for test payment confirmation')).toBeVisible();expect(new URL(pay.url()).search).toBe('')
})
