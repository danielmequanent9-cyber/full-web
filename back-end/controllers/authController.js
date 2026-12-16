const bcrypt = require("bcryptjs");
const { pool } = require("../config/database");
const { HttpError } = require("../utils/httpError");
const { createAccessToken } = require("../utils/token");
const {
  parseEmail,
  parsePassword,
  requireObject,
  requireString,
} = require("../utils/validation");

async function register(req, res) {
  const body = requireObject(req.body);
  const name = requireString(body.name, "Name", { max: 100 });
  const email = parseEmail(body.email);
  const password = parsePassword(body.password);
  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, full_name AS name, email`,
    [name, email, passwordHash],
  );
  const user = result.rows[0];
  res.status(201).json({ user, token: createAccessToken(user.id) });
}

async function login(req, res) {
  const body = requireObject(req.body);
  const email = parseEmail(body.email);
  if (typeof body.password !== "string" || body.password.length === 0 || Buffer.byteLength(body.password, "utf8") > 72) {
    throw new HttpError(400, "Password is required.", "VALIDATION_ERROR");
  }

  const result = await pool.query(
    `SELECT id, full_name AS name, email, password_hash
     FROM users
     WHERE LOWER(email) = $1`,
    [email],
  );
  const storedUser = result.rows[0];
  const validPassword = storedUser
    ? await bcrypt.compare(body.password, storedUser.password_hash)
    : false;

  if (!validPassword) {
    throw new HttpError(401, "Email or password is incorrect.", "INVALID_CREDENTIALS");
  }

  const user = { id: storedUser.id, name: storedUser.name, email: storedUser.email };
  res.json({ user, token: createAccessToken(user.id) });
}

module.exports = { login, register };
