/**
 * Maps an ApiError's field errors onto a form and decides whether a
 * form-level alert is also needed.
 */
export function toFormErrors(error, fieldNames = []) {
  const fieldErrors = {};
  const allowedFields = new Set(fieldNames);
  let formError = '';

  for (const issue of error?.errors ?? []) {
    if (allowedFields.has(issue.field)) {
      if (!fieldErrors[issue.field]) {
        fieldErrors[issue.field] = issue.message;
      }
    } else if (!formError) {
      formError = issue.message;
    }
  }

  if (Object.keys(fieldErrors).length === 0 && !formError) {
    formError = error?.message || 'Something went wrong. Please try again.';
  }

  return { fieldErrors, formError };
}
