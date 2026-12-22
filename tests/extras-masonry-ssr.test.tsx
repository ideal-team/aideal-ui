// @vitest-environment node
import { renderToStaticMarkup } from 'react-dom/server';
import { Masonry } from '../src';
test('server markup contains all cards in source order with no guessed absolute positions', () => {
  const html = renderToStaticMarkup(
    <Masonry
      columns={{ xs: 1, md: 3 }}
      items={[
        { key: 'a', children: 'Alpha', height: 100 },
        { key: 'b', children: 'Beta' },
        { key: 'c', children: 'Gamma' },
      ]}
    />,
  );
  expect(html).toMatch(/Alpha.*Beta.*Gamma/);
  expect(html).toContain('display:grid');
  expect(html).toContain('min-height:100px');
  expect(html).not.toContain('position:absolute');
});
test('invalid geometry and duplicate keys fail before rendering children', () => {
  expect(() => renderToStaticMarkup(<Masonry items={[{ key: 0 }, { key: 0 }]} />)).toThrow(
    /Duplicate/,
  );
  expect(() => renderToStaticMarkup(<Masonry columns={{ xs: 1, md: 0 }} />)).toThrow(RangeError);
  expect(() => renderToStaticMarkup(<Masonry gutter={[10, -1]} />)).toThrow(RangeError);
  expect(() => renderToStaticMarkup(<Masonry items={[{ key: 'a', column: 0.5 }]} />)).toThrow(
    RangeError,
  );
});
