const { ApiError } = require("../utils/ApiError");

function errorHandler(err, _req, res, _next) {
  // eslint-disable-next-line no-console
  console.error(err);

  const isProduction = process.env.NODE_ENV === "production";

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: {
        message: err.message,
        details: err.details || null
      }
    });
  }

  const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;

  return res.status(statusCode).json({
    ok: false,
    error: {
      message: statusCode === 500 && isProduction ? "Internal server error" : err.message,
      ...(isProduction
        ? {}
        : {
            name: err.name,
            stack: err.stack
          })
    }
  });
}

module.exports = { errorHandler };

