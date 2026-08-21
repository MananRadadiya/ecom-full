const ApiError = require('../utils/ApiError');


const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const rawErrors = result.error.issues || result.error.errors || [];
      const errors = rawErrors.map((err) => ({
        field: err.path ? err.path.join('.') : 'unknown',
        message: err.message,
      }));
      if (process.env.NODE_ENV !== 'production') {
        console.error('Validation failed details:', JSON.stringify(errors, null, 2));
      }
      return next(ApiError.badRequest('Validation failed', errors));
    }

    // Replace with parsed (coerced/transformed) data
    req[source] = result.data;
    next();
  };
};

module.exports = validate;
