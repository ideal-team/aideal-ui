import { contrast, luminance } from './contrast.mjs';

// Executed in the live document. Limit this fallback to known documentation surfaces.
export function inspectSamples(nodes) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const colors = new Map();
  function sample(css) {
    if (!colors.has(css)) {
      if (!CSS.supports('color', css)) throw Error('Unknown color ' + css);
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      colors.set(css, Array.from(ctx.getImageData(0, 0, 1, 1).data));
    }
    return colors.get(css);
  }
  function read(node) {
    const target = node.target;
    if (target.length !== 1) throw Error('Nested document');
    const matches = node.element ? [node.element] : document.querySelectorAll(target[0]);
    if (node.element && (!node.element.isConnected || node.element.ownerDocument !== document))
      throw Error('Detached element');
    if (matches.length !== 1) throw Error('Selector matched ' + matches.length);
    const element = matches[0],
      css = getComputedStyle(element);
    const text = element.textContent.trim();
    const zone = element.closest('.lib-nav')
      ? 'directory'
      : element.closest('.lib-hero')
        ? 'hero'
        : element.closest('.ad-demo')
          ? 'workbench'
          : 'demo';
    const method = [];
    const layers = [];
    for (let el = element; el; el = el.parentElement) {
      const s = getComputedStyle(el);
      if (s.opacity !== '1' || s.mixBlendMode !== 'normal' || s.filter !== 'none')
        throw Error('Unsupported blend ' + el.tagName);
      if (s.backgroundImage !== 'none') {
        if (
          !el.matches('.lib-hero, .ad-stats, .outline-lead') ||
          !s.backgroundImage.startsWith('linear-gradient(')
        )
          throw Error('Unsupported background ' + s.backgroundImage.slice(0, 60));
        // A computed color-mix(in srgb, ...) stop is serialized as color(srgb ...).
        const stops = s.backgroundImage.match(/rgb\([^)]+\)|color\(srgb [^)]+\)/g)?.map(sample);
        if (!stops || stops.length < 2 || stops.some((c) => c[3] !== 255))
          throw Error('Unsupported gradient');
        // Each channel is bounded by its extrema over the entire gradient.
        method.push('gradient');
        const bound = (fn) => [0, 1, 2].map((i) => fn(...stops.map((c) => c[i]))).concat(255);
        layers.push([bound(Math.min), bound(Math.max)]);
        break;
      }
      const background = sample(s.backgroundColor);
      if (background[3]) layers.push([background]);
      if (background[3] === 255) break;
    }
    if (!layers.length || layers.at(-1)[0][3] !== 255) throw Error('No opaque backing');
    function mix(base, ink, amount = ink[3] / 255) {
      return [0, 1, 2].map((i) => base[i] * (1 - amount) + ink[i] * amount);
    }
    let surfaces = layers.pop();
    for (const [ink] of layers.reverse()) surfaces = surfaces.map((base) => mix(base, ink));
    const ink = sample(css.color);
    const pairs = surfaces.map((base) => [mix(base, ink), base.slice(0, 3)]);
    const overlay = element.closest('.ai-watermark')?.querySelector('.ai-watermark-layer');
    if (overlay) {
      method.push('watermark');
      const shade = sample(getComputedStyle(overlay.querySelector('text')).fill);
      const alpha = (Number(getComputedStyle(overlay).opacity) * shade[3]) / 255;
      // Check either endpoint independently for foreground and background.
      for (const [fg, bg] of [...pairs]) {
        pairs.push(
          [mix(fg, shade, alpha), bg],
          [fg, mix(bg, shade, alpha)],
          [mix(fg, shade, alpha), mix(bg, shade, alpha)],
        );
      }
    }
    const px = parseFloat(css.fontSize);
    const large = px >= 24 || (Number(css.fontWeight) >= 700 && px >= 56 / 3);
    const symbol = /^[★☆●○☐☑▾▸−✓◆]+$/u.test(text);
    const category = symbol ? 'symbol' : large ? 'large' : 'text';
    const hex = (a) => '#' + a.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
    return {
      zone,
      category,
      method: method.join('+') || 'solid',
      pairs: pairs.map((p) => p.map(hex)),
    };
  }
  return nodes.map((n) => {
    try {
      return read(n);
    } catch (error) {
      return { error: error.message };
    }
  });
}

export async function reviewContrast(page, groups, references) {
  const nodes = groups
    .filter((group) => group.id === 'color-contrast')
    .flatMap((group) => group.nodes);
  if (!nodes.length) return;
  const samples = await page.evaluate(
    inspectSamples,
    references ?? nodes.map(({ target }) => ({ target })),
  );
  if (samples.length !== nodes.length) throw Error('Audit node count changed during review');
  for (const [index, info] of samples.entries()) {
    if (info.error) {
      nodes[index].review = info;
      continue;
    }
    const { pairs, ...rest } = info;
    const minimum = info.category === 'text' ? 4.5 : 3;
    const [fg] = pairs[0];
    const brightness = pairs.map(([, bg]) => luminance(bg));
    if (
      info.method === 'gradient' &&
      luminance(fg) >= Math.min(...brightness) &&
      luminance(fg) <= Math.max(...brightness)
    ) {
      nodes[index].review = { error: 'Foreground within background luminance interval' };
      continue;
    }
    const worst = pairs
      .map(([fg, bg]) => ({ fg, bg, ratio: contrast(fg, bg) }))
      .sort((a, b) => a.ratio - b.ratio)[0];
    nodes[index].review = { ...rest, ...worst, minimum, passed: worst.ratio >= minimum };
  }
}
