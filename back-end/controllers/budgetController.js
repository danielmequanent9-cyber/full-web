const { pool } = require("../config/database");
const { HttpError } = require("../utils/httpError");
const { parseAmount, parseMonth, parseUuid, requireObject } = require("../utils/validation");

async function getExpenseCategory(categoryId, userId) {
  if (categoryId === null) return;
  const result = await pool.query(
    `SELECT id FROM categories
     WHERE id = $1 AND type = 'expense'
       AND (owner_user_id = $2 OR owner_user_id IS NULL)`,
    [categoryId, userId],
  );
  if (!result.rowCount) {
    throw new HttpError(400, "Budget category must be an available expense category.", "INVALID_CATEGORY");
  }
}

async function listBudgets(req, res) {
  const monthStart = parseMonth(req.query.month);
  const result = await pool.query(
    `SELECT b.id, b.category_id AS "categoryId", c.name AS category,
            b.month_start AS month, b.amount::text AS amount,
            COALESCE(SUM(t.amount), 0)::text AS spent,
            GREATEST(b.amount - COALESCE(SUM(t.amount), 0), 0)::text AS remaining,
            CASE WHEN b.amount = 0 THEN 0
                 ELSE ROUND(COALESCE(SUM(t.amount), 0) * 100 / b.amount, 2)
            END AS "percentUsed"
     FROM budgets b
     LEFT JOIN categories c ON c.id = b.category_id
     LEFT JOIN transactions t
       ON t.user_id = b.user_id
      AND t.type = 'expense'
      AND t.transaction_date >= b.month_start
      AND t.transaction_date < (b.month_start + INTERVAL '1 month')
      AND (b.category_id IS NULL OR t.category_id = b.category_id)
     WHERE b.user_id = $1 AND b.month_start = $2::date
     GROUP BY b.id, c.name
     ORDER BY c.name NULLS FIRST`,
    [req.user.id, monthStart],
  );
  res.json({ data: result.rows });
}

async function createBudget(req, res) {
  const body = requireObject(req.body);
  const categoryId = body.categoryId === null || body.categoryId === undefined
    ? null
    : parseUuid(body.categoryId, "Category ID");
  const monthStart = parseMonth(body.month);
  const amount = parseAmount(body.amount);
  await getExpenseCategory(categoryId, req.user.id);

  const query = categoryId === null
    ? `INSERT INTO budgets (user_id, category_id, month_start, amount)
       VALUES ($1, NULL, $2::date, $3)
       ON CONFLICT (user_id, month_start) WHERE category_id IS NULL
       DO UPDATE SET amount = EXCLUDED.amount, updated_at = NOW()
       RETURNING id, category_id AS "categoryId", month_start AS month,
                 amount::text AS amount, updated_at AS "updatedAt"`
    : `INSERT INTO budgets (user_id, category_id, month_start, amount)
       VALUES ($1, $2, $3::date, $4)
       ON CONFLICT (user_id, month_start, category_id) WHERE category_id IS NOT NULL
       DO UPDATE SET amount = EXCLUDED.amount, updated_at = NOW()
       RETURNING id, category_id AS "categoryId", month_start AS month,
                 amount::text AS amount, updated_at AS "updatedAt"`;
  const values = categoryId === null
    ? [req.user.id, monthStart, amount]
    : [req.user.id, categoryId, monthStart, amount];
  const result = await pool.query(query, values);
  res.status(201).json({ data: result.rows[0] });
}

async function updateBudget(req, res) {
  const id = parseUuid(req.params.id, "Budget ID");
  const body = requireObject(req.body);
  const categoryId = body.categoryId === null || body.categoryId === undefined
    ? null
    : parseUuid(body.categoryId, "Category ID");
  const monthStart = parseMonth(body.month);
  const amount = parseAmount(body.amount);
  await getExpenseCategory(categoryId, req.user.id);

  const result = await pool.query(
    `UPDATE budgets SET category_id = $3, month_start = $4::date,
                        amount = $5, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING id, category_id AS "categoryId", month_start AS month,
               amount::text AS amount, updated_at AS "updatedAt"`,
    [id, req.user.id, categoryId, monthStart, amount],
  );
  if (!result.rowCount) throw new HttpError(404, "Budget was not found.", "NOT_FOUND");
  res.json({ data: result.rows[0] });
}

async function deleteBudget(req, res) {
  const id = parseUuid(req.params.id, "Budget ID");
  const result = await pool.query(
    "DELETE FROM budgets WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, req.user.id],
  );
  if (!result.rowCount) throw new HttpError(404, "Budget was not found.", "NOT_FOUND");
  res.status(204).end();
}

module.exports = { createBudget, deleteBudget, listBudgets, updateBudget };
