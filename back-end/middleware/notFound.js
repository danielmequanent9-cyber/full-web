const { HttpError } = require("../utils/httpError");

function notFound(req, res, next) {
  next(new HttpError(404, "The requested endpoint was not found.", "NOT_FOUND"));
}

module.exports = { notFound };
