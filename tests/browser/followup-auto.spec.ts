import AxeBuilder from '@axe-core/playwright'
import {test,expect,call,fits,sample,schedule} from './kit'

test('automatic follow-up · shows the list first, waits for a first approval, then schedules the next steps itself',async({page})=>{
 await sample(page,'/settings')
 const section=page.getByRole('region',{name:'Automatic follow-up'})
 await expect(section.getByText('Off. Every reminder waits for you')).toBeVisible()
 await section.getByRole('button',{name:'Review and turn on'}).click()
 const dialog=page.getByRole('dialog',{name:'Turn on automatic follow-up?'})
 await expect(dialog.getByText('0 to schedule')).toBeVisible()
 expect((await call(page,'sequence')).enabled,'looking changes nothing').toBe(false)
 await dialog.getByRole('button',{name:'Turn on'}).click()
 await expect(section.getByText('On. Due reminders are scheduled each working day')).toBeVisible()
 await expect(section.getByRole('status')).toContainText('waiting for you')
 // The refresh streams the page title back in; scan once it is there.
 await expect(page).toHaveTitle('Settings · DuePilot')
 expect((await new AxeBuilder({page}).analyze()).violations).toEqual([])
 // A person approves the first reminder to a buyer. From then on the next due step goes on its own.
 await schedule(page,'DP-1042',['early4']);await call(page,'demo/advance',{minutes:30})
 const sent=async()=>(await call(page,'inbox')).items.filter((m:{body:string})=>m.body.includes('DP-1042')).length
 await expect.poll(sent,{timeout:8000}).toBe(1)
 await call(page,'demo/advance',{to:Date.parse('2026-12-21T10:00:00+05:30')})
 const plan=(await call(page,'sequence')).today
 expect(plan.scheduled.map((l:{ref:string})=>l.ref)).toContain('DP-1042')
 await call(page,'demo/advance',{minutes:30})
 await expect.poll(sent,{timeout:8000}).toBe(2)
 await page.goto('/collections')
 await expect(page.getByRole('region',{name:'Automatic follow-up today'})).toContainText('scheduled')
 await page.setViewportSize({width:390,height:844});await page.getByText(/^Waiting for you/).first().click();await fits(page)
 await page.goto('/settings');await section.getByRole('button',{name:'Turn off'}).click()
 await expect(section.getByText('Off. Every reminder waits for you')).toBeVisible()
})
test('security · pages and replies carry a content policy and refuse to be framed',async({page})=>{
 for(const path of ['/','/api/v1/health']){
  const h=(await page.request.get(path)).headers()
  expect(h['content-security-policy']).toContain("default-src 'self'");expect(h['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(h['content-security-policy']).not.toContain('unsafe-eval');expect(h['x-frame-options']).toBe('DENY')
 }
})
