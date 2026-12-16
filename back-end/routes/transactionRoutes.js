const express = require("express");
const { createTransactionController } = require("../controllers/transactionController");
const { authenticate } = require("../middleware/authenticate");
const { asyncHandler } = require("../utils/asyncHandler");

function createTransactionRouter(type) {
  const router = express.Router();
  const controller = createTransactionController(type);
  router.use(authenticate);
  router.get("/", asyncHandler(controller.list));
  router.post("/", asyncHandler(controller.create));
  router.get("/:id", asyncHandler(controller.get));
  router.put("/:id", asyncHandler(controller.update));
  router.delete("/:id", asyncHandler(controller.remove));
  return router;
}

module.exports = { createTransactionRouter };
