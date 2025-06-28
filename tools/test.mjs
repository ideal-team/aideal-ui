import {execFileSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
const names=readdirSync('labs').filter(x=>/^\d{3}\.mjs$/.test(x)).sort()
for(const file of ['checks/verify.mjs',...names.map(f=>'labs/'+f)]){
  console.log('→',file)
  execFileSync(process.execPath,[file],{stdio:'inherit'})
}
console.log(names.length+1,'课检查已通过')
