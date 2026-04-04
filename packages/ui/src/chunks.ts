export function createPartSession(id: string, total: number, size: number) {
  if (!id || ![total, size].every(n => Number.isSafeInteger(n) && n > 0))
    throw RangeError('上传参数无效')
  const count = Math.ceil(total / size)
  const parts = new Map<number, Uint8Array>()
  let receipt: string | undefined
  const missing = () => Array.from({ length: count }, (_, i) => i).filter(i => !parts.has(i))
  return {
    missing,
    put(index: number, data: Uint8Array) {
      if (!Number.isInteger(index) || index < 0 || index >= count
        || data.length !== Math.min(size, total - index * size)) throw Error('分片范围不符')
      const previous = parts.get(index)
      if (previous && previous.some((byte, i) => byte !== data[i])) throw Error('分片内容冲突')
      if (!previous) parts.set(index, Uint8Array.from(data))
    },
    finish(accept: (data: Uint8Array) => boolean) {
      if (receipt) return receipt
      if (parts.size !== count) throw Error('仍有缺片')
      const result = new Uint8Array(total)
      for (const [index, data] of parts) result.set(data, index * size)
      if (!accept(result)) throw Error('合并检查失败')
      receipt = 'receipt/' + encodeURIComponent(id)
      return receipt
    },
  }
}
