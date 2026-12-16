const express = require("express");
const {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} = require("../controllers/categoryController");
const { authenticate } = require("../middleware/authenticate");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.use(authenticate);
router.get("/", asyncHandler(listCategories));
router.post("/", asyncHandler(createCategory));
router.patch("/:id", asyncHandler(updateCategory));
router.delete("/:id", asyncHandler(deleteCategory));

module.exports = router;
