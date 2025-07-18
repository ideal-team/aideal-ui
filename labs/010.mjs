import assert from 'node:assert/strict'
import {build} from 'esbuild'
async function measure(extra){
  const contents=`import '@aideal/ui/style.css';import {Button} from '@aideal/ui';
    function Chart(){return 'AIDEAL_UNUSUAL_CHART_PROBE'}
    window.Button=Button;${extra?'window.Chart=Chart':''}`
  const r=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,minify:true,
    external:['react','react-dom'],metafile:true,write:false,outdir:'artifacts'})
  const css=r.outputFiles.find(f=>f.path.endsWith('.css'))
  assert.match(css?.text??'',/\.ad-button/)
  return r.outputFiles.find(f=>f.path.endsWith('.js'))
}
const small=await measure(false), full=await measure(true)
assert.doesNotMatch(small.text,/AIDEAL_UNUSUAL_CHART_PROBE/)
assert.match(full.text,/AIDEAL_UNUSUAL_CHART_PROBE/)
console.log('Button / Button + Chart',small.contents.length,full.contents.length)
