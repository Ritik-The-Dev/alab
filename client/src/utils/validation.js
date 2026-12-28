export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(values) {
  const errors = {};
  const email = values.email.trim();

  if (!email) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  }

  return errors;
}

export function validateRegister(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();

  if (!name) {
    errors.name = 'Name is required.';
  } else if (name.length < 2 || name.length > 50) {
    errors.name = 'Name must be between 2 and 50 characters.';
  }

  if (!email) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const password = values.password;
  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8 || password.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters.';
  } else if (!/[a-z]/.test(password)) {
    errors.password = 'Password must include a lowercase letter.';
  } else if (!/[A-Z]/.test(password)) {
    errors.password = 'Password must include an uppercase letter.';
  } else if (!/\d/.test(password)) {
    errors.password = 'Password must include a number.';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (values.confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}
