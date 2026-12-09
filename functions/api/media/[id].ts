import { decodeBase64, type MediaDatabase } from '../../_lib/media';

interface Env { DB: MediaDatabase }

/** Serves an uploaded image. Each id is never reused, so the response can be cached for a year. */
export const onRequestGet = async (context: { params: { id: string }; env: Env }) => {
  const id = String(context.params.id ?? '');
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) return new Response('Not found', { status: 404 });
  try {
    const row = await context.env.DB.prepare('SELECT content_type, data_base64 FROM media_files WHERE id = ?').bind(id).first<{ content_type: string; data_base64: string }>();
    const bytes = row && decodeBase64(row.data_base64);
    if (!row || !bytes) return new Response('Not found', { status: 404 });
    return new Response(bytes.buffer as ArrayBuffer, { headers: { 'Content-Type': row.content_type, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  } catch {
    // Before the first upload the table does not exist yet.
    return new Response('Not found', { status: 404 });
  }
};
