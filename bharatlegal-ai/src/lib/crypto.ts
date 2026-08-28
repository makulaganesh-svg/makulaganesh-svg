import crypto from "node:crypto";

function getEvidenceKey(): Buffer {
  const raw = process.env.EVIDENCE_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error(
      "EVIDENCE_ENCRYPTION_KEY is not set. Evidence cannot be encrypted at rest without it."
    );
  }
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("EVIDENCE_ENCRYPTION_KEY must decode to exactly 32 bytes (AES-256).");
  }
  return key;
}

export interface EncryptedPayload {
  ciphertext: Buffer;
  iv: string;
  authTag: string;
}

/** AES-256-GCM encryption for evidence files at rest. */
export function encryptBuffer(plaintext: Buffer): EncryptedPayload {
  const key = getEvidenceKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return { ciphertext, iv: iv.toString("base64"), authTag: authTag.toString("base64") };
}

export function decryptBuffer(ciphertext: Buffer, iv: string, authTag: string): Buffer {
  const key = getEvidenceKey();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(authTag, "base64"));
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

export function sha256(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}
