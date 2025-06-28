import {execFileSync} from 'node:child_process'
const n=process.argv[2]?.padStart(3,'0')
if(!/^\d{3}$/.test(n))throw Error('npm run lesson -- 005')
for(const file of ['tools/build.mjs',n==='001'?'checks/verify.mjs':'labs/'+n+'.mjs']){
  execFileSync(process.execPath,[file],{stdio:'inherit'})
}
