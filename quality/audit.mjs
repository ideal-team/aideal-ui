export function accessReview({ violations, submitted, expected, speech }) {
  const blockers = [...violations]
  if (!expected || expected !== submitted) blockers.push('未提交目标订单')
  if (speech === 'failed') blockers.push('读屏路径被阻断')
  return { blockers, pending: speech === 'passed' || speech === 'failed' ? [] : ['读屏复核'] }
}
