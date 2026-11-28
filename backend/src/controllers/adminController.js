import { z } from "zod";
import { query, withTransaction } from "../config/database.js";

const paging = (req, fallback = 15) => ({ page: Math.max(1, parseInt(req.query.page, 10) || 1), limit: Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || fallback)) });
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 140);
const statusSchema = z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]);

export async function getDashboard(_req, res) {
  const result = await query(`SELECT (SELECT COUNT(*)::int FROM orders) AS total_orders,(SELECT COUNT(*)::int FROM orders WHERE payment_status='paid') AS paid_orders,(SELECT COALESCE(SUM(total_amount),0)::numeric(12,2) FROM orders WHERE payment_status='paid') AS paid_revenue,(SELECT COUNT(*)::int FROM books WHERE is_active=TRUE) AS active_books,(SELECT COUNT(*)::int FROM books WHERE is_active=TRUE AND stock_quantity<=COALESCE((SELECT (value#>>'{}')::int FROM store_settings WHERE key='low_stock_threshold'),5)) AS low_stock_books`);
  return res.json({ dashboard: result.rows[0] });
}

export async function getCustomers(req, res) {
  const { page, limit } = paging(req); const search = String(req.query.search || req.query.q || "").trim();
  const values = search ? [`%${search}%`] : []; const where = search ? "WHERE u.name ILIKE $1 OR u.email ILIKE $1" : "";
  const count = await query(`SELECT COUNT(*)::int AS total FROM users u ${where}`, values);
  values.push(limit, (page - 1) * limit);
  const result = await query(`SELECT u.id,u.name,u.email,u.created_at,COUNT(DISTINCT o.id)::int AS order_count FROM users u LEFT JOIN orders o ON o.user_id=u.id ${where} GROUP BY u.id ORDER BY u.created_at DESC LIMIT $${values.length-1} OFFSET $${values.length}`, values);
  const total = count.rows[0].total;
  return res.json({ customers: result.rows, pagination: { page, limit, total, totalPages: Math.max(1,Math.ceil(total/limit)) } });
}

export async function getCustomer(req, res) {
  const customer = await query(`SELECT id,name,email,created_at FROM users WHERE id=$1`, [req.params.id]);
  if (!customer.rowCount) return res.status(404).json({ message: "Customer not found." });
  const orders = await query(`SELECT id,order_number,status,payment_status,total_amount,created_at FROM orders WHERE user_id=$1 ORDER BY created_at DESC`, [req.params.id]);
  return res.json({ customer: customer.rows[0], orders: orders.rows });
}

export async function getOrders(req, res) {
  const { page, limit } = paging(req); const values = []; const clauses = [];
  if (req.query.status && statusSchema.safeParse(req.query.status).success) { values.push(req.query.status); clauses.push(`o.status=$${values.length}`); }
  const search = String(req.query.search || "").trim();
  if (search) { values.push(`%${search}%`); clauses.push(`(o.order_number ILIKE $${values.length} OR u.name ILIKE $${values.length} OR u.email ILIKE $${values.length} OR o.customer_snapshot->>'fullName' ILIKE $${values.length})`); }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const count = await query(`SELECT COUNT(*)::int AS total FROM orders o LEFT JOIN users u ON u.id=o.user_id ${where}`, values);
  values.push(limit,(page-1)*limit);
  const result = await query(`SELECT o.id,o.order_number,o.status,o.payment_status,o.payment_method,o.total_amount,o.created_at,COALESCE(u.name,o.customer_snapshot->>'fullName') AS customer_name,COALESCE(u.email,o.customer_snapshot->>'email') AS customer_email FROM orders o LEFT JOIN users u ON u.id=o.user_id ${where} ORDER BY o.created_at DESC LIMIT $${values.length-1} OFFSET $${values.length}`, values);
  const total=count.rows[0].total;
  return res.json({ orders: result.rows, pagination: {page,limit,total,totalPages:Math.max(1,Math.ceil(total/limit))} });
}

export async function getOrder(req,res) {
  const result=await query(`SELECT o.*,COALESCE(u.name,o.customer_snapshot->>'fullName') AS customer_name,COALESCE(u.email,o.customer_snapshot->>'email') AS customer_email FROM orders o LEFT JOIN users u ON u.id=o.user_id WHERE o.id=$1`,[req.params.id]);
  if(!result.rowCount) return res.status(404).json({message:"Order not found."});
  const items=await query("SELECT * FROM order_items WHERE order_id=$1 ORDER BY created_at",[req.params.id]);
  return res.json({order:{...result.rows[0],items:items.rows}});
}

export async function updateOrderStatus(req, res) {
  const parsed = z.object({ status: statusSchema }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Provide a valid order status." });
  const updated = await withTransaction(async (client) => {
    const current=await client.query("SELECT id,status FROM orders WHERE id=$1 FOR UPDATE",[req.params.id]);
    if(!current.rowCount) return null;
    if(["cancelled","delivered"].includes(current.rows[0].status)) { const e=new Error(`A ${current.rows[0].status} order cannot be changed.`);e.status=409;throw e; }
    if(parsed.data.status==="cancelled") {
      const lines=await client.query("SELECT book_id,quantity FROM order_items WHERE order_id=$1 AND book_id IS NOT NULL",[req.params.id]);
      for(const line of lines.rows){ await client.query("UPDATE books SET stock_quantity=stock_quantity+$1,updated_at=NOW() WHERE id=$2",[line.quantity,line.book_id]); await client.query("INSERT INTO inventory_movements(book_id,change_quantity,reason,reference_id,note,created_by) VALUES($1,$2,'cancellation',$3,'Stock restored for cancelled order',$4)",[line.book_id,line.quantity,req.params.id,req.user.id]); }
    }
    const r=await client.query("UPDATE orders SET status=$2,updated_at=NOW() WHERE id=$1 RETURNING id,order_number,status,payment_status,total_amount",[req.params.id,parsed.data.status]);
    return r.rows[0];
  });
  if(!updated) return res.status(404).json({message:"Order not found."});
  return res.json({order:updated});
}

export async function getCategoriesAdmin(_req,res) {
  const result=await query(`SELECT c.id,c.name,c.slug,c.description,c.parent_id AS parent_category_id,CASE WHEN c.is_active THEN 'active' ELSE 'inactive' END AS status FROM categories c ORDER BY c.name`);
  return res.json({categories:result.rows});
}
export async function saveCategory(req,res) {
  const schema=z.object({name:z.string().trim().min(2).max(120),slug:z.string().trim().max(140).optional(),description:z.string().max(2000).optional().nullable(),parentCategoryId:z.string().uuid().nullable().optional()});
  const p=schema.safeParse(req.body); if(!p.success)return res.status(400).json({message:"Enter valid category details."});
  const c=p.data; const slug=slugify(c.slug||c.name);
  const params=[c.name,slug,c.description||null,c.parentCategoryId||null];
  const sql=req.params.id ? `UPDATE categories SET name=$2,slug=$3,description=$4,parent_id=$5,updated_at=NOW() WHERE id=$1 RETURNING *` : `INSERT INTO categories(name,slug,description,parent_id) VALUES($1,$2,$3,$4) RETURNING *`;
  const result=await query(sql,req.params.id?[req.params.id,...params]:params);
  if(req.params.id&&!result.rowCount)return res.status(404).json({message:"Category not found."});
  return res.status(req.params.id?200:201).json({category:result.rows[0]});
}
export async function setCategoryStatus(req,res) {
  const p=z.object({status:z.enum(["active","inactive"])}).safeParse(req.body);if(!p.success)return res.status(400).json({message:"Status must be active or inactive."});
  const r=await query("UPDATE categories SET is_active=$2,updated_at=NOW() WHERE id=$1 RETURNING id,name,slug,is_active",[req.params.id,p.data.status==="active"]);
  if(!r.rowCount)return res.status(404).json({message:"Category not found."});return res.json({category:{...r.rows[0],status:r.rows[0].is_active?"active":"inactive"}});
}


export async function getInventory(req, res) {
  const { page, limit } = paging(req);

  const values = [];
  const terms = [];

  const search = String(req.query.search || "").trim();

  // Read the configured threshold from store settings.
  const lowStockThresholdSql =
    "COALESCE((SELECT (value#>>'{}')::int FROM store_settings WHERE key='low_stock_threshold'), 5)";

  if (search) {
    values.push(`%${search}%`);

    terms.push(
      `(b.title ILIKE $${values.length} OR b.isbn ILIKE $${values.length})`
    );
  }

  if (req.query.stockStatus === "out") {
    terms.push("b.stock_quantity = 0");
  } else if (req.query.stockStatus === "low") {
    terms.push(
      `b.stock_quantity BETWEEN 1 AND ${lowStockThresholdSql}`
    );
  }

  const where = terms.length
    ? `WHERE ${terms.join(" AND ")}`
    : "";

  const count = await query(
    `SELECT COUNT(*)::int AS total FROM books b ${where}`,
    values
  );

  values.push(limit, (page - 1) * limit);

  const result = await query(
    `SELECT
      b.id,
      b.id AS book_id,
      b.title,
      b.isbn,
      b.stock_quantity AS quantity,
      b.stock_quantity AS stock,
      ${lowStockThresholdSql} AS low_stock_threshold
    FROM books b
    ${where}
    ORDER BY b.title
    LIMIT $${values.length - 1}
    OFFSET $${values.length}`,
    values
  );

  const total = count.rows[0].total;

  return res.json({
    items: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function adjustInventory(req,res) {
  const p=z.object({quantityChange:z.coerce.number().int().refine((n)=>n!==0),reason:z.enum(["receipt","return","damage","correction"]),note:z.string().max(1000).optional()}).safeParse(req.body);
  if(!p.success)return res.status(400).json({message:"Provide a non-zero quantity change and a valid reason."});
  const result=await withTransaction(async(client)=>{
    const b=await client.query("SELECT id,stock_quantity FROM books WHERE id=$1 FOR UPDATE",[req.params.bookId]);if(!b.rowCount)return null;
    const next=b.rows[0].stock_quantity+p.data.quantityChange;if(next<0){const e=new Error("Stock cannot be reduced below zero.");e.status=409;throw e;}
    await client.query("UPDATE books SET stock_quantity=$2,updated_at=NOW() WHERE id=$1",[req.params.bookId,next]);
    await client.query("INSERT INTO inventory_movements(book_id,change_quantity,reason,note,created_by) VALUES($1,$2,$3,$4,$5)",[req.params.bookId,p.data.quantityChange,p.data.reason,p.data.note||null,req.user.id]);return next;
  });
  if(result===null)return res.status(404).json({message:"Book not found."});return res.json({quantity:result});
}

export async function getAdminReviews(req,res) {
  const {page,limit}=paging(req);const values=[];const terms=[];
  if(["pending","approved","rejected","hidden"].includes(req.query.status)){values.push(req.query.status);terms.push(`r.status=$${values.length}`);}
  const search=String(req.query.search||"").trim();if(search){values.push(`%${search}%`);terms.push(`(b.title ILIKE $${values.length} OR u.name ILIKE $${values.length} OR r.comment ILIKE $${values.length})`);}
  const where=terms.length?`WHERE ${terms.join(" AND ")}`:"";const count=await query(`SELECT COUNT(*)::int AS total FROM reviews r JOIN books b ON b.id=r.book_id JOIN users u ON u.id=r.user_id ${where}`,values);values.push(limit,(page-1)*limit);
  const result=await query(`SELECT r.id,r.rating,r.comment,r.status,r.created_at,b.title AS book_title,u.name AS customer_name FROM reviews r JOIN books b ON b.id=r.book_id JOIN users u ON u.id=r.user_id ${where} ORDER BY r.created_at DESC LIMIT $${values.length-1} OFFSET $${values.length}`,values);const total=count.rows[0].total;
  return res.json({reviews:result.rows,pagination:{page,limit,total,totalPages:Math.max(1,Math.ceil(total/limit))}});
}
export async function moderateReview(req,res) {
  const p=z.object({status:z.enum(["approved","rejected","hidden"])}).safeParse(req.body);if(!p.success)return res.status(400).json({message:"Review status must be approved, rejected, or hidden."});
  const r=await query("UPDATE reviews SET status=$2,moderated_by=$3,moderated_at=NOW(),updated_at=NOW() WHERE id=$1 RETURNING id,status",[req.params.id,p.data.status,req.user.id]);if(!r.rowCount)return res.status(404).json({message:"Review not found."});return res.json({review:r.rows[0]});
}

const promotionSchema=z.object({code:z.string().trim().min(3).max(40).transform((s)=>s.toUpperCase()),description:z.string().max(500).optional().nullable(),discountType:z.enum(["percentage","fixed"]),discountValue:z.coerce.number().positive(),minimumOrder:z.coerce.number().nonnegative().default(0),maximumDiscount:z.preprocess((v)=>v===""||v==null?null:Number(v),z.number().nonnegative().nullable()),usageLimit:z.preprocess((v)=>v===""||v==null?null:Number(v),z.number().int().positive().nullable()),startsAt:z.string().nullable().optional().transform((s)=>s||null),endsAt:z.string().nullable().optional().transform((s)=>s||null)});
const promoSelect=`id,code,description,discount_type AS "discountType",discount_value AS "discountValue",minimum_order AS "minimumOrder",maximum_discount AS "maximumDiscount",usage_limit AS "usageLimit",used_count AS "usageCount",starts_at AS "startsAt",ends_at AS "endsAt",CASE WHEN is_active THEN 'active' ELSE 'inactive' END AS status`;
export async function getPromotions(_req,res){const r=await query(`SELECT ${promoSelect} FROM coupons ORDER BY created_at DESC`);return res.json({promotions:r.rows});}
export async function savePromotion(req,res){const p=promotionSchema.safeParse(req.body);if(!p.success)return res.status(400).json({message:"Enter valid promotion details."});if(p.data.discountType==="percentage"&&p.data.discountValue>100)return res.status(400).json({message:"Percentage discount cannot exceed 100."});const d=p.data;const args=[d.code,d.description||null,d.discountType,d.discountValue,d.minimumOrder,d.maximumDiscount,d.usageLimit,d.startsAt,d.endsAt];const sql=req.params.id?`UPDATE coupons SET code=$2,description=$3,discount_type=$4,discount_value=$5,minimum_order=$6,maximum_discount=$7,usage_limit=$8,starts_at=$9,ends_at=$10,updated_at=NOW() WHERE id=$1 RETURNING ${promoSelect}`:`INSERT INTO coupons(code,description,discount_type,discount_value,minimum_order,maximum_discount,usage_limit,starts_at,ends_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${promoSelect}`;const r=await query(sql,req.params.id?[req.params.id,...args]:args);if(req.params.id&&!r.rowCount)return res.status(404).json({message:"Promotion not found."});return res.status(req.params.id?200:201).json({promotion:r.rows[0]});}
export async function setPromotionStatus(req,res){const p=z.object({status:z.enum(["active","inactive"])}).safeParse(req.body);if(!p.success)return res.status(400).json({message:"Status must be active or inactive."});const r=await query(`UPDATE coupons SET is_active=$2,updated_at=NOW() WHERE id=$1 RETURNING ${promoSelect}`,[req.params.id,p.data.status==="active"]);if(!r.rowCount)return res.status(404).json({message:"Promotion not found."});return res.json({promotion:r.rows[0]});}

export async function getSettings(_req,res){const r=await query("SELECT key,value FROM store_settings");const settings=Object.fromEntries(r.rows.map((x)=>[x.key,x.value]));return res.json({settings:{storeName:settings.store_name||"Bookwell",contactEmail:settings.contact_email||"",phone:settings.phone||"",currency:settings.currency||"PKR",shippingFee:settings.delivery_fee??0,freeShippingThreshold:settings.free_delivery_threshold??null,lowStockThreshold:settings.low_stock_threshold??5,allowGuestCheckout:settings.allow_guest_checkout??true,announcement:settings.announcement||""}});}
export async function updateSettings(req,res){const p=z.object({storeName:z.string().trim().min(1).max(120),contactEmail:z.string().email().or(z.literal("")),phone:z.string().max(30),shippingFee:z.coerce.number().nonnegative(),freeShippingThreshold:z.preprocess((v)=>v===""||v==null?null:Number(v),z.number().nonnegative().nullable()),lowStockThreshold:z.coerce.number().int().nonnegative(),allowGuestCheckout:z.boolean(),announcement:z.string().max(500)}).safeParse(req.body);if(!p.success)return res.status(400).json({message:"Enter valid store settings."});const entries={store_name:p.data.storeName,contact_email:p.data.contactEmail,phone:p.data.phone,currency:"PKR",delivery_fee:p.data.shippingFee,free_delivery_threshold:p.data.freeShippingThreshold,low_stock_threshold:p.data.lowStockThreshold,allow_guest_checkout:p.data.allowGuestCheckout,announcement:p.data.announcement};await withTransaction(async(client)=>{for(const [key,value] of Object.entries(entries))await client.query("INSERT INTO store_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()",[key,JSON.stringify(value)]);});return getSettings(req,res);}
