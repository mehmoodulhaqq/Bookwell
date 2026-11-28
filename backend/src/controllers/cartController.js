import { z } from "zod";
import { query, withTransaction } from "../config/database.js";

const itemSchema = z.object({
  bookId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
});

async function loadCart(userId) {
  const result = await query(
    `SELECT ci.book_id, ci.quantity, b.title, b.slug, b.price,
            b.cover_image_url, b.stock_quantity
     FROM carts c
     JOIN cart_items ci ON ci.cart_id = c.id
     JOIN books b ON b.id = ci.book_id
     WHERE c.user_id = $1 AND b.is_active = TRUE
     ORDER BY ci.created_at ASC`,
    [userId]
  );

  const items = result.rows.map((row) => ({
    bookId: row.book_id,
    title: row.title,
    slug: row.slug,
    price: row.price,
    coverImageUrl: row.cover_image_url,
    quantity: row.quantity,
    stockQuantity: row.stock_quantity,
  }));

  const subtotal = items.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  return { items, subtotal: subtotal.toFixed(2) };
}

async function getOrCreateCart(client, userId) {
  const result = await client.query(
    `INSERT INTO carts (user_id)
     VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
     RETURNING id`,
    [userId]
  );

  return result.rows[0].id;
}

export async function getCart(req, res) {
  return res.json({ cart: await loadCart(req.user.id) });
}

export async function addCartItem(req, res) {
  const parsed = itemSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Provide a valid book ID and quantity." });
  }

  const { bookId, quantity } = parsed.data;

  await withTransaction(async (client) => {
    const book = await client.query(
      `SELECT id, stock_quantity FROM books
       WHERE id = $1 AND is_active = TRUE FOR UPDATE`,
      [bookId]
    );

    if (!book.rowCount) {
      const error = new Error("Book not found.");
      error.status = 404;
      throw error;
    }

    const cartId = await getOrCreateCart(client, req.user.id);
    await client.query(
      `INSERT INTO cart_items (cart_id, book_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, book_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [cartId, bookId, quantity]
    );
  });

  return res.status(201).json({ cart: await loadCart(req.user.id) });
}

export async function updateCartItem(req, res) {
  const parsed = z.object({ quantity: z.number().int().min(1).max(20) }).safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Quantity must be between 1 and 20." });
  }

  const result = await query(
    `UPDATE cart_items ci
     SET quantity = $3
     FROM carts c, books b
     WHERE ci.cart_id = c.id AND ci.book_id = b.id
       AND c.user_id = $1 AND ci.book_id = $2 AND b.is_active = TRUE`,
    [req.user.id, req.params.bookId, parsed.data.quantity]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Cart item not found." });
  }

  return res.json({ cart: await loadCart(req.user.id) });
}

export async function removeCartItem(req, res) {
  const result = await query(
    `DELETE FROM cart_items ci
     USING carts c
     WHERE ci.cart_id = c.id AND c.user_id = $1 AND ci.book_id = $2`,
    [req.user.id, req.params.bookId]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Cart item not found." });
  }

  return res.json({ cart: await loadCart(req.user.id) });
}

export async function clearCart(req, res) {
  await query(
    `DELETE FROM cart_items ci USING carts c
     WHERE ci.cart_id = c.id AND c.user_id = $1`,
    [req.user.id]
  );

  return res.json({ cart: { items: [], subtotal: "0.00" } });
}