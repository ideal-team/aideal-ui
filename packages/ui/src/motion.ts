export type MotionStep = 'entering'|'open'|'leaving'|'closed'
export type DelayJob = (run:()=>void,delay:number)=>()=>void
export const scheduleDelay:DelayJob = (run,delay) => {
  const id = setTimeout(run,delay)
  return () => clearTimeout(id)
}

export function createMotion(show:(step:MotionStep)=>void,schedule:DelayJob=scheduleDelay) {
  let version = 0, step:MotionStep = 'closed', cancel:(()=>void)|undefined
  function move(next:MotionStep) {
    if (step !== next) {step = next; show(step)}
  }
  return {
    set(visible:boolean,delay:number,reduced=false) {
      const finish = visible ? 'open' : 'closed'
      const token = ++version
      cancel?.()
      cancel = undefined
      if (reduced || delay <= 0 || finish === step) { move(finish); return }
      move(visible ? 'entering' : 'leaving')
      if (version === token) cancel = schedule(() => { if (version === token) move(finish) },delay)
    },
    dispose() { version++; cancel?.(); cancel = undefined; move('closed') }
  }
}
