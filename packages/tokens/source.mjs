export const tokens={blue:'#2456ab',green:'#07624f',accent:'$blue',buttonBg:'$accent',space:'8px'}
export function resolveTokens(source){
  function read(key,path){
    if(path.includes(key))throw Error([...path,key].join(' → '))
    const v=source[key]
    if(!Object.hasOwn(source,key)||typeof v!=='string')throw Error('未知变量 '+key)
    return v.startsWith('$')?read(v.slice(1),[...path,key]):v
  }
  return Object.fromEntries(Object.keys(source).map(k=>[k,read(k,[])]))
}
