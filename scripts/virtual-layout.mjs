// Wait for ResizeObserver updates and React commits on each mounted virtual surface.
export async function waitForVirtualLayout(page) {
  return page.evaluate(async () => {
    const lists = Array.from(document.querySelectorAll('.ai-virtual'));
    if (!lists.length) return;
    await document.fonts.ready;
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    let previous = '',
      same = 0;
    for (let i = 0; i < 120; i++) {
      await frame();
      const sample = JSON.stringify(
        lists.map((list) => {
          if (!list.isConnected) throw Error('Virtual list unmounted during measurement');
          const rows = Array.from(
            list.querySelectorAll(':scope > [role="presentation"] > [aria-posinset]'),
          );
          return [
            list.scrollTop,
            list.scrollHeight,
            list.clientWidth,
            ...rows.map((row) => {
              const rect = row.getBoundingClientRect();
              return [row.getAttribute('aria-posinset'), rect.top, rect.height];
            }),
          ];
        }),
      );
      same = sample === previous ? same + 1 : 0;
      if (same >= 3) return;
      previous = sample;
    }
    throw Error('Virtual list geometry did not stabilize');
  });
}
