import { render, screen } from '@testing-library/react';
import FormField from './FormField';
import StatusBadge from './StatusBadge';
import PasswordChecklist from '../features/verification/PasswordChecklist';

describe('accessibility helpers (NFR-05)', () => {
  it('links a field to its label and announces its error', () => {
    render(<FormField label="Email" required error="Enter a valid email address" value="" onChange={() => {}} />);
    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAccessibleDescription(/Enter a valid email address/);
  });

  it('shows status as text, not colour alone', () => {
    render(<StatusBadge status="suspended" label="Suspended" />);
    expect(screen.getByText('Suspended')).toBeInTheDocument();
  });

  it('says which password rules are met', () => {
    render(<PasswordChecklist value="abc" />);
    expect(screen.getByText(/A lowercase letter/)).toHaveTextContent('(met)');
    expect(screen.getByText(/An uppercase letter/)).toHaveTextContent('(not met)');
  });
});
