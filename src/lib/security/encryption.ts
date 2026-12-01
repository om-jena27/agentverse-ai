import crypto from "crypto";

const ALGORITHM = "aes-256-cbc";
const SECRET = process.env.ENCRYPTION_SECRET || "agentverse-byok-encryption-key-32ch";
const KEY = crypto.scryptSync(SECRET, "salt", 32);

const HEX_REGEX = /^[0-9a-f]+$/i;

export function encrypt(text: string): string {
  if (!text) return "";
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return `${iv.toString("hex")}:${encrypted}`;
}

export function decrypt(text: string): string {
  if (!text || text.trim() === "") return "";
  try {
    const parts = text.split(":");
    // Valid encrypted format: exactly 2 parts, first is 32 hex chars (16 byte IV)
    if (parts.length === 2 && parts[0].length === 32 && HEX_REGEX.test(parts[0]) && HEX_REGEX.test(parts[1])) {
      const iv = Buffer.from(parts[0], "hex");
      const encryptedText = parts[1];
      const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
      let decrypted = decipher.update(encryptedText, "hex", "utf8");
      decrypted += decipher.final("utf8");
      return decrypted;
    }
    // If it doesn't match encrypted format, treat as plain-text key (legacy or direct storage)
    console.log("[Decrypt] Key appears to be plain-text (not encrypted) — returning as-is");
    return text.trim();
  } catch (err) {
    console.error("Decryption failed — attempting plain-text fallback:", err);
    // Final fallback: return raw text if not encrypted
    return text.trim();
  }
}
