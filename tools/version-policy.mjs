export function nextVersion(current, changes) {
  if (!/^\d+\.\d+\.\d+$/.test(current)) throw Error('需要正式版本')
  if (changes.some(x => !['breaking','feature','fix'].includes(x))) throw Error('未知影响')
  const [major, minor, patch] = current.split('.').map(Number)
  if (!changes.length) return current
  if (major && changes.includes('breaking')) return (major + 1) + '.0.0'
  if (changes.some(x => x !== 'fix')) return [major,minor + 1,0].join('.')
  return [major,minor,patch + 1].join('.')
}
