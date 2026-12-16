const express = require("express");
const { summary, trends } = require("../controllers/dashboardController");
const { authenticate } = require("../middleware/authenticate");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.use(authenticate);
router.get("/summary", asyncHandler(summary));
router.get("/trends", asyncHandler(trends));

module.exports = router;
