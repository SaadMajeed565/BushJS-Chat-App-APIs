import crypto from 'crypto';

const PREFIX = 'enc:v1:';
const KEY_LENGTH = 32;
const IV_LENGTH = 12;

function getKeyMaterial(): Buffer {
  const raw = String(process.env.ENCRYPTION_KEY ?? '').trim();
  if (!raw) {
    throw new Error('ENCRYPTION_KEY is required for chat message encryption');
  }
  return crypto.createHash('sha256').update(raw).digest();
}

export function encryptMessageBody(plainText: string): string {
  const key = getKeyMaterial();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key.subarray(0, KEY_LENGTH), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, authTag, encrypted]).toString('base64');
  return `${PREFIX}${payload}`;
}

export function decryptMessageBody(cipherText: string): string {
  if (!cipherText.startsWith(PREFIX)) {
    return cipherText;
  }
  try {
    const key = getKeyMaterial();
    const payload = Buffer.from(cipherText.slice(PREFIX.length), 'base64');
    const iv = payload.subarray(0, IV_LENGTH);
    const authTag = payload.subarray(IV_LENGTH, IV_LENGTH + 16);
    const encrypted = payload.subarray(IV_LENGTH + 16);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key.subarray(0, KEY_LENGTH), iv);
    decipher.setAuthTag(authTag);
    const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return plain.toString('utf8');
  } catch {
    return cipherText;
  }
}
