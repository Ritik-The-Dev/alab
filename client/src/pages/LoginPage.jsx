import { AlertCircle, ArrowRight, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import TextField from '../components/TextField.jsx';
import { useAuth } from '../context/authContext.js';
import { toFormErrors } from '../utils/apiErrors.js';
import { validateLogin } from '../utils/validation.js';

const FIELD_NAMES = ['email', 'password'];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }));
    }
    if (serverError) setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validateLogin(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      document.getElementById(Object.keys(nextErrors)[0])?.focus();
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      await login({ email: values.email.trim(), password: values.password });

      const from = location.state?.from;
      const destination = from?.pathname
        ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
        : '/dashboard';
      navigate(destination, { replace: true });
    } catch (error) {
      const { fieldErrors, formError } = toFormErrors(error, FIELD_NAMES);
      setErrors(fieldErrors);
      setServerError(formError);

      const firstInvalidField = Object.keys(fieldErrors)[0];
      if (firstInvalidField) document.getElementById(firstInvalidField)?.focus();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <header className="auth-header">
        <span className="auth-kicker">Welcome back</span>
        <h2>Sign in to your workspace</h2>
        <p>Pick up where you left off and keep your day on track.</p>
      </header>

      {serverError ? (
        <div className="form-alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          id="email"
          name="email"
          type="email"
          label="Email address"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          disabled={isSubmitting}
        />

        <TextField
          id="password"
          name="password"
          type="password"
          label="Password"
          icon={LockKeyhole}
          placeholder="Enter your password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          disabled={isSubmitting}
        />

        <button className="btn btn-primary btn-block" type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <LoaderCircle className="spin" size={18} aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight size={18} aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="auth-switch">
        New to Alab Task Tracker?{' '}
        <Link to="/register" state={location.state}>
          Create an account
        </Link>
      </p>
    </>
  );
}
