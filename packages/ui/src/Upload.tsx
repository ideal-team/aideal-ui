import { useSyncExternalStore } from 'react'
import type { createUploadQueue } from './uploadQueue.js'

export type UploadEntry = { id: string; name: string }
export type UploadProps = {
  label: string
  queue: ReturnType<typeof createUploadQueue>
  files: readonly UploadEntry[]
  onChange: (files: UploadEntry[]) => void
  accept?: string
  disabled?: boolean
}

function UploadRow({ file, index, queue, remove, disabled }: {
  file: UploadEntry; index: number; queue: UploadProps['queue']; remove: () => void; disabled?: boolean
}) {
  const get = () => queue.read(file.id)
  const state = useSyncExternalStore(queue.subscribe, get, get)?.state
  const messages = { queued: '等待上传', sending: '正在上传', done: '已确认', error: '上传失败' }
  const name = '第 ' + (index + 1) + ' 个文件 ' + file.name
  return <li>
    {name} <span role="status">{state ? messages[state] : '未登记'}</span>
    {state === 'error' && <button type="button" disabled={disabled} aria-label={'重试' + name}
      onClick={() => queue.retry(file.id)}>重试</button>}
    <button type="button" aria-label={'移除' + name} disabled={disabled} onClick={remove}>移除</button>
  </li>
}

export function Upload({ label, queue, files, onChange, accept, disabled }: UploadProps) {
  return <div>
    <label>{label}<input type="file" multiple disabled={disabled} accept={accept} onChange={event => {
      const chosen = Array.from(event.currentTarget.files ?? [])
      event.currentTarget.value = ''
      const next = [...files]
      for (const file of chosen) {
        const id = crypto.randomUUID()
        queue.add(id, file)
        next.push({ id, name: file.name })
      }
      if (chosen.length) onChange(next)
    }} /></label>
    <ul>{files.map((file, i) => <UploadRow key={file.id} file={file} index={i}
      queue={queue} disabled={disabled} remove={() => {
        queue.remove(file.id)
        onChange(files.filter(x => x.id !== file.id))
      }} />)}</ul>
  </div>
}
