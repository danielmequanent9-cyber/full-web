const { pool } = require("../config/database");
const { HttpError } = require("../utils/httpError");
const {
  parseAmount,
  parseDate,
  parsePagination,
  parsePaymentMethod,
  parseSort,
  parseType,
  parseUuid,
  requireObject,
  requireString,
} = require("../utils/validation");

const ORDER_BY = {
  newest: "t.transaction_date DESC, t.created_at DESC",
  oldest: "t.transaction_date ASC, t.created_at ASC",
  amount_asc: "t.amount ASC, t.transaction_date DESC",
  amount_desc: "t.amount DESC, t.transaction_date DESC",
};

async function getOwnedCategory(categoryId, type, userId) {
  const result = await pool.query(
    `SELECT id FROM categories
     WHERE id = $1 AND type = $2
       AND (owner_user_id = $3 OR owner_user_id IS NULL)`,
    [categoryId, type, userId],
  );
  if (!result.rowCount) {
    throw new HttpError(400, "Category does not exist for this transaction type.", "INVALID_CATEGORY");
  }
}

async function listTransactions(req, res, forcedType) {
  const { limit, page, offset } = parsePagination(req.query);
  const type = forcedType || (req.query.type === undefined ? undefined : parseType(req.query.type));
  const sort = parseSort(req.query.sort);
  const values = [req.user.id];
  const filters = ["t.user_id = $1"];

  if (type) {
    values.push(type);
    filters.push(`t.type = $${values.length}`);
  }
  if (req.query.categoryId !== undefined) {
    values.push(parseUuid(req.query.categoryId, "Category ID"));
    filters.push(`t.category_id = $${values.length}`);
  }
  if (req.query.from !== undefined) {
    values.push(parseDate(req.query.from, "From date"));
    filters.push(`t.transaction_date >= $${values.length}::date`);
  }
  if (req.query.to !== undefined) {
    values.push(parseDate(req.query.to, "To date"));
    filters.push(`t.transaction_date <= $${values.length}::date`);
  }
  if (req.query.from !== undefined && req.query.to !== undefined && req.query.from > req.query.to) {
    throw new HttpError(400, "From date must be on or before to date.", "VALIDATION_ERROR");
  }
  if (req.query.search !== undefined) {
    const search = requireString(req.query.search, "Search", { max: 120 });
    const escaped = search.replace(/[\\%_]/g, "\\$&");
    values.push(`%${escaped}%`);
    filters.push(`(t.description ILIKE $${values.length} ESCAPE E'\\\\' OR c.name ILIKE $${values.length} ESCAPE E'\\\\')`);
  }

  const whereSql = filters.join(" AND ");
  const countQuery = pool.query(
    `SELECT COUNT(*)::int AS total
     FROM transactions t JOIN categories c ON c.id = t.category_id
     WHERE ${whereSql}`,
    values,
  );
  const dataValues = [...values, limit, offset];
  const dataQuery = pool.query(
    `SELECT t.id, t.type, t.description, c.id AS "categoryId", c.name AS category,
            t.amount::text AS amount, t.transaction_date AS date,
            t.payment_method AS "paymentMethod", t.created_at AS "createdAt",
            t.updated_at AS "updatedAt"
     FROM transactions t JOIN categories c ON c.id = t.category_id
     WHERE ${whereSql}
     ORDER BY ${ORDER_BY[sort]}
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    dataValues,
  );
  const [countResult, dataResult] = await Promise.all([countQuery, dataQuery]);
  const total = countResult.rows[0].total;

  res.json({
    data: dataResult.rows,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function getTransaction(req, res, forcedType) {
  const id = parseUuid(req.params.id, "Transaction ID");
  const values = [id, req.user.id];
  let typeSql = "";
  if (forcedType) {
    values.push(forcedType);
    typeSql = ` AND t.type = $${values.length}`;
  }
  const result = await pool.query(
    `SELECT t.id, t.type, t.description, c.id AS "categoryId", c.name AS category,
            t.amount::text AS amount, t.transaction_date AS date,
            t.payment_method AS "paymentMethod", t.created_at AS "createdAt",
            t.updated_at AS "updatedAt"
     FROM transactions t JOIN categories c ON c.id = t.category_id
     WHERE t.id = $1 AND t.user_id = $2${typeSql}`,
    values,
  );
  if (!result.rowCount) throw new HttpError(404, "Transaction was not found.", "NOT_FOUND");
  res.json({ data: result.rows[0] });
}

async function createTransaction(req, res, forcedType) {
  const body = requireObject(req.body);
  const type = forcedType || parseType(body.type);
  const categoryId = parseUuid(body.categoryId, "Category ID");
  const description = requireString(body.description, "Description", { max: 500 });
  const amount = parseAmount(body.amount);
  const date = parseDate(body.date);
  const paymentMethod = parsePaymentMethod(body.paymentMethod);
  await getOwnedCategory(categoryId, type, req.user.id);

  const result = await pool.query(
    `INSERT INTO transactions (user_id, category_id, type, description, amount, transaction_date, payment_method)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, type, description, category_id AS "categoryId", amount::text AS amount,
               transaction_date AS date, payment_method AS "paymentMethod",
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [req.user.id, categoryId, type, description, amount, date, paymentMethod],
  );
  res.status(201).json({ data: result.rows[0] });
}

async function updateTransaction(req, res, forcedType) {
  const id = parseUuid(req.params.id, "Transaction ID");
  const body = requireObject(req.body);
  const type = forcedType || parseType(body.type);
  const categoryId = parseUuid(body.categoryId, "Category ID");
  const description = requireString(body.description, "Description", { max: 500 });
  const amount = parseAmount(body.amount);
  const date = parseDate(body.date);
  const paymentMethod = parsePaymentMethod(body.paymentMethod);
  await getOwnedCategory(categoryId, type, req.user.id);

  const result = await pool.query(
    `UPDATE transactions
     SET category_id = $3, type = $4, description = $5, amount = $6,
         transaction_date = $7, payment_method = $8, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
       AND ($9::varchar IS NULL OR type = $9)
     RETURNING id, type, description, category_id AS "categoryId", amount::text AS amount,
               transaction_date AS date, payment_method AS "paymentMethod",
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [id, req.user.id, categoryId, type, description, amount, date, paymentMethod, forcedType || null],
  );
  if (!result.rowCount) throw new HttpError(404, "Transaction was not found.", "NOT_FOUND");
  res.json({ data: result.rows[0] });
}

async function deleteTransaction(req, res, forcedType) {
  const id = parseUuid(req.params.id, "Transaction ID");
  const values = [id, req.user.id];
  let typeSql = "";
  if (forcedType) {
    values.push(forcedType);
    typeSql = ` AND type = $${values.length}`;
  }
  const result = await pool.query(
    `DELETE FROM transactions WHERE id = $1 AND user_id = $2${typeSql} RETURNING id`,
    values,
  );
  if (!result.rowCount) throw new HttpError(404, "Transaction was not found.", "NOT_FOUND");
  res.status(204).end();
}

function createTransactionController(forcedType) {
  return {
    create: (req, res) => createTransaction(req, res, forcedType),
    get: (req, res) => getTransaction(req, res, forcedType),
    list: (req, res) => listTransactions(req, res, forcedType),
    remove: (req, res) => deleteTransaction(req, res, forcedType),
    update: (req, res) => updateTransaction(req, res, forcedType),
  };
}

module.exports = { createTransactionController };
