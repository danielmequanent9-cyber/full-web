const test = require("node:test");
const assert = require("node:assert/strict");
const { errorHandler } = require("../middleware/errorHandler");

function handle(error) {
  const response = {
    statusCode: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  errorHandler(error, {}, response, (nextError) => {
    throw nextError;
  });
  return response;
}

test("maps malformed and oversized JSON bodies to client errors", () => {
  const malformed = handle({ type: "entity.parse.failed" });
  assert.equal(malformed.statusCode, 400);
  assert.equal(malformed.body.error.code, "INVALID_JSON");

  const oversized = handle({ type: "entity.too.large" });
  assert.equal(oversized.statusCode, 413);
  assert.equal(oversized.body.error.code, "PAYLOAD_TOO_LARGE");
});

test("does not expose unexpected server error details", () => {
  const originalError = console.error;
  console.error = () => {};
  let response;
  try {
    response = handle(new Error("private database detail"));
  } finally {
    console.error = originalError;
  }
  assert.equal(response.statusCode, 500);
  assert.equal(response.body.error.code, "INTERNAL_SERVER_ERROR");
  assert.doesNotMatch(response.body.error.message, /private database detail/);
});
