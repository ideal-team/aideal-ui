export type ScrollArea = Window | HTMLElement;
export function isWindowArea(area: ScrollArea): area is Window {
  return area === window;
}
export function readScroll(area: ScrollArea) {
  return isWindowArea(area)
    ? {
        top: 0,
        height: area.innerHeight,
        scroll: area.scrollY,
        full: document.documentElement.scrollHeight,
      }
    : {
        top: area.getBoundingClientRect().top + area.clientTop,
        height: area.clientHeight,
        scroll: area.scrollTop,
        full: area.scrollHeight,
      };
}
/** Keep at most one measurement queued per frame. */
export function observeScroll(area: ScrollArea, measure: () => void) {
  let frame: number | undefined;
  const schedule = () => {
    if (frame === undefined)
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        measure();
      });
  };
  area.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
  observer?.observe(isWindowArea(area) ? document.documentElement : area);
  measure();
  return () => {
    area.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    observer?.disconnect();
    if (frame !== undefined) window.cancelAnimationFrame(frame);
  };
}
