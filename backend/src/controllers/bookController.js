import { z } from "zod";
import { query, withTransaction } from "../config/database.js";
import { deleteBookCover, uploadBookCover } from "../services/cloudinaryService.js";

const publicSort = Object.freeze({ newest: "b.created_at DESC", price_asc: "b.price ASC", price_desc: "b.price DESC", title: "b.title ASC", title_asc: "b.title ASC", bestselling: "(SELECT COUNT(*) FROM order_items oi JOIN orders oo ON oo.id=oi.order_id WHERE oi.book_id=b.id AND oo.status<>'cancelled') DESC,b.title ASC", rating: "(SELECT AVG(rv.rating) FROM reviews rv WHERE rv.book_id=b.id AND rv.status='approved') DESC NULLS LAST,b.title ASC" });
const pageArgs = (req, fallback = 12) => ({ page: Math.max(1, parseInt(req.query.page, 10) || 1), limit: Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || fallback)) });
const bookSelect = `SELECT b.id,b.title,b.slug,b.isbn,b.description,b.price,b.cover_image_url AS cover_url,b.cover_image_url AS "coverUrl",b.stock_quantity AS stock,b.stock_quantity AS stock_quantity,b.stock_quantity>0 AS in_stock,b.stock_quantity,p.name AS publisher,b.language,b.format,b.publication_date AS "publicationDate",COALESCE((SELECT ROUND(AVG(rv.rating),1) FROM reviews rv WHERE rv.book_id=b.id AND rv.status='approved'),0) AS average_rating,(SELECT COUNT(*)::int FROM reviews rv WHERE rv.book_id=b.id AND rv.status='approved') AS review_count,COALESCE(string_agg(DISTINCT a.name,', '),'') AS "authorNames",COALESCE(json_agg(DISTINCT jsonb_build_object('id',a.id,'name',a.name)) FILTER (WHERE a.id IS NOT NULL),'[]') AS authors,COALESCE(json_agg(DISTINCT jsonb_build_object('id',c.id,'name',c.name,'slug',c.slug)) FILTER (WHERE c.id IS NOT NULL),'[]') AS categories`;
const bookJoins = ` FROM books b LEFT JOIN publishers p ON p.id=b.publisher_id LEFT JOIN book_authors ba ON ba.book_id=b.id LEFT JOIN authors a ON a.id=ba.author_id LEFT JOIN book_categories bc ON bc.book_id=b.id LEFT JOIN categories c ON c.id=bc.category_id`;
const bookGroup = ` GROUP BY b.id,p.name`;

export async function getBooks(req, res) {
  const { page, limit } = pageArgs(req);
  const values = [];
  const where = ["b.is_active=TRUE"];
  const search = String(req.query.q || req.query.search || "").trim();
  if (search) { values.push(`%${search}%`); const p = `$${values.length}`; where.push(`(b.title ILIKE ${p} OR b.isbn ILIKE ${p} OR p.name ILIKE ${p} OR EXISTS(SELECT 1 FROM book_authors x JOIN authors y ON y.id=x.author_id WHERE x.book_id=b.id AND y.name ILIKE ${p}))`); }
  const category = String(req.query.category || "").trim();
  if (category) { values.push(category); where.push(`EXISTS(SELECT 1 FROM book_categories bc2 JOIN categories c2 ON c2.id=bc2.category_id WHERE bc2.book_id=b.id AND (c2.slug=$${values.length} OR c2.id::text=$${values.length}))`); }
  for (const [key, expression] of [["author", "EXISTS(SELECT 1 FROM book_authors fa JOIN authors fauth ON fauth.id=fa.author_id WHERE fa.book_id=b.id AND fauth.name ILIKE"], ["publisher", "p.name ILIKE"], ["language", "b.language ILIKE"], ["format", "b.format ILIKE"]]) {
    if (req.query[key]) { values.push(`%${String(req.query[key]).trim()}%`); where.push(`${expression} $${values.length})`.replace(/^(p\.name|b\.language|b\.format)/, "($1")); }
  }
  if (req.query.year) { const year=Number(req.query.year); if(Number.isInteger(year)&&year>=0&&year<=2100){values.push(year);where.push(`EXTRACT(YEAR FROM b.publication_date)=$${values.length}`);} }
  if (req.query.minRating) { const rating=Number(req.query.minRating); if(Number.isFinite(rating)&&rating>=1&&rating<=5){values.push(rating);where.push(`(SELECT AVG(rv.rating) FROM reviews rv WHERE rv.book_id=b.id AND rv.status='approved') >= $${values.length}`);} }
  for (const [key, operator] of [["minPrice", ">="], ["maxPrice", "<="], ["priceMin", ">="], ["priceMax", "<="]]) {
    if (req.query[key] !== undefined) { const n = Number(req.query[key]); if (Number.isFinite(n) && n >= 0) { values.push(n); where.push(`b.price ${operator} $${values.length}`); } }
  }
  if (["true", "1"].includes(String(req.query.inStock || req.query.inStockOnly))) where.push("b.stock_quantity>0");
  const sort = Object.hasOwn(publicSort, req.query.sort) ? publicSort[req.query.sort] : "b.title ASC";
  const count = await query(`SELECT COUNT(DISTINCT b.id)::int AS total${bookJoins} WHERE ${where.join(" AND ")}`, values);
  values.push(limit, (page - 1) * limit);
  const result = await query(`${bookSelect}${bookJoins} WHERE ${where.join(" AND ")}${bookGroup} ORDER BY ${sort} LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
  const total = count.rows[0].total;
  return res.json({ books: result.rows, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), hasMore: page * limit < total } });
}

export async function getBookById(req, res) {
  const result = await query(`${bookSelect}${bookJoins} WHERE b.is_active=TRUE AND (b.id::text=$1 OR b.slug=$1)${bookGroup} LIMIT 1`, [String(req.params.id)]);
  if (!result.rowCount) return res.status(404).json({ message: "Book not found." });
  return res.json({ book: result.rows[0] });
}

export async function getBookFilters(_req, res) {
  const [prices, authors, publishers, languages, formats, categories] = await Promise.all([
    query("SELECT COALESCE(MIN(price),0) AS min,COALESCE(MAX(price),0) AS max FROM books WHERE is_active=TRUE"),
    query("SELECT DISTINCT a.name FROM authors a JOIN book_authors ba ON ba.author_id=a.id JOIN books b ON b.id=ba.book_id WHERE b.is_active=TRUE ORDER BY a.name"),
    query("SELECT DISTINCT p.name FROM publishers p JOIN books b ON b.publisher_id=p.id WHERE b.is_active=TRUE ORDER BY p.name"),
    query("SELECT DISTINCT language FROM books WHERE is_active=TRUE ORDER BY language"),
    query("SELECT DISTINCT format FROM books WHERE is_active=TRUE ORDER BY format"),
    query("SELECT id,name,slug FROM categories WHERE is_active=TRUE ORDER BY name"),
  ]);
  return res.json({ price: prices.rows[0], authors: authors.rows.map((r) => r.name), publishers: publishers.rows.map((r) => r.name), languages: languages.rows.map((r) => r.language), formats: formats.rows.map((r) => r.format), categories: categories.rows });
}

function slugify(value) { return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 240); }
function parseBookInput(body) {
  const raw = { title: body.title, isbn: body.isbn || null, description: body.description || null, publisher: body.publisher || null, authorNames: body.authorNames || "", categoryId: body.categoryId || null, price: Number(body.price), stock: Number(body.stock ?? body.quantity ?? 0), language: body.language || "English", format: body.format || "Paperback", publicationDate: body.publicationDate || null };
  const schema = z.object({ title: z.string().trim().min(1).max(250), isbn: z.string().max(20).nullable(), description: z.string().max(12000).nullable(), publisher: z.string().max(180).nullable(), authorNames: z.string().max(1000), categoryId: z.string().uuid().nullable(), price: z.number().finite().min(0), stock: z.number().int().min(0), language: z.string().max(80), format: z.string().max(80), publicationDate: z.string().nullable() });
  return schema.safeParse(raw);
}

export async function getAdminBooks(req, res) {
  const { page, limit } = pageArgs(req, 10); const values = []; const where = [];
  if (["active", "inactive"].includes(req.query.status)) where.push(`b.is_active=${req.query.status === "active" ? "TRUE" : "FALSE"}`);
  const search = String(req.query.search || "").trim();
  if (search) { values.push(`%${search}%`); where.push(`(b.title ILIKE $${values.length} OR b.isbn ILIKE $${values.length} OR EXISTS(SELECT 1 FROM book_authors x JOIN authors y ON y.id=x.author_id WHERE x.book_id=b.id AND y.name ILIKE $${values.length}))`); }
  const clause = where.length ? ` WHERE ${where.join(" AND ")}` : "";
  const count = await query(`SELECT COUNT(*)::int AS total FROM books b${clause}`, values);
  values.push(limit, (page - 1) * limit);
  const result = await query(`${bookSelect},b.is_active${bookJoins}${clause}${bookGroup},b.is_active ORDER BY b.created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
  const total = count.rows[0].total;
  return res.json({ books: result.rows.map((b) => ({ ...b, status: b.is_active ? "active" : "inactive" })), pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
}

async function persistBook(req, res, isUpdate) {
  const parsed = parseBookInput(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Enter valid book details.", errors: parsed.error.flatten().fieldErrors });
  const b = parsed.data;
  let uploaded = null;
  if (req.file) uploaded = await uploadBookCover(req.file.buffer, req.file.mimetype);
  try {
    const saved = await withTransaction(async (client) => {
      const old = isUpdate ? await client.query("SELECT id,cover_image_public_id FROM books WHERE id=$1 FOR UPDATE", [req.params.id]) : null;
      if (isUpdate && !old.rowCount) { const e = new Error("Book not found."); e.status = 404; throw e; }
      let publisherId = null;
      if (b.publisher) publisherId = (await client.query("INSERT INTO publishers(name) VALUES($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id", [b.publisher.trim()])).rows[0].id;
      let result;
      if (isUpdate) {
        result = await client.query(`UPDATE books SET title=$2,slug=$3,isbn=$4,description=$5,publisher_id=$6,language=$7,format=$8,publication_date=$9,price=$10,stock_quantity=$11,cover_image_url=COALESCE($12,cover_image_url),cover_image_public_id=COALESCE($13,cover_image_public_id),updated_at=NOW() WHERE id=$1 RETURNING *`, [req.params.id,b.title,slugify(b.title),b.isbn,b.description,publisherId,b.language,b.format,b.publicationDate,b.price,b.stock,uploaded?.url || null,uploaded?.publicId || null]);
      } else {
        result = await client.query(`INSERT INTO books(title,slug,isbn,description,publisher_id,language,format,publication_date,price,stock_quantity,cover_image_url,cover_image_public_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`, [b.title,slugify(b.title),b.isbn,b.description,publisherId,b.language,b.format,b.publicationDate,b.price,b.stock,uploaded?.url || null,uploaded?.publicId || null]);
      }
      const book = result.rows[0];
      const authorNames = [...new Set(b.authorNames.split(",").map((x) => x.trim()).filter(Boolean))];
      await client.query("DELETE FROM book_authors WHERE book_id=$1", [book.id]);
      for (const name of authorNames) {
        const author = await client.query("INSERT INTO authors(name) VALUES($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id", [name]);
        await client.query("INSERT INTO book_authors(book_id,author_id) VALUES($1,$2) ON CONFLICT DO NOTHING", [book.id,author.rows[0].id]);
      }
      await client.query("DELETE FROM book_categories WHERE book_id=$1", [book.id]);
      if (b.categoryId) await client.query("INSERT INTO book_categories(book_id,category_id) VALUES($1,$2)", [book.id,b.categoryId]);
      return { book, oldPublicId: old?.rows[0]?.cover_image_public_id };
    });
    if (uploaded && saved.oldPublicId) await deleteBookCover(saved.oldPublicId).catch((e) => console.error("Old cover cleanup failed:", e.message));
    return res.status(isUpdate ? 200 : 201).json({ book: saved.book });
  } catch (error) {
    if (uploaded) await deleteBookCover(uploaded.publicId).catch(() => {});
    if (error.code === "23505") return res.status(409).json({ message: "A book with that ISBN or title slug already exists." });
    throw error;
  }
}
export function createBook(req, res) { return persistBook(req, res, false); }
export function updateBook(req, res) { return persistBook(req, res, true); }

export async function setBookStatus(req, res) {
  const parsed = z.object({ status: z.enum(["active", "inactive"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Status must be active or inactive." });
  const result = await query("UPDATE books SET is_active=$2,updated_at=NOW() WHERE id=$1 RETURNING id,title,is_active", [req.params.id,parsed.data.status === "active"]);
  if (!result.rowCount) return res.status(404).json({ message: "Book not found." });
  return res.json({ book: { ...result.rows[0], status: result.rows[0].is_active ? "active" : "inactive" } });
}

export async function getMyReviews(req, res) {
  const { page, limit } = pageArgs(req, 20);
  const result = await query(`SELECT r.id,r.rating,r.comment,r.status,r.created_at,b.title AS book_title,b.slug AS book_slug FROM reviews r JOIN books b ON b.id=r.book_id WHERE r.user_id=$1 ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`, [req.user.id,limit,(page-1)*limit]);
  return res.json({ reviews: result.rows });
}
