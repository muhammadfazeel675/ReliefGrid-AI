import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import FilterBar from './FilterBar';

const fields = [
  { name: 'q', label: 'Search', type: 'text' },
  { name: 'type', label: 'Type', type: 'select', options: [{ value: 'flood', label: 'Flood' }] },
];

function Harness() {
  const [values, setValues] = useState({ q: '', type: '' });
  return (
    <>
      <FilterBar label="Filters" fields={fields} values={values} onChange={setValues} />
      <output>{JSON.stringify(values)}</output>
    </>
  );
}

test('active filters show as tags that can be removed one by one or all at once', () => {
  render(<Harness />);
  fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'flood' } });
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'Multan' } });
  fireEvent.click(screen.getByRole('button', { name: 'Remove filter Type: Flood' }));
  expect(screen.getByRole('status')).toHaveTextContent('{"q":"Multan","type":""}');
  fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
  expect(screen.getByRole('status')).toHaveTextContent('{"q":"","type":""}');
  expect(screen.queryByRole('list', { name: 'Active filters' })).toBeNull();
});
