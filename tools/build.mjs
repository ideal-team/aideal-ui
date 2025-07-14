import {execFileSync} from 'node:child_process'
import {rmSync,copyFileSync,mkdirSync} from 'node:fs'
const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'})
const tsc='node_modules/typescript/bin/tsc'
run(tsc) // 首课的对照原型
const dist='packages/ui/dist'
rmSync(dist,{recursive:true,force:true})
mkdirSync(dist,{recursive:true})
copyFileSync('packages/tokens/theme.css',dist+'/style.css')
run(tsc,'-p','packages/ui')
run('apps/docs/index.mjs')
run('apps/trial/index.mjs')

import {build} from 'esbuild'
await build({entryPoints:['packages/ui/src/index.ts'],bundle:true,platform:'node',format:'cjs',
  external:['react','react-dom'],outfile:dist+'/index.cjs'})
