import type { ReactNode } from 'react'

export function masonryLayout(width: number, heights: readonly number[], min = 180, gap = 12) {
  if (min <= 0 || [width, min, gap, ...heights].some(n => !Number.isFinite(n) || n < 0))
    throw RangeError('布局尺寸无效')
  const columns = Math.max(1, Math.floor((width + gap) / (min + gap)))
  const cardWidth = (width - (columns - 1) * gap) / columns
  const bottoms = Array<number>(columns).fill(0)
  const boxes = heights.map(height => {
    const top = Math.min(...bottoms)
    const column = bottoms.indexOf(top)
    bottoms[column] = top + height + gap
    return { top, left: column * (cardWidth + gap), width: cardWidth, height }
  })
  return { boxes, height: Math.max(0, Math.max(...bottoms) - gap), columns }
}

export function Splitter({ value, onChange }: { value: number; onChange: (percent: number) => void }) {
  return <label>左栏宽度（百分比）
    <input type="range" min={20} max={80} value={value} onChange={e => onChange(e.currentTarget.valueAsNumber)} />
  </label>
}

export function Masonry({ width, cards }: {
  width: number; cards: readonly { id: string; height: number; content: ReactNode }[]
}) {
  const { boxes, height } = masonryLayout(width, cards.map(c => c.height))
  return <div style={{ position: 'relative', width, height }}>
    {cards.map((card, i) => <div key={card.id}
      style={{ position: 'absolute', ...boxes[i] }}>{card.content}</div>)}
  </div>
}
