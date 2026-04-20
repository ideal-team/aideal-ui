export function checkExit(log) {
  if (log[0]?.dialogs !== 2) throw Error('未进入双层')
  if (log[1]?.dialogs !== 1 || log[1]?.focus !== '核对门店') throw Error('内层焦点未归还')
  if (log[2]?.dialogs !== 0 || log[2]?.focus !== '预览退款') throw Error('外层焦点未归还')
}
