import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Prompts, Suggestion, type SuggestionItem } from '../src/ai/Suggestion';
import { Sender } from '../src/ai/Sender';

const items = [
  { value: 'a', label: '摘要' },
  { value: 'b', label: '翻译', disabled: true },
  { value: 'c', label: '改写' },
];

function Editor({
  onSubmit,
  onSelect,
  choices = items,
}: {
  onSubmit: () => void;
  onSelect: () => void;
  choices?: SuggestionItem[];
}) {
  const [open, setOpen] = useState(true);
  return (
    <Suggestion open={open} items={choices} onSelect={onSelect} onOpenChange={setOpen}>
      {(bindings) => <Sender {...bindings} defaultValue="/" onSubmit={onSubmit} />}
    </Suggestion>
  );
}

it('selects with keyboard without moving focus or sending the input', async () => {
  const user = userEvent.setup(),
    onSubmit = vi.fn(),
    onSelect = vi.fn();
  render(<Editor {...{ onSubmit, onSelect }} />);
  const box = screen.getByRole('textbox');
  await user.click(box);
  expect(box).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
  await user.keyboard('{ArrowDown}');
  expect(box).toHaveAttribute(
    'aria-activedescendant',
    screen.getByRole('option', { name: '改写' }).id,
  );
  await user.keyboard('{ArrowDown}{ArrowUp}{Enter}');
  expect(box).toHaveFocus();
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('c', items[2]);
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(box).not.toHaveAttribute('aria-activedescendant');
  expect(onSubmit).not.toHaveBeenCalled();
  await user.keyboard('{Enter}');
  expect(onSubmit).toHaveBeenCalledOnce();
});

it('keeps the active value on reorder, rejects disabled clicks and does not accept IME Enter', async () => {
  const user = userEvent.setup(),
    props = { onSubmit: vi.fn(), onSelect: vi.fn() };
  const { rerender } = render(<Editor {...props} />);
  const box = screen.getByRole('textbox');
  await user.click(box);
  await user.keyboard('{ArrowDown}');
  rerender(<Editor {...props} choices={[items[2], items[0], items[1]]} />);
  expect(screen.getByRole('option', { name: '改写' })).toHaveAttribute('aria-selected', 'true');
  fireEvent.compositionStart(box);
  fireEvent.keyDown(box, { key: 'Enter' });
  fireEvent.compositionEnd(box);
  await user.click(screen.getByRole('option', { name: '翻译' }));
  expect(props.onSelect).not.toHaveBeenCalled();
  await user.click(screen.getByRole('option', { name: '摘要' }));
  expect(props.onSelect).toHaveBeenCalledExactlyOnceWith('a', items[0]);
  expect(box).toHaveFocus();
});

it('handles all-disabled results and Escape without ever submitting', async () => {
  const props = { onSubmit: vi.fn(), onSelect: vi.fn() };
  render(<Editor {...props} choices={[items[1]]} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('textbox'));
  await user.keyboard('{ArrowDown}{Enter}{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(props.onSelect).not.toHaveBeenCalled();
  expect(props.onSubmit).not.toHaveBeenCalled();
});

it('uses native buttons for templates and leaves disabled items out of the tab order', async () => {
  const onItemClick = vi.fn();
  const user = userEvent.setup();
  const prompts = [
    { key: 'a', label: '摘要', disabled: true },
    { key: 'b', label: '翻译' },
  ];
  render(<Prompts items={prompts} onItemClick={onItemClick} />);
  await user.tab();
  expect(screen.getByRole('button', { name: '翻译' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onItemClick).toHaveBeenCalledExactlyOnceWith(prompts[1]);
});
