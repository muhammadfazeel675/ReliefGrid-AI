import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import SelectField from './SelectField';

test('labels the dropdown, reports changes and announces the error', () => {
  const onChange = vi.fn();
  render(<SelectField label="Type" name="type" required value="" onChange={onChange} error="Type is required" options={[{ value: 'flood', label: 'Flood' }]} />);
  const select = screen.getByRole('combobox', { name: /Type/ });
  expect(select).toHaveAccessibleDescription(/Type is required/);
  fireEvent.change(select, { target: { value: 'flood' } });
  expect(onChange).toHaveBeenCalledTimes(1);
});
