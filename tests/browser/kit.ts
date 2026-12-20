import {test as base,expect,type BrowserContext,type Page} from '@playwright/test'
/** Every test gets its own visitor address and browser context, so workspaces never mix. */
export const test=base.extend<{quiet:void}>({
 extraHTTPHeaders:async({},give)=>{await give({'x-forwarded-for':'test-'+Math.random().toString(36).slice(2)})},
 quiet:[async({page,context},give)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  // A blocked script or style shows up only in the console, so fail on that too.
  context.on('console',m=>{if(/content.security.policy/i.test(m.text()))errors.push(m.text())})
  await give();expect(errors,'uncaught page errors').toEqual([])},{auto:true}],
})
export {expect}
export type {Page}
type Owner=Page|BrowserContext
export async function call<T=any>(page:Owner,path:string,body?:unknown):Promise<T>{
 const r=body===undefined?await page.request.get('/api/v1/'+path):await page.request.post('/api/v1/'+path,{data:body as object}),json=await r.json()
 if(!r.ok())throw new Error(path+' '+r.status()+' '+JSON.stringify(json))
 return json.data
}
export async function sample(page:Page,path='/collections',mode='sample'){await call(page,'demo/sessions',{mode});await page.goto(path)}
export async function schedule(page:Page,ref='DP-1042',slotKeys=['early4','first']){
 const p=await call(page,'invoices/'+ref+'/reminder-preview',{slotKeys})
 return call(page,'invoices/'+ref+'/schedules',{previewId:p.previewId,requestKey:crypto.randomUUID()})
}
/** Approves the canonical pair, reaches Monday 10:30 and waits for the separate worker to deliver. */
export async function delivered(page:Page,ref='DP-1042'){
 await schedule(page,ref);await call(page,'demo/advance',{minutes:30})
 await expect.poll(async()=>(await call(page,'inbox')).items.length,{timeout:8000}).toBe(1)
 return (await call(page,'inbox')).items[0].id as string
}
export async function buyer(page:Page,id?:string){
 id??=await delivered(page)
 await call(page,'inbox/'+id+'/open',{})
 const pay=await page.context().newPage();await pay.setViewportSize({width:390,height:844});await pay.goto('/pay')
 return pay
}
export const total=(page:Page)=>page.getByTestId('outstanding')
export const rows=(page:Page)=>page.getByRole('table',{name:'Invoices to follow up'}).locator('[data-ref]')
export const refs=(page:Page)=>rows(page).evaluateAll(a=>a.map(x=>(x as HTMLElement).dataset.ref))
export const strip=(page:Page)=>page.getByRole('group',{name:'Filter by due date'})
export const panel=(page:Page)=>page.getByRole('complementary')
/** Nothing may need sideways scrolling, and no text may be cut off inside its own box. */
export async function fits(page:Page){
 const bad=await page.evaluate(()=>{
  const w=document.documentElement.clientWidth,out:string[]=[]
  if(document.documentElement.scrollWidth>w)out.push(location.pathname+' is '+document.documentElement.scrollWidth+' wide in '+w+': '+[...document.querySelectorAll<HTMLElement>('body *')].filter(e=>e.getBoundingClientRect().right>w+1&&!e.closest('.scroll')).slice(0,4).map(e=>e.tagName+' '+(e.textContent??'').slice(0,30)).join(' | '))
  for(const e of document.querySelectorAll<HTMLElement>('button,a,h1,h2,h3,dd,td,[role=cell],.num')){
   const b=e.getBoundingClientRect(),c=getComputedStyle(e)
   if(!b.width||c.visibility==='hidden'||e.closest('.sr,.scroll,.skip,details:not([open])'))continue
   if(b.right>w+1||b.left<-1)out.push(e.tagName+' “'+e.textContent!.slice(0,30)+'” leaves the page')
   if(c.display!=='inline'&&e.scrollWidth>e.clientWidth+2)out.push(e.tagName+' “'+e.textContent!.slice(0,30)+'” is cut')
  }
  return out
 })
 expect(bad).toEqual([])
}
