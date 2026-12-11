/**
 * Recursively strips MongoDB operator keys ($ / .) from user input objects
 * and trims plain string values where appropriate.
 */
export function sanitizePayload(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizePayload);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizePayload(val);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'));
  }
  return value;
}

export function sanitizeMiddleware(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizePayload(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizePayload(req.query);
  }
  next();
}
