import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { findMention, Mentions } from '../src';
const options = [
  { value: 'lin', label: '小林' },
  { value: 'li', label: '小李' },
  { value: 'lu', disabled: true },
];
it('excludes email, selections and previous words, supports prefixes and UTF16 offsets', () => {
  expect(findMention('name@site', 9, 9)).toBeNull();
  expect(findMention('@a', 1, 2)).toBeNull();
  expect(findMention('✨ @a next', 9, 9)).toBeNull();
  expect(findMention('🚚 ##AB', 7, 7, '##')).toEqual({ at: 3, query: 'AB' });
});
it('inserts at the caret, keeps the suffix and restores selection', async () => {
  const u = userEvent.setup(),
    select = vi.fn();
  render(<Mentions options={options} defaultValue="安排 @l 明天" onSelect={select} />);
  const el = screen.getByRole('textbox') as HTMLTextAreaElement;
  await u.click(el);
  el.setSelectionRange(5, 5);
  fireEvent.click(el);
  expect(screen.getAllByRole('option')).toHaveLength(2);
  await u.keyboard('{ArrowDown}{Enter}');
  expect(select).toHaveBeenCalledWith(options[1]);
  expect(el).toHaveValue('安排 @li 明天');
  expect(el.selectionStart).toBe(7);
  expect(el).toHaveFocus();
  expect(screen.queryByRole('listbox')).toBeNull();
});
it('handles native composition and clicks without losing focus', async () => {
  const u = userEvent.setup();
  render(<Mentions options={options} />);
  const el = screen.getByRole('textbox');
  await u.type(el, '@');
  fireEvent.compositionStart(el);
  fireEvent.keyDown(el, { key: 'Enter' });
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.compositionEnd(el);
  await u.click(screen.getByText('小林'));
  expect(el).toHaveValue('@lin ');
  expect(el).toHaveFocus();
});
it('does not suggest a replacement that would exceed maxLength', async () => {
  const u = userEvent.setup();
  render(<Mentions maxLength={3} options={options} />);
  await u.type(screen.getByRole('textbox'), '@');
  expect(screen.queryByRole('listbox')).toBeNull();
});
