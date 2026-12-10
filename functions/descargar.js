/**
 * GET /descargar?id=<id de la app>  (Cloudflare Pages Function)
 *
 * Entrega el APK de una app desde el propio dominio de DevPro.
 * Si el botón enlaza a otro dominio (github.com → release-assets…), muchos
 * navegadores de Android lo abren como una página nueva en vez de descargarlo.
 * Servido desde el mismo origen y con Content-Disposition + Content-Length,
 * Android usa su gestor de descargas y el usuario se queda en la web.
 *
 * El enlace real (apk_url) se lee de la tabla `apps` de Supabase por su id,
 * así esta ruta solo puede servir APKs publicados desde el admin (no es un
 * proxy abierto). El archivo se retransmite tal cual: no se guarda ni modifica.
 *
 * Usa las mismas variables de entorno que build.js (Cloudflare Pages →
 * Settings → Environment variables): SUPABASE_URL y SUPABASE_KEY (o alias).
 */
const pick = (env, ...names) => {
  for (const n of names) {
    const v = env[n];
    if (v && String(v).trim()) return String(v).trim();
  }
  return '';
};

const PASS_THROUGH = ['content-length', 'content-range', 'etag', 'last-modified'];

const fail = (msg, status = 502) => new Response(msg, {
  status,
  headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
});

/* Nombre de archivo seguro: el del enlace si termina en .apk; si no, el de la app. */
function fileName(apkUrl, nombre) {
  let base = '';
  try { base = decodeURIComponent(new URL(apkUrl).pathname.split('/').pop() || ''); } catch { /* nada */ }
  if (!/\.apk$/i.test(base)) base = (nombre || 'app') + '.apk';
  base = base.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').replace(/^[-.]+/, '');
  return base.length > 5 ? base.slice(-120) : 'app.apk';
}

async function handle({ request, env }) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[\w-]{1,64}$/.test(id)) return fail('Falta el identificador de la app.', 400);

  const sbUrl = pick(env, 'SUPABASE_URL', 'SUPABASE_PROJECT_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'VITE_SUPABASE_URL').replace(/\/$/, '');
  const sbKey = pick(env, 'SUPABASE_KEY', 'SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_PUBLIC_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY');
  if (!sbUrl || !sbKey) return fail('Descarga no configurada en el servidor.', 500);

  /* 1) Buscar la app y su enlace */
  let app = null;
  try {
    const r = await fetch(`${sbUrl}/rest/v1/apps?select=nombre,apk_url,disponible&id=eq.${encodeURIComponent(id)}&limit=1`,
      { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}`, Accept: 'application/json' } });
    if (r.ok) app = (await r.json())[0] || null;
  } catch { /* se trata abajo */ }
  if (!app) return fail('Esta app no existe o no se pudo consultar. Inténtalo de nuevo.', 404);
  if (app.disponible === false) return fail('Esta app no está disponible por ahora.', 410);

  let apkUrl;
  try { apkUrl = new URL(app.apk_url); } catch { return fail('Descarga no disponible.', 404); }
  if (apkUrl.protocol !== 'https:' && apkUrl.protocol !== 'http:') return fail('Descarga no disponible.', 404);

  /* 2) Traer el APK (reenviando Range para que el gestor de descargas pueda reanudar) */
  const upHeaders = {};
  const range = request.headers.get('range');
  if (range && /^bytes=\d*-\d*$/.test(range)) upHeaders.range = range;

  let up = null;
  try {
    up = await fetch(apkUrl.href, { method: request.method, headers: upHeaders, redirect: 'follow' });
  } catch { up = null; }

  /* Si el enlace no entrega un archivo (p. ej. una página de Drive o un error),
     se envía al enlace original como antes, para no dejar al usuario sin nada. */
  const type = up ? (up.headers.get('content-type') || '') : '';
  if (!up || (up.status !== 200 && up.status !== 206) || /text\/html/i.test(type)) {
    return Response.redirect(apkUrl.href, 302);
  }

  const headers = new Headers({
    'content-type': 'application/vnd.android.package-archive',
    'content-disposition': `attachment; filename="${fileName(apkUrl.href, app.nombre)}"`,
    'accept-ranges': 'bytes',
    'cache-control': 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  for (const name of PASS_THROUGH) {
    const v = up.headers.get(name);
    if (v) headers.set(name, v);
  }
  return new Response(request.method === 'HEAD' ? null : up.body, { status: up.status, headers });
}

export const onRequestGet = handle;
export const onRequestHead = handle;
