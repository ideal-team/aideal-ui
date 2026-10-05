import {consumer} from './consumer.mjs'
import {buildSync} from 'esbuild'
import {cpSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
consumer(({dir,node,pack})=>{
  cpSync('examples/orders',dir,{recursive:true})
  node('node_modules/typescript/bin/tsc','--noEmit')
  const out=buildSync({absWorkingDir:dir,entryPoints:['main.tsx'],bundle:true,minify:true,
    define:{'process.env.NODE_ENV':'"production"'},write:false,outfile:'app.js',metafile:true})
  const names=Object.keys(out.metafile.inputs)
  assert.ok(names.includes('node_modules/@aideal/ui/dist/style.css'))
  assert.ok(!names.some(n=>n.startsWith('..')||n.includes('packages/ui/src')))
  const text=ext=>out.outputFiles.find(f=>f.path.endsWith(ext)).text
  const script=text('.js').replace(/<\/script/gi,'<\\/script')
  mkdirSync('artifacts',{recursive:true})
  writeFileSync('artifacts/orders.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>订单工作台 · AiDeal UI</title>
    <style>${text('.css')}</style><div id="app"></div><script>${script}</script></html>`)
  console.log(pack.filename,'独立工作台已生成，打开 artifacts/orders.html')
})
