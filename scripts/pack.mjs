// Builds the submission pack from the frozen report and the last check run, then inspects what it built.
// Measured figures are filled here, so nobody types a benchmark number from memory.
import {chromium} from '@playwright/test'
import {marked} from 'marked'
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const read=f=>readFileSync(f,'utf8'),json=f=>existsSync(f)?JSON.parse(read(f)):null
const report=json('artifacts/report.json'),checks=json('output/verify.json'),film=json('output/record.json')
if(!checks){console.error('Run the checks first: npm run verify');process.exit(1)}
mkdirSync('output/pdf',{recursive:true})
const problems=[],fail=(kind,text)=>problems.push({kind,text})

// Figures
const at=r=>r.budget['5+'],p=(r,k)=>(at(r).stats[k].precision*100).toFixed(1)+'%',n=v=>v.toLocaleString('en-IN'),pt=v=>(v<0?'−':'+')+Math.abs(v*100).toFixed(1),ci=a=>pt(a[0])+' to '+pt(a[1])+' points'
const rupees=v=>'₹'+Math.round(Number(v)/100).toLocaleString('en-IN'),t=report.test,drift=report.stress.drift
const fig={'p5.model':p(t,'model'),'p5.history':p(t,'history'),'p5.calendar':p(t,'calendar'),'p5.drift.model':p(drift,'model'),'p5.drift.calendar':p(drift,'calendar'),'ci.calendar':ci(t.dayCI),'ci.history':ci(t.historyCI),days:n(at(t).days),candidates:n(at(t).candidates),late:n(at(t).positives),version:report.version,artifact:report.artifact.slice(0,8),tests:n(checks.tests.all.passed)}
let slides=read('submission/slides.html')
slides=slides.replace(/(data-fig="([\w.]+)"[^>]*>)[^<]*(<)/g,(_,a,k,c)=>{if(!(k in fig))fail('claims','Unknown figure '+k);return a+fig[k]+c}).replace(/data-width="([\w.]+)" style="width:[^"]*"/g,(_,k)=>`data-width="${k}" style="width:${fig[k]}"`)
writeFileSync('submission/slides.html',slides)
if(checks.tests.all.failed)fail('claims','The last check run has failures. The deck would report a passing count beside them.')

// Model card
const label={replicate:'Same rules, new random buyers',drift:'Buyers’ habits reverse',thin:'Few invoices per buyer',low_delay:'Almost nobody pays late',gaps:'Missing records',terms:'Different credit terms',delayed:'Payments recorded late'}
const row=(name,r)=>at(r).days<report.config.decision.minDays?`| ${name} | ${at(r).days} | Not shown | Not shown | Not shown | Too few days | Too few days |`:`| ${name} | ${at(r).days} | ${p(r,'model')} | ${p(r,'history')} | ${p(r,'calendar')} | ${ci(r.dayCI).replace(' points','')} | ${ci(r.historyCI).replace(' points','')} |`
const s=at(t).stats,card=`# Model card: ${report.version}

Written by \`npm run release:pack\` from \`artifacts/report.json\`. Artifact \`${report.artifact.slice(0,12)}\`, training source \`${report.source.slice(0,12)}\`.

## Purpose

Order the invoices that could get a reminder today, so that a person with time for a few looks at the likeliest late ones first.

**Not for** credit decisions, pricing, refusing customers, or deciding who is contacted. It is not a credit score. A hold, a dispute, missing permission or office hours always wins over the order.

## Data

Synthetic only. A seeded generator (seed ${report.parameters.seed}) creates ${report.parameters.buyers} fictional buyers and ${n(report.generated)} invoices from ${report.parameters.start} to ${report.parameters.end}. Buyers follow five hidden payment patterns plus noise. The patterns never reach the model. No real business, person or payment is in the data. Names and contact details are not inputs.

We wrote the generator, so results describe how well the method recovers rules like ours. They do not describe real buyers.

## What it predicts

Whether an invoice still has a balance after its due day, in India time. A part payment counts as late if any balance remains. Outcomes that cannot be known yet are left out and counted (${n(report.training.immature)} in training).

## What it uses

Facts known when the invoice was issued: number of past outcomes, late share pulled towards the average, the last three outcomes, usual days late, older open invoices, the credit term, and this amount against the buyer's median. With fewer than three past outcomes it gives no estimate.

Logistic regression, regularisation C = ${report.C}, chosen on a separate later window. Training uses invoices issued before ${report.config.windows.train}. Policy and test windows come after it. ${report.test.counts.unseenBuyersCovered} test invoices belong to buyers never seen in training. The other buyers appear in both periods.

## Result

Five daily picks on ${fig.days} test days that had more than five candidates. ${fig.candidates} candidate rows, ${fig.late} of them late. One invoice can be a candidate on several days.

| Order by | Chosen | Paid late | Share late | Of all late invoices | Late value chosen |
|---|---|---|---|---|---|
${[['Model','model'],['Payment history only','history'],['Due date only','calendar']].map(([a,k])=>`| ${a} | ${s[k].selected} | ${s[k].tp} | ${(s[k].precision*100).toFixed(1)}% | ${(s[k].recall*100).toFixed(1)}% | ${rupees(s[k].exposurePaise)} |`).join('\n')}

- **Against due date:** ${fig['ci.calendar']}, 95% interval from resampling days. A clear gain.
- **Against payment history only:** ${fig['ci.history']}. The interval includes zero, so the gain is not established.
- **Late value:** due-date order chose fewer late invoices but larger ones, because it breaks ties by value. If value matters more than count, the model is not better.

## When conditions change

| Test | Days | Model | History | Due date | Against due date | Against history |
|---|---|---|---|---|---|---|
${[row('Main test',t),...Object.entries(report.stress).map(([k,r])=>row(label[k]??k,r))].join('\n')}

Intervals are in percentage points. A test with fewer than ${report.config.decision.minDays} days is not read as a result. When habits reverse, the model is worse than due date. It should then be switched off, and the list falls back to due-date order by itself if the artifact is missing.

## Why the app uses it

The decision rule came with the project brief and is stored in \`model/manifest.json\`. Use the model by default only if its lower bound against due date is above zero on the policy window, it is at least level with payment history, and neither the test nor a fresh random draw reverses that. It passed. A simple late-payment rate would be a reasonable choice too.

## Known errors and limits

- Scores are **not calibrated**. The app never shows a percentage chance.
- It reacts slowly to a sudden change in one buyer.
- It sees invoices and payments only, not disputes, seasons or news.
- Reasons describe what moved the score. They are not causes.
- Average precision on the test is ${t.numeric.model.ap.toFixed(3)}, against ${t.numeric.history.ap.toFixed(3)} for history. Brier score is ${t.numeric.model.brier.toFixed(3)} against ${t.numeric.history.brier.toFixed(3)}.

## Repeat it

\`npm run model\` retrains and evaluates from the fixed seed. \`npm run verify\` checks the metric code against ten small benchmarks with known answers.
`
writeFileSync('submission/model-card.md',card)

// Endpoint reference, from the live route table
const table=spawnSync(process.execPath,['--import','tsx','-e',"import('./server/api.ts').then(m=>console.log(JSON.stringify((m.routes??m.default.routes).map(({method,path,who,about})=>({method,path,who,about})))))"],{encoding:'utf8',env:{...process.env,DUEPILOT_DB:join('output','pack.sqlite')}})
const routes=JSON.parse(table.stdout.trim().split('\n').at(-1)||'[]');if(!routes.length)fail('assets','The route table could not be read. '+table.stderr.slice(-300))
writeFileSync('docs/api.md',`# API

Written from the route table in \`server/api.ts\` by \`npm run release:pack\`. Every path starts with \`/api/v1/\`.

Success returns \`{"data": …}\`. A problem returns \`{"error": {"code", "message", "requestId", "fields"}}\` with a matching status: 401 for an ended session, 403 for a missing right, 404 for a record that is not in this workspace, 409 when the record changed, 410 for a closed link, 422 for input to correct, 429 for too many requests, 503 when the model report is missing. No read changes anything. Amounts are whole paise.

| Method | Path | Who | Purpose |
|---|---|---|---|
${routes.map(r=>`| ${r.method} | \`${r.path}\` | ${r.who} | ${r.about} |`).join('\n')}
`)

// Evidence map
const v=checks,counts=g=>`${g.passed} passed, ${g.failed} failed, ${g.skipped} skipped${g.notRun===undefined?'':', '+g.notRun+' not run'}`
const claims=[
 ['flow','A fictional invoice can go from list to reminder to confirmed test payment, and the balance falls once.','measured software','Harborline sample','npm run verify','submission/test-results.md','One machine, one browser engine, simulated payment.'],
 ['amounts','₹1,42,000 becomes ₹99,200 after one payment of ₹42,800, and stays there when the event repeats.','measured software','Harborline sample','npm run verify','submission/images/04-paid-history-1440.png','Fictional amounts.'],
 ['tests','Automated checks: '+counts(v.tests.all)+'.','measured software','Build '+v.build,'npm run verify','submission/test-results.md','A check covers the stated outcome only.'],
 ['ranking','Five daily picks were paid late '+fig['p5.model']+' of the time, against '+fig['p5.calendar']+' by due date and '+fig['p5.history']+' by payment history alone.','measured on synthetic data','Seed '+report.parameters.seed+', '+report.version,'npm run model','submission/model-card.md','Our own generator. No real buyers.'],
 ['history','The gain over payment history alone is not established: '+fig['ci.history']+'.','measured on synthetic data','Seed '+report.parameters.seed,'npm run model','submission/model-card.md','95% interval, resampled by day.'],
 ['drift','When habits reverse the model loses to due date, '+fig['p5.drift.model']+' against '+fig['p5.drift.calendar']+'.','measured on synthetic data','Scenario drift','npm run model','submission/model-card.md','One scenario.'],
 ['payment','Payments and messages are simulated inside the app.','simulated','Payment simulator and internal inbox','npm run demo','docs/architecture.md','No provider, bank or messaging service was used.'],
 ['price','A ₹799 plan could leave ₹439 a month before acquisition and fixed costs.','hypothesis','Cost sketch','none','submission/validation.md','Every input is assumed.'],
 ['value','DuePilot may save staff time and shorten payment delays.','pending','Two-cycle pilot','none','submission/validation.md','Not tested with any business.'],
 ['hosting','A public address for the prototype.','pending','none','none','docs/deployment.md','Hosting was not authorised.'],
 ['video','A silent captioned recording of the running app.',film?'measured software':'pending',film?'Build '+film.build+', '+film.seconds+' seconds':'none','npm run record','submission/walkthrough.md','Local file. Not uploaded.'],
].map(([id,statement,category,source,command,evidence,limit])=>({id,statement,category,source,command,evidence,limit}))
const need=[
 ['Predict which customers are likely to pay late','Collections order, invoice reasons, model evidence','Slides 3 and 4','model-card.md'],
 ['Automate follow-ups','Reminder review, worker, internal inbox, hold rules','Slides 3 and 6','test-results.md'],
 ['Offer easy digital payment','Buyer page with simulated UPI, checkout and part payment','Slide 5','images/03-checkout-390.png'],
 ['Shorten the cash cycle','Not shown. A pilot plan and its measures','Slide 7','validation.md'],
]
const gates=[
 ['1. A stranger can start, with their own copy','Met','Clean-copy run and two-visitor test. Nobody outside the team has tried it yet.'],
 ['2. Imports reconcile and cannot double','Met','DP-019 to DP-031'],
 ['3. Estimates use only earlier facts, and abstain','Met','DP-043 to DP-057'],
 ['4. Strategies are compared fairly, with an error shown','Met','[model-card.md](model-card.md) and the Model evidence page'],
 ['5. Usable on a small screen and by keyboard','Met in emulation','Widths from 320 px, double text size, axe and a keyboard-only run. No physical phone or screen reader.'],
 ['6. Approved work survives, and stops when facts change','Met','DP-077 to DP-086'],
 ['7. Only a confirmed capture moves money, once','Met','DP-087 to DP-102 and 64 settlement variations'],
 ['8. A buyer sees one bill, and workspaces stay apart','Met','DP-006, DP-007, DP-033 and DP-037'],
 ['9. Figures agree across app, slides and documents','Met','This script compares every percentage and rupee amount'],
 ['10. A clean checkout reproduces it','Met','DP-112. Links stay pending. See [leader-checklist.md](leader-checklist.md).'],
]
writeFileSync('submission/evidence.json',JSON.stringify({generated:v.finished,build:v.build,model:report.artifact,claims},null,1)+'\n')
writeFileSync('submission/evidence.md',`# What each claim rests on

Build \`${v.build}\`. Model \`${report.artifact.slice(0,12)}\`. Checks finished ${v.finished}.

## The problem, mapped to the product

| The problem asks for | In the app | In the deck | Evidence |
|---|---|---|---|
${need.map(([a,b,c,d])=>`| ${a} | ${b} | ${c} | [${d}](${d}) |`).join('\n')}

## Claims

| Claim | Kind | Source | Evidence | Limit |
|---|---|---|---|---|
${claims.map(c=>`| ${c.statement} | ${c.category} | ${c.source} | [${c.evidence.replace('submission/','')}](${c.evidence.startsWith('submission/')?c.evidence.slice(11):'../'+c.evidence}) | ${c.limit} |`).join('\n')}

## Release gates

The team's own standard, not judging criteria.

| Gate | Result | Proof or gap |
|---|---|---|
${gates.map(([g,r,e])=>`| ${g} | ${r} | ${e} |`).join('\n')}

Totals for every case are in [test-results.md](test-results.md).
`)

// PDFs
const font=f=>`<link rel="stylesheet" href="${pathToFileURL(resolve('node_modules/@fontsource-variable/'+f+'/index.css'))}">`
const note=`<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><title>DuePilot concept</title><base href="${pathToFileURL(resolve('submission')+'/')}">${font('source-sans-3')}${font('source-serif-4')}<style>
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}html{-webkit-print-color-adjust:exact}
body{width:210mm;height:297mm;padding:14mm 18mm 11mm;font:400 10.6pt/15pt 'Source Sans 3 Variable','Segoe UI',sans-serif;color:#152C27;background:#FFFDF8}
h1{font:650 14pt/18pt 'Source Sans 3 Variable';color:#0F5D4B}h2{font:500 23pt/27pt 'Source Serif 4 Variable',Georgia,serif;margin:3mm 0 2mm}h3{font-weight:600;font-size:11.6pt;line-height:16pt;border-top:1px solid #D5D8CC;padding-top:2.4mm;margin:3.2mm 0 .8mm}
p{margin:0 0 1.4mm}p:has(img){height:75mm;overflow:hidden;border:1px solid #76837C;margin:3mm 0 3.4mm}img{display:block;width:100%}h2+p{color:#435751}body>p:last-child{border-top:1px solid #152C27;padding-top:2.4mm;margin-top:3.6mm}</style></head><body>${marked.parse(read('submission/idea.md'))}</body></html>`
writeFileSync('output/idea.html',note)
const browser=await chromium.launch(),page=await browser.newPage(),ready=()=>page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
await page.goto(pathToFileURL(resolve('output/idea.html')).href);await ready();await page.pdf({path:'submission/idea.pdf',preferCSSPageSize:true,printBackground:true,tagged:true})
await page.setViewportSize({width:1280,height:720});await page.goto(pathToFileURL(resolve('submission/slides.html')).href);await ready()
const crowded=await page.evaluate(()=>[...document.querySelectorAll('.slide')].flatMap(s=>{const foot=s.querySelector('.foot').getBoundingClientRect(),out=[];for(const e of s.querySelectorAll('h1,h2,p,li,td,th,figcaption,.clip')){if(e.closest('.foot'))continue;const b=e.getBoundingClientRect(),box=s.getBoundingClientRect();if(b.bottom>foot.top+1&&b.left<foot.right&&b.width)out.push(s.id+' runs into its footer: '+e.textContent.slice(0,40));if(b.right>box.right)out.push(s.id+' leaves the slide: '+e.textContent.slice(0,40))}return out}))
for(const c of crowded)fail('assets',c)
await page.pdf({path:'submission/slides.pdf',preferCSSPageSize:true,printBackground:true,tagged:true});await browser.close()
const py=process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python'
const look=spawnSync(py,['-c',`
import json,sys,fitz
from pypdf import PdfWriter,PdfReader
w=PdfWriter()
for f in ('idea','slides'):
  for p in PdfReader(f'submission/{f}.pdf').pages:w.add_page(p)
w.add_metadata({'/Title':'DuePilot: concept and presentation'});w.write('submission/idea-and-presentation.pdf')
out={}
for f in ('idea','slides','idea-and-presentation'):
  d=fitz.open(f'submission/{f}.pdf')
  out[f]=dict(pages=[dict(size=[round(p.rect.width),round(p.rect.height)],text=p.get_text(),fonts=sorted({x[3] for x in p.get_fonts()}),edge=max([b[2]-p.rect.width for b in p.get_text('blocks')]+[b[3]-p.rect.height for b in p.get_text('blocks')]+[-99])) for p in d])
  if f!='idea-and-presentation':
    for i,p in enumerate(d,1):p.get_pixmap(dpi=96).save(f'output/pdf/{f}-{i}.png')
json.dump(out,sys.stdout)
`],{encoding:'utf8',maxBuffer:5e7,env:{...process.env,PYTHONUTF8:'1'}})
if(look.status)throw new Error(look.stderr)
const pdf=JSON.parse(look.stdout),want={idea:[1,595,842],slides:[8,960,540]}
for(const [f,[count,w,h]] of Object.entries(want)){const d=pdf[f].pages;if(d.length!==count)fail('assets',f+'.pdf has '+d.length+' pages, not '+count);for(const [i,q] of d.entries()){if(Math.abs(q.size[0]-w)>2||Math.abs(q.size[1]-h)>2)fail('assets',f+' page '+(i+1)+' is '+q.size);if(q.edge>1)fail('assets',f+' page '+(i+1)+' has text past the edge');if(q.text.trim().length<120)fail('assets',f+' page '+(i+1)+' has almost no text')}}
const all=pdf['idea-and-presentation'].pages;if(all.length!==9||all[0].size[0]>all[0].size[1]||all[1].size[0]<all[1].size[1])fail('assets','The combined PDF is not concept first, then eight slides')
for(const [i,title] of JSON.parse(read('submission/story.json')).entries())if(!pdf.slides.pages[i]?.text.replace(/\s+/g,' ').includes(title))fail('assets','Slide '+(i+1)+' does not carry its title: '+title)

// Read everything that would be handed over
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)]),files=['README.md',...walk('docs'),...walk('submission')].map(f=>f.replaceAll('\\','/'))
const texts=Object.fromEntries(files.filter(f=>/\.(md|html|json|vtt)$/.test(f)).map(f=>[f,read(f)]));for(const f of Object.keys(pdf))texts['submission/'+f+'.pdf']=pdf[f].pages.map(q=>q.text).join('\n')
const allowed=new Set();(function dig(x){if(x&&typeof x==='object')for(const [k,y] of Object.entries(x)){if(k==='precision'||k==='recall')allowed.add((y*100).toFixed(1)+'%');dig(y)}})(report)
const money=new Set([14200000,9920000,12400000,10925000,6645000,9125000,6380000,2100000,4580000,5190000,875000,4280000,1800000,2480000,0,79900,43900,31900,16900,12000,24000,9000,15000,30000,40,...Object.values(s).map(x=>Math.round(x.exposurePaise/100)*100)].map(v=>(v/100).toLocaleString('en-IN',{minimumFractionDigits:v%100?2:0})))
const banned=[[/award[- ]winning|prize[- ]winning|best AI|best UI/i,'award claim'],[/bank[- ]grade|regulator approved|RBI[- ]approved|certified by/i,'approval claim'],[/(reduc|cut|shorten)(es|ed|s)? (days|payment delays|the cash cycle) by \d/i,'cash-cycle result'],[/customers love|our customers|trusted by/i,'customer claim'],[/C:\\Users|\/Users\/|AppData/i,'local folder'],[/[\w.+-]+@[\w-]+\.(com|in|org|edu)/i,'email address'],[/lorem ipsum|TODO|TBD|example\.com|your-/i,'placeholder'],[/[?#&](token|key)=/i,'secret in a link']]
for(const [f,text] of Object.entries(texts)){
 for(const [re,why] of banned){const m=re.exec(text);if(m)fail('claims',f+': '+why+' “'+m[0]+'”')}
 if(f.includes('test-results'))continue
 for(const m of text.matchAll(/(\d+\.\d)%/g))if(!allowed.has(m[0])&&!/width:/.test(text.slice(m.index-8,m.index)))fail('claims',f+': '+m[0]+' is not in the frozen report')
 for(const m of text.matchAll(/₹\s?([\d,]+(?:\.\d\d)?)/g))if(!money.has(m[1].replace(/,$/,'')))fail('claims',f+': ₹'+m[1]+' is not a sample or cost figure')
}
for(const f of files.filter(f=>f.endsWith('.md')))for(const m of texts[f].matchAll(/\]\(([^)#:]+)\)/g))if(!existsSync(join(dirname(f),m[1])))fail('assets',f+' links to a missing file: '+m[1])
for(const m of slides.matchAll(/src="([^"]+)"/g))if(!existsSync(join('submission',m[1])))fail('assets','The slides miss '+m[1])
const pending=['fields.md','prototype.md','finale.md'].every(f=>/Pending/.test(texts['submission/'+f]))&&!Object.entries(texts).some(([f,x])=>f.startsWith('submission/')&&/https?:\/\/(?!127\.0\.0\.1)/.test(x)&&!f.endsWith('slides.html'))
if(!pending)fail('links','A link looks finished but was never verified')
const fields=Object.fromEntries([...texts['submission/fields.md'].matchAll(/^## (.+)\n\n([\s\S]*?)(?=\n## |$(?![\s\S]))/gm)].map(m=>[m[1],m[2].trim().length]))
const build=existsSync('.next/BUILD_ID')?read('.next/BUILD_ID').trim():'',video=film&&existsSync('submission/walkthrough.mp4')?film.build===build?'passed':'not run':'not run'
const ok=k=>problems.some(x=>x.kind===k)?'failed':'passed'
writeFileSync('output/pack.json',JSON.stringify({assets:ok('assets'),claims:ok('claims'),links:ok('links'),video,videoNote:film?film.build===build?'scripts/record.mjs filmed this build and checked the amounts on screen':'The recording is from an older build. Run npm run record.':'No recording. Run npm run record.',fields,problems,files:files.length},null,1))
for(const x of problems)console.log('PROBLEM '+x.kind+': '+x.text)
console.log(`PDFs: concept 1 page, slides ${pdf.slides.pages.length}, combined ${all.length}. Video: ${video}. ${problems.length} problems. `+['idea','slides','idea-and-presentation'].map(f=>f+'.pdf '+Math.round(statSync('submission/'+f+'.pdf').size/1024)+' KB').join(', '))
spawnSync(process.execPath,['scripts/check.mjs','--report'],{stdio:'inherit'})
process.exitCode=problems.length?1:0
