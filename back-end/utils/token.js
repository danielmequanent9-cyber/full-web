const jwt = require("jsonwebtoken");

function createAccessToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId,
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    issuer: "daily-expense-manager-api",
    audience: "daily-expense-manager-client",
  });
}

module.exports = { createAccessToken };
