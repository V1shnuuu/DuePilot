import {spawnSync} from 'node:child_process'
const res=spawnSync(process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python',process.argv.slice(2),{stdio:'inherit',env:{...process.env,PYTHONUTF8:'1',OMP_NUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1'}})
if(res.error)console.error(res.error.message)
process.exitCode=res.status??1
