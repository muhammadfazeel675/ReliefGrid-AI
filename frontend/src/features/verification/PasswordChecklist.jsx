import { PASSWORD_RULES } from '../../lib/validation';

// Live password rules list. Each rule shows a symbol and the words "met" / "not met",
// so it does not rely on colour (NFR-05).
export default function PasswordChecklist({ value }) {
  return (
    <ul className="grid grid-cols-2 gap-1 text-xs" aria-label="Password rules">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(value || '');
        return (
          <li key={r.id} className={ok ? 'text-green-800' : 'text-slate-600'}>
            <span aria-hidden="true">{ok ? '✔' : '○'} </span>
            {r.label}
            <span className="sr-only">{ok ? ' (met)' : ' (not met)'}</span>
          </li>
        );
      })}
    </ul>
  );
}
