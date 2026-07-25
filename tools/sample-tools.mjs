import {verified,asSource} from './examples.mjs'
import {define} from './rpc-tools.mjs'
import {searchTools} from './search-tools.mjs'
const files={Button:'Button.tsx',Modal:'Modal.tsx',Select:'Select.tsx','Input.TextArea':'Input.tsx'}
let samples
export function sample(id){
  samples??=verified()
  const item=samples.find(x=>x.id===id)
  if(!item)return {error:'该版本未收录此示例',ids:samples.map(x=>x.id)}
  return {id,name:item.name,source:asSource(item),
    entry:'@aideal/ui',style:'@aideal/ui/style.css',theme:['--ad-accent','--ad-space'],
    declaration:'dist/index.d.ts',repositoryFile:'packages/ui/src/'+files[item.name]}
}
export const sampleTools=[...searchTools,
  define('example','按正例编号读取代码、样式及来源',['id'],args=>sample(args.id))]
