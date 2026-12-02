// Copia las imágenes y videos de WordPress (tendencia2.com/wp-content/...) al bucket público "media"
// de Supabase Storage y reescribe las URLs en posts.cover_image y posts.content.
//
// Uso:
//   node scripts/migrate-images.mjs            # migra y actualiza la base de datos
//   node scripts/migrate-images.mjs --dry-run  # solo muestra qué haría
//
// Es idempotente: la ruta en Storage replica la de wp-content (wp/2026/11/foto.jpg),
// así que si se vuelve a ejecutar reutiliza lo ya subido y solo procesa lo pendiente.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DRY_RUN = process.argv.includes('--dry-run');
const BUCKET = 'media';
const CONCURRENCY = 6;
// Límites por tipo (el bucket "media" admite hasta 50 MB por archivo).
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

// URLs de WordPress dentro de atributos (src, srcset, href, poster…) o texto.
const WP_URL_RE = /https?:\/\/(?:www\.)?tendencia2\.com\/wp-content\/[^"'\s<>),]+/gi;
const MEDIA_EXT_RE = /\.(jpe?g|png|webp|gif|avif|svg|mp4|m4v|webm|mov|ogv)$/i;
const MIME_EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/gif': 'gif', 'image/avif': 'avif', 'image/svg+xml': 'svg',
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "video/ogg": "ogv",
};

// ---------- Entorno ----------
function loadEnv() {
  const file = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const key = line.slice(0, line.indexOf('=')).trim();
    let value = line.slice(line.indexOf('=') + 1).trim();
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    if (!(key in process.env)) process.env[key] = value;
  }
}
loadEnv();

const { NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY } = process.env;
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local');
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const storage = supabase.storage.from(BUCKET);

// ---------- Utilidades ----------
/** Quita entidades HTML que WordPress deja en atributos (&amp;, &#038;). */
const cleanUrl = (u) => u.replace(/&amp;|&#0?38;/g, '&').replace(/[.;:]+$/, '');

/** wp-content/uploads/2026/11/Foto Ñandú.JPG → wp/2026/11/foto-nandu.jpg */
function storageKeyFor(url) {
  const { pathname } = new URL(url);
  let rel = decodeURIComponent(pathname).replace(/^\/wp-content\/(uploads\/)?/, '');
  const dir = path.posix.dirname(rel);
  const ext = path.posix.extname(rel).toLowerCase();
  const base = path.posix
    .basename(rel, path.posix.extname(rel))
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'imagen';
  const safeDir = dir === '.' ? '' : dir.replace(/[^a-zA-Z0-9/_-]+/g, '-') + '/';
  return `wp/${safeDir}${base}${ext}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'tendencia2-image-migrator' } });
      if (res.status === 404 || res.status === 410) throw Object.assign(new Error(`HTTP ${res.status}`), { fatal: true });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const isVideo = type.startsWith("video/");
      if (!type.startsWith("image/") && !isVideo) {
        throw Object.assign(new Error(`No es imagen ni video (${type || "sin tipo"})`), { fatal: true });
      }
      const max = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > max) throw Object.assign(new Error(`Supera ${max / 1048576} MB (${(buf.length / 1048576).toFixed(1)} MB)`), { fatal: true });
      return { buf, type };
    } catch (err) {
      lastError = err;
      if (err.fatal) break;
      await sleep(1000 * attempt);
    }
  }
  throw lastError;
}

/** Descarga y sube una URL; devuelve la URL pública nueva. */
async function migrateOne(url) {
  let key = storageKeyFor(url);
  if (DRY_RUN) return storage.getPublicUrl(key).data.publicUrl;

  const { buf, type } = await download(url);
  if (!path.posix.extname(key) && MIME_EXT[type]) key += `.${MIME_EXT[type]}`;

  const { error } = await storage.upload(key, buf, { contentType: type, upsert: false, cacheControl: '31536000' });
  if (error && !/exists|duplicate/i.test(error.message)) throw new Error(`Storage: ${error.message}`);
  return storage.getPublicUrl(key).data.publicUrl;
}

async function runPool(items, worker) {
  let index = 0;
  let done = 0;
  const runners = Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
    while (index < items.length) {
      const item = items[index++];
      await worker(item);
      done++;
      if (done % 25 === 0 || done === items.length) console.log(`  ${done}/${items.length}`);
    }
  });
  await Promise.all(runners);
}

// ---------- Proceso ----------
async function main() {
  console.log(DRY_RUN ? '*** MODO PRUEBA (no se sube ni se modifica nada) ***\n' : '');

  const { data: posts, error } = await supabase.from('posts').select('id, slug, cover_image, content');
  if (error) throw new Error(`Leer notas: ${error.message}`);

  // 1. Reunir URLs únicas de imágenes y videos de WordPress
  const urls = new Set();
  const skipped = new Map(); // url → motivo
  const collect = (raw) => {
    const url = cleanUrl(raw);
    if (MEDIA_EXT_RE.test(new URL(url).pathname)) urls.add(url);
    else skipped.set(url, "no es imagen ni video (se deja la URL original)");
  };
  for (const p of posts) {
    if (p.cover_image) for (const m of p.cover_image.matchAll(WP_URL_RE)) collect(m[0]);
    for (const m of (p.content || '').matchAll(WP_URL_RE)) collect(m[0]);
  }
  console.log(`Notas: ${posts.length} · archivos únicos de WordPress (imágenes y videos): ${urls.size}`);

  // 2. Migrar
  const map = new Map(); // url original → url nueva
  const failed = new Map();
  console.log('\n→ Descargando y subiendo a Supabase Storage…');
  await runPool([...urls], async (url) => {
    try {
      map.set(url, await migrateOne(url));
    } catch (err) {
      failed.set(url, err.message);
    }
  });

  // 3. Reescribir URLs en posts
  console.log('\n→ Actualizando notas…');
  const replaceIn = (text) =>
    text.replace(WP_URL_RE, (raw) => map.get(cleanUrl(raw)) ?? raw);

  let updatedPosts = 0;
  let coversUpdated = 0;
  for (const p of posts) {
    const cover = p.cover_image ? replaceIn(p.cover_image) : p.cover_image;
    const content = p.content ? replaceIn(p.content) : p.content;
    if (cover === p.cover_image && content === p.content) continue;

    if (cover !== p.cover_image) coversUpdated++;
    updatedPosts++;
    if (DRY_RUN) continue;
    const { error: upError } = await supabase.from('posts').update({ cover_image: cover, content }).eq('id', p.id);
    if (upError) {
      console.error(`  ✖ ${p.slug}: ${upError.message}`);
      updatedPosts--;
    }
  }

  // 4. Verificación
  const { data: after } = await supabase.from('posts').select('cover_image, content');
  let remainingCovers = 0;
  let remainingInContent = 0;
  for (const p of after ?? []) {
    if (p.cover_image && /tendencia2\.com\/wp-content\//i.test(p.cover_image)) remainingCovers++;
    remainingInContent += [...(p.content || '').matchAll(WP_URL_RE)].filter((m) =>
      MEDIA_EXT_RE.test(new URL(cleanUrl(m[0])).pathname),
    ).length;
  }

  console.log('\n===== Resumen =====');
  console.log(`Archivos migrados:              ${map.size} de ${urls.size}`);
  console.log(`Notas actualizadas:             ${updatedPosts} (portadas cambiadas: ${coversUpdated})`);
  console.log(`Portadas que aún apuntan a WP:  ${remainingCovers}`);
  console.log(`Medios en contenido aún en WP:   ${remainingInContent}`);
  if (failed.size) {
    console.log(`\nFallaron ${failed.size} (se conserva la URL original):`);
    for (const [u, why] of failed) console.log(`  - ${u}  → ${why}`);
  }
  if (skipped.size) {
    console.log(`\nOmitidas por no ser imágenes ni videos (${skipped.size}):`);
    for (const [u, why] of skipped) console.log(`  - ${u}  → ${why}`);
  }
}

main().catch((err) => {
  console.error('\n✖ Error:', err.message);
  process.exit(1);
});
