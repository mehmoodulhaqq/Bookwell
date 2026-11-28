import { query } from "../config/database.js";

export async function getWishlist(req, res) {
  if (!req.user) return res.json({ books: [] });
  const result = await query(
    `SELECT b.id, b.title, b.slug, b.price, b.cover_image_url,
            b.stock_quantity, wi.created_at AS added_at
     FROM wishlists w
     JOIN wishlist_items wi ON wi.wishlist_id = w.id
     JOIN books b ON b.id = wi.book_id
     WHERE w.user_id = $1 AND b.is_active = TRUE
     ORDER BY wi.created_at DESC`,
    [req.user.id]
  );

  return res.json({ books: result.rows });
}

export async function addWishlistItem(req, res) {
  const book = await query(
    "SELECT id FROM books WHERE id = $1 AND is_active = TRUE",
    [req.params.bookId]
  );

  if (!book.rowCount) {
    return res.status(404).json({ message: "Book not found." });
  }

  await query(
    `WITH wishlist AS (
       INSERT INTO wishlists (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING id
     )
     INSERT INTO wishlist_items (wishlist_id, book_id)
     SELECT id, $2 FROM wishlist
     ON CONFLICT (wishlist_id, book_id) DO NOTHING`,
    [req.user.id, req.params.bookId]
  );

  return res.status(201).json({ message: "Book saved to your wishlist." });
}

export async function removeWishlistItem(req, res) {
  const result = await query(
    `DELETE FROM wishlist_items wi
     USING wishlists w
     WHERE wi.wishlist_id = w.id
       AND w.user_id = $1
       AND wi.book_id = $2`,
    [req.user.id, req.params.bookId]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Wishlist item not found." });
  }

  return res.status(204).end();
}
