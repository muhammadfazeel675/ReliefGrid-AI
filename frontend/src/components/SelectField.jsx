import FormField from './FormField';

// Dropdown with the same label, hint and error wiring as FormField.
export default function SelectField({ options, placeholder = 'Choose…', label, hint, error, required, ...selectProps }) {
  return (
    <FormField label={label} hint={hint} error={error} required={required}>
      {(aria) => (
        <select {...aria} className="input" {...selectProps}>
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
}
