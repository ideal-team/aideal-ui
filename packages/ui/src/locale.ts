const words={zh:{preview:'预览',confirm:'确认'},en:{preview:'Preview',confirm:'Confirm'}}
export function labelFor(locale:string,key:keyof typeof words.zh){
  const rows:Record<string,Partial<typeof words.zh>>=words
  return rows[locale]?.[key] || rows[locale.split('-')[0]]?.[key] || words.zh[key]
}
export function dayPart(instant:Date,locale:string,timeZone:string){
  return new Intl.DateTimeFormat(locale,{timeZone,day:'2-digit'}).formatToParts(instant)
    .find(p=>p.type==='day')?.value
}
export function horizontalStep(key:string,dir:'rtl'|'ltr'){
  const delta=key==='ArrowRight'?1:key==='ArrowLeft'?-1:0
  return !delta?0:dir==='rtl'?-delta:delta
}
