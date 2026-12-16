const express = require("express");
const {
  createBudget,
  deleteBudget,
  listBudgets,
  updateBudget,
} = require("../controllers/budgetController");
const { authenticate } = require("../middleware/authenticate");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.use(authenticate);
router.get("/", asyncHandler(listBudgets));
router.post("/", asyncHandler(createBudget));
router.put("/:id", asyncHandler(updateBudget));
router.delete("/:id", asyncHandler(deleteBudget));

module.exports = router;
