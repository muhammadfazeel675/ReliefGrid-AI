import { fireEvent, render, screen, within } from '@testing-library/react';
import DataTable from './DataTable';

const columns = [
  { key: 'name', header: 'Name' },
  { key: 'qty', header: 'Quantity' },
];
const rows = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: `Item ${String(i + 1).padStart(2, '0')}`, qty: 30 - i }));

function bodyRows() {
  return within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row');
}

describe('DataTable (UX-07)', () => {
  beforeEach(() => sessionStorage.clear());

  it('pages 10 rows at a time and can switch to 25', () => {
    render(<DataTable columns={columns} rows={rows} />);
    expect(bodyRows()).toHaveLength(10);
    fireEvent.change(screen.getByLabelText('Rows per page'), { target: { value: '25' } });
    expect(bodyRows()).toHaveLength(25);
  });

  it('sorts ascending then descending', () => {
    render(<DataTable columns={columns} rows={rows} />);
    const sortButton = screen.getByRole('button', { name: /Quantity/ });
    fireEvent.click(sortButton);
    expect(bodyRows()[0]).toHaveTextContent('Item 30');
    fireEvent.click(sortButton);
    expect(bodyRows()[0]).toHaveTextContent('Item 01');
  });

  it('filters a column without reloading', () => {
    render(<DataTable columns={columns} rows={rows} />);
    fireEvent.change(screen.getByLabelText('Filter by Name'), { target: { value: 'Item 1' } });
    expect(bodyRows()).toHaveLength(10);
    expect(screen.getByText(/filtered from 30/)).toBeInTheDocument();
  });

  it('keeps its state in the session', () => {
    const { unmount } = render(<DataTable columns={columns} rows={rows} stateKey="t" />);
    fireEvent.change(screen.getByLabelText('Filter by Name'), { target: { value: 'Item 2' } });
    unmount();
    render(<DataTable columns={columns} rows={rows} stateKey="t" />);
    expect(screen.getByLabelText('Filter by Name')).toHaveValue('Item 2');
  });
});
