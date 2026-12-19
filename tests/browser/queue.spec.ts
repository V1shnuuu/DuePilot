import {test,expect,call,fits,panel,refs,rows,sample,schedule,strip,total,type Page} from './kit'
const find=(page:Page)=>page.getByRole('searchbox',{name:'Search invoices'})
const ashwood=(page:Page)=>rows(page).getByRole('link',{name:'Ashwood Bearings',exact:true})
const lost='No reply yet'

test('A01.4 · a failed opening can be retried and makes one workspace',async({page})=>{
 let n=0;await page.route('**/demo/sessions',r=>n++?r.continue():r.abort());await page.goto('/')
 await page.getByRole('button',{name:'Open sample business'}).click();await expect(page.getByRole('alert').filter({hasText:lost})).toBeVisible()
 await page.getByRole('button',{name:'Retry opening sample'}).dblclick();await expect(total(page)).toHaveText('₹1,42,000');expect(n).toBe(2)
})
test('A02 A02.6 DP-067 · a day filter is explained in text with motion off and keeps the scale',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await sample(page)
 const heights=()=>strip(page).locator('button i').evaluateAll(a=>a.map(x=>Math.round(x.getBoundingClientRect().height))),before=await heights()
 const wed=strip(page).getByRole('button',{name:/Wed 16 Dec/});await wed.click()
 await expect(wed).toHaveAttribute('aria-pressed','true');expect(await refs(page)).toEqual(['DP-1046']);await expect(page.getByTestId('scope')).toHaveText('Due Wed 16 Dec · 1 invoice · ₹16,500')
 await expect(total(page)).toHaveText('₹1,42,000');expect(await heights()).toEqual(before)
 await wed.click();expect((await refs(page)).length).toBe(4)
 expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0)
})
test('A02.4 · a late summary cannot replace the chosen day',async({page})=>{
 await sample(page);await strip(page).getByRole('button',{name:/Wed 16/}).click()
 await call(page,'demo/advance',{minutes:5});await page.waitForTimeout(2600)
 expect(await refs(page)).toEqual(['DP-1046']);await page.getByRole('button',{name:'Clear day filter'}).click();expect((await refs(page)).length).toBe(4)
})
test('A02 · a day with only held balances shows the hold, not an all clear',async({page})=>{
 await sample(page);await strip(page).getByRole('button',{name:/Tue 15.*all on hold/}).click()
 await expect(page.getByText('Everything due Tue 15 Dec is on hold.')).toBeVisible();await expect(page.getByRole('link',{name:'View promise, Palm Gears DP-1043'})).toBeVisible()
 await strip(page).getByRole('button',{name:/Thu 17/}).click();await expect(page.getByText('Nothing is due on 17 Dec 2026.')).toBeVisible()
})
test('A02 · arrow keys move between days and the table lists all seven',async({page})=>{
 await sample(page);await strip(page).getByRole('button').first().focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
 await expect(strip(page).getByRole('button',{name:/Wed 16/})).toBeFocused();expect(await refs(page)).toEqual(['DP-1046'])
 await page.getByText('Show daily amounts').click()
 const t=page.getByRole('table',{name:'Outstanding amounts by due date'});await expect(t.getByRole('row')).toHaveCount(9);await expect(t.getByRole('row').last()).toContainText('₹1,09,250')
})
test('DP-060 DP-061 A03 · search and day combine, and each can be cleared',async({page})=>{
 await sample(page);await find(page).fill('1042');expect(await refs(page)).toEqual(['DP-1042'])
 await strip(page).getByRole('button',{name:/Wed 16/}).click();await expect(page.getByText('No open invoice matches “1042” and due Wed 16 Dec.')).toBeVisible()
 await page.getByRole('button',{name:'Clear search'}).last().click();expect(await refs(page)).toEqual(['DP-1046'])
 await find(page).fill('NOPE-9');await expect(page.getByText('No invoices yet')).toHaveCount(0)
 await page.getByRole('button',{name:'Clear day filter'}).last().click();await page.getByRole('button',{name:'Clear search'}).last().click();expect((await refs(page)).length).toBe(4)
})
test('A03.4 · on the Invoices page the newest search wins over a slower one',async({page})=>{
 await sample(page,'/invoices');await page.route('**/api/v1/invoices?*',async r=>{if(/q=DP&/.test(r.request().url()))await new Promise(x=>setTimeout(x,1500));await r.continue()})
 const q=find(page),scope=page.getByTestId('invoice-scope')
 await q.fill('DP');await page.waitForTimeout(300);await q.fill('DP-1042');await expect(scope).toHaveText('1 invoice · ₹42,800 outstanding')
 await page.waitForTimeout(1700);await expect(scope).toHaveText('1 invoice · ₹42,800 outstanding')
 await page.getByRole('button',{name:'Clear search'}).click();await expect(scope).toContainText('24 invoices')
})
test('A04.4 A04.5 DP-064 · amounts sort as numbers, survive a refresh and change no record',async({page})=>{
 await sample(page);const before=await call(page,'collections'),b=page.getByRole('button',{name:'Sort by outstanding'});await b.click();await b.click()
 const want=['DP-1042','DP-1045','DP-1046','DP-1047'];expect(await refs(page)).toEqual(want);await expect(page.getByTestId('scope')).toHaveText('4 invoices · ₹90,100')
 await call(page,'demo/advance',{minutes:5});await page.waitForTimeout(2600);expect(await refs(page)).toEqual(want)
 await page.getByRole('button',{name:'Restore default order'}).click();expect(await refs(page)).toEqual(['DP-1047','DP-1042','DP-1046','DP-1045'])
 await page.getByRole('button',{name:'Due date',exact:true}).click();expect(await refs(page)).toEqual(['DP-1047','DP-1046','DP-1042','DP-1045']);expect((await call(page,'collections')).total).toBe(before.total)
 await page.getByRole('button',{name:'Recommended',exact:true}).click();await strip(page).getByRole('button',{name:/Wed 16/}).click()
 await page.getByRole('button',{name:'Compare ordering'}).click();await expect(page.getByText('Same order for this selection.')).toBeVisible()
})
test('A05.4 · a missing estimate still shows the payment history',async({page})=>{
 await sample(page);await page.route('**/api/v1/invoices/DP-1042',async r=>{const x=await r.fetch(),j=await x.json();j.data.forecast.status='Model unavailable';j.data.forecast.factors=[];await r.fulfill({response:x,json:j})})
 await ashwood(page).click();await expect(panel(page).getByText('The estimate is not used for this invoice.')).toBeVisible()
 await panel(page).getByRole('button',{name:'View five invoices'}).click();await expect(panel(page).getByRole('row')).toHaveCount(6)
})
test('A05.3 A06.2 A06.3 DP-063 · evidence works at 320 pixels, also rotated',async({page})=>{
 await page.setViewportSize({width:320,height:700});await sample(page);await fits(page)
 await ashwood(page).click();await page.waitForURL('**/invoices/DP-1042');await expect(page.getByRole('heading',{name:'Why this estimate?'})).toBeVisible()
 await page.getByRole('button',{name:'View five invoices'}).click()
 const t=page.getByRole('table',{name:/Earlier invoices for Ashwood/});await expect(t.getByText(/^Late/)).toHaveCount(3);await expect(t.getByText('On time')).toHaveCount(2)
 await expect(page.getByText(/Evidence as of Fri 4 Dec · 09:00 IST · Model version issue-v1/)).toBeVisible();await fits(page)
 await page.setViewportSize({width:700,height:320});await fits(page);await page.getByRole('button',{name:'Return to estimate'}).click();await page.setViewportSize({width:320,height:700})
 await page.getByRole('link',{name:'Back to Collections'}).click();await expect(page.getByRole('heading',{name:'Next to follow up'})).toBeVisible()
})
test('A06.4 A16.4 · older events that fail to load leave the estimate in place',async({page})=>{
 await sample(page);await schedule(page)
 for(let i=0;i<3;i++){await call(page,'invoices/DP-1042/cancel',{});await schedule(page)}
 await page.goto('/invoices/DP-1042');await page.route('**/api/v1/activity?*',r=>r.abort());await page.getByRole('button',{name:'Show earlier events'}).click()
 await expect(page.getByRole('alert').filter({hasText:lost})).toBeVisible();await expect(page.getByText('Three of five previous invoices')).toBeVisible()
 await page.goto('/invoices/DP-1043');await expect(page.getByText('₹12,500').first()).toBeVisible();await expect(page.getByText('Promised by Thu 17 Dec')).toBeVisible()
 await page.getByRole('link',{name:'Return to held list'}).click();await expect(page.getByRole('link',{name:'View promise, Palm Gears DP-1043'})).toBeVisible()
})
test('A07 A07.4 · the what-if never changes the invoice, and a timeout is recoverable',async({page})=>{
 await sample(page);const before=(await call(page,'invoices/DP-1042')).forecast;await ashwood(page).click()
 let n=0;await page.route('**/assumptions',r=>n++?r.continue():r.abort());const go=panel(page).getByRole('button',{name:'Compare assumptions'})
 await go.click();await expect(panel(page).getByRole('alert').filter({hasText:lost})).toBeVisible()
 await go.click();await expect(panel(page).getByText('If this invoice were ₹32,000')).toBeVisible();await expect(panel(page).getByText('A what-if only.')).toBeVisible()
 await panel(page).getByRole('button',{name:'Reset comparison'}).click();await expect(panel(page).getByRole('heading',{name:'Why this estimate?'})).toBeFocused();expect((await call(page,'invoices/DP-1042')).forecast).toEqual(before)
})
test('A08.1 A08.4 DP-044 · a first invoice opens by keyboard and invents no risk',async({page})=>{
 await sample(page);await page.getByRole('link',{name:'Review first invoice, Cove Labels DP-1045'}).focus();await page.keyboard.press('Enter')
 await expect(panel(page).getByRole('heading',{name:'Cove Labels'})).toBeFocused();await expect(panel(page).getByText('This is the first invoice for this buyer.')).toBeVisible();expect(await panel(page).textContent()).not.toMatch(/\d%/)
 await page.goto('/customers/cove');await expect(page.getByText('No past invoices yet.')).toBeVisible();await expect(page.getByText('₹21,000').first()).toBeVisible()
})
test('A12.4 A12.5 · a buyer account includes held balances and opens once',async({page})=>{
 await sample(page,'/customers');await page.getByRole('link',{name:'View customer Lake Tools'}).dblclick();await expect(page.getByRole('heading',{name:'Lake Tools'})).toBeVisible()
 await expect(page.getByText('₹8,750').first()).toBeVisible();await expect(page.getByText('Quantity dispute')).toBeVisible();expect(await page.locator('main').textContent()).not.toMatch(/\d%/)
})
test('DP-062 · on the second page, closing the panel returns focus and scroll',async({page})=>{
 await sample(page)
 const csv=['invoice_ref,customer_ref,customer_name,issue_date,due_date,currency,amount,contact_alias',...Array.from({length:60},(_,i)=>'PG-9'+String(i).padStart(2,'0')+',bulk,Bulk Fixtures,2026-12-01,2026-12-17,INR,'+(100+i)+'.00,bulk-demo')].join('\n')
 const r=await page.request.post('/api/v1/imports/preview',{multipart:{file:{name:'a.csv',mimeType:'text/csv',buffer:Buffer.from(csv)},mapping:'{}',history:'false'}})
 await call(page,'imports/'+(await r.json()).data.previewId+'/commit',{requestKey:crypto.randomUUID()})
 await call(page,'customers/bulk/contact',{consent:true,rev:(await call(page,'customers/bulk')).rev});await page.reload()
 await page.getByRole('button',{name:'Show 50 more'}).click();const link=rows(page).nth(57).getByRole('link').first();await link.focus();await expect(link).toBeInViewport() // WebKit scrolls to focus a moment later.
 const y=await page.evaluate(()=>scrollY);expect(y).toBeGreaterThan(500)
 await page.keyboard.press('Enter');await expect(panel(page).getByRole('heading',{name:'What is open?'})).toBeVisible()
 await page.keyboard.press('Escape');await expect(link).toBeFocused();expect(Math.abs(await page.evaluate(()=>scrollY)-y)).toBeLessThan(80)
})
test('DP-065 · an empty workspace offers an import, not zero charts',async({page})=>{
 await sample(page,'/collections','empty');await expect(page.getByRole('heading',{name:'No invoices yet'})).toBeVisible();await expect(page.getByRole('link',{name:'Download a sample CSV'})).toBeVisible();await expect(strip(page)).toHaveCount(0)
 for(const p of ['/invoices','/customers','/inbox','/activity','/evidence']){await page.goto(p);await expect(page.getByRole('heading',{level:1})).toBeVisible()}
})
test('DP-069 · state is written in words beside every colour',async({page})=>{
 await sample(page)
 for(const t of ['Due today','Due in 4 days','Due in 2 days'])await expect(page.getByText(t).first()).toBeVisible()
 await page.locator('summary').filter({hasText:'On hold'}).click()
 for(const t of ['Promise through 17 Dec','Quantity dispute','Payment reported','Buyer opted out of reminders'])await expect(page.getByText(t,{exact:true})).toBeVisible()
})
test('DP-051 A27.4 · without a model, due dates order the list and no metric is shown as zero',async({page})=>{
 const at='http://127.0.0.1:3206';await page.request.post(at+'/api/v1/demo/sessions',{data:{mode:'sample'}});await page.goto(at+'/collections')
 await expect(page.getByText('The estimate is unavailable, so this list is sorted by due date.')).toBeVisible()
 expect(await refs(page)).toEqual(['DP-1047','DP-1046','DP-1042','DP-1045']);await expect(total(page)).toHaveText('₹1,42,000');await expect(page.getByRole('button',{name:'Recommended',exact:true})).toBeDisabled()
 await page.goto(at+'/evidence');await expect(page.getByText('The evaluation report is unavailable.')).toBeVisible();expect(await page.locator('main').textContent()).not.toMatch(/%/)
 await page.getByRole('link',{name:'View model metadata'}).click();await expect(page.getByText('The model file is missing or damaged.')).toBeVisible()
})
