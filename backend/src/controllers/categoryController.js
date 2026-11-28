import { query } from "../config/database.js";

export async function getCategories(_req, res) {
  const result = await query(
    `SELECT c.id, c.name, c.slug, c.parent_id,
            COUNT(DISTINCT bc.book_id)::int AS book_count
     FROM categories c
     LEFT JOIN book_categories bc ON bc.category_id = c.id
     LEFT JOIN books b ON b.id = bc.book_id AND b.is_active = TRUE
     WHERE c.is_active = TRUE
     GROUP BY c.id
     ORDER BY c.name ASC`
  );

  return res.json({ categories: result.rows });
}

export async function getCategoryBySlug(req, res) {
  const result = await query(
    `SELECT id, name, slug, description, parent_id
     FROM categories
     WHERE slug = $1 AND is_active = TRUE
     LIMIT 1`,
    [req.params.slug]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Category not found." });
  }

  return res.json({ category: result.rows[0] });
}