/**
 * Recursively detect MongoDB operator injection keys (e.g. "$gt", "$ne", "$where").
 */
export function containsDollarOperator(value) {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((item) => containsDollarOperator(item));
  }

  for (const [key, nested] of Object.entries(value)) {
    if (key.startsWith('$')) {
      return true;
    }
    if (containsDollarOperator(nested)) {
      return true;
    }
  }

  return false;
}

/**
 * Reusable Zod validation middleware for 'body' or 'query'.
 * Rejects MongoDB '$' operator injection and formats field-level validation errors as HTTP 400.
 */
export function validate(schema, source = 'body') {
  if (source !== 'body' && source !== 'query') {
    throw new Error(`Unsupported validation source: ${source}`);
  }

  return (req, res, next) => {
    if (
      containsDollarOperator(req.body) ||
      containsDollarOperator(req.query) ||
      containsDollarOperator(req.params)
    ) {
      return res.status(400).json({
        message: 'Invalid characters detected in request payload.',
        errors: [
          {
            field: source,
            message: 'Keys starting with "$" are not permitted.',
          },
        ],
      });
    }

    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : source,
        message: issue.message,
      }));

      return res.status(400).json({
        message: errors[0]?.message || 'Validation failed',
        errors,
      });
    }

    req[source] = result.data;
    return next();
  };
}

export default validate;
