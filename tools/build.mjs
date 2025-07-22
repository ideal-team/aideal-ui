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

run(tsc,'-p','docs')
await build({entryPoints:['docs/client.tsx'],bundle:true,outfile:'artifacts/preview.js',
  define:{'process.env.NODE_ENV':'"production"'},minify:true})
import {writeFileSync} from 'node:fs'
writeFileSync('artifacts/preview.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>预览订单</title>
<link rel="stylesheet" href="preview.css"><style>body{margin:8vw;font:18px/1.6 system-ui}</style>
<div id="app"></div><script src="preview.js"></script></html>`)
