import { z } from "zod";
import { query, withTransaction } from "../config/database.js";
import {
  sendOrderConfirmation,
  sendOrderReceived,
  sendAdminOrderNotification,
} from "../services/emailService.js";
import { createOnlineCheckoutSession, getSupportedPaymentMethods, validatePaymentMethod, verifyPaymentWebhook } from "../services/paymentService.js";

const checkoutSchema=z.object({
  customer:z.object({fullName:z.string().trim().min(2).max(100),email:z.string().trim().email().max(254),phone:z.string().trim().min(7).max(30)}),
  shippingAddress:z.object({addressLine:z.string().trim().min(3).max(250),city:z.string().trim().min(2).max(100),postalCode:z.string().trim().max(20).optional().default("")}),
  notes:z.string().max(500).optional().default(""),
  paymentMethod:z.enum(["cod","bank_transfer","cash_on_delivery","online"]),
  items:z.array(z.object({bookId:z.string().uuid(),quantity:z.coerce.number().int().min(1).max(99)})).min(1).max(30),
});
const toMinor=(value)=>{const [whole,fraction=""] = String(value).split(".");return BigInt(whole||"0")*100n+BigInt((fraction+"00").slice(0,2));};
const fromMinor=(value)=>`${value/100n}.${String(value%100n).padStart(2,"0")}`;

export async function getMyOrders(req,res){
  const page=Math.max(1,parseInt(req.query.page,10)||1),limit=Math.min(50,Math.max(1,parseInt(req.query.limit,10)||20));
  const r=await query(`SELECT id,order_number AS "orderNumber",status,payment_status AS "paymentStatus",payment_method AS "paymentMethod",subtotal,delivery_fee AS "deliveryFee",total_amount AS "totalAmount",created_at AS "createdAt" FROM orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,[req.user.id,limit,(page-1)*limit]);
  return res.json({orders:r.rows,pagination:{page,limit}});
}

export async function getMyOrderById(req,res){
  const params=[req.params.id];
  let ownerClause="o.order_number=$1";
  if(req.user){params.push(req.user.id);ownerClause=`(o.order_number=$1 OR (o.id::text=$1 AND o.user_id=$2))`;}
  const r=await query(`SELECT o.id,o.order_number AS "orderNumber",o.status,o.payment_status AS "paymentStatus",o.payment_method AS "paymentMethod",o.subtotal,o.delivery_fee AS "deliveryFee",o.total_amount AS "totalAmount",o.created_at AS "createdAt" FROM orders o WHERE ${ownerClause} LIMIT 1`,params);
  if(!r.rowCount)return res.status(404).json({message:"Order not found."});
  const items=await query(`SELECT book_id AS "bookId",title_snapshot AS title,isbn_snapshot AS isbn,unit_price AS price,quantity FROM order_items WHERE order_id=$1 ORDER BY created_at`,[r.rows[0].id]);
  return res.json({order:{...r.rows[0],items:items.rows}});
}

export async function createOrder(req,res){
  const parsed=checkoutSchema.safeParse(req.body);
  if(!parsed.success)return res.status(400).json({message:"Enter valid contact, delivery, payment, and cart details.",errors:parsed.error.flatten().fieldErrors});
  const {customer,shippingAddress,notes,paymentMethod,items}=parsed.data;
  let normalizedMethod;
  try { normalizedMethod = validatePaymentMethod(paymentMethod); }
  catch (error) { return res.status(error.status || 400).json({ message: error.message }); }
  const combined=new Map();for(const item of items)combined.set(item.bookId,(combined.get(item.bookId)||0)+item.quantity);
  const uniqueItems=[...combined].map(([bookId,quantity])=>({bookId,quantity}));
  if(uniqueItems.some((item)=>item.quantity>99))return res.status(400).json({message:"A book quantity cannot exceed 99."});
  const order=await withTransaction(async(client)=>{
    const guestSetting=await client.query("SELECT value FROM store_settings WHERE key='allow_guest_checkout'");
    if(!req.user&&guestSetting.rows[0]?.value===false){const e=new Error("Please sign in before placing an order.");e.status=401;throw e;}
    const ids=uniqueItems.map((x)=>x.bookId);
    const books=await client.query(`SELECT id,title,isbn,price,stock_quantity FROM books WHERE id=ANY($1::uuid[]) AND is_active=TRUE ORDER BY id FOR UPDATE`,[ids]);
    if(books.rowCount!==ids.length){const e=new Error("One or more books are unavailable.");e.status=409;throw e;}
    const byId=new Map(books.rows.map((b)=>[b.id,b]));
    let subtotalMinor=0n;
    for(const item of uniqueItems){const b=byId.get(item.bookId);if(b.stock_quantity<item.quantity){const e=new Error(`Not enough stock for "${b.title}".`);e.status=409;throw e;}subtotalMinor+=toMinor(b.price)*BigInt(item.quantity);}
    const setting=await client.query("SELECT value FROM store_settings WHERE key='delivery_fee'");
    const deliveryFeeMinor=toMinor(setting.rows[0]?.value ?? 0);
    const freeSetting=await client.query("SELECT value FROM store_settings WHERE key='free_delivery_threshold'");
    const freeThreshold=freeSetting.rows[0]?.value;
    const fee=freeThreshold!=null&&subtotalMinor>=toMinor(freeThreshold)?0n:deliveryFeeMinor;
    const totalMinor=subtotalMinor+fee;
    const addressSnapshot={...shippingAddress,fullName:customer.fullName,phone:customer.phone,countryCode:"PK"};
    const created=await client.query(`INSERT INTO orders(user_id,customer_snapshot,shipping_address_snapshot,notes,status,payment_status,payment_method,subtotal,delivery_fee,total_amount) VALUES($1,$2::jsonb,$3::jsonb,$4,'pending','pending',$5,$6,$7,$8) RETURNING id,order_number AS "orderNumber",status,payment_status AS "paymentStatus",payment_method AS "paymentMethod",subtotal,delivery_fee AS "deliveryFee",total_amount AS "totalAmount",created_at AS "createdAt"`,[req.user?.id||null,JSON.stringify(customer),JSON.stringify(addressSnapshot),notes,normalizedMethod,fromMinor(subtotalMinor),fromMinor(fee),fromMinor(totalMinor)]);
    const saved=created.rows[0];
    for(const item of uniqueItems){const b=byId.get(item.bookId);await client.query("INSERT INTO order_items(order_id,book_id,title_snapshot,isbn_snapshot,unit_price,quantity) VALUES($1,$2,$3,$4,$5,$6)",[saved.id,b.id,b.title,b.isbn,b.price,item.quantity]);await client.query("UPDATE books SET stock_quantity=stock_quantity-$1,updated_at=NOW() WHERE id=$2",[item.quantity,b.id]);await client.query("INSERT INTO inventory_movements(book_id,change_quantity,reason,reference_id,note,created_by) VALUES($1,$2,'order',$3,'Stock reserved for order',$4)",[b.id,-item.quantity,saved.id,req.user?.id||null]);}
    return {...saved,items:uniqueItems.map((i)=>({bookId:i.bookId,title:byId.get(i.bookId).title,price:byId.get(i.bookId).price,quantity:i.quantity})),customer,shippingAddress:addressSnapshot};
  });
  if (normalizedMethod !== "online") {
    try {
      await sendOrderReceived({
        to: order.customer.email,
        customerName: order.customer.fullName,
        orderNumber: order.orderNumber,
        total: order.totalAmount,
      });
    } catch (error) {
      // Email delivery must not turn a successfully created order into an API failure.
      console.error(`Could not send order received email for ${order.orderNumber}:`, error.message);
    }
    return res.status(201).json({order});
  }

  try {
    const checkout = await createOnlineCheckoutSession({ order, customer });
    await query(
      "INSERT INTO payments(order_id,provider,provider_reference,status,amount,currency,provider_payload) VALUES($1,$2,$3,'pending',$4,'PKR',$5::jsonb)",
      [order.id, checkout.provider, checkout.tracker, order.totalAmount, JSON.stringify(checkout.raw)]
    );
    return res.status(201).json({ order, checkoutUrl: checkout.checkoutUrl, payment: { provider: checkout.provider, status: "pending" } });
  } catch (error) {
    // The order reserved inventory before contacting the provider. Release that stock if checkout setup fails.
    await withTransaction(async (client) => {
      const itemsResult = await client.query("SELECT book_id,quantity FROM order_items WHERE order_id=$1 AND book_id IS NOT NULL", [order.id]);
      for (const item of itemsResult.rows) {
        await client.query("UPDATE books SET stock_quantity=stock_quantity+$1,updated_at=NOW() WHERE id=$2", [item.quantity, item.book_id]);
        await client.query("INSERT INTO inventory_movements(book_id,change_quantity,reason,reference_id,note,created_by) VALUES($1,$2,'order_checkout_failed',$3,'Stock released after payment session creation failed',$4)", [item.book_id, item.quantity, order.id, req.user?.id || null]);
      }
      await client.query("UPDATE orders SET status='cancelled',payment_status='failed',updated_at=NOW() WHERE id=$1 AND payment_status='pending'", [order.id]);
    });
    throw error;
  }
}

export function listPaymentMethods(_req, res) {
  return res.json({ methods: getSupportedPaymentMethods() });
}

export async function handleSafepayWebhook(req, res) {
  if (!verifyPaymentWebhook(req.body, req.get("X-SFPY-SIGNATURE"))) return res.status(400).json({ message: "Invalid payment webhook signature." });
  let event;
  try { event = JSON.parse(req.body.toString("utf8")); }
  catch { return res.status(400).json({ message: "Invalid payment webhook payload." }); }

  const notification = event.data || event.notification || event;
  const tracker = notification.tracker;
  if (!tracker) return res.status(400).json({ message: "Payment tracker is missing." });
  const successful = event.type === "payment.succeeded" && (notification.state === "TRACKER_ENDED" || notification.success === true);
  // Safepay can send failed attempt events while the same tracker remains retryable.
  if (!successful) return res.status(200).json({ received: true });

  const confirmedOrder = await withTransaction(async (client) => {
    const paymentResult = await client.query("SELECT p.*,o.total_amount,o.order_number,o.customer_snapshot,o.payment_status AS order_payment_status FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.provider='safepay' AND p.provider_reference=$1 FOR UPDATE OF p,o", [tracker]);
    if (!paymentResult.rowCount) return null;
    const payment = paymentResult.rows[0];
    if (payment.status === "paid" || payment.status === "failed") return null;
    const paidAmount = Number(notification.amount);
    const paidCurrency = String(notification.currency || "").toUpperCase();
    if (successful && (!Number.isFinite(paidAmount) || Math.round(paidAmount) !== Math.round(Number(payment.amount) * 100) || paidCurrency !== "PKR")) {
      throw new Error("Safepay webhook amount or currency does not match the order.");
    }
    await client.query("UPDATE payments SET status='paid',provider_payload=$1::jsonb,verified_at=NOW(),updated_at=NOW() WHERE id=$2", [JSON.stringify(event), payment.id]);
    await client.query("UPDATE orders SET payment_status='paid',status='confirmed',updated_at=NOW() WHERE id=$1", [payment.order_id]);
    return {
      orderNumber: payment.order_number,
      customer: payment.customer_snapshot,
      total: payment.total_amount,
    };
  });
  if (confirmedOrder?.customer?.email) {
    try {
      await sendOrderConfirmation({
        to: confirmedOrder.customer.email,
        customerName: confirmedOrder.customer.fullName,
        orderNumber: confirmedOrder.orderNumber,
        total: confirmedOrder.total,
      });
    } catch (error) {
      // Payment is already recorded; a transient email failure must not fail the webhook.
      console.error(`Could not send payment confirmation email for ${confirmedOrder.orderNumber}:`, error.message);
    }
  }
  return res.status(200).json({ received: true });
}
