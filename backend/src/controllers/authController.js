import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { query, withTransaction } from "../config/database.js";
import { isSupabaseAuthConfigured } from "../config/supabase.js";

const loginSchema = z.object({ email: z.string().trim().email().max(255), password: z.string().min(1).max(128) });
const registerSchema = z.object({ name: z.string().trim().min(2).max(120).optional(), fullName: z.string().trim().min(2).max(120).optional(), email: z.string().trim().email().max(255), password: z.string().min(8).max(128) });

function publicUser(user) {
  const roles = Array.isArray(user.roles) ? user.roles : [];
  return { id: user.id, name: user.name, email: user.email, role: roles.includes("admin") ? "admin" : roles[0] || "customer", roles };
}
function issueToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  return jwt.sign({ sub: user.id, roles: user.roles }, secret, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
}
function setAuthCookie(res, token) {
  res.cookie("bookwell_token", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000, path: "/" });
}

export async function register(req, res) {
  if (isSupabaseAuthConfigured) {
    return res.status(410).json({ message: "Create accounts through Supabase Auth so email verification is applied." });
  }
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Please provide a valid name, email, and password.", errors: parsed.error.flatten().fieldErrors });
  const { email, password } = parsed.data;
  const name = parsed.data.name || parsed.data.fullName;
  if (!name) return res.status(400).json({ message: "Name is required." });
  try {
    const user = await withTransaction(async (client) => {
      const result = await client.query("INSERT INTO users (name,email,password_hash) VALUES ($1,LOWER($2),$3) RETURNING id,name,email", [name, email, await bcrypt.hash(password, 12)]);
      await client.query("INSERT INTO user_roles (user_id,role_id) SELECT $1,id FROM roles WHERE name='customer' ON CONFLICT DO NOTHING", [result.rows[0].id]);
      return { ...result.rows[0], roles: ["customer"] };
    });
    setAuthCookie(res, issueToken(user));
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "An account with that email already exists." });
    throw error;
  }
}

export async function login(req, res) {
  if (isSupabaseAuthConfigured) {
    return res.status(410).json({ message: "Sign in through Supabase Auth to continue." });
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Please provide a valid email and password." });
  const result = await query(`SELECT u.id,u.name,u.email,u.password_hash,COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL),ARRAY['customer']) AS roles FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id WHERE LOWER(u.email)=LOWER($1) AND u.is_active=TRUE GROUP BY u.id`, [parsed.data.email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) return res.status(401).json({ message: "Email or password is incorrect." });
  setAuthCookie(res, issueToken(user));
  return res.json({ user: publicUser(user) });
}

export async function logout(_req, res) {
  res.clearCookie("bookwell_token", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
  return res.json({ message: "You have been signed out." });
}

export async function getCurrentUser(req, res) {
  const result = await query(`SELECT u.id,u.name,u.email,COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL),ARRAY['customer']) AS roles FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id WHERE u.id=$1 AND u.is_active=TRUE GROUP BY u.id`, [req.user.id]);
  if (!result.rowCount) return res.status(404).json({ message: "User account was not found." });
  return res.json({ user: publicUser(result.rows[0]) });
}

const addressSchema = z.object({ fullName: z.string().trim().min(2).max(120), phone: z.string().trim().min(7).max(30), addressLine: z.string().trim().min(3).max(250), addressLine1: z.string().trim().min(3).max(250).optional(), addressLine2: z.string().trim().max(250).optional().nullable(), city: z.string().trim().min(2).max(100), province: z.string().trim().max(100).optional().nullable(), postalCode: z.string().trim().max(20).optional().nullable(), isDefault: z.boolean().optional() });
const addressSelect = `id,full_name AS "fullName",phone,address_line_1 AS "addressLine",address_line_1 AS "addressLine1",address_line_2 AS "addressLine2",city,province,postal_code AS "postalCode",is_default AS "isDefault"`;

export async function getAddresses(req, res) {
  const result = await query(`SELECT ${addressSelect} FROM addresses WHERE user_id=$1 ORDER BY is_default DESC,created_at DESC`, [req.user.id]);
  return res.json({ addresses: result.rows });
}

export async function saveAddress(req, res) {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Enter valid delivery address details.", errors: parsed.error.flatten().fieldErrors });
  const a = parsed.data;
  const line = a.addressLine1 || a.addressLine;
  const id = req.params.id;
  const address = await withTransaction(async (client) => {
    if (a.isDefault) await client.query("UPDATE addresses SET is_default=FALSE WHERE user_id=$1", [req.user.id]);
    if (!id) {
      const result = await client.query(`INSERT INTO addresses (user_id,full_name,phone,address_line_1,address_line_2,city,province,postal_code,is_default) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${addressSelect}`, [req.user.id,a.fullName,a.phone,line,a.addressLine2 || null,a.city,a.province || null,a.postalCode || null,Boolean(a.isDefault)]);
      return result.rows[0];
    }
    const result = await client.query(`UPDATE addresses SET full_name=$3,phone=$4,address_line_1=$5,address_line_2=$6,city=$7,province=$8,postal_code=$9,is_default=$10,updated_at=NOW() WHERE id=$1 AND user_id=$2 RETURNING ${addressSelect}`, [id,req.user.id,a.fullName,a.phone,line,a.addressLine2 || null,a.city,a.province || null,a.postalCode || null,Boolean(a.isDefault)]);
    return result.rows[0] || null;
  });
  if (!address) return res.status(404).json({ message: "Address not found." });
  return res.status(id ? 200 : 201).json({ address });
}

export async function deleteAddress(req, res) {
  const result = await query("DELETE FROM addresses WHERE id=$1 AND user_id=$2", [req.params.id,req.user.id]);
  if (!result.rowCount) return res.status(404).json({ message: "Address not found." });
  return res.status(204).end();
}
