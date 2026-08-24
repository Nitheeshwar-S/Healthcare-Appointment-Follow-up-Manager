const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${err.name || 'Error'}: ${err.message}`, err.stack);

  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';

  res.status(statusCode).json({
    success: false,
    message: err.message || 'An unexpected error occurred.',
    code,
    ...(process.env.NODE_ENV === 'development' && { details: err.details || err.stack }),
  });
};

module.exports = { errorHandler };
