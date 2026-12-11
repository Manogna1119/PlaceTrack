function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;

  if (error.name === "ValidationError") {
    statusCode = 400;
  } else if (error.name === "CastError") {
    statusCode = 400;
  }

  const isServerError = statusCode >= 500;
  if (isServerError) {
    console.error(error);
  }

  res.status(statusCode).json({
    success: false,
    message: isServerError
      ? "Internal server error"
      : error.message || "Internal server error",
  });
}

module.exports = {
  notFound,
  errorHandler,
};
