export async function queryWithFallback(read,version,local,ms=500){
  let reason
  const usable=x=>x?.version===version && Array.isArray(x.hits) &&
    x.hits.length>0 && Buffer.byteLength(JSON.stringify(x))<=4096
  for(let attempt=1;attempt<=2;attempt++){
    const ctrl=new AbortController()
    let timer
    try{
      const deadline=new Promise((_,reject)=>{
        timer=setTimeout(()=>{reject(Error('timeout'));ctrl.abort()},ms)
      })
      const data=await Promise.race([read(ctrl.signal),deadline])
      if(usable(data)) return {via:'tool',data,attempt,version}
      reason=data?.version!==version?'版本不符':data?.hits?.length?'响应过大':'没有结果'
      break
    }catch(e){
      reason=e.message
      if(reason!=='timeout')break
    }finally{clearTimeout(timer)}
  }
  return usable(local)?{via:'cache',data:local,reason,version}:{via:'ask',version,reason}
}
