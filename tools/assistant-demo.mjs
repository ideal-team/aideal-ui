import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {sample} from './sample-tools.mjs'
import {checkFields} from './validate.mjs'
import {version} from './rpc-tools.mjs'
import {entries} from './search.mjs'
const rows=['remarks','store-one','button-submit','modal-open'].map(id=>{
  const {name,source}=sample(id)
  return {id,name,version,description:entries.find(x=>x.name===name).description,
    verified:true,example:source,diagnosis:'随课示例编译通过，请在应用中复验实际交互。'}
})
const hint=checkFields({name:'Modal',fields:'visible,onClose,title,children'}).hint
rows.push({...rows[3],id:'review',verified:false,description:'退款弹窗 · 待修正',
  example:rows[3].example.replace(' open ',' visible '),diagnosis:hint})
const events=JSON.parse(readFileSync('evals/preview-record.json','utf8'))
const data=JSON.stringify({rows,events}).replaceAll('<','\\u003c')
const result=await build({entryPoints:['apps/docs/assistant.jsx'],bundle:true,write:false,
  jsx:'automatic',minify:true,define:{'process.env.NODE_ENV':'"production"'}})
const css=readFileSync('apps/docs/assistant.css','utf8')
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
mkdirSync('artifacts',{recursive:true})
writeFileSync('artifacts/assistant.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>AiDeal UI · 示例查证</title>
<style>${css}</style><main id="demo"></main>
<script type="application/json" id="record">${data}</script><script>${script}</script></html>`)
