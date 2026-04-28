export function pixelBounds(before, after, width) {
  if (!Number.isSafeInteger(width) || width <= 0 ||
    before.length !== after.length || before.length % (4 * width)) throw Error('图像尺寸不匹配')
  let x = Infinity, y = Infinity, right = -1, bottom = -1
  for (let i = 0; i < before.length; i += 4) {
    if (before[i] === after[i] && before[i+1] === after[i+1] &&
        before[i+2] === after[i+2] && before[i+3] === after[i+3]) continue
    const col = (i / 4) % width, row = Math.floor(i / 4 / width)
    x = Math.min(x, col); y = Math.min(y, row)
    right = Math.max(right, col); bottom = Math.max(bottom, row)
  }
  return right < 0 ? null : { x, y, width: right - x + 1, height: bottom - y + 1 }
}
