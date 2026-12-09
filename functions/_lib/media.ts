/**
 * Uploaded images. The admin dashboard resizes and compresses each image in the browser, then sends it as base64 JSON
 * (the API only accepts JSON writes). Images are kept in D1 and served from /api/media/<id> with long-lived caching.
 */

/** D1 allows rows up to 2 MB; base64 adds a third, so the decoded image must stay below this. */
export const MAX_MEDIA_BYTES = 1_400_000;
export const MAX_MEDIA_DIMENSION = 4096;
export const mediaTypes = ['image/webp', 'image/jpeg', 'image/png'] as const;

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<unknown>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}
export interface MediaDatabase { prepare(query: string): D1Statement }

/** Created on first use so uploads work before the migration has been applied (see migrations/0008_media_files.sql). */
export const ensureMediaTable = (db: MediaDatabase) => db.prepare(`CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  data_base64 TEXT NOT NULL,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`).run();

const signatures: Record<string, (bytes: Uint8Array) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  'image/webp': (b) => String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP',
};

export const decodeBase64 = (value: string): Uint8Array | null => {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch { return null; }
};

export interface UploadBody { filename?: unknown; contentType?: unknown; data?: unknown; width?: unknown; height?: unknown }
export interface ValidUpload { filename: string; contentType: string; data: string; size: number; width: number; height: number }

/** Checks an upload's type, real file signature, size and dimensions. Returns the problem, or the cleaned upload. */
export const validateUpload = (body: UploadBody | null): ValidUpload | string => {
  if (!body || typeof body.data !== 'string' || typeof body.contentType !== 'string') return 'Choose an image to upload.';
  if (!(mediaTypes as readonly string[]).includes(body.contentType)) return 'Only JPEG, PNG and WebP images can be uploaded.';
  if (body.data.length > Math.ceil(MAX_MEDIA_BYTES / 3) * 4 + 4) return 'The image is too large after optimisation. Try a smaller image.';
  const bytes = decodeBase64(body.data);
  if (!bytes || bytes.length < 12) return 'The image could not be read.';
  if (bytes.length > MAX_MEDIA_BYTES) return 'The image is too large after optimisation. Try a smaller image.';
  if (!signatures[body.contentType](bytes)) return 'The file is not a valid image.';
  const width = Number(body.width) || 0;
  const height = Number(body.height) || 0;
  if (width < 0 || height < 0 || width > MAX_MEDIA_DIMENSION || height > MAX_MEDIA_DIMENSION) return 'The image dimensions are not supported.';
  const filename = (typeof body.filename === 'string' ? body.filename : 'image').replace(/[^\w .()-]+/g, '').trim().slice(0, 120) || 'image';
  return { filename, contentType: body.contentType, data: body.data, size: bytes.length, width: Math.round(width), height: Math.round(height) };
};

export const mediaUrl = (id: string) => `/api/media/${id}`;
