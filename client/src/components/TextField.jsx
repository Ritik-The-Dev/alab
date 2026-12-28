import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function TextField({
  id,
  label,
  type = 'text',
  icon: Icon,
  error,
  hint,
  ...inputProps
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  const inputClasses = [
    'text-input',
    Icon ? 'text-input--with-icon' : '',
    isPassword ? 'text-input--with-toggle' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>

      <div className="input-shell">
        {Icon ? <Icon className="input-icon" size={18} aria-hidden="true" /> : null}
        <input
          id={id}
          type={resolvedType}
          className={inputClasses}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...inputProps}
        />
        {isPassword ? (
          <button
            type="button"
            className="input-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            disabled={inputProps.disabled}
          >
            {showPassword ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
