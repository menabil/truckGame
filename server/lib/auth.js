const crypto = require("crypto");
const { promisify } = require("util");

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const scrypt = promisify(crypto.scrypt);
const configuredSecret = (process.env.AUTH_SECRET || "").trim();
if (process.env.NODE_ENV === "production" && !configuredSecret) {
  throw new Error("AUTH_SECRET must be configured in production");
}
const SECRET = configuredSecret || "truck-game-dev-secret";

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scrypt(String(password), salt, 64)).toString("hex");
  return `${salt}:${derived}`;
}

async function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split(":");
  if (parts.length !== 2) return false;

  const [salt, expectedHex] = parts;
  const derived = await scrypt(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      id: String(user._id || user.id),
      username: user.username,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString("base64url");

  const signature = crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expected = crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (signatureBuffer.length !== expectedBuffer.length) return null;
  if (!crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || !data.id || typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.auth = payload;
  return next();
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  authMiddleware,
};
