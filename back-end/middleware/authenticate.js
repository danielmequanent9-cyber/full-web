const jwt = require("jsonwebtoken");
const { HttpError } = require("../utils/httpError");

function authenticate(req, res, next) {
  const authorization = req.get("authorization") || "";
  const [scheme, token, extra] = authorization.split(" ");

  if (scheme !== "Bearer" || !token || extra) {
    return next(new HttpError(401, "A valid bearer token is required.", "AUTHENTICATION_REQUIRED"));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "daily-expense-manager-api",
      audience: "daily-expense-manager-client",
    });
    if (typeof payload.sub !== "string") {
      throw new Error("Token subject is missing.");
    }
    req.user = { id: payload.sub };
    return next();
  } catch {
    return next(new HttpError(401, "The access token is invalid or expired.", "INVALID_TOKEN"));
  }
}

module.exports = { authenticate };
