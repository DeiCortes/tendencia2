// Importa categorías y notas publicadas desde WordPress (tendencia2.com) a Supabase.
// Uso: node scripts/import-wp.mjs
// Es idempotente: vuelve a ejecutarse sin duplicar (empata por slug / wp_id).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WP_API = 'https://tendencia2.com/wp-json/wp/v2';
const PER_PAGE = 100;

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

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local');
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------- Utilidades ----------
const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  laquo: '«', raquo: '»', iexcl: '¡', iquest: '¿', copy: '©', reg: '®', trade: '™',
  deg: '°', middot: '·', bull: '•', euro: '€', cent: '¢', pound: '£',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', uuml: 'ü', ntilde: 'ñ',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Uuml: 'Ü', Ntilde: 'Ñ',
  agrave: 'à', egrave: 'è', ccedil: 'ç', ordf: 'ª', ordm: 'º',
};

export function decodeEntities(str = '') {
  return String(str).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code] ?? match;
  });
}

function htmlToText(html = '') {
  const text = decodeEntities(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
  );
  return text
    .replace(/\[(…|&hellip;|\.\.\.)\]\s*$/, '…')
    .replace(/\s+/g, ' ')
    .trim();
}

const toIso = (gmt) => (gmt ? new Date(gmt.endsWith('Z') ? gmt : `${gmt}Z`).toISOString() : null);

async function fetchAll(endpoint, query = '') {
  const items = [];
  let page = 1;
  let totalPages = 1;
  do {
    const url = `${WP_API}/${endpoint}?per_page=${PER_PAGE}&page=${page}${query}`;
    let res;
    for (let attempt = 1; attempt <= 3; attempt++) {
      res = await fetch(url, { headers: { 'User-Agent': 'tendencia2-importer' } });
      if (res.ok) break;
      console.warn(`  Reintento ${attempt} (${res.status}) → ${url}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
    if (!res.ok) throw new Error(`WordPress respondió ${res.status} en ${url}`);
    totalPages = Number(res.headers.get('x-wp-totalpages') || 1);
    const batch = await res.json();
    items.push(...batch);
    console.log(`  ${endpoint}: página ${page}/${totalPages} (${batch.length})`);
    page++;
  } while (page <= totalPages);
  return items;
}

function must({ data, error }, label) {
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

// ---------- Importación ----------
async function importCategories() {
  console.log('\n→ Descargando categorías de WordPress…');
  const wpCats = await fetchAll('categories', '&hide_empty=false');

  const existing = must(await supabase.from('categories').select('id, slug'), 'Leer categorías');
  const bySlug = new Map(existing.map((c) => [c.slug, c.id]));

  const toInsert = [];
  for (const c of wpCats) {
    const row = { name: decodeEntities(c.name).trim(), slug: c.slug };
    if (bySlug.has(c.slug)) {
      must(await supabase.from('categories').update(row).eq('id', bySlug.get(c.slug)), `Actualizar categoría ${c.slug}`);
    } else {
      toInsert.push(row);
    }
  }
  if (toInsert.length) {
    const inserted = must(await supabase.from('categories').insert(toInsert).select('id, slug'), 'Insertar categorías');
    for (const c of inserted) bySlug.set(c.slug, c.id);
  }

  // Mapa id de WP → uuid de Supabase
  const wpIdToUuid = new Map(wpCats.map((c) => [c.id, bySlug.get(c.slug)]));
  console.log(`  Categorías: ${toInsert.length} nuevas, ${wpCats.length - toInsert.length} actualizadas.`);
  return { wpCats, wpIdToUuid };
}

async function importPosts(wpIdToUuid, wpCats) {
  const author = must(
    await supabase.from('authors').select('id, name').eq('is_default', true).limit(1).maybeSingle(),
    'Leer autor por defecto'
  );
  if (!author) throw new Error('No hay autor con is_default = true');
  console.log(`\n→ Autor por defecto: ${author.name}`);

  console.log('→ Descargando notas publicadas de WordPress…');
  const wpPosts = await fetchAll('posts', '&status=publish&_embed=wp:featuredmedia&orderby=date&order=desc');

  const existing = must(await supabase.from('posts').select('id, slug, wp_id'), 'Leer notas');
  const byWpId = new Map(existing.filter((p) => p.wp_id != null).map((p) => [p.wp_id, p.id]));
  const bySlug = new Map(existing.map((p) => [p.slug, p.id]));

  const uncategorized = new Set(wpCats.filter((c) => c.slug === 'sin-categoria' || c.slug === 'uncategorized').map((c) => c.id));

  const inserts = [];
  let updated = 0;
  for (const p of wpPosts) {
    const catIds = p.categories || [];
    const primaryCat = catIds.find((id) => !uncategorized.has(id)) ?? catIds[0];
    const media = p._embedded?.['wp:featuredmedia']?.[0];
    const cover = media?.source_url || media?.media_details?.sizes?.full?.source_url || null;

    const row = {
      wp_id: p.id,
      title: htmlToText(p.title?.rendered) || p.slug,
      slug: decodeURIComponent(p.slug),
      excerpt: htmlToText(p.excerpt?.rendered) || null,
      content: p.content?.rendered || '',
      cover_image: cover,
      category_id: primaryCat != null ? wpIdToUuid.get(primaryCat) ?? null : null,
      author_id: author.id,
      status: 'published',
      published_at: toIso(p.date_gmt) ?? new Date().toISOString(),
      updated_at: toIso(p.modified_gmt) ?? new Date().toISOString(),
    };

    const existingId = byWpId.get(p.id) ?? bySlug.get(row.slug);
    if (existingId) {
      // No se pisa is_featured para respetar lo que el editor haya marcado.
      must(await supabase.from('posts').update(row).eq('id', existingId), `Actualizar nota ${row.slug}`);
      updated++;
    } else {
      inserts.push(row);
    }
  }

  for (let i = 0; i < inserts.length; i += 50) {
    must(await supabase.from('posts').insert(inserts.slice(i, i + 50)), `Insertar notas (lote ${i / 50 + 1})`);
  }
  console.log(`  Notas: ${inserts.length} nuevas, ${updated} actualizadas (de ${wpPosts.length} en WordPress).`);
  return wpPosts.length;
}

async function main() {
  const { wpCats, wpIdToUuid } = await importCategories();
  const wpPostCount = await importPosts(wpIdToUuid, wpCats);

  const { count: catCount } = await supabase.from('categories').select('*', { count: 'exact', head: true });
  const { count: postCount } = await supabase.from('posts').select('*', { count: 'exact', head: true });
  const { count: withCover } = await supabase
    .from('posts')
    .select('*', { count: 'exact', head: true })
    .not('cover_image', 'is', null);

  console.log('\n===== Verificación en Supabase =====');
  console.log(`Categorías en Supabase: ${catCount} (WordPress: ${wpCats.length})`);
  console.log(`Notas en Supabase:      ${postCount} (WordPress: ${wpPostCount})`);
  console.log(`Notas con portada:      ${withCover}`);
}

main().catch((err) => {
  console.error('\n✖ Error en la importación:', err.message);
  process.exit(1);
});
