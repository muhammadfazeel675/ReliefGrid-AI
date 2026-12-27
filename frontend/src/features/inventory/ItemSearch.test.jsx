import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { api } from '../../lib/api';
import ItemSearch from './ItemSearch';

afterEach(() => vi.restoreAllMocks());

const rice = { itemCode: 'ITM-0001', name: 'Rice 10 kg', levels: [{ warehouseName: 'Multan Central', quantity: 120, expiryFlag: null }] };

function setup(items) {
  const get = vi.spyOn(api, 'get').mockResolvedValue({ items });
  const onSelect = vi.fn();
  render(
    <MemoryRouter>
      <ItemSearch label="Item" onSelect={onSelect} />
    </MemoryRouter>
  );
  const input = screen.getByRole('combobox');
  fireEvent.focus(input);
  return { get, onSelect, input };
}

test('suggests from the second character and selects with the keyboard', async () => {
  const { get, onSelect, input } = setup([rice]);
  fireEvent.change(input, { target: { value: 'R' } });
  await new Promise((r) => setTimeout(r, 250));
  expect(get).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: 'Ri' } });
  expect(await screen.findByRole('option')).toHaveTextContent('Multan Central: 120');
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith(rice);
});

test('says so when nothing matches', async () => {
  const { input } = setup([]);
  fireEvent.change(input, { target: { value: 'xyz' } });
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No items found'));
});
