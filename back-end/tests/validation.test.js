const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseAmount,
  parseDate,
  parseEmail,
  parseMonth,
  parsePagination,
  parsePassword,
  parsePaymentMethod,
  parseSort,
  parseType,
  parseUuid,
} = require("../utils/validation");

function assertBadRequest(action) {
  assert.throws(action, (error) => error.status === 400 && error.code === "VALIDATION_ERROR");
}

test("parses valid authentication and resource values", () => {
  assert.equal(parseEmail("  User@Example.com "), "user@example.com");
  assert.equal(parsePassword("a secure passphrase"), "a secure passphrase");
  assert.equal(parsePassword("界".repeat(24)), "界".repeat(24));
  assert.equal(parseAmount("125.50"), "125.50");
  assert.equal(parseDate("2024-02-29"), "2024-02-29");
  assert.equal(parseMonth("2026-12"), "2026-12-01");
  assert.equal(parseType("expense"), "expense");
  assert.equal(parsePaymentMethod("Mobile money"), "Mobile money");
  assert.equal(parseSort("amount_desc"), "amount_desc");
  assert.deepEqual(parsePagination({ limit: "25", page: "2" }), {
    limit: 25,
    page: 2,
    offset: 25,
  });
  assert.equal(parseUuid("550e8400-e29b-41d4-a716-446655440000"), "550e8400-e29b-41d4-a716-446655440000");
});

test("rejects malformed or out-of-range values before querying", () => {
  assertBadRequest(() => parseEmail("not-an-email"));
  assertBadRequest(() => parsePassword("short"));
  assertBadRequest(() => parsePassword("x".repeat(73)));
  assertBadRequest(() => parseAmount("0"));
  assertBadRequest(() => parseAmount("1.234"));
  assertBadRequest(() => parseDate("2025-02-29"));
  assertBadRequest(() => parseDate("0000-01-01"));
  assertBadRequest(() => parseMonth("2026-13"));
  assertBadRequest(() => parseMonth("0000-12"));
  assertBadRequest(() => parseType("transfer"));
  assertBadRequest(() => parsePaymentMethod("Crypto"));
  assertBadRequest(() => parseSort("arbitrary SQL"));
  assertBadRequest(() => parsePagination({ limit: "1000" }));
  assertBadRequest(() => parseUuid("not-a-uuid"));
});
