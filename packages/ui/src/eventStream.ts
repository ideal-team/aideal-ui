export function createSSEData(maxChars=65536){
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let line='',afterCR=false,size=0,finished=false
  let fields:string[]=[]
  function consume(text:string){
    const out:string[]=[]
    for(const c of text){
      if(afterCR && c==='\n'){afterCR=false;continue}
      afterCR=c==='\r'
      if(++size>maxChars)throw RangeError('事件超长')
      if(c!=='\r'&&c!=='\n'){line+=c;continue}
      if(line===''){
        if(fields.length)out.push(fields.join('\n'))
        fields=[]
        size=0
      }else if(line==='data')fields.push('')
      else if(line.startsWith('data:'))fields.push(line.slice(5).replace(/^ /,''))
      line=''
    }
    return out
  }
  return {
    push(bytes:Uint8Array){
      if(finished)throw Error('流已结束')
      return consume(decoder.decode(bytes,{stream:true}))
    },
    finish(){
      if(finished)return []
      finished=true
      return consume(decoder.decode())
    }
  }
}
