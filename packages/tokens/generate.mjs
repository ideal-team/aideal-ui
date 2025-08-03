import {tokens,resolveTokens} from './source.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const values=resolveTokens(tokens)
const bg=tokens.buttonBg==='$accent'?'var(--ad-accent)':values.buttonBg
const css=`:root{--ad-accent:${values.accent};--ad-space:${values.space}}
.ad-button{color:white;background:var(--ad-button-bg,${bg});padding:var(--ad-space) 1rem}
`
writeFileSync('packages/ui/dist/style.css',css+readFileSync('packages/tokens/theme.css','utf8'))
writeFileSync('packages/ui/dist/tokens.d.ts','export type TokenName = '+Object.keys(values).map(k=>JSON.stringify(k)).join(' | ')+'\n')
