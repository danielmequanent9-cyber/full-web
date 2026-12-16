const { HttpError } = require("../utils/httpError");

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = error instanceof HttpError ? error.status : 500;
  let code = error instanceof HttpError ? error.code : "INTERNAL_SERVER_ERROR";
  let message = error instanceof HttpError ? error.message : "An unexpected server error occurred.";

  if (error.type === "entity.parse.failed" || error.code === "entity.parse.failed") {
    status = 400;
    code = "INVALID_JSON";
    message = "Request body must contain valid JSON.";
  } else if (error.type === "entity.too.large") {
    status = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request body exceeds the 100 KB limit.";
  } else if (error.type === "charset.unsupported" || error.type === "encoding.unsupported") {
    status = 415;
    code = "UNSUPPORTED_MEDIA_TYPE";
    message = "Request body encoding is not supported.";
  } else if (error.code === "23505") {
    status = 409;
    code = "CONFLICT";
    message = "A record with the supplied values already exists.";
  } else if (error.code === "23503") {
    status = 409;
    code = "RELATED_RECORD_EXISTS";
    message = "This record is referenced by other data and cannot be changed or deleted.";
  } else if (error.code === "23514") {
    status = 400;
    code = "CONSTRAINT_VIOLATION";
    message = "The supplied values do not satisfy the required constraints.";
  }

  if (status >= 500) console.error("Request failed:", error.message);
  res.status(status).json({ error: { code, message } });
}

module.exports = { errorHandler };
