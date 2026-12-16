const { pool } = require("../config/database");
const { HttpError } = require("../utils/httpError");
const { parseCategoryName, parseType, parseUuid, requireObject } = require("../utils/validation");

async function listCategories(req, res) {
  const type = req.query.type === undefined ? undefined : parseType(req.query.type);
  const values = [req.user.id];
  const typeSql = type ? " AND type = $2" : "";
  if (type) values.push(type);
  const result = await pool.query(
    `SELECT id, name, type, owner_user_id IS NULL AS "isDefault"
     FROM categories
     WHERE (owner_user_id = $1 OR owner_user_id IS NULL)${typeSql}
     ORDER BY type, owner_user_id NULLS FIRST, name`,
    values,
  );
  res.json({ data: result.rows });
}

async function createCategory(req, res) {
  const body = requireObject(req.body);
  const name = parseCategoryName(body.name);
  const type = parseType(body.type);
  const duplicate = await pool.query(
    `SELECT 1 FROM categories
     WHERE type = $1 AND LOWER(name) = LOWER($2)
       AND (owner_user_id = $3 OR owner_user_id IS NULL)
     LIMIT 1`,
    [type, name, req.user.id],
  );
  if (duplicate.rowCount) {
    throw new HttpError(409, "A category with this name already exists.", "CATEGORY_EXISTS");
  }

  const result = await pool.query(
    `INSERT INTO categories (owner_user_id, name, type)
     VALUES ($1, $2, $3)
     RETURNING id, name, type, FALSE AS "isDefault"`,
    [req.user.id, name, type],
  );
  res.status(201).json({ data: result.rows[0] });
}

async function updateCategory(req, res) {
  const id = parseUuid(req.params.id, "Category ID");
  const body = requireObject(req.body);
  const name = parseCategoryName(body.name);
  const duplicate = await pool.query(
    `SELECT 1 FROM categories
     WHERE type = (SELECT type FROM categories WHERE id = $1 AND owner_user_id = $2)
       AND LOWER(name) = LOWER($3) AND id <> $1
       AND (owner_user_id = $2 OR owner_user_id IS NULL)
     LIMIT 1`,
    [id, req.user.id, name],
  );
  if (duplicate.rowCount) {
    throw new HttpError(409, "A category with this name already exists.", "CATEGORY_EXISTS");
  }
  const result = await pool.query(
    `UPDATE categories SET name = $3
     WHERE id = $1 AND owner_user_id = $2
     RETURNING id, name, type, FALSE AS "isDefault"`,
    [id, req.user.id, name],
  );
  if (!result.rowCount) throw new HttpError(404, "Category was not found.", "NOT_FOUND");
  res.json({ data: result.rows[0] });
}

async function deleteCategory(req, res) {
  const id = parseUuid(req.params.id, "Category ID");
  const result = await pool.query(
    "DELETE FROM categories WHERE id = $1 AND owner_user_id = $2 RETURNING id",
    [id, req.user.id],
  );
  if (!result.rowCount) throw new HttpError(404, "Category was not found.", "NOT_FOUND");
  res.status(204).end();
}

module.exports = { createCategory, deleteCategory, listCategories, updateCategory };
