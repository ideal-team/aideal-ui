import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Table, VirtualTable } from '@aideal/ui'
import { cpus } from 'node:os'

export function percentile(samples, fraction) {
  if (!samples.length || !(fraction > 0 && fraction <= 1)) throw Error('样本或分位无效')
  return [...samples].sort((a, b) => a - b)[Math.ceil(samples.length * fraction) - 1]
}

export function measure(count, trials) {
  const props = {
    rows: Array.from({ length: count }, (_, i) => ({ id: '订单' + i })),
    columns: [{ field: 'id', title: '编号' }], caption: '订单', rowKey: r => r.id,
  }
  const elements = {
    all: h(Table, props),
    window: h(VirtualTable, { ...props, top: 0, height: 400, rowHeight: 40 }),
  }
  const report = { node: process.version, cpu: cpus()[0]?.model, count, trials, warmups: 1 }
  for (const [name, view] of Object.entries(elements)) {
    renderToStaticMarkup(view)
    report[name] = { ms: [] }
  }
  for (let i = 0; i < trials; i++) {
    for (const name of i % 2 ? ['all', 'window'] : ['window', 'all']) {
      const start = performance.now()
      const markup = renderToStaticMarkup(elements[name])
      report[name].ms.push(performance.now() - start)
      report[name].tr = (markup.match(/<tr[ >]/g) ?? []).length
    }
  }
  for (const name of ['all', 'window']) {
    const result = report[name]
    result.p50 = percentile(result.ms, 0.5)
    result.p95 = percentile(result.ms, 0.95)
  }
  return report
}
