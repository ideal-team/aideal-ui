import {score} from './course.mjs'
export function compare(base,test){
  score(base)
  score(test)
  const gained=[],lost=[]
  for(const x of base){
    const y=test.find(t=>t.id===x.id)
    if(!x.success && y.success) gained.push(x.id)
    if(x.success && !y.success) lost.push(x.id)
  }
  const mean=rows=>rows.reduce((sum,x)=>{
    if(!Number.isFinite(x.cost)||x.cost<0) throw Error('成本缺失')
    return sum+x.cost
  },0)/rows.length
  return {gained,lost,before:mean(base),after:mean(test)}
}
