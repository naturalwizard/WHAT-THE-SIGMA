/**
 * Private file storage with short-lived signed download URLs.
 * STORAGE_DRIVER: local (default, files in .uploads/) | s3 (any S3-compatible bucket).
 * Documents are never publicly readable - access is checked (NDA/ownership)
 * before a signed URL is issued.
 */
import { createHmac, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const SIGNED_URL_TTL_SECONDS = 300;

function signingSecret(): string {
  const secret =
    process.env.FILE_SIGNING_SECRET ?? process.env.NEXTAUTH_SECRET ?? "";
  if (!secret) {
    throw new Error("Set FILE_SIGNING_SECRET or NEXTAUTH_SECRET to sign file URLs");
  }
  return secret;
}

function localDir(): string {
  return path.resolve(process.env.LOCAL_STORAGE_DIR ?? ".uploads");
}

function driver(): "s3" | "local" {
  return process.env.STORAGE_DRIVER === "s3" ? "s3" : "local";
}

/** Build a storage key like listings/<id>/<uuid>-<safe-name>. */
export function buildStorageKey(prefix: string, filename: string): string {
  const safe = filename
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${prefix}/${randomUUID()}-${safe || "file"}`;
}

// --- Local driver (dev default; mirrors S3 presigned-URL semantics) ---

export function signLocalKey(key: string, expiresAtMs: number): string {
  return createHmac("sha256", signingSecret())
    .update(`${key}:${expiresAtMs}`)
    .digest("hex");
}

export function verifyLocalSignature(
  key: string,
  expiresAtMs: number,
  signature: string,
): boolean {
  if (!Number.isFinite(expiresAtMs) || expiresAtMs < Date.now()) return false;
  const expected = signLocalKey(key, expiresAtMs);
  return (
    expected.length === signature.length &&
    createHmac("sha256", signingSecret()).update(expected).digest("hex") ===
      createHmac("sha256", signingSecret()).update(signature).digest("hex")
  );
}

/** Resolve a key inside the local dir, refusing path traversal. */
export function resolveLocalPath(key: string): string {
  const dir = localDir();
  const full = path.resolve(dir, key);
  if (!full.startsWith(dir + path.sep)) {
    throw new Error("Invalid storage key");
  }
  return full;
}

async function putLocal(key: string, body: Uint8Array): Promise<void> {
  const full = resolveLocalPath(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, body);
}

export async function readLocal(key: string): Promise<Buffer> {
  return readFile(resolveLocalPath(key));
}

function localSignedUrl(key: string): string {
  const base = process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "";
  const expires = Date.now() + SIGNED_URL_TTL_SECONDS * 1000;
  const sig = signLocalKey(key, expires);
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return `${base}/api/files/local/${encodedKey}?expires=${expires}&sig=${sig}`;
}

// --- S3 driver ---

function s3Config() {
  const bucket = process.env.S3_BUCKET;
  if (!bucket) throw new Error("S3_BUCKET is not set");
  return {
    bucket,
    region: process.env.S3_REGION ?? "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials:
      process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
        ? {
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
          }
        : undefined,
  };
}

async function s3Client() {
  const { S3Client } = await import("@aws-sdk/client-s3");
  const cfg = s3Config();
  return {
    client: new S3Client({
      region: cfg.region,
      endpoint: cfg.endpoint,
      forcePathStyle: Boolean(cfg.endpoint),
      credentials: cfg.credentials,
    }),
    bucket: cfg.bucket,
  };
}

async function putS3(
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  const { client, bucket } = await s3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

async function s3SignedUrl(key: string, filename?: string): Promise<string> {
  const { GetObjectCommand } = await import("@aws-sdk/client-s3");
  const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
  const { client, bucket } = await s3Client();
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentDisposition: filename
        ? `inline; filename="${filename.replace(/"/g, "")}"`
        : undefined,
    }),
    { expiresIn: SIGNED_URL_TTL_SECONDS },
  );
}

// --- Public API ---

export async function putFile(
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  if (driver() === "s3") await putS3(key, body, contentType);
  else await putLocal(key, body);
}

export async function getSignedDownloadUrl(
  key: string,
  filename?: string,
): Promise<string> {
  if (driver() === "s3") return s3SignedUrl(key, filename);
  return localSignedUrl(key);
}
