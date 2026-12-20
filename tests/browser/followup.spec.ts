import {test,expect,call,buyer,delivered,fits,panel,rows,sample,schedule,total,type Page} from './kit'
const lost='No reply yet'
const review=(page:Page)=>rows(page).getByRole('link',{name:'Review reminder, Ashwood Bearings DP-1042'}).click()

test('A13 A13.3 DP-075 · the whole reminder review fits at 320 pixels',async({page})=>{
 await page.setViewportSize({width:320,height:700});await sample(page);await review(page)
 const d=page.getByRole('dialog',{name:'Review reminder for Ashwood Bearings'});await expect(d.getByText('Harborline Industrial Supplies',{exact:true}).first()).toBeVisible()
 for(const t of ['as•••-demo','Mon 14 Dec · 10:30 IST'])await expect(d.getByText(t).first()).toBeVisible()
 await expect(d.getByText('Invoice DP-1042 for ₹42,800 is due on 18 Dec 2026.')).toBeVisible();expect(await d.textContent()).not.toMatch(/risk|likely|score/i);await fits(page)
 await page.setViewportSize({width:700,height:320});await fits(page);await expect(d.getByRole('button',{name:'Approve 2 reminders'})).toBeInViewport()
})
test('A13.4 DP-074 DP-080 · a balance or dispute that changes during preview must be reviewed again',async({page})=>{
 await sample(page);await review(page);const d=page.getByRole('dialog');await expect(d.getByRole('button',{name:'Approve 2 reminders'})).toBeVisible()
 await call(page,'invoices/DP-1042/holds',{kind:'quantity'});await d.getByRole('button',{name:'Approve 2 reminders'}).click()
 await expect(d.getByRole('alert').filter({hasText:/Quantity dispute|changed/})).toBeVisible();expect((await call(page,'invoices/DP-1042')).jobs).toHaveLength(0)
 await d.getByRole('button',{name:'Refresh preview'}).click();await expect(d.getByRole('alert').filter({hasText:'Quantity dispute'})).toBeVisible()
 await d.getByRole('button',{name:'Not now'}).click();await expect(panel(page).getByRole('heading',{name:'Quantity dispute'})).toBeVisible()
})
test('A14.2 A14.3 A14.4 DP-081 · another time keeps office hours and explains weekend moves',async({page})=>{
 await page.setViewportSize({width:320,height:700});await sample(page);await review(page);const d=page.getByRole('dialog')
 await expect(d.getByRole('button',{name:'Approve 2 reminders'})).toBeEnabled()
 await d.getByRole('button',{name:'Choose another time'}).click();const t=d.getByLabel('Time of day (IST)');await t.fill('15:45')
 await expect(d.getByRole('checkbox',{name:/1 day after Mon 21 Dec · 15:45 IST Moved from Sat 19 Dec · 15:45 IST to the next office opening/})).toBeChecked()
 await t.fill('19:00');await expect(d.getByRole('alert').filter({hasText:'Choose a time inside office hours.'})).toBeVisible();await fits(page)
 await d.getByRole('button',{name:'Find next opening'}).click();await expect(d.getByRole('button',{name:'Approve 2 reminders'})).toBeVisible();await expect(d.getByText('Invoice DP-1042 for ₹42,800')).toBeVisible()
})
test('A13 · the Tamil draft is shown as unreviewed and cannot be scheduled',async({page})=>{
 await sample(page);await review(page);const d=page.getByRole('dialog');await d.getByText('Preview a Tamil draft').click()
 await expect(d.getByText('வணக்கம். DP-1042 விலைப்பட்டியலுக்கான தொகை ₹42,800.')).toBeVisible();await expect(d.getByText('A Tamil speaker has not reviewed it, so it cannot be scheduled.')).toBeVisible()
})
test('DP-073 · a slow preview promises nothing, and a lost approval is not repeated',async({page})=>{
 await sample(page);await page.route('**/reminder-preview',async r=>{await new Promise(x=>setTimeout(x,900));await r.continue()})
 await review(page);const d=page.getByRole('dialog');await expect(d.getByRole('button',{name:'Preparing preview…'})).toHaveAttribute('aria-disabled','true')
 let n=0;await page.route('**/schedules',async r=>{if(n++)await r.continue();else{await r.fetch();await r.abort()}})
 const go=d.getByRole('button',{name:'Approve 2 reminders'});await go.click();await expect(d.getByRole('alert').filter({hasText:lost})).toBeVisible();await go.click()
 await expect(d.getByText(/^Reminders scheduled for/)).toBeVisible();expect((await call(page,'invoices/DP-1042')).jobs).toHaveLength(2)
})
test('A15 A15.4 · pausing keeps the money in the totals and the worker skips it',async({page})=>{
 await sample(page);await schedule(page);await page.reload();await rows(page).getByRole('link',{name:'Ashwood Bearings',exact:true}).click()
 await panel(page).getByRole('button',{name:'Pause follow-up'}).click();await expect(panel(page).getByRole('heading',{name:'Paused'})).toBeVisible();await expect(total(page)).toHaveText('₹1,42,000')
 await call(page,'demo/advance',{minutes:30});await call(page,'demo/process',{});expect((await call(page,'inbox')).items).toHaveLength(0)
})
test('A16.1 · View promise opens by keyboard with the balance unchanged',async({page})=>{
 await sample(page);await page.locator('summary').filter({hasText:'On hold'}).focus();await page.keyboard.press('Enter')
 const link=page.getByRole('link',{name:'View promise, Palm Gears DP-1043'});await link.focus();await page.keyboard.press('Enter')
 await expect(panel(page).getByRole('heading',{name:'Palm Gears'})).toBeFocused();await expect(panel(page).getByText('Promised by Thu 17 Dec')).toBeVisible();await expect(panel(page).getByText('₹12,500').first()).toBeVisible()
 await page.keyboard.press('Escape');await expect(link).toBeFocused()
})
test('A17 A17.4 DP-105 · a dispute is resolved once, the note is kept, and nothing is sent',async({page})=>{
 await sample(page);const id=(await call(page,'invoices/DP-1044')).holds[0].id;await page.goto('/invoices/DP-1044')
 await page.getByRole('button',{name:'Resolve dispute'}).click();await page.getByRole('radio',{name:'Amount confirmed'}).check();await page.getByLabel('Note for your team (optional)').fill('Checked against the delivery slip')
 await call(page,'holds/'+id+'/resolve',{disposition:'Buyer contacted'});await page.route('**/invoices/DP-1044?_rsc*',r=>r.abort())
 const save=page.getByRole('button',{name:'Save decision'})
 if(await save.isVisible()){await save.click();await expect(page.getByText('Someone already resolved this. Reload to see their decision.')).toBeVisible();await expect(page.getByLabel('Note for your team (optional)')).toHaveValue('Checked against the delivery slip')}
 const events=(await call(page,'activity?ref=DP-1044')).events.filter((e:{kind:string})=>e.kind==='Quantity dispute resolved');expect(events).toHaveLength(1);expect((await call(page,'inbox')).items).toHaveLength(0)
})
test('DP-034 A17.8 · an operator sees who can decide, and cannot move the clock',async({page})=>{
 await sample(page,'/invoices/DP-1044');await page.getByRole('button',{name:'View as operator'}).click();await expect(page.getByText('Only the owner can resolve this.')).toBeVisible();await expect(page.getByRole('button',{name:'Resolve dispute'})).toHaveCount(0)
 await expect(page.getByText('Only the owner can move the clock.')).toBeVisible();await page.getByRole('button',{name:'View as owner'}).click();await expect(page.getByRole('button',{name:'Resolve dispute'})).toBeVisible()
})
test('A18.4 A18.6 DP-082 · a repeated or uncertain run adds no second message',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await sample(page);await schedule(page);await page.reload()
 let n=0;await page.route('**/demo/process',async r=>{if(n++)await r.continue();else{await r.fetch();await r.abort()}})
 await page.getByRole('button',{name:'Advance 30 min'}).click();await expect(page.getByTestId('run-summary')).toContainText('Clock moved to Mon 14 Dec · 10:30 IST.');await expect(page.getByTestId('run-summary')).toContainText('The worker checked 1 reminder.')
 await page.getByText('More controls').click();const go=page.getByRole('button',{name:'Process due reminders'});await go.click();await expect(page.getByRole('link',{name:'View activity'}).first()).toBeVisible()
 await go.click();await expect(page.getByTestId('run-summary')).toContainText(/Nothing is due|delivered/);await expect.poll(async()=>(await call(page,'inbox')).items.length).toBe(1);await expect(page.getByText('Mon 14 Dec · 10:30 IST').first()).toBeVisible()
})
test('A19.4 DP-097 · a closed link leads back to the invoice, not to a payment',async({page})=>{
 await sample(page);const id=await delivered(page);await page.goto('/inbox');await expect(page.getByRole('button',{name:'Review test invoice, DP-1042'})).toBeVisible()
 await page.route('**/revision',r=>r.abort());await call(page,'invoices/DP-1042/revoke-links',{})
 await page.getByRole('button',{name:'Review test invoice, DP-1042'}).click();await expect(page.getByRole('alert').filter({hasText:'no longer active'})).toBeVisible();await expect(page.getByRole('link',{name:'Review invoice status'})).toBeVisible()
 expect((await page.request.post('/api/v1/inbox/'+id+'/open',{data:{}})).status()).toBe(410)
})

test('A20.4 A20.5 DP-096 · a link that closes while open cannot start a payment',async({page})=>{
 await sample(page);const pay=await buyer(page);await expect(pay.getByRole('navigation')).toHaveCount(0);expect(await (await page.request.get('/pay')).text()).not.toMatch(/Delta|Reed Steel|Cove Labels|Palm Gears|paid late|payment history|ordering|recommended/i)
 await call(page,'invoices/DP-1042/revoke-links',{});await pay.getByRole('button',{name:'Start test payment'}).dblclick()
 await expect(pay.getByText(/This payment link is no longer active/).first()).toBeVisible();await pay.reload();await expect(pay.getByRole('heading',{name:'Payment link closed'})).toBeVisible();expect((await call(page,'collections')).total).toBe(14200000)
})
test('A21.3 A21.4 · Already paid pauses contact, keeps the balance and survives a lost reply',async({page})=>{
 await sample(page);const pay=await buyer(page);await pay.setViewportSize({width:320,height:700});await pay.getByRole('button',{name:'Already paid'}).click();await fits(pay)
 let n=0;await pay.route('**/buyer/concerns',async r=>{if(n++)await r.continue();else{await r.fetch();await r.abort()}})
 await pay.getByRole('button',{name:'Report as paid'}).click();await pay.getByRole('button',{name:'Check report status'}).click();await expect(pay.getByText(/You told us this is already paid\. Report \w{8}\./)).toBeVisible()
 await expect(pay.getByText('This bill is under review.')).toBeVisible();const d=await call(page,'invoices/DP-1042');expect(d.remaining).toBe(4280000);expect(d.holds.map((h:{kind:string})=>h.kind)).toEqual(['Payment reported'])
 await pay.setViewportSize({width:700,height:320});await fits(pay)
})
test('A21 · a buyer can promise a date, and stopping reminders keeps the bill open',async({page})=>{
 await sample(page);const pay=await buyer(page);await pay.getByRole('button',{name:'Promise a date'}).click();await pay.getByLabel('I will pay by').fill('2026-12-17');await pay.getByRole('button',{name:'Send promise'}).click()
 await expect(pay.getByText('Reminders wait until after Thu 17 Dec. You can still pay here at any time.')).toBeVisible();await expect(pay.getByRole('button',{name:'Start test payment'})).toBeVisible()
 await pay.getByRole('button',{name:'Stop reminders'}).click();await pay.getByRole('button',{name:'Stop reminders now'}).click();await expect(pay.getByText('Reminders are stopped. The invoice is still open.')).toBeVisible();expect((await call(page,'collections')).total).toBe(14200000)
})
test('A22.2 A22.3 A22.4 DP-088 · a pending payment has a reference and no paid badge',async({page})=>{
 await sample(page);const pay=await buyer(page);await pay.setViewportSize({width:320,height:700});await pay.getByRole('button',{name:'Start test payment'}).dblclick()
 await expect(pay.getByRole('heading',{name:'Test UPI request'})).toBeFocused();await expect(pay.getByText('Payment reference')).toBeVisible();await expect(pay.getByText(/^[0-9a-f]{8}$/)).toBeVisible();await expect(pay.getByText(/Paid in sandbox/)).toHaveCount(0);await fits(pay)
 await pay.getByRole('button',{name:'Check payment status'}).click();await expect(pay.getByText('Still waiting for test payment confirmation.')).toBeVisible();await pay.reload();await expect(pay.getByRole('heading',{name:'Test UPI request'})).toBeVisible()
 expect((await call(page,'activity?ref=DP-1042')).events.filter((e:{kind:string})=>e.kind==='Payment pending')).toHaveLength(1);await pay.setViewportSize({width:700,height:320});await fits(pay)
})
test('DP-089 · a declined test payment changes no balance and can be tried again',async({page})=>{
 await sample(page);const pay=await buyer(page);await pay.getByRole('button',{name:'Start test payment'}).click();await pay.getByRole('button',{name:'Simulate a declined payment'}).click()
 await expect(pay.getByText('Test payment declined. No balance changed.')).toBeVisible();await expect(pay.getByRole('button',{name:'Start test payment'})).toBeVisible();expect((await call(page,'collections')).total).toBe(14200000)
})
test('A23 A23.4 DP-098 · ₹18,000 through the checkout page leaves exactly ₹24,800',async({page})=>{
 await sample(page);const pay=await buyer(page);await pay.getByRole('radio',{name:/Checkout page/}).check();await pay.getByRole('radio',{name:'Part of it'}).check();await pay.getByLabel('Amount in rupees').fill('50000')
 await pay.getByRole('button',{name:'Start test payment'}).click();await expect(pay.getByText('Enter ₹42,800 or less.')).toBeVisible();await expect(pay.getByLabel('Amount in rupees')).toBeFocused()
 await pay.getByLabel('Amount in rupees').fill('18000');await pay.getByRole('button',{name:'Start test payment'}).click();await expect(pay.getByRole('heading',{name:'Review test checkout'})).toBeVisible();await pay.getByRole('button',{name:'Confirm test amount'}).click()
 await expect(pay.getByRole('heading',{name:'Part payment confirmed in sandbox'})).toBeVisible();await expect(pay.getByText('₹24,800')).toBeVisible();await pay.reload();await expect(pay.getByText('TEST RECEIPT',{exact:true})).toBeVisible();await fits(pay)
 await page.goto('/collections');await expect(total(page)).toHaveText('₹1,24,000');await expect(page.getByTestId('settled')).toContainText('₹24,800 is still open. New reminders need a fresh review.');await expect(rows(page).filter({hasText:'DP-1042'})).toContainText('Review again')
 await page.getByRole('link',{name:'View payment history'}).click();await expect(panel(page).getByText('Part payment recorded in sandbox')).toBeVisible();expect((await call(page,'inbox')).items[0].link).toBe('closed')
})
test('A24.1 A24.4 DP-091 · a dropped reply after confirmation still settles once',async({page})=>{
 await sample(page);const pay=await buyer(page);const start=pay.getByRole('button',{name:'Start test payment'});await expect(start).toBeEnabled();await start.focus();await pay.keyboard.press('Enter')
 let n=0;await pay.route('**/outcomes',async r=>{if(n++)await r.continue();else{await r.fetch();await r.abort()}})
 await expect(pay.getByRole('heading',{name:'Test UPI request'})).toBeFocused()
 const go=pay.getByRole('button',{name:'Simulate successful test payment'});await go.focus();await pay.keyboard.press('Enter');await pay.getByRole('button',{name:'Check receipt'}).click()
 expect(n).toBe(1)
 await expect(pay.getByRole('heading',{name:'Paid in sandbox'})).toBeFocused();expect((await call(page,'collections')).total).toBe(9920000)
})
