import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults, published } from '../src/content.js';
import { page, structured, llmsTxt, fallasActivas } from '../src/render.js';
import worker, { sitemapXml } from '../src/worker.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origen = 'https://zerok.cl';
const data = { ...published(defaults), agenda: true };
const texto = html => html.replace(/<[^>]+>/g, ' ').replace(/&(?:amp|lt|gt|quot|#39);/g, ' ').replace(/\s+/g, ' ').trim();
const palabras = value => texto(value).split(' ').filter(Boolean).length;
const rayas = /[\u2013\u2014]/;
const rutas = [
  '/', '/servicios/', ...data.servicios.map(s => `/servicios/${s.id}/`),
  '/fallas/', ...fallasActivas(data).map(f => `/fallas/${f.id}/`),
  '/cobertura/', '/preguntas-frecuentes/', '/contacto/', '/privacidad/', '/creditos/'
];
const renderizados = new Map(rutas.map(ruta => [ruta, page(data, ruta)]));

const comprobarRespuestas = (ruta, cantidad) => {
  const rendered = renderizados.get(ruta);
  const respuestas = [...rendered.html.matchAll(/<p class="aeo-answer">([\s\S]*?)<\/p>/g)].map(m => m[1]);
  assert.equal(respuestas.length, cantidad, `${ruta}: cantidad de respuestas AEO`);
  for (const respuesta of respuestas) {
    const total = palabras(respuesta);
    assert.ok(total >= 40 && total <= 60, `${ruta}: respuesta AEO de ${total} palabras`);
  }
};

for (const [ruta, rendered] of renderizados) {
  assert.ok(!rendered.status, `${ruta}: debe responder con contenido indexable`);
  assert.equal((rendered.html.match(/<h1[ >]/g) || []).length, 1, `${ruta}: un solo H1`);
  assert.ok(!rayas.test(`${rendered.title} ${rendered.description} ${rendered.html}`), `${ruta}: sin rayas largas`);
}
for (const servicio of data.servicios) comprobarRespuestas(`/servicios/${servicio.id}/`, 1);
comprobarRespuestas('/fallas/', 1);
for (const falla of fallasActivas(data)) comprobarRespuestas(`/fallas/${falla.id}/`, 1);
comprobarRespuestas('/cobertura/', 1);
comprobarRespuestas('/preguntas-frecuentes/', 5);

const auto = data.servicios.find(s => s.id === 'aire-acondicionado-automotriz');
const autoHtml = renderizados.get('/servicios/aire-acondicionado-automotriz/').html;
assert.ok(autoHtml.includes(auto.resumen), 'El resumen editable del servicio automotriz se conserva');
assert.ok(autoHtml.includes('/img/trabajos/servicio-automotriz.webp'), 'La foto real del servicio automotriz sigue visible');
assert.ok(autoHtml.includes('href="/agendar/?equipo=Aire%20acondicionado%20de%20auto"'), 'La agenda preselecciona el equipo automotriz');
const aire = data.servicios.find(s => s.id === 'aire-acondicionado');
assert.ok(renderizados.get('/servicios/aire-acondicionado/').html.includes(aire.resumen), 'El resumen editable de aire acondicionado se conserva');
for (const servicio of data.servicios) {
  for (const ruta of ['/', '/servicios/', '/cobertura/']) {
    const html = renderizados.get(ruta).html;
    assert.ok(html.includes(`href="/servicios/${servicio.id}/"`), `${ruta}: enlace a ${servicio.id}`);
    assert.ok(html.includes(`${servicio.titulo} en Osorno`), `${ruta}: anchor local descriptivo para ${servicio.id}`);
  }
}

const serviceSchema = JSON.parse(structured(data, renderizados.get('/servicios/aire-acondicionado-automotriz/'), `${origen}/servicios/aire-acondicionado-automotriz/`));
const service = serviceSchema.find(item => item['@type'] === 'Service');
assert.equal(service.provider['@id'], `${origen}/#negocio`);
assert.ok(service.areaServed.some(area => area.name === 'Osorno'));
assert.ok(service.areaServed.some(area => area.name === 'Región de Los Lagos'));
assert.deepEqual(service.openingHoursSpecification.map(h => [h.opens, h.closes]), [['09:00', '18:00'], ['09:00', '14:00']]);
const faultSchema = JSON.parse(structured(data, renderizados.get('/fallas/fuga-de-gas/'), `${origen}/fallas/fuga-de-gas/`));
assert.ok(faultSchema.some(item => item['@type'] === 'WebPage'));
assert.ok(faultSchema.some(item => item['@type'] === 'Service'));
const breadcrumb = faultSchema.find(item => item['@type'] === 'BreadcrumbList');
assert.deepEqual(breadcrumb.itemListElement.map(item => item.name), ['Inicio', 'Fallas', 'Fugas de gas']);
const faqSchema = JSON.parse(structured(data, renderizados.get('/preguntas-frecuentes/'), `${origen}/preguntas-frecuentes/`));
assert.equal(faqSchema.find(item => item['@type'] === 'FAQPage').mainEntity.length, 5);

const conocidas = new Set([...rutas, '/agendar/', '/admin/']);
for (const [ruta, rendered] of renderizados) {
  for (const match of rendered.html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const href = match[1].replace(/&amp;/g, '&');
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const url = new URL(href, origen);
    if (/^\/(?:img|css|js|fonts)\//.test(url.pathname)) {
      assert.ok(existsSync(join(raiz, 'sitio', url.pathname)), `${ruta}: asset local inexistente ${url.pathname}`);
    } else if (!url.pathname.startsWith('/media/')) {
      assert.ok(conocidas.has(url.pathname), `${ruta}: enlace local desconocido ${url.pathname}`);
    }
  }
}

const sinCambioMotores = { ...data, servicios: data.servicios.filter(s => !['emergencias', 'refrigeradores-y-vitrinas'].includes(s.id)) };
assert.equal(page(sinCambioMotores, '/fallas/cambio-de-motor/').status, 404, 'Una falla sin servicios reales no queda publicada');
assert.ok(!sitemapXml(sinCambioMotores, origen).includes('/fallas/cambio-de-motor/'), 'El sitemap excluye fallas sin servicios');
const sitemap = sitemapXml(data, origen);
for (const ruta of ['/fallas/', '/fallas/fuga-de-gas/', '/fallas/no-enfria/', '/fallas/cambio-de-motor/', '/fallas/ruidos-extranos/', '/cobertura/', '/preguntas-frecuentes/']) {
  assert.ok(sitemap.includes(`<loc>${origen}${ruta}</loc>`), `Sitemap incluye ${ruta}`);
}
assert.ok(!sitemap.includes('<changefreq>') && !sitemap.includes('<priority>'), 'Sitemap sin changefreq ni priority');
assert.ok(!sitemap.includes('<lastmod>'), 'Sitemap sin lastmod cuando no hay fechas reales de contenido');

const env = {
  SITE_URL: origen,
  PUBLIC_INDEXING: 'true',
  ADMIN: {},
  CONTENIDO: { get: async key => key === 'agenda' ? { activa: true } : null },
  ASSETS: { fetch: async () => { throw new Error('Los endpoints de texto no deben pedir la plantilla HTML.'); } }
};
const esperados = new Map([
  ['/sitemap.xml', sitemap],
  ['/robots.txt', 'CCBot'],
  ['/llms.txt', llmsTxt(data, origen)]
]);
for (const [ruta, esperado] of esperados) {
  for (const method of ['GET', 'HEAD']) {
    const response = await worker.fetch(new Request(`${origen}${ruta}`, { method }), env);
    assert.equal(response.status, 200, `${method} ${ruta}: estado HTTP`);
    const cuerpo = await response.text();
    if (method === 'HEAD') assert.equal(cuerpo, '', `HEAD ${ruta}: sin cuerpo`);
    else if (ruta === '/robots.txt') assert.ok(cuerpo.includes(esperado), 'robots.txt declara CCBot');
    else assert.equal(cuerpo, esperado, `GET ${ruta}: contenido dinámico esperado`);
    assert.ok(!rayas.test(cuerpo), `${method} ${ruta}: sin rayas largas`);
  }
}
const llms = llmsTxt(data, origen);
for (const ruta of ['/fallas/', '/fallas/fuga-de-gas/', '/cobertura/', '/preguntas-frecuentes/']) {
  assert.ok(llms.includes(`](${origen}${ruta})`), `llms.txt enlaza ${ruta}`);
}

console.log(`comprobaciones SEO OK: ${data.servicios.length} servicios, ${fallasActivas(data).length} fallas, cobertura, FAQ, schema, enlaces, sitemap, robots y llms.txt GET/HEAD`);
