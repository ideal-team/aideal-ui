export function validateRelease(manifest, files) {
  const css = manifest.exports?.['./style.css']
  if (typeof css !== 'string' || !css.startsWith('./')) throw Error('缺少样式入口')
  if (!files.includes(css.slice(2))) throw Error('安装包遗漏样式文件')
  const main = manifest.exports['.']
  for (const kind of ['types', 'import', 'require']) {
    const path = main?.[kind]
    if (!path || !files.includes(path.slice(2))) throw Error('缺少公开产物 ' + kind)
  }
}
