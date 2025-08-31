import {tokens,resolveTokens} from './source.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const values=resolveTokens(tokens)
const bg=tokens.buttonBg==='$accent'?'var(--ad-accent)':values.buttonBg
const css=`:root{--ad-accent:${values.accent};--ad-space:${values.space}}
.ad-button{color:white;background:var(--ad-button-bg,${bg});padding:var(--ad-space) 1rem}
`
writeFileSync('packages/ui/dist/style.css',css+readFileSync('packages/tokens/theme.css','utf8'))

import {keys,verifyKeys} from './public.mjs'
import {mkdirSync} from 'node:fs'
for(const source of ['docs/theme.json','ai/theme.json'])
  verifyKeys(values,source,JSON.parse(readFileSync(source,'utf8')).uses)
const manifest=Object.fromEntries(keys.map(k=>[k,{css:'--ad-'+k,value:values[k]}]))
writeFileSync('packages/ui/dist/tokens.json',JSON.stringify(manifest,null,2))
writeFileSync('packages/ui/dist/tokens.d.ts','export type TokenName = '+keys.map(k=>JSON.stringify(k)).join(' | ')+'\n')
mkdirSync('artifacts',{recursive:true})
writeFileSync('artifacts/tokens.html','<!doctype html><meta charset="utf-8"><title>主题预览</title><h1>公开设计变量</h1>'+
  Object.values(manifest).map(({css,value})=>`<p>${css} · ${value}</p><div style="background:${values.accent};height:${css==='--ad-space'?value:'48px'}"></div>`).join(''))
