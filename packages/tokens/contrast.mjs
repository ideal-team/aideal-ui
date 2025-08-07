function rgb(hex){
  if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error('请用六位色值')
  return hex.slice(1).match(/../g).map(x=>parseInt(x,16))
}
export function ramp(hex){
  return [-.6,-.3,0,.3,.6].map(t=>'#'+rgb(hex).map(v=>
    Math.round(v*(1-Math.abs(t))+255*Math.max(t,0)).toString(16).padStart(2,'0')).join(''))
}
function luminance(hex){
  const [r,g,b]=rgb(hex).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  return .2126*r+.7152*g+.0722*b
}
export function contrast(a,b){
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
export function checkText(state,fg,bg){
  const score=contrast(fg,bg)
  if(score<4.5)throw Error([state,fg,bg,score].join(' / '))
  return score
}
