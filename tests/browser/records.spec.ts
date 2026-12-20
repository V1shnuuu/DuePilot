import AxeBuilder from '@axe-core/playwright'
import {test,expect,call,buyer,delivered,fits,panel,refs,rows,sample,schedule,strip,total,type Page} from './kit'
const lost='No reply yet'
const file=(page:Page,name:string,text:string)=>page.getByLabel('CSV file').setInputFiles({name,mimeType:'text/csv',buffer:Buffer.from(text)})
const head='invoice_ref,customer_ref,customer_name,issue_date,due_date,currency,amount\n'

test('A09 A09.4 A09.7 DP-021 · unknown headers can be matched without duplicates, also in large text',async({page})=>{
 await sample(page,'/imports');await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});await file(page,'own.csv','Invoice No,Party Code,Party Name,Bill Date,Pay By,Curr,Total\nZX-1,Z1,"Quoted, Name",2026-12-01,2026-12-19,INR,1250.35\n')
 await page.getByRole('button',{name:'Match columns'}).click();await expect(page.getByRole('heading',{name:'Match columns'})).toBeVisible();const due=page.getByLabel('Due date');await expect(due).toBeFocused();await expect(page.getByLabel('Invoice reference')).toHaveValue('invoice no');await fits(page)
 await due.selectOption('pay by');await page.getByRole('button',{name:'Preview rows'}).click();await expect(page.getByRole('cell',{name:'Quoted, Name'})).toBeVisible();await expect(page.getByText('₹1,250.35').first()).toBeVisible();await expect(page.getByRole('button',{name:'Change mapping'})).toBeVisible()
 expect((await call(page,'collections')).count).toBe(8);await page.getByRole('button',{name:'Import 1 invoice'}).click();await expect(page.getByRole('heading',{name:'1 invoice imported'})).toBeVisible();expect((await call(page,'collections')).total).toBe(14325035)
})
test('A10 A10.6 A10.7 DP-031 DP-070 · rejected rows are named, reachable by keyboard and need a choice',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await sample(page,'/imports')
 await file(page,'mixed.csv',head+'K-1,B1,Good Buyer,2026-12-01,2026-12-19,INR,100.50\nK-2,B2,Bad Date,2026-11-31,2026-12-19,INR,20\nK-3,B3,Bad Money,2026-12-01,2026-12-19,USD,20\n')
 await page.getByRole('button',{name:'Match columns'}).click();await expect(page.locator('p:focus')).toHaveText('2 rows cannot be imported as written.')
 await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'Line 3, K-2'})).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('#row-2')).toBeInViewport();await expect(page.getByText('issue_date · use YYYY-MM-DD').first()).toBeVisible()
 await page.getByRole('button',{name:'Show rejected rows'}).click();await expect(page.getByRole('row')).toHaveCount(3)
 const go=page.getByRole('button',{name:'Import 1 invoice'});await expect(go).toHaveAttribute('aria-disabled','true');await page.getByRole('checkbox',{name:/Leave out the 2 rows/}).check();await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});await fits(page);await go.click()
 await expect(page.getByText('2 rows left out.')).toBeVisible();expect((await call(page,'collections')).total).toBe(14210050)
})
test('A11.4 DP-030 · a lost import reply is checked with the same key and adds one batch',async({page})=>{
 await sample(page,'/imports');await file(page,'one.csv',head+'K-9,B9,Once Only,2026-12-01,2026-12-19,INR,75\n');await page.getByRole('button',{name:'Match columns'}).click()
 let n=0;await page.route('**/commit',async r=>{if(n++)await r.continue();else{await r.fetch();await r.abort()}})
 await page.getByRole('button',{name:'Import 1 invoice'}).click();await page.getByRole('button',{name:'Check import status'}).click();await expect(page.getByRole('heading',{name:'1 invoice imported'})).toBeVisible();expect((await call(page,'collections')).total).toBe(14207500)
})
test('A25.4 A25.7 DP-103 · activity filters keep the newest choice and can be cleared',async({page})=>{
 await sample(page);const pay=await buyer(page);await pay.getByRole('button',{name:'Start test payment'}).click();await pay.getByRole('button',{name:'Simulate successful test payment'}).click();await expect(pay.getByText('TEST RECEIPT',{exact:true})).toBeVisible()
 const receipt=(await pay.getByText(/^TP-/).textContent())!;await call(page,'receipts/'+receipt+'/replay',{});await page.goto('/activity')
 await page.route('**/api/v1/activity?*',async r=>{if(/kind=imports/.test(r.request().url()))await new Promise(x=>setTimeout(x,1200));await r.continue()})
 await page.getByLabel('Show').selectOption('imports');await page.waitForTimeout(250);await page.getByLabel('Show').selectOption('payments');await expect(page.getByText(receipt+' was already recorded. No balance changed.')).toBeVisible();await page.waitForTimeout(1300);await expect(page.getByText(receipt+' was already recorded. No balance changed.')).toBeVisible()
 await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});await fits(page);await page.getByRole('button',{name:'Clear activity filters'}).click();await expect(page.getByText('Delivered to sandbox inbox')).toBeVisible();expect((await call(page,'collections')).total).toBe(9920000)
})
test('A26 A26.4 A26.6 A26.7 · stopping reminders beats an older approval and a stale tab',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await call(page,'demo/sessions',{mode:'sample'});await schedule(page);await page.goto('/customers/ashwood');await page.evaluate(()=>{document.documentElement.style.fontSize='200%'})
 await page.route('**/revision',r=>r.abort());await call(page,'customers/ashwood/contact',{consent:true,rev:(await call(page,'customers/ashwood')).rev})
 await page.getByRole('button',{name:'Stop reminders'}).click();await expect(page.getByText('Contact permission changed in another tab.')).toBeVisible();await page.getByRole('button',{name:'Reload permissions'}).click();await expect(page.getByRole('alert').filter({hasText:'another tab'})).toHaveCount(0);await page.waitForTimeout(500)
 await page.getByRole('button',{name:'Stop reminders'}).click();await expect(page.getByText('Opted out. No reminders')).toBeVisible();await fits(page)
 await call(page,'demo/advance',{minutes:30});await call(page,'demo/process',{});expect((await call(page,'inbox')).items).toHaveLength(0)
})
test('DP-035 DP-076 A27 · rules save once, unknown wording is refused, model details are honest',async({page})=>{
 await sample(page,'/settings');await page.getByLabel('Usual time').fill('11:15');await page.getByRole('button',{name:'Save reminder hours'}).click();await expect(page.getByText('Reminder hours saved.').first()).toBeVisible();await expect(page.getByRole('button',{name:'Save reminder hours'})).toBeDisabled();await page.reload();await expect(page.getByLabel('Usual time')).toHaveValue('11:15')
 await page.getByRole('button',{name:'Pause all reminders'}).click();await expect(page.getByText('All reminders are paused',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Allow reminders again'}).click()
 await page.getByText('Try different wording').click();await page.getByLabel('Draft wording').fill('Hi {risk}');await page.getByRole('button',{name:'Check wording'}).click();await expect(page.getByText(/Unknown variable: risk/)).toBeVisible()
 await page.getByText('Model details').click();await expect(page.getByText('Not calibrated, so DuePilot never shows a percentage chance of late payment.')).toBeVisible()
})
test('A28 A28.4 A28.5 · reset happens once, closes old links and leaves another visitor alone',async({page,browser})=>{
 const other=await browser.newContext({extraHTTPHeaders:{'x-forwarded-for':'neighbour-'+Math.random()}}),b=await other.newPage();await sample(b);await schedule(b)
 await sample(page);const pay=await buyer(page);await pay.getByRole('button',{name:'Start test payment'}).click();await pay.getByRole('button',{name:'Simulate successful test payment'}).click();await expect(pay.getByText('TEST RECEIPT',{exact:true})).toBeVisible()
 await page.goto('/settings');await page.getByRole('button',{name:'Reset sample business'}).click();let n=0;await page.route('**/demo/reset',async r=>{n++;await r.continue()})
 await page.getByRole('button',{name:'Reset now'}).dblclick();await page.waitForURL('**/collections');await expect(total(page)).toHaveText('₹1,42,000');expect(n).toBe(1);await expect(page.getByTestId('settled')).toHaveCount(0)
 await pay.reload();await expect(pay.getByRole('heading',{name:'Payment link closed'})).toBeVisible();expect((await call(b,'invoices/DP-1042')).jobs).toHaveLength(2);await other.close()
})
test('A28.4 · a reset whose reply is lost can be checked',async({page})=>{
 await sample(page,'/settings');await page.route('**/demo/reset',r=>r.abort());await page.getByRole('button',{name:'Reset sample business'}).click();await page.getByRole('button',{name:'Reset now'}).click()
 await expect(page.getByRole('alert').filter({hasText:lost})).toBeVisible();await page.getByRole('button',{name:'Check current workspace'}).click();await expect(total(page)).toHaveText('₹1,42,000')
})
test('DP-036 A09.8 · an ended session explains itself and shows no records',async({page,context})=>{
 await sample(page,'/imports');await context.clearCookies();await file(page,'one.csv',head+'K-9,B9,Once Only,2026-12-01,2026-12-19,INR,75\n');await page.getByRole('button',{name:'Match columns'}).click();await expect(page.getByText(/This session has ended/).first()).toBeVisible()
 await page.goto('/invoices/DP-1042');await expect(page.getByRole('button',{name:'Open sample business'})).toBeVisible();await expect(page.getByText('Ashwood')).toHaveCount(0)
})
test('Offline · the last view stays, with its time, and recovers by itself',async({page,context})=>{
 await sample(page);await context.setOffline(true);await expect(page.getByText('You are offline. Showing the last saved view from Mon 14 Dec · 10:00 IST.')).toBeVisible();expect((await refs(page)).length).toBe(4)
 await context.setOffline(false);await expect(page.getByText('You are offline.')).toHaveCount(0)
})
test('DP-103 · a missing record and another tab’s record look the same',async({page})=>{await sample(page,'/invoices/NOPE-1');await expect(page.getByRole('heading',{name:'That record is not here'})).toBeVisible()})

for(const width of [320,390,700,701,1040,1041,1200,1201,1440])test('DP-063 DP-068 · no page needs sideways scrolling at '+width,async({page})=>{
 test.setTimeout(60_000);await page.setViewportSize({width,height:900});await call(page,'demo/sessions',{mode:'sample'});await delivered(page)
 for(const p of ['/collections?compare=1','/collections?invoice=DP-1042','/invoices','/invoices/DP-1044','/customers','/customers/ashwood','/inbox','/activity','/evidence','/settings','/imports','/specimens']){
  await page.goto(p)
  if(p.includes('invoice=DP-1042')){
   if(width<1041)await expect(page).toHaveURL(/\/invoices\/DP-1042$/)
   else await expect(panel(page)).toBeVisible()
   await expect(page.getByRole('heading',{name:'Ashwood Bearings'})).toBeVisible()
  }
  await page.evaluate(()=>document.fonts.ready)
  await fits(page)
 }
 const pay=await buyer(page,(await call(page,'inbox')).items[0].id);await pay.setViewportSize({width,height:900});await fits(pay)
})
test('A01.7 A02.7 A17.7 A18.7 DP-068 · 200 percent text keeps every figure and action readable',async({page})=>{
 test.setTimeout(60_000);await call(page,'demo/sessions',{mode:'sample'});await schedule(page)
 for(const [w,size] of [[1440,'200%'],[720,'100%'],[640,'200%']] as const){
  await page.setViewportSize({width:w,height:960})
  for(const p of ['/collections?day=2026-12-16','/invoices/DP-1044','/invoices/DP-1042','/imports','/customers/reed','/settings']){await page.goto(p);await page.evaluate(s=>{document.documentElement.style.fontSize=s},size);await page.waitForTimeout(100);await fits(page)}
 }
 await page.goto('/invoices/DP-1044');await page.getByRole('button',{name:'Resolve dispute'}).click();await fits(page)
})
test('Accessibility scan · no detectable violations on any page or open dialog',async({page})=>{
 test.setTimeout(60_000);await sample(page);const id=await delivered(page)
 const scan=async(p:Page,where:string)=>{const r=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']).analyze();expect.soft(r.violations.map(v=>where+': '+v.id+' '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+n.failureSummary).join(' | '))).toEqual([])}
 for(const p of ['/collections?compare=1','/collections?invoice=DP-1042','/invoices','/invoices/DP-1044','/customers','/customers/ashwood','/inbox','/activity','/evidence','/settings','/imports','/specimens']){await page.goto(p);await page.waitForTimeout(250);await scan(page,p)}
 await page.goto('/collections');await page.locator('summary').filter({hasText:'On hold'}).click();await scan(page,'held list');await page.getByRole('link',{name:'Review reminder, Reed Steel DP-1046'}).click();await expect(page.getByRole('button',{name:/^Approve/})).toBeVisible();await page.getByRole('button',{name:/^Approve/}).evaluate(async e=>{await Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished))});await scan(page,'composer')
 const pay=await buyer(page,id);await scan(pay,'pay');await pay.getByRole('button',{name:'Already paid'}).click();await scan(pay,'pay concern');await pay.getByRole('button',{name:'Start test payment'}).click();await expect(pay.getByText('Payment reference')).toBeVisible();await scan(pay,'pending');await pay.getByRole('button',{name:'Simulate successful test payment'}).click();await expect(pay.getByText('TEST RECEIPT',{exact:true})).toBeVisible();await scan(pay,'receipt')
 await page.context().clearCookies();await page.goto('/');await scan(page,'start')
})
test('Keyboard only · open, review, approve, deliver and pay without a pointer',async({page,context})=>{
 test.setTimeout(60_000)
 const tabTo=async(p:Page,name:RegExp,max=70,reverse=false)=>{for(let i=0;i<max;i++){await p.keyboard.press((reverse?'Shift+':'')+'Tab');const t=await p.evaluate(()=>{const e=document.activeElement as HTMLElement;return e===document.body?'':(e.getAttribute('aria-label')??'')+' '+(e.textContent??'').trim()});if(name.test(t)){const ring=await p.evaluate(()=>{const c=getComputedStyle(document.activeElement!);return c.outlineStyle+c.outlineWidth});expect(ring).toBe('solid2px');return}}throw new Error('Could not reach '+name)}
 await page.goto('/');await tabTo(page,/Open sample business/);await page.keyboard.press('Enter');await expect(total(page)).toHaveText('₹1,42,000')
 await tabTo(page,/^\s*Skip to content/,3);await page.keyboard.press('Enter');await tabTo(page,/Review reminder, Ashwood/);await page.keyboard.press('Enter');await expect(page.getByRole('button',{name:'Approve 2 reminders'})).toBeVisible()
 await tabTo(page,/Approve 2 reminders/);await page.keyboard.press('Enter');await expect(page.getByRole('dialog').getByText(/^Reminders scheduled for/)).toBeFocused();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0)
 await tabTo(page,/Advance 30 min/,90,true);await page.keyboard.press('Enter');await expect.poll(async()=>(await call(page,'inbox')).items.length).toBe(1)
 await page.goto('/inbox');await tabTo(page,/Review test invoice/);const [pay]=await Promise.all([context.waitForEvent('page'),page.keyboard.press('Enter')]);await expect(pay.getByRole('button',{name:'Start test payment'})).toBeVisible();await tabTo(pay,/Start test payment/);await pay.keyboard.press('Enter');await expect(pay.getByText('Payment reference')).toBeVisible()
 await expect(pay.getByRole('heading',{name:'Test UPI request'})).toBeFocused()
 await tabTo(pay,/Simulate successful/);await pay.keyboard.press('Enter');await expect(pay.getByRole('heading',{name:'Paid in sandbox'})).toBeFocused();expect((await call(page,'collections')).total).toBe(9920000)
})
test('Menu · at intermediate widths the menu opens, closes with Escape and returns focus',async({page})=>{
 await page.setViewportSize({width:1040,height:900});await sample(page);const m=page.getByRole('button',{name:'Menu'});await m.click();await page.getByRole('link',{name:'Settings'}).focus();await page.keyboard.press('Escape');await expect(m).toBeFocused();await expect(m).toHaveAttribute('aria-expanded','false')
 await m.click();await page.getByRole('link',{name:'Customers'}).click();await expect(page.getByRole('heading',{name:'Customers'})).toBeVisible();await expect(m).toHaveAttribute('aria-expanded','false')
})
test('DP-072 · forced colours and print keep the same information',async({page})=>{
 await page.emulateMedia({forcedColors:'active'});await sample(page);await expect(strip(page).getByRole('button')).toHaveCount(7);await expect(rows(page)).toHaveCount(4);await page.emulateMedia({forcedColors:'none',media:'print'});await expect(total(page)).toBeVisible();await expect(page.getByRole('navigation')).toBeHidden()
})
test('DP-008 DP-068 DP-117 · a long reference, a long name and paise stay whole from list to receipt',async({page})=>{
 test.setTimeout(60_000)
 const ref='HARBORLINE-2026-27-CHENNAI-000123456789',name='Sri Venkateswara Precision Engineering, Tooling and Allied Components Private Limited',amount='₹1,250.35'
 await call(page,'demo/sessions',{mode:'empty'})
 const csv='invoice_ref,customer_ref,customer_name,issue_date,due_date,currency,amount,contact_alias\n'+ref+',LONG1,"'+name+'",2026-12-01,2026-12-18,INR,1250.35,long-demo\n'
 const r=await page.request.post('/api/v1/imports/preview',{multipart:{file:{name:'long.csv',mimeType:'text/csv',buffer:Buffer.from(csv)},mapping:'{}',history:'false'}})
 await call(page,'imports/'+(await r.json()).data.previewId+'/commit',{requestKey:crypto.randomUUID()})
 await call(page,'customers/LONG1/contact',{consent:true,rev:(await call(page,'customers/LONG1')).rev})
 const large=(p:Page)=>p.evaluate(()=>{document.documentElement.style.fontSize='200%'})
 await page.setViewportSize({width:720,height:900});await page.goto('/collections');await expect(total(page)).toHaveText(amount);await large(page);await fits(page)
 await page.getByRole('link',{name:'Review reminder, '+name+' '+ref}).click();await expect(page.getByRole('dialog').getByRole('button',{name:/^Approve/})).toBeVisible();await fits(page)
 await page.goto('/invoices/'+ref);await expect(page.getByRole('heading',{name})).toBeVisible();await expect(page.getByText(amount).first()).toBeVisible();await large(page);await fits(page)
 const pay=await buyer(page,await delivered(page,ref))
 const look=async()=>{for(const width of [320,390]){await pay.setViewportSize({width,height:844});await expect(pay.getByText(ref).first()).toBeVisible();await expect(pay.getByText(amount).first()).toBeVisible();await expect(pay.getByText('Demo only. No real money moves.')).toBeVisible();await fits(pay)}}
 await look();await pay.getByRole('button',{name:'Start test payment'}).click();await pay.getByRole('button',{name:'Simulate successful test payment'}).click();await expect(pay.getByText('TEST RECEIPT',{exact:true})).toBeVisible();await look()
 await pay.setViewportSize({width:320,height:844});await pay.screenshot({path:'output/long-receipt.png',fullPage:true})
 expect((await call(page,'collections')).total).toBe(0)
})
