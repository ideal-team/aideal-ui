import { build } from 'esbuild'
import { gzipSync } from 'node:zlib'
import * as ui from '@aideal/ui'

export async function bundleCost(extra = '') {
  const name = extra === 'Bubble' && !('Bubble' in ui) ? '' : extra
  const contents = `
    import { Button ${name ? ', ' + name : ''} } from '@aideal/ui'
    import '@aideal/ui/style.css'
    const demo = () => 'AD_CHAT_EXAMPLE_085'
    window.controls = [Button${extra ? ', ' + (name || 'demo') : ''}]
  `
  const result = await build({
    stdin: { contents, resolveDir: process.cwd() }, bundle: true, write: false,
    minify: true, metafile: true, outdir: 'artifacts', external: ['react', 'react-dom'],
  })
  const js = result.outputFiles.find(file => file.path.endsWith('.js'))
  const css = result.outputFiles.find(file => file.path.endsWith('.css'))
  const output = Object.entries(result.metafile.outputs).find(([name]) => name.endsWith('.js'))[1]
  const used = Object.entries(output.inputs).filter(([, v]) => v.bytesInOutput > 0)
    .sort(([, a], [, b]) => b.bytesInOutput - a.bytesInOutput)
    .map(([name, item]) => [name, item.bytesInOutput])
  return { raw: js.contents.length, gzip: gzipSync(js.contents).length, css: css.contents.length,
    chat: js.text.includes('AD_CHAT_EXAMPLE_085') || used.some(([file]) => /\/(Bubble|c110)\.js$/.test(file)),
    used }
}

export function enforceSize(cost, limit) {
  if (cost.gzip > limit) throw Error('超出预算 ' + (cost.gzip - limit) + ' B，主要来源 ' + JSON.stringify(cost.used.slice(0, 4)))
}
