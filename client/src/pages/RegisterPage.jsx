import {
  AlertCircle,
  ArrowRight,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import TextField from '../components/TextField.jsx';
import { useAuth } from '../context/authContext.js';
import { toFormErrors } from '../utils/apiErrors.js';
import { validateRegister } from '../utils/validation.js';

const FIELD_NAMES = ['name', 'email', 'password'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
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

    const nextErrors = validateRegister(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      document.getElementById(Object.keys(nextErrors)[0])?.focus();
      return;
    }

    setIsSubmitting(true);
    setServerError('');

    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });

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
        <span className="auth-kicker">Get started</span>
        <h2>Create your account</h2>
        <p>Set up your workspace in seconds and start planning your day.</p>
      </header>

      {serverError ? (
        <div className="form-alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          id="name"
          name="name"
          label="Full name"
          icon={UserRound}
          placeholder="Asha Verma"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          disabled={isSubmitting}
        />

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
          placeholder="Create a strong password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          hint="8–72 characters with upper-case, lower-case and a number."
          disabled={isSubmitting}
        />

        <TextField
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          label="Confirm password"
          icon={LockKeyhole}
          placeholder="Repeat your password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          disabled={isSubmitting}
        />

        <button className="btn btn-primary btn-block" type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <LoaderCircle className="spin" size={18} aria-hidden="true" />
              Creating account…
            </>
          ) : (
            <>
              Create account
              <ArrowRight size={18} aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login" state={location.state}>
          Sign in
        </Link>
      </p>
    </>
  );
}
