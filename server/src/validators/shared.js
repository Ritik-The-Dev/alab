/**
 * Rejects unexpected keys in a JSON body so typos or attempts to set
 * server-managed fields (like `owner`) fail loudly instead of being ignored.
 */
export function rejectUnknownFields(allowedFields) {
  const allowed = new Set(allowedFields);

  return (value) => {
    if (value === undefined) return true;

    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Request body must be a JSON object.');
    }

    const unknownFields = Object.keys(value).filter((key) => !allowed.has(key));
    if (unknownFields.length > 0) {
      const label = unknownFields.length === 1 ? 'field' : 'fields';
      throw new Error(`Unknown ${label}: ${unknownFields.join(', ')}.`);
    }

    return true;
  };
}
