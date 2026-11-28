import jwt from "jsonwebtoken";
import { withTransaction } from "../config/database.js";
import { isSupabaseAuthConfigured, supabaseAuth } from "../config/supabase.js";

function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (key !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

function readBearerToken(req) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function authError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function loadSupabaseProfile(authUser) {
  const email = authUser.email?.trim().toLowerCase();
  if (!email) throw authError("Your Supabase account must have an email address.", 403);
  if (!authUser.email_confirmed_at && !authUser.confirmed_at) {
    throw authError("Please verify your email before continuing.", 403);
  }

  const fullName = (
    authUser.user_metadata?.full_name
    || authUser.user_metadata?.name
    || email.split("@")[0]
  ).trim().slice(0, 120);

  return withTransaction(async (client) => {
    // Auth callbacks and first API requests can arrive concurrently after sign-up.
    // Serialize profile creation for the same email before searching/inserting.
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended(LOWER($1),0))", [email]);
    const existing = await client.query(
      "SELECT id,name,email,auth_user_id,is_active FROM users WHERE auth_user_id=$1 OR LOWER(email)=LOWER($2) ORDER BY (auth_user_id=$1) DESC NULLS LAST LIMIT 1 FOR UPDATE",
      [authUser.id, email]
    );

    let profile;
    if (existing.rowCount) {
      const row = existing.rows[0];
      if (row.auth_user_id && row.auth_user_id !== authUser.id) {
        throw authError("This email is already linked to another account.", 409);
      }
      if (!row.is_active) throw authError("This Bookwell account is disabled.", 403);
      const updated = await client.query(
        "UPDATE users SET auth_user_id=$1,email=LOWER($2),name=COALESCE(NULLIF($3,''),name),updated_at=NOW() WHERE id=$4 RETURNING id,name,email",
        [authUser.id, email, fullName, row.id]
      );
      profile = updated.rows[0];
    } else {
      const inserted = await client.query(
        "INSERT INTO users (name,email,password_hash,auth_user_id) VALUES ($1,LOWER($2),NULL,$3) RETURNING id,name,email",
        [fullName, email, authUser.id]
      );
      profile = inserted.rows[0];
    }

    await client.query(
      "INSERT INTO user_roles (user_id,role_id) SELECT $1,id FROM roles WHERE name='customer' ON CONFLICT DO NOTHING",
      [profile.id]
    );
    const roleResult = await client.query(
      "SELECT COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL),ARRAY['customer']) AS roles FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=$1",
      [profile.id]
    );
    return { ...profile, roles: roleResult.rows[0]?.roles || ["customer"] };
  });
}

async function getSupabaseRequestUser(req) {
  const token = readBearerToken(req);
  if (!token) throw authError("Please sign in to continue.", 401);
  if (!isSupabaseAuthConfigured) {
    throw authError("Supabase Auth is not configured on the Bookwell API.", 503);
  }

  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data?.user) {
    throw authError("Your session is invalid or has expired. Please sign in again.", 401);
  }
  return loadSupabaseProfile(data.user);
}

function getLegacyRequestUser(req) {
  const token = readCookie(req, "bookwell_token");
  if (!token) throw authError("Please sign in to continue.", 401);
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured.");
  try {
    const payload = jwt.verify(token, secret);
    if (!payload.sub) throw new Error("Missing subject.");
    return { id: payload.sub, roles: Array.isArray(payload.roles) ? payload.roles : [] };
  } catch {
    throw authError("Your session has expired. Please sign in again.", 401);
  }
}

async function authenticateRequest(req, res, next, { optional = false } = {}) {
  try {
    const bearerToken = readBearerToken(req);
    if (isSupabaseAuthConfigured || bearerToken) {
      if (!bearerToken && optional) return next();
      req.user = await getSupabaseRequestUser(req);
      return next();
    }
    if (optional) {
      try {
        req.user = getLegacyRequestUser(req);
      } catch {
        // Invalid or missing optional legacy credentials are anonymous.
      }
      return next();
    }
    req.user = getLegacyRequestUser(req);
    return next();
  } catch (error) {
    if (Number.isInteger(error.status)) {
      return res.status(error.status).json({ message: error.message });
    }
    return next(error);
  }
}

export function authenticate(req, res, next) {
  return authenticateRequest(req, res, next);
}

export function optionalAuthenticate(req, res, next) {
  return authenticateRequest(req, res, next, { optional: true });
}

export function requireRole(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ message: "Please sign in to continue." });
    }
    const roles = Array.isArray(req.user.roles) ? req.user.roles : [];
    if (!allowedRoles.some((role) => roles.includes(role))) {
      return res.status(403).json({ message: "You do not have permission to perform this action." });
    }
    return next();
  };
}
