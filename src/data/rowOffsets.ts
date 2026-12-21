/** A positive height per row, plus one sentinel marking the bottom. */
export function rowOffsets(heights: readonly number[]) {
  const offsets = [0];
  for (const h of heights) {
    const top = offsets[offsets.length - 1];
    if (!Number.isFinite(h) || h <= 0 || !Number.isFinite(top + h) || top + h === top)
      throw new RangeError('Expected positive, finite row heights');
    offsets.push(top + h);
  }
  return offsets;
}

// Find the first value >= x (strict=false) or > x (strict=true).
function bound(offsets: readonly number[], x: number, strict: boolean) {
  let lo = 0,
    hi = offsets.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (offsets[mid] < x || (strict && offsets[mid] === x)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function measuredRange(
  offsets: readonly number[],
  height: number,
  y: number,
  overscan: number,
) {
  const count = offsets.length - 1;
  const total = offsets[count];
  const top = Math.min(Math.max(0, y), Math.max(0, total - height));
  const anchor = Math.max(0, bound(offsets, top, true) - 1);
  return {
    total,
    top,
    anchor,
    start: Math.max(0, anchor - overscan),
    end: Math.min(count, bound(offsets, top + height, false) + overscan),
  };
}
