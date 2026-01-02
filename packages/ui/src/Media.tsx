import {useEffect,useState} from 'react'

export function imageCandidates(src:string,fallback?:string) {
  return [...new Set([src,fallback].filter((s):s is string=>!!s))]
}
function ImageAttempt({sources,alt}:{sources:string[],alt:string}) {
  const [index,setIndex] = useState(0)
  const src = sources[index]
  if (!src) return <span>{alt}（图片暂不可用）</span>
  return <img key={src} alt={alt} src={src} onError={()=>setIndex(index+1)}/>
}
export type SlideImage = {src:string,fallback?:string,alt:string}
export function Image({src,fallback,alt}:SlideImage) {
  const sources = imageCandidates(src,fallback)
  return <ImageAttempt key={JSON.stringify(sources)} sources={sources} alt={alt}/>
}
export function Carousel({slides}:{slides:readonly SlideImage[]}) {
  const [active,setActive] = useState(0)
  const [play,setPlay] = useState(false)
  const count = slides.length
  useEffect(()=>{
    if (!play || count<2) return
    const id = setInterval(()=>setActive(i=>(i+1)%count),5000)
    return ()=>clearInterval(id)
  },[play,count])
  if (!count) return <p>暂无凭证</p>
  const i = active % count
  return <section aria-label="凭证轮播">
    {count>1 && <button type="button" onClick={()=>setPlay(!play)}>{play?'暂停':'播放'}</button>}
    <div aria-live={play?'off':'polite'} onFocus={()=>setPlay(false)} tabIndex={0}>
      <Image {...slides[i]}/><span>{i+1} / {count}</span>
    </div>
    {count>1 && <button type="button" onClick={()=>{setPlay(false);setActive((i+1)%count)}}>下一张</button>}
  </section>
}

export type QRMatrix = {href:string,rows:readonly string[]}
export function QRCode({code,label}:{code:QRMatrix,label:string}) {
  const {rows,href} = code
  const n = rows.length
  if (n<21 || n>177 || (n-21)%4 || rows.some(r=>r.length!==n || /[^01]/.test(r))) {
    throw new Error('二维码矩阵尺寸或字符无效')
  }
  const side = n+8
  return <figure><svg aria-hidden="true" width={side*5} height={side*5}
    viewBox={'0 0 '+side+' '+side} shapeRendering="crispEdges">
    <rect width={side} height={side} fill="white"/>
    {rows.map((row,y)=>Array.from(row,(bit,x)=>bit==='1'?
      <rect key={x} x={x+4} y={y+4} width={1} height={1} fill="black"/>:null))}
  </svg><figcaption><a href={href}>{label}</a></figcaption></figure>
}
