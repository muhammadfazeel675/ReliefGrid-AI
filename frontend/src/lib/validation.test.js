import { rules, validateForm } from './validation';

describe('client-side validation (NFR-06)', () => {
  const schema = {
    email: [rules.required('Email'), rules.email()],
    password: [rules.required('Password'), rules.password()],
    confirm: [rules.matches('password', 'The passwords do not match')],
  };

  it('reports the first problem for each field', () => {
    const errors = validateForm({ email: 'nope', password: 'short', confirm: 'x' }, schema);
    expect(errors.email).toBe('Enter a valid email address');
    expect(errors.password).toMatch(/uppercase letter/);
    expect(errors.confirm).toBe('The passwords do not match');
  });

  it('passes valid input', () => {
    expect(validateForm({ email: 'a@b.org', password: 'Str0ng!Pass', confirm: 'Str0ng!Pass' }, schema)).toEqual({});
  });
});
