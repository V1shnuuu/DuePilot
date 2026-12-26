import {defineConfig} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// A fresh private database per run. Never the saved demo database.
const dir=process.env.DUEPILOT_RUN??=mkdtempSync(join(tmpdir(),'duepilot-browser-'))
const env={...process.env as Record<string,string>,NEXT_TELEMETRY_DISABLED:'1',DUEPILOT_PROXY_HOPS:'1'}
export default defineConfig({
 testDir:'tests/browser',timeout:45_000,expect:{timeout:8_000},fullyParallel:true,workers:Number(process.env.PW_WORKERS??5),retries:0,forbidOnly:true,
 outputDir:'test-results',reporter:[['list'],['json',{outputFile:process.env.DUEPILOT_RESULTS??'output/browser-last.json'}]],
 use:{baseURL:'http://127.0.0.1:3205',actionTimeout:10_000,viewport:{width:1440,height:960},locale:'en-IN',timezoneId:'America/New_York',screenshot:'only-on-failure'},
 // DUEPILOT_EXTERNAL=1 tests an app that is already running on port 3205, such as the container.
 webServer:[
  ...(process.env.DUEPILOT_EXTERNAL==='1'?[]:[{command:'node scripts/run.mjs demo',url:'http://127.0.0.1:3205/api/v1/health',timeout:120_000,reuseExistingServer:false,env:{...env,PORT:'3205',DUEPILOT_DB:join(dir,'browser.sqlite')}}]),
  {command:'node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3206',url:'http://127.0.0.1:3206/api/v1/health',timeout:120_000,reuseExistingServer:false,env:{...env,NODE_ENV:'production',DUEPILOT_DB:join(dir,'no-model.sqlite'),DUEPILOT_ARTIFACTS:join(dir,'missing')}},
 ],
})
