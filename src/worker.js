import { Admin, json } from './admin.js';
import { readContent, published } from './content.js';
import { header, footer, page, structured, llmsTxt, agendar, agendaLista, altOf, fallasActivas } from './render.js';
import { equipos, limpiar, validarReserva, construirOferta, generarIcs, rangoHora } from './agenda.js';

export { Admin };

const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests";
function secure(response, privatePage = false) {
  const headers = new Headers(response.headers);
  // El decodificador HEIC del panel corre en un worker creado desde blob:.
  headers.set('content-security-policy', privatePage ? `${policy}; worker-src 'self' blob:` : policy);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('strict-transport-security', 'max-age=31536000');
  if (privatePage) {
    headers.set('cache-control', 'no-store');
    headers.set('referrer-policy', 'same-origin');
    headers.set('x-robots-tag', 'noindex, nofollow');
  }
  return new Response(response.body, { status: response.status, headers });
}

async function upload(request, env) {
  if (!env.MEDIA) return json({ error: 'El almacenamiento de imágenes aún no está configurado.' }, 503);
  if (request.headers.get('content-type') !== 'image/webp') return json({ error: 'Sube una imagen WebP.' }, 415);
  const chunks = [];
  let size = 0;
  const reader = request.body?.getReader();
  if (!reader) return json({ error: 'Falta la imagen.' }, 400);
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 200000) { await reader.cancel(); return json({ error: 'La imagen debe pesar menos de 200 KB.' }, 413); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  const ascii = (start, end) => new TextDecoder().decode(bytes.slice(start, end));
  if (size < 20 || ascii(0, 4) !== 'RIFF' || ascii(8, 12) !== 'WEBP') return json({ error: 'El archivo no es una imagen WebP válida.' }, 400);
  const key = `${crypto.randomUUID()}.webp`;
  await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: 'image/webp' } });
  return json({ url: `/media/${key}` }, 201);
}

// SITE_URL solo aplica cuando la petición llega a su host. En workers.dev y previews las
// URLs absolutas (canonical, OG, sitemap, JSON-LD) usan el origen propio, para que las
// vistas previas de WhatsApp resuelvan antes de conectar el dominio.
const apex = env => { try { return env.SITE_URL ? new URL(env.SITE_URL) : null; } catch { return null; } };

// Crawlers de motores de IA declarados explícitamente (GEO): pueden leer el sitio público,
// nunca el panel ni la API. `User-agent: *` ya los permitía; la lista deja la intención explícita.
const botsIA = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'meta-externalagent', 'Amazonbot', 'DuckAssistBot', 'CCBot'];
const robotsTxt = origin => `User-agent: *\nDisallow: /admin/\nDisallow: /api/\n\n${botsIA.map(b => `User-agent: ${b}\nDisallow: /admin/\nDisallow: /api/`).join('\n\n')}\n\nSitemap: ${origin}/sitemap.xml\n`;
const textResponse = (request, body, contentType) => new Response(request.method === 'HEAD' ? null : body, { headers: { 'content-type': contentType, 'cache-control': 'no-cache' } });

export function sitemapXml(data, origin) {
  const fallas = fallasActivas(data);
  const entradas = [
    ['/', ''], ['/servicios/', ''], ...data.servicios.map(s => [`/servicios/${s.id}/`, '']),
    ...(fallas.length ? [['/fallas/', '']] : []), ...fallas.map(f => [`/fallas/${f.id}/`, '']),
    ['/cobertura/', ''], ['/preguntas-frecuentes/', ''],
    ...(data.agenda ? [['/agendar/', '']] : []), ['/contacto/', ''],
    ...(data.productos.length ? [['/precios/', '']] : []),
    ...(data.blog.length ? [['/blog/', ''], ...data.blog.map(p => [`/blog/${p.slug}/`, p.fecha])] : [])
  ];
  // Solo las entradas del blog tienen una fecha real de publicación disponible.
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entradas.map(([p, mod]) => `<url><loc>${new URL(p, origin).href}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`).join('')}</urlset>`;
}

const objeto = env => env.ADMIN.get(env.ADMIN.idFromName('zerok-admin'));
const interno = (env, path, init) => objeto(env).fetch(new Request(`https://zerok.internal/interno/${path}`, init));
const ofertaDe = async (env, data) => {
  const res = await (await interno(env, 'dias')).json();
  const general = res.horario || data.general;
  const oferta = construirOferta(res.dias || [], res.ocupadas || {}, general, { mismoDia: !!res.mismoDia, ahora: res.ahora });
  if (res.ahora?.dia) oferta.hoy = res.ahora.dia;
  return oferta;
};

async function leer(request, max) {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
}

// A human form submit always gets the styled page back, never bare text or JSON.
async function reservar(request, env, url, data) {
  const oferta = await ofertaDe(env, data);
  const pagina = (v, error, status, errores, act = oferta) => render(request, env, url, data, '/agendar/', agendar(data, act, v, error, status, errores));
  const origin = request.headers.get('origin');
  if (origin !== url.origin) return pagina({}, 'No se pudo comprobar el origen del formulario. Vuelve a intentarlo desde esta página.', 403);
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return pagina({}, 'El formulario no se pudo leer. Vuelve a intentarlo.', 415);
  const raw = await leer(request, 8000);
  if (raw === null) return pagina({}, 'La solicitud es demasiado grande. Acorta los campos y vuelve a intentarlo.', 413);
  const input = Object.fromEntries(new URLSearchParams(raw));
  // Honeypot: bots that fill the hidden field see the usual confirmation and nothing is stored.
  if (input.empresa) return Response.redirect(new URL('/agendar/listo/', url), 303);
  if (input.paso === 'horas') return pagina(input, '', 200, []);
  // Field errors are answered here so the page can link each one back to its input.
  const { errores } = validarReserva(input, oferta);
  if (errores.length) return pagina(input, '', 400, errores);
  const response = await interno(env, 'reserva', { method: 'POST', headers: { 'content-type': 'application/json', 'x-zerok-ip': request.headers.get('cf-connecting-ip') || 'local' }, body: JSON.stringify(input) });
  const result = await response.json();
  if (response.ok) {
    const params = new URLSearchParams({ dia: result.dia, ...(result.hora ? { hora: result.hora } : {}) });
    return Response.redirect(new URL(`/agendar/listo/?${params}`, url), 303);
  }
  const fresca = response.status === 409 || result.campo === 'hora' || result.campo === 'dia' ? await ofertaDe(env, data) : oferta;
  const errs = result.campo ? [{ campo: result.campo, mensaje: result.error }] : [];
  return pagina(input, result.error || 'No pudimos registrar tu solicitud. Revisa los datos o llámanos para agendar.', response.status, errs, fresca);
}

// Stateless handoff: the selector posts equipo/problema/sector here and the agenda page is
// rendered with them prefilled. Nothing is stored and free text never enters a URL.
async function preparar(request, env, url, data) {
  const oferta = data.agenda && env.ADMIN ? await ofertaDe(env, data) : construirOferta([], {}, data.general);
  const pagina = (v = {}, error = '', status) => render(request, env, url, data, '/agendar/', agendar(data, oferta, v, error, status));
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  if (origin ? origin !== url.origin : fetchSite === 'cross-site') return pagina({}, 'No se pudo comprobar el origen del formulario. Vuelve a intentarlo desde esta página.', 403);
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return pagina({}, 'El formulario no se pudo leer. Vuelve a intentarlo.', 415);
  const raw = await leer(request, 4000);
  if (raw === null) return pagina({}, 'La solicitud es demasiado grande. Acorta los campos y vuelve a intentarlo.', 413);
  const input = Object.fromEntries(new URLSearchParams(raw));
  const v = {};
  if (equipos.includes(input.equipo)) v.equipo = input.equipo;
  if (limpiar(input.problema, 600)) v.problema = limpiar(input.problema, 600);
  if (limpiar(input.sector, 80)) v.sector = limpiar(input.sector, 80);
  return pagina(v);
}

async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const site = apex(env);
  // www se pliega al dominio raíz; sin dominio configurado esta rama no se alcanza.
  // http y www se pliegan a https://zerok.cl en un solo salto.
  if (site && url.protocol === 'http:' && (url.hostname === site.hostname || url.hostname === `www.${site.hostname}`)) return Response.redirect(`${site.origin}${url.pathname}${url.search}`, 301);
  if (site && url.hostname === `www.${site.hostname}`) return Response.redirect(`${site.origin}${url.pathname}${url.search}`, 301);
  const admin = () => objeto(env);
  if (/^\/interno(?:\/|$)/.test(path)) return json({ error: 'Ruta no encontrada.' }, 404);
  if (path.startsWith('/admin/api/')) {
    if (!env.ADMIN || !env.CONTENIDO) return json({ error: 'Falta configurar el almacenamiento del panel.' }, 503);
    if (!['GET', 'POST', 'PUT'].includes(request.method)) return json({ error: 'Método no permitido.' }, 405);
    if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) return json({ error: 'Origen no permitido.' }, 403);
    if (path === '/admin/api/upload' && request.method === 'POST') {
      const response = await admin().fetch(new Request(new URL('/admin/api/session', url), { headers: request.headers }));
      if (!(await response.json()).autenticado) return json({ error: 'Inicia sesión para subir imágenes.' }, 401);
      return upload(request, env);
    }
    return admin().fetch(request);
  }
  if (path === '/agendar/' && request.method === 'POST') {
    const data = await siteData(env);
    if (data.agenda && env.ADMIN) return reservar(request, env, url, data);
    return render(request, env, url, data, '/agendar/', agendar(data, construirOferta([], {}, data.general), {}, '', 403));
  }
  if (path === '/agendar/preparar/') {
    if (!['GET', 'HEAD', 'POST'].includes(request.method)) return new Response('Método no permitido.', { status: 405, headers: { allow: 'GET, HEAD, POST' } });
    const data = await siteData(env);
    if (request.method === 'POST') return preparar(request, env, url, data);
    return Response.redirect(new URL(`/agendar/${url.search}`, url), 303);
  }
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Método no permitido.', { status: 405, headers: { allow: 'GET, HEAD' } });
  if (path === '/favicon.ico') return Response.redirect(new URL('/img/favicon.svg', url), 301);
  if (path.startsWith('/media/')) {
    if (!/^\/media\/[a-f0-9-]{36}\.webp$/.test(path) || !env.MEDIA) return new Response('No encontrado.', { status: 404 });
    const object = await env.MEDIA.get(path.slice(7));
    if (!object) return new Response('No encontrado.', { status: 404 });
    return new Response(request.method === 'HEAD' ? null : object.body, { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', etag: object.httpEtag } });
  }
  if (path === '/admin') return Response.redirect(new URL('/admin/', url), 308);
  if (path.startsWith('/admin/')) return env.ASSETS.fetch(path === '/admin/' ? new URL('/admin/index.html', url) : request);
  if (/^\/(css|js|fonts|img)\//.test(path)) return env.ASSETS.fetch(request);
  const data = await siteData(env);
  const origin = site && url.origin === site.origin ? site.origin : url.origin;
  const indexing = env.PUBLIC_INDEXING === 'true' && !!site && url.origin === site.origin;
  // IndexNow (Bing, Yandex y otros): la clave es pública y se sirve en la raíz para probar la propiedad del dominio.
  if (env.INDEXNOW_KEY && path === `/${env.INDEXNOW_KEY}.txt`) return new Response(env.INDEXNOW_KEY, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (path === '/robots.txt') return textResponse(request, indexing ? robotsTxt(origin) : 'User-agent: *\nDisallow: /\n', 'text/plain; charset=utf-8');
  if (path === '/sitemap.xml') return textResponse(request, sitemapXml(data, origin), 'application/xml; charset=utf-8');
  if (path === '/llms.txt') return textResponse(request, llmsTxt(data, origin), 'text/markdown; charset=utf-8');
  if (path === '/llms-full.txt') return Response.redirect(new URL('/llms.txt', url), 308);
  if (path === '/agendar/calendario.ics' && data.agenda) {
    const dia = url.searchParams.get('dia') || '';
    const hora = url.searchParams.get('hora') || '';
    const ics = generarIcs({
      dia,
      hora,
      titulo: 'Visita técnica ZÉROK',
      descripcion: `Solicitud de visita técnica ZÉROK (${rangoHora(hora)}). Igualmente te llamaremos para confirmar. Teléfono: ${data.general.telefonoVisible}`,
      ubicacion: 'Osorno, Los Lagos',
      uid: `visita-${dia}-${hora.replace(':', '')}@zerok.cl`
    });
    if (!ics) return new Response('No encontrado.', { status: 404 });
    return new Response(request.method === 'HEAD' ? null : ics, {
      headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': `attachment; filename="visita-zerok-${dia}.ics"`, 'cache-control': 'no-store' }
    });
  }
  if (path === '/index.html') return Response.redirect(new URL('/', url), 308);
  if (path !== '/' && !path.includes('.') && !path.endsWith('/')) return Response.redirect(new URL(`${path}/${url.search}`, url), 308);
  // Only the equipment enum may arrive by GET; free text never travels in the URL.
  const equipo = url.searchParams.get('equipo');
  const prefill = equipos.includes(equipo) ? { equipo } : {};
  const rendered = path === '/agendar/' && data.agenda ? agendar(data, await ofertaDe(env, data), prefill)
    : path === '/agendar/listo/' && data.agenda ? agendaLista(data, url.searchParams.get('dia'), url.searchParams.get('hora'))
    : page(data, path);
  return render(request, env, url, data, path, rendered);
}

async function siteData(env) {
  const [content, agenda] = await Promise.all([readContent(env), env.CONTENIDO?.get('agenda', 'json')]);
  return { ...published(content), agenda: agenda?.activa === true && !!env.ADMIN };
}

async function render(request, env, url, data, path, rendered) {
  const site = apex(env);
  const origin = site && url.origin === site.origin ? site.origin : url.origin;
  const indexing = env.PUBLIC_INDEXING === 'true' && !!site && url.origin === site.origin && !rendered.noindex;
  const canonical = new URL(path, origin).href;
  // Sin foto de artículo va la tarjeta social fija de 1200×630, con titular y llamado; las fotos subidas tienen proporciones variables.
  const ogSrc = rendered.post?.foto || '/img/og.jpg';
  const ogImage = new URL(ogSrc, origin).href;
  const ogSize = !rendered.post?.foto;
  const ogAlt = ogSize ? 'ZÉROK, servicio técnico a domicilio en Osorno. Agenda tu visita.' : altOf(ogSrc, rendered.post.titulo);
  const template = await env.ASSETS.fetch(new URL('/index.html', url));
  const replace = html => ({ element(element) { element.setInnerContent(html, { html: true }); } });
  const attribute = (name, value) => ({ element(element) { element.setAttribute(name, value); } });
  let transform = new HTMLRewriter()
    .on('title', { element(element) { element.setInnerContent(rendered.title); } })
    .on('meta[name="description"]', attribute('content', rendered.description))
    .on('meta[name="robots"]', attribute('content', indexing && !rendered.status ? 'index, follow' : 'noindex, nofollow'))
    .on('link[rel="canonical"]', attribute('href', canonical))
    .on('meta[property="og:title"]', attribute('content', rendered.title))
    .on('meta[property="og:description"]', attribute('content', rendered.description))
    .on('meta[property="og:url"]', attribute('content', canonical))
    .on('meta[property="og:type"]', attribute('content', rendered.post ? 'article' : 'website'))
    .on('meta[property="og:image"]', attribute('content', ogImage))
    .on('meta[property="og:image:alt"]', attribute('content', ogAlt))
    .on('meta[property="og:image:width"]', { element(element) { if (!ogSize) element.remove(); } })
    .on('meta[property="og:image:height"]', { element(element) { if (!ogSize) element.remove(); } })
    .on('meta[name="twitter:image"]', attribute('content', ogImage))
    .on('meta[name="twitter:image:alt"]', attribute('content', ogAlt))
    .on('#header', replace(header(data, path)))
    .on('#contenido', replace(rendered.html))
    .on('#footer', replace(footer(data, path)))
    .on('#structured-data', replace(structured(data, rendered, canonical)));
  if (path === '/') transform = transform.on('head', { element(element) { element.append(`<link rel="preload" as="image" href="${data.general.hero}">`, { html: true }); } });
  if (rendered.post) transform = transform.on('head', { element(element) { element.append(`<meta property="article:published_time" content="${rendered.post.fecha}"><meta name="author" content="ZÉROK">`, { html: true }); } });
  const response = transform.transform(template);
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'no-cache');
  headers.delete('etag');
  if (!indexing || rendered.status) headers.set('x-robots-tag', 'noindex, nofollow');
  return new Response(request.method === 'HEAD' ? null : response.body, { status: rendered.status || 200, headers });
}

export default {
  async fetch(request, env) {
    let response;
    try { response = await handle(request, env); }
    catch { response = json({ error: 'El sitio no está disponible en este momento. Vuelve a intentarlo en unos minutos.' }, 503); }
    return secure(response, new URL(request.url).pathname.startsWith('/admin/') || new URL(request.url).pathname.startsWith('/agendar/') || !['GET', 'HEAD'].includes(request.method));
  },

  // Retry durable notifications every fifteen minutes; the object applies Chilean reminder days.
  async scheduled(controller, env) {
    if (!env.ADMIN) return;
    const response = await interno(env, 'cron', { method: 'POST' });
    if (!response.ok) throw new Error('No se pudo procesar la cola de avisos.');
  }
};
