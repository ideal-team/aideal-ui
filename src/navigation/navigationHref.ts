export function navigationHref(href?: string) {
  if (!href) return;
  try {
    const parsed = new URL(href, 'https://aideal.invalid/');
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return href;
  } catch {
    return;
  }
}
