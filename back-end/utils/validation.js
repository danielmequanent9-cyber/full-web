const { HttpError } = require("./httpError");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const AMOUNT_PATTERN = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = new Set(["income", "expense"]);
const PAYMENT_METHODS = new Set(["Cash", "Card", "Bank transfer", "Mobile money"]);

function invalid(field, detail) {
  throw new HttpError(400, `${field} ${detail}.`, "VALIDATION_ERROR");
}

function requireObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "A JSON object is required.", "VALIDATION_ERROR");
  }
  return value;
}

function requireString(value, field, { min = 1, max = 200, trim = true } = {}) {
  if (typeof value !== "string") invalid(field, "must be a string");
  const result = trim ? value.trim() : value;
  if (result.length < min || result.length > max) {
    invalid(field, `must be between ${min} and ${max} characters`);
  }
  return result;
}

function parseEmail(value) {
  const email = requireString(value, "Email", { max: 254 }).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) invalid("Email", "must be valid");
  return email;
}

function parsePassword(value) {
  const password = requireString(value, "Password", { min: 8, max: 128, trim: false });
  if (Buffer.byteLength(password, "utf8") > 72) {
    invalid("Password", "must not exceed 72 UTF-8 bytes");
  }
  return password;
}

function parseUuid(value, field = "ID") {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    invalid(field, "must be a valid UUID");
  }
  return value;
}

function parseType(value, field = "Type") {
  if (!TYPES.has(value)) invalid(field, "must be income or expense");
  return value;
}

function parseAmount(value) {
  const amount = typeof value === "number" && Number.isFinite(value) ? String(value) : value;
  if (typeof amount !== "string" || !AMOUNT_PATTERN.test(amount) || Number(amount) <= 0) {
    invalid("Amount", "must be greater than zero and have at most two decimal places");
  }
  return amount;
}

function parseDate(value, field = "Date") {
  if (typeof value !== "string" || !DATE_PATTERN.test(value) || value.startsWith("0000")) {
    invalid(field, "must use a valid YYYY-MM-DD date");
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    invalid(field, "must be a real calendar date");
  }
  return value;
}

function parseMonth(value) {
  if (value === undefined) return new Date().toISOString().slice(0, 7) + "-01";
  if (typeof value !== "string" || value.startsWith("0000") || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    invalid("Month", "must use YYYY-MM");
  }
  return `${value}-01`;
}

function parsePaymentMethod(value) {
  if (!PAYMENT_METHODS.has(value)) invalid("Payment method", "is not supported");
  return value;
}

function parsePagination(query) {
  const limit = query.limit === undefined ? 50 : Number(query.limit);
  const page = query.page === undefined ? 1 : Number(query.page);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) invalid("Limit", "must be an integer from 1 to 100");
  if (!Number.isInteger(page) || page < 1 || page > 100000) invalid("Page", "must be a positive integer");
  return { limit, page, offset: (page - 1) * limit };
}

function parseSort(value) {
  const allowed = new Set(["newest", "oldest", "amount_asc", "amount_desc"]);
  if (value === undefined) return "newest";
  if (!allowed.has(value)) invalid("Sort", "is not supported");
  return value;
}

function parseCategoryName(value) {
  return requireString(value, "Category name", { max: 60 });
}

module.exports = {
  parseAmount,
  parseCategoryName,
  parseDate,
  parseEmail,
  parseMonth,
  parsePagination,
  parsePassword,
  parsePaymentMethod,
  parseSort,
  parseType,
  parseUuid,
  requireObject,
  requireString,
};
