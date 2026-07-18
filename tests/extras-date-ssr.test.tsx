// @vitest-environment node
import { renderToStaticMarkup } from 'react-dom/server';
import { DatePicker, TimePicker } from '../src';
it('round trips Gregorian leap days and early years in SSR', () => {
  for (const d of ['0001-01-01', '2000-02-29', '2024-02-29', '9999-12-31'])
    expect(renderToStaticMarkup(<DatePicker value={d} />)).toContain(d);
  for (const d of ['1900-02-29', '2023-02-29', '0000-01-01', '2024-2-1'])
    expect(() => renderToStaticMarkup(<DatePicker value={d} />)).toThrow(RangeError);
  expect(() => renderToStaticMarkup(<TimePicker value="24:15" />)).toThrow(RangeError);
});
