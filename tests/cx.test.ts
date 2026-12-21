import { cx } from '../src';
test('preserves class order, duplicates and compound class names', () => {
  expect(cx('ai-btn', false, null, '', '   ', undefined, 'x y', 'x')).toBe('ai-btn x y x');
  expect(cx()).toBe('');
});
