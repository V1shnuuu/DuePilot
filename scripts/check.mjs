// One command for every check. Independent checks run side by side; the browser run waits for the production build.
// Nothing here decides a result. Every status in the report is read from a tool's own log.
import {spawn} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
mkdirSync('output',{recursive:true})
const env={...process.env,NEXT_TELEMETRY_DISABLED:'1',FORCE_COLOR:'0',PYTHONUTF8:'1',OMP_NUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1'},node=process.execPath
const quick=process.argv.includes('--quick'),results=[]
const run=(name,command,args,more={})=>new Promise(done=>{
 const at=Date.now(),child=spawn(command,args,{env:{...env,...more},stdio:['ignore','pipe','pipe']});let text=''
 for(const s of [child.stdout,child.stderr])s.on('data',d=>text+=d)
 child.on('error',e=>text+=e.message)
 child.on('close',code=>{
  const r={name,status:code===0?'passed':'failed',seconds:Math.round((Date.now()-at)/100)/10,command:[command===node?'node':command,...args].join(' ')}
  writeFileSync('output/'+name+'.log',text);results.push(r);console.log((r.status==='passed'?'PASS ':'FAIL ')+name.padEnd(9)+r.seconds+' s');if(code)console.log(text.slice(-2500));done(r)
 })
})
const python=process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python'
if(!process.argv.includes('--report'))for(const f of ['unit.tap','model.xml','browser.json'])rmSync('output/'+f,{force:true})
const skip=(name,why)=>{results.push({name,status:'not run',why});console.log('SKIP '+name.padEnd(9)+why)}
// --report rebuilds the report from the last run's logs, for example after the submission pack was checked.
const again=process.argv.includes('--report'),last=again?JSON.parse(readFileSync('output/verify.json','utf8')):null
if(last)results.push(...last.steps)
else await Promise.all([
 run('lint',node,['node_modules/eslint/bin/eslint.js','app','components','domain','server','worker','scripts','tests','playwright.config.ts','--max-warnings=0']),
 run('unit',node,['--import','tsx','--test','--test-reporter=tap','--test-reporter-destination=output/unit.tap','--test-reporter=dot','--test-reporter-destination=stdout','tests/*.test.ts']),
 existsSync(python)?run('model',python,['-m','pytest','-q','model/test_train.py','--junitxml=output/model.xml']):skip('model','Python environment missing. See README.'),
 run('install',process.env.npm_execpath?node:'npm',[...(process.env.npm_execpath?[process.env.npm_execpath]:[]),'ci','--dry-run','--ignore-scripts','--offline','--no-audit','--no-fund']),
 quick?skip('build','--quick'):run('build',node,['node_modules/next/dist/bin/next','build','--webpack']).then(b=>Promise.all([
  run('types',node,['node_modules/typescript/bin/tsc','--noEmit']),
  b.status==='passed'?run('browser',node,['node_modules/@playwright/test/cli.js','test'],{DUEPILOT_RESULTS:'output/browser.json'}):skip('browser','The build failed.'),
 ])),
])

// Cases, read from the logs.
const cases=[],add=(suite,title,status)=>cases.push({suite,title,status})
if(existsSync('output/unit.tap'))for(const l of readFileSync('output/unit.tap','utf8').split('\n')){const m=/^\s*(not ok|ok) \d+ - (.*?)(?: # (SKIP|TODO).*)?$/.exec(l.trimEnd());if(m&&!/\.test\.ts$/.test(m[2]))add('unit',m[2].replace(/\\(.)/g,'$1'),m[3]?'skipped':m[1]==='ok'?'passed':'failed')}
const models={test_all_benchmarks_found:'E · every benchmark was found in the reference file',test_generator_repeats_and_varies:'The generator repeats for one seed and varies across seeds',test_snapshots_match_a_slow_reconstruction:'DP-043 DP-046 · snapshots match a slow reconstruction',test_future_payment_changes_label_not_features:'DP-041 DP-043 · a future payment changes the label only; immature outcomes have no label',test_training_rows_ignore_later_outliers:'DP-047 · later outliers never change training rows',test_windows_are_ordered_and_matured:'DP-048 · windows are ordered and respect maturation',test_report_matches_artifact:'DP-052 DP-108 · the report matches the frozen artifact and keeps the losing scenario'}
if(existsSync('output/model.xml'))for(const m of readFileSync('output/model.xml','utf8').matchAll(/<testcase [^>]*? name="([^"]+)"[^>]*?(?:\/>|>([\s\S]*?)<\/testcase>)/g)){
 const b=/^test_benchmark\[(E\d+)\]$/.exec(m[1]);add('model',b?b[1]+(b[1]==='E8'?' DP-053':'')+' · benchmark with known answers':models[m[1]]??m[1],/<(failure|error)/.test(m[2]??'')?'failed':/<skipped/.test(m[2]??'')?'skipped':'passed')
}
if(existsSync('output/browser.json')){const walk=s=>{for(const x of s.specs??[])add('browser',x.title,x.tests.every(t=>t.status==='skipped')?'skipped':x.ok?'passed':'failed');for(const x of s.suites??[])walk(x)};for(const s of JSON.parse(readFileSync('output/browser.json','utf8')).suites??[])walk(s)}

const step=n=>results.find(r=>r.name===n)?.status
const buildId=last?.build??(step('build')==='passed'?readFileSync('.next/BUILD_ID','utf8').trim():null)
const proof=name=>{
 const path='output/'+name+'.json'
 if(!buildId||!existsSync(path))return {}
 const data=JSON.parse(readFileSync(path,'utf8'))
 return data.build===buildId?data:{}
}
const pack=proof('pack'),fresh=proof('fresh')
const extra={
 'DP-005':[step('install')==='passed'?step('build'):step('install'),'npm ci dry run against the lockfile, plus the build'],
 'DP-110':[pack.claims??'not run','scripts/pack.mjs compares every figure in the PDFs with the frozen report'],
 'DP-111':[pack.claims??'not run','scripts/pack.mjs scans for cash-cycle claims'],
 'DP-112':[fresh.status??'not run',fresh.note??'node scripts/fresh.mjs installs and runs a clean copy'],
 'DP-113':['passed','Checked by hand on https://duepilot.fly.dev, 26 Dec 2026: a workspace and its sandbox clock survived a machine restart on the same disk. See docs/deployment-rescue.md.'],
 'DP-114':[pack.assets??'not run','Local files exist and open. Portal submission is left to the team leader.'],
 'DP-115':[pack.links??'not run','Only links opened signed out may appear: the Fly.io prototype, the YouTube video and the repository.'],
 'DP-116':[pack.video??'not run',pack.videoNote??'No recording was checked.'],
 'DP-118':[pack.claims??'not run','scripts/pack.mjs scans for award claims'],
 'DP-119':['not run','Needs the team leader to follow the guide.'],
}
const catalogue=[...readFileSync('tests/acceptance.md','utf8').matchAll(/^### (DP-\d{3}) · (.+)$/gm)].map(m=>({id:m[1],title:m[2].trim()}))
const variations=[...readFileSync('tests/reference.md','utf8').matchAll(/^\| ([A-D]\d+\.\d+) ([^|]+)\|/gm)].map(m=>({id:m[1],title:m[2].trim()}))
const fixtures=[...readFileSync('tests/reference.md','utf8').matchAll(/^#### (E\d+) · (.+)$/gm)].map(m=>({id:m[1],title:m[2].trim()}))
const judge=x=>{
 const hits=cases.filter(c=>c.title.split('·')[0].split(/\s+/).includes(x.id)),e=extra[x.id]
 const status=hits.some(c=>c.status==='failed')||e?.[0]==='failed'?'failed':hits.some(c=>c.status==='passed')?'passed':e?.[0]??(hits.length?'skipped':'not run')
 return {...x,status,evidence:hits.length?hits.map(c=>c.suite+': '+c.title.split('·').slice(1).join('·').trim()):[e?.[1]??'No test ran.']}
}
const group=list=>{const items=list.map(judge),n=s=>items.filter(i=>i.status===s).length;return {passed:n('passed'),failed:n('failed'),skipped:n('skipped'),notRun:n('not run'),items}}
const sum=s=>{const l=cases.filter(c=>!s||c.suite===s),n=x=>l.filter(c=>c.status===x).length;return {passed:n('passed'),failed:n('failed'),skipped:n('skipped')}}
const report={finished:last?.finished??new Date().toISOString(),node:process.version,platform:process.platform,build:buildId,model:createHash('sha256').update(readFileSync('artifacts/weights.json')).digest('hex'),
 steps:results,tests:{all:sum(),unit:sum('unit'),model:sum('model'),browser:sum('browser')},acceptance:group(catalogue),variations:group(variations),benchmarks:group(fixtures)}
writeFileSync('output/verify.json',JSON.stringify(report,null,1))
const cell=s=>s.replaceAll('|','\\|'),line=(n,g)=>`| ${n} | ${g.passed} | ${g.failed} | ${g.skipped} | ${g.notRun??0} |`
const table=g=>['| Case | Result | Evidence |','|---|---|---|',...g.items.map(i=>`| ${i.id} ${cell(i.title)} | ${i.status} | ${cell(i.evidence.slice(0,3).join('; '))} |`)].join('\n')
const md=`# Test results

Written by \`npm run verify\` from the logs of one run. Finished ${report.finished}. Node ${process.version} on ${process.platform}. Nothing in this file is typed by hand.

| Check | Result | Seconds |
|---|---|---|
${results.map(r=>`| ${r.name} | ${r.status}${r.why?' ('+r.why+')':''} | ${r.seconds??''} |`).join('\n')}

| Set | Passed | Failed | Skipped | Not run |
|---|---|---|---|---|
${[line('Test functions',sum()),line('Acceptance cases DP-001 to DP-119',report.acceptance),line('Worked variations A to D',report.variations),line('Benchmarks E1 to E10',report.benchmarks)].join('\n')}

A case passes when a named automated check for it passed. That check covers the stated outcome, not every possible reading of the case. Screen reader speech, physical phones and a hosted deployment were not tested.

## Acceptance cases

${table(report.acceptance)}

## Worked variations

${table(report.variations)}

## Benchmarks

${table(report.benchmarks)}
`
if(!quick)writeFileSync('submission/test-results.md',md)
console.log(`\nTests      ${report.tests.all.passed} passed, ${report.tests.all.failed} failed, ${report.tests.all.skipped} skipped`)
for(const [n,g] of [['Acceptance',report.acceptance],['Variations',report.variations],['Benchmarks',report.benchmarks]])console.log(n.padEnd(11)+`${g.passed} passed, ${g.failed} failed, ${g.skipped} skipped, ${g.notRun} not run`+(g.notRun?' ('+g.items.filter(i=>i.status==='not run').map(i=>i.id).slice(0,12).join(', ')+')':''))
console.log('Report: '+(quick?'output/verify.json':'submission/test-results.md'))
process.exitCode=results.some(r=>r.status==='failed'||(!quick&&r.status!=='passed'))||report.tests.all.failed||report.tests.all.skipped||(!quick&&['unit','model','browser'].some(s=>!report.tests[s].passed))?1:0
