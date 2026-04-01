import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { StorageConnectionError } from "@/lib/storage/errors";

interface EncryptedSecretPayload {
  v: 1;
  iv: string;
  tag: string;
  data: string;
}

function getEncryptionKey() {
  const raw = process.env.GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY;
  if (!raw) {
    throw new StorageConnectionError(
      "GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY is missing on the server.",
    );
  }

  const trimmed = raw.trim();

  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }

  try {
    const base64 = Buffer.from(trimmed, "base64");
    if (base64.length === 32) {
      return base64;
    }
  } catch {}

  const utf8 = Buffer.from(trimmed, "utf8");
  if (utf8.length === 32) {
    return utf8;
  }

  throw new StorageConnectionError(
    "GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY must resolve to 32 bytes.",
  );
}

export function encryptSecret(plainText: string) {
  try {
    const key = getEncryptionKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plainText, "utf8"),
      cipher.final(),
    ]);
    const payload: EncryptedSecretPayload = {
      v: 1,
      iv: iv.toString("base64"),
      tag: cipher.getAuthTag().toString("base64"),
      data: encrypted.toString("base64"),
    };

    return Buffer.from(JSON.stringify(payload), "utf8").toString("base64");
  } catch (error) {
    throw error instanceof StorageConnectionError
      ? error
      : new StorageConnectionError("Failed to encrypt storage secret.");
  }
}

export function decryptSecret(cipherText: string) {
  try {
    const decoded = Buffer.from(cipherText, "base64").toString("utf8");
    const payload = JSON.parse(decoded) as Partial<EncryptedSecretPayload>;

    if (
      payload.v !== 1 ||
      typeof payload.iv !== "string" ||
      typeof payload.tag !== "string" ||
      typeof payload.data !== "string"
    ) {
      throw new StorageConnectionError("Encrypted storage secret payload is malformed.");
    }

    const key = getEncryptionKey();
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(payload.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(payload.tag, "base64"));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(payload.data, "base64")),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (error) {
    throw error instanceof StorageConnectionError
      ? error
      : new StorageConnectionError("Failed to decrypt storage secret.");
  }
}
