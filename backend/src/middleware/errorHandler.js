const errorHandler = (err, req, res, _next) => {
  const status = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  const message = err.code === 11000 ? 'Duplicate field value entered' : err.message || 'Server error';
  res.status(status).json({
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;