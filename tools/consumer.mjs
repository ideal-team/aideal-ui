import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,rmSync,writeFileSync,readFileSync,lstatSync} from 'node:fs'
import assert from 'node:assert/strict'
export function consumer(run,packageDir='packages/ui'){
  const dir=mkdtempSync(join(tmpdir(),'ad-consumer-'))
  const npm=(cwd,...args)=>execFileSync('npm',[...args,'--ignore-scripts','--offline','--no-audit','--no-fund'],{cwd,encoding:'utf8'})
  try{
    const [pack]=JSON.parse(npm(packageDir,'pack','--json','--pack-destination',dir))
    const lock=JSON.parse(readFileSync('package-lock.json','utf8'))
    const deps={react:'19.1.0','react-dom':'19.1.0','@types/react':'19.1.6','@types/react-dom':'19.1.1',typescript:'5.8.3','@aideal/ui':'file:'+pack.filename}
    const manifest={name:'independent-reader',version:'1.0.0',type:'module',private:true,dependencies:deps}
    const packages={'':manifest}
    for(const name of [...Object.keys(deps),'scheduler','csstype']){
      if(name==='@aideal/ui')continue
      const key='node_modules/'+name
      const {dev,...entry}=lock.packages[key]
      packages[key]=entry
    }
    packages['node_modules/@aideal/ui']={version:pack.version,resolved:'file:'+pack.filename,integrity:pack.integrity,peerDependencies:JSON.parse(readFileSync(join(packageDir,'package.json'),'utf8')).peerDependencies}
    writeFileSync(join(dir,'package.json'),JSON.stringify(manifest))
    writeFileSync(join(dir,'package-lock.json'),JSON.stringify({name:manifest.name,version:manifest.version,lockfileVersion:3,requires:true,packages}))
    npm(dir,'ci')
    assert.equal(lstatSync(join(dir,'node_modules/@aideal/ui')).isSymbolicLink(),false)
    const node=(...args)=>execFileSync(process.execPath,args,{cwd:dir,encoding:'utf8'})
    return run({dir,node,pack})
  }finally{rmSync(dir,{recursive:true,force:true})}
}
