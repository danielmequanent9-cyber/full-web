const { pool } = require("../config/database");
const { HttpError } = require("../utils/httpError");
const { parseMonth } = require("../utils/validation");

function nextMonth(monthStart) {
  const date = new Date(`${monthStart}T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0, 10);
}

async function summary(req, res) {
  const monthStart = parseMonth(req.query.month);
  const nextMonthStart = nextMonth(monthStart);
  const [totals, categories] = await Promise.all([
    pool.query(
      `SELECT
         COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)::text AS "totalIncome",
         COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0)::text AS "totalExpenses",
         (COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0) -
          COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0))::text AS balance,
         COALESCE(SUM(amount) FILTER (
           WHERE type = 'income' AND transaction_date >= $2::date AND transaction_date < $3::date
         ), 0)::text AS "monthIncome",
         COALESCE(SUM(amount) FILTER (
           WHERE type = 'expense' AND transaction_date >= $2::date AND transaction_date < $3::date
         ), 0)::text AS "monthExpenses"
       FROM transactions WHERE user_id = $1`,
      [req.user.id, monthStart, nextMonthStart],
    ),
    pool.query(
      `SELECT c.id AS "categoryId", c.name AS category, SUM(t.amount)::text AS amount
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = $1 AND t.type = 'expense'
         AND t.transaction_date >= $2::date AND t.transaction_date < $3::date
       GROUP BY c.id, c.name
       ORDER BY SUM(t.amount) DESC, c.name`,
      [req.user.id, monthStart, nextMonthStart],
    ),
  ]);
  const values = totals.rows[0];
  res.json({
    data: {
      month: monthStart.slice(0, 7),
      totalIncome: values.totalIncome,
      totalExpenses: values.totalExpenses,
      balance: values.balance,
      monthIncome: values.monthIncome,
      monthExpenses: values.monthExpenses,
      expensesByCategory: categories.rows,
    },
  });
}

async function trends(req, res) {
  const months = req.query.months === undefined ? 6 : Number(req.query.months);
  if (!Number.isInteger(months) || months < 1 || months > 24) {
    throw new HttpError(400, "Months must be an integer from 1 to 24.", "VALIDATION_ERROR");
  }
  const result = await pool.query(
    `WITH period AS (
       SELECT date_trunc('month', CURRENT_DATE)::date AS current_month
     ), months AS (
       SELECT generate_series(
         (SELECT current_month FROM period) - (($2::int - 1) * INTERVAL '1 month'),
         (SELECT current_month FROM period),
         INTERVAL '1 month'
       )::date AS month_start
     )
     SELECT m.month_start AS month,
            COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'income'), 0)::text AS income,
            COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'expense'), 0)::text AS expenses
     FROM months m
     LEFT JOIN transactions t
       ON t.user_id = $1
      AND t.transaction_date >= m.month_start
      AND t.transaction_date < (m.month_start + INTERVAL '1 month')
     GROUP BY m.month_start
     ORDER BY m.month_start`,
    [req.user.id, months],
  );
  res.json({ data: result.rows });
}

module.exports = { summary, trends };
