import { esc, imagePath } from './content.js';
import { fotos } from './creditos.js';
import { etiqueta, esFecha, hoy, sumar, sintomas, rangoHora, bloquesDia } from './agenda.js';

// Tabler Icons 3.50 (MIT), solo para funciones: WhatsApp, llamar, Instagram y flechas.
const icons = {
  whatsapp: ['M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9', 'M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1'],
  phone: ['M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2'],
  arrow: ['M17 7l-10 10', 'M8 7l9 0l0 9'],
  down: ['M12 5l0 14', 'M18 13l-6 6', 'M6 13l6 6'],
  instagram: ['M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4l0 -10', 'M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 0 0 -7 0', 'M17 7v.01']
};
const icon = name => `<svg class="icono" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name].map(d => `<path d="${d}"/>`).join('')}</svg>`;
export const wa = (g, text = 'Hola ZÉROK, quisiera agendar una visita técnica.') => `https://wa.me/${g.whatsapp}?text=${encodeURIComponent(text)}`;
const arrow = icon('arrow');
const link = (href, text, type = 'primary') => {
  const lead = href.startsWith('https://wa.me/') ? icon('whatsapp') : href.startsWith('tel:') ? icon('phone') : '';
  return `<a class="button ${type}" href="${esc(href)}">${lead}<span>${text}</span>${lead ? '' : arrow}</a>`;
};
// A library photo is used only when it is registered in creditos.js with its license.
const logo = () => '<svg class="logo-simbolo" width="34" height="34" aria-hidden="true" focusable="false"><use href="/img/logo.svg#simbolo"/></svg><svg class="logo-palabra" width="112" height="31" aria-hidden="true" focusable="false"><use href="/img/logo.svg#palabra"/></svg>';
// Real client photos: alt text written from what each crop shows.
const reales = {
  '/img/trabajos/servicio-automotriz.webp': 'Manómetros conectados al aire acondicionado de una camioneta con el capó abierto',
  '/img/trabajos/servicio-vitrinas.webp': 'Manómetros colgados en una vitrina de pasteles durante su reparación',
  '/img/trabajos/selector-auto.webp': 'Manómetros y bomba de vacío en el motor de un auto'
};
const library = name => name && fotos.some(f => f.file === `/img/fotos/${name}.webp`) ? `/img/fotos/${name}.webp` : '';
const credit = src => fotos.find(f => f.file === src);
const sourceOf = src => src.startsWith('/img/fotos/') ? 'library-commons' : src.startsWith('/media/') || src.startsWith('/img/trabajos/') ? 'client' : 'generated';
const photo = (src, alt, cls = '', source = '', eager = false) => imagePath(src) ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" width="1440" height="960"${credit(src)?.focus ? ` style="object-position:${esc(credit(src).focus)}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-source="${source || sourceOf(src)}">` : '';
export const altOf = (src, fallback) => reales[src] || credit(src)?.subject || fallback;
const heading = (title, intro = '', img = '') => `<div class="page-heading wrap${img ? ' has-photo' : ''}"><div><a class="backlink" href="/">ZÉROK / Osorno</a><h1>${esc(title)}</h1>${intro ? `<p>${esc(intro)}</p>` : ''}</div>${img}</div>`;
// On the agenda page the primary action anchors to the form itself instead of reloading it.
const agendarVisita = (data, path, type) => data.agenda ? link(path === '/agendar/' ? '#solicitud' : '/agendar/', 'Agendar visita', type) : link(wa(data.general), 'Agendar visita', type);
const cierreSab = g => g.cierraSabado || g.cierra;
const hours = g => {
  if (!g.horarioConfirmado) return 'Atención de lunes a sábado';
  return cierreSab(g) !== g.cierra ? `Lunes a viernes, ${esc(g.abre)} a ${esc(g.cierra)}<br>Sábado, ${esc(g.abre)} a ${esc(cierreSab(g))}` : `Lunes a sábado, ${esc(g.abre)} a ${esc(g.cierra)}`;
};
const hoursText = g => {
  if (!g.horarioConfirmado) return 'de lunes a sábado';
  return cierreSab(g) !== g.cierra
    ? `de lunes a viernes de ${g.abre} a ${g.cierra} y sábado de ${g.abre} a ${cierreSab(g)}`
    : `de lunes a sábado de ${g.abre} a ${g.cierra}`;
};
const openingHours = g => g.horarioConfirmado ? [
  { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: g.abre, closes: g.cierra },
  { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: g.abre, closes: cierreSab(g) }
] : [];
const areaServed = g => [...new Set([...g.cobertura, 'Región de Los Lagos'])].map(name => ({ '@type': 'Place', name }));
const listaTexto = items => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`;
const minuscula = text => text ? text.charAt(0).toLowerCase() + text.slice(1) : '';
const servicioEquipo = { 'emergencias': 'Otro equipo', 'refrigeradores-y-vitrinas': 'Refrigerador', 'aire-acondicionado': 'Aire acondicionado', 'aire-acondicionado-automotriz': 'Aire acondicionado de auto', 'lavadoras-y-secadoras': 'Lavadora o secadora', 'calefones-y-calefaccion': 'Calefón o calefacción', 'equipos-comerciales': 'Equipo comercial' };
const serviceMessage = (data, s) => data.agenda ? `/agendar/${servicioEquipo[s.id] ? `?equipo=${encodeURIComponent(servicioEquipo[s.id])}` : ''}` : wa(data.general, `Hola ZÉROK, quisiera agendar una visita para ${s.titulo.toLowerCase()}.`);
const money = value => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(value);
const pad = n => String(n).padStart(2, '0');
// Short names for compact navigation; the full name stays in titles and the selector.
const corto = { 'Vitrina o conservador': 'Vitrina', 'Aire acondicionado de auto': 'A/A de auto', 'Lavadora o secadora': 'Lavadora', 'Calefón o calefacción': 'Calefón', 'Equipo comercial': 'Comercial', emergencias: 'Técnico y emergencias', 'refrigeradores-y-vitrinas': 'Refrigeradores', 'aire-acondicionado': 'Aire acondicionado', 'aire-acondicionado-automotriz': 'A/A automotriz', 'lavadoras-y-secadoras': 'Lavadoras', 'calefones-y-calefaccion': 'Calefones', 'equipos-comerciales': 'Comerciales' };
// The equipment line is hidden when every word in it is already in the title or summary.
const raices = t => (t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/\p{L}{4,}/gu) || []).map(w => w.slice(0, 5));
const repite = s => { const base = new Set(raices(`${s.titulo} ${s.resumen}`)); return raices(s.equipos).every(w => base.has(w)); };
// Defaults cover only what the panel leaves empty: a photo or a fault list stored in the content wins.
const servicioFoto = { 'emergencias': 'refrigerador', 'equipos-comerciales': 'comercial' };
// "Fallas que atendemos" lists faults, not errands: maintenance, installs and checkups stay out.
const tramites = new Set(['Mantención', 'Mantención o limpieza', 'Instalación', 'Desinstalación', 'Revisión', 'Instalar termostato']);
const fotoDe = s => s.foto || library(servicioFoto[s.id]) || '';
const fallasDe = s => s.fallas.length ? s.fallas : s.id === 'emergencias'
  ? ['Fugas de gas', 'Cambio de motores', 'Problemas de enfriamiento', 'Ruidos extraños']
  : (sintomas[servicioEquipo[s.id]] || []).filter(f => !tramites.has(f));
// Solo las cuatro fallas confirmadas tienen URL propia. Las relaciones salen del contenido
// publicado y de los síntomas que ya ofrece el selector, nunca de especialidades supuestas.
export const fallasReales = [
  { id: 'fuga-de-gas', titulo: 'Fugas de gas', textos: ['Fugas de gas', 'Fuga de gas'] },
  { id: 'no-enfria', titulo: 'Problemas de enfriamiento', textos: ['Problemas de enfriamiento', 'No enfría', 'No enfría bien', 'No enfría o no calienta'] },
  { id: 'cambio-de-motor', titulo: 'Cambio de motores', textos: ['Cambio de motores', 'Cambio de motor'] },
  { id: 'ruidos-extranos', titulo: 'Ruidos extraños', textos: ['Ruidos extraños', 'Hace un ruido extraño', 'Hace un ruido', 'Ruido o vibración'] }
];
const normalizar = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const serviciosFalla = (data, falla) => data.servicios.filter(s => fallasDe(s).some(f => falla.textos.some(t => normalizar(t) === normalizar(f))));
export const fallasActivas = data => fallasReales.map(falla => ({ ...falla, servicios: serviciosFalla(data, falla) })).filter(falla => falla.servicios.length);
const serviceSection = (data, s, detalle = false) => {
  const foto = fotoDe(s);
  const fallas = fallasDe(s);
  const activas = fallasActivas(data);
  const fallaHtml = f => {
    const relacionada = activas.find(falla => falla.textos.some(t => normalizar(t) === normalizar(f)));
    return relacionada ? `<a href="/fallas/${relacionada.id}/">${esc(f)}</a>` : esc(f);
  };
  return `<section id="${s.id}" class="service-detail section${detalle ? ' es-unica' : ''}"><div>${detalle ? '' : `<h2 data-reveal>${esc(s.titulo)}</h2>`}<p>${esc(s.resumen)}</p>${s.equipos && !repite(s) ? `<h3>Equipos</h3><p>${esc(s.equipos)}</p>` : ''}${fallas.length ? `<h3>Fallas que atendemos</h3><ul>${fallas.map(f => `<li>${fallaHtml(f)}</li>`).join('')}</ul>` : ''}${detalle ? '' : link(serviceMessage(data, s), 'Agendar visita')}${detalle ? '' : link(`/servicios/${s.id}/`, `${s.titulo} en Osorno`, 'text-button')}</div>${detalle ? '' : photo(foto, altOf(foto, s.titulo), 'foto-revela')}</section>`;
};
const serviceAnswer = (data, s) => {
  const fallas = fallasDe(s).slice(0, 3).map(minuscula);
  const equipos = minuscula(s.equipos || 'Equipos de tu casa o negocio');
  const sintomasTexto = fallas.length ? `Las fallas incluyen ${listaTexto(fallas)}.` : 'Al agendar, describe la falla que observas en tu equipo.';
  return `ZÉROK atiende ${minuscula(s.titulo)} a domicilio en Osorno y sectores de la Región de Los Lagos. Revisa ${equipos}. ${sintomasTexto} La atención es ${hoursText(data.general)}.`;
};
const serviceDetail = (data, s) => {
  const pasos = data.agenda
    ? ['Eliges el equipo y describes la falla.', 'Seleccionas un día disponible y un bloque de 1 hora.', 'Dejas la dirección, el sector y tus datos de contacto.', 'ZÉROK te llama para confirmar la visita.']
    : ['Eliges el equipo y describes la falla.', 'Se abre WhatsApp con la ficha de visita preparada.', 'Tú decides cuándo enviar el mensaje.', 'Coordinamos la visita contigo por teléfono o WhatsApp.'];
  return `<section class="article wrap"><h2>¿Qué cubre ${minuscula(s.titulo)} a domicilio en Osorno?</h2><p class="aeo-answer">${esc(serviceAnswer(data, s))}</p><h2>Cómo funciona la visita</h2><ol>${pasos.map(paso => `<li>${paso}</li>`).join('')}</ol><p><strong>Horario:</strong> ${hours(data.general)}.<br><strong>Cobertura:</strong> Osorno y sectores de la Región de Los Lagos. <a href="/cobertura/">Revisa la cobertura a domicilio</a>.</p>${link(serviceMessage(data, s), data.agenda ? 'Agendar visita' : 'Coordinar por WhatsApp')}</section>`;
};

export function navigation(data, path) {
  const items = [['/servicios/', 'Servicios'], ...(data.productos.length ? [['/precios/', 'Precios']] : []), ...(data.blog.length ? [['/blog/', 'Blog']] : []), ['/contacto/', 'Contacto']];
  return items.map(([href, label]) => `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${label}</a>`).join('');
}

export function header(data, path) {
  const g = data.general;
  return `<a class="skip" href="#contenido">Saltar al contenido</a><header class="site-header"><div class="wrap header-inner"><a class="logo" href="/" aria-label="ZÉROK, inicio">${logo()}</a><a class="header-location" href="/#cobertura" aria-label="Cobertura: Osorno y sectores de Los Lagos, a domicilio"><span class="radar" aria-hidden="true"></span><span class="header-location-texto"><b>Osorno</b><small>Los Lagos · a domicilio</small></span></a><span class="hours-state mono" data-hours data-open="${esc(g.abre)}" data-close="${esc(g.cierra)}" data-close-sab="${esc(cierreSab(g))}" data-confirmed="${g.horarioConfirmado}" hidden></span><nav class="desktop-nav" aria-label="Principal">${navigation(data, path)}</nav>${agendarVisita(data, path, 'primary header-cta')}<details class="mobile-menu"><summary>Menú<span class="menu-lines" aria-hidden="true"></span></summary><nav aria-label="Principal móvil">${navigation(data, path)}${agendarVisita(data, path)}</nav></details></div><i class="termometro" aria-hidden="true"></i></header>${g.aviso ? `<aside class="notice wrap">${esc(g.aviso)}</aside>` : ''}`;
}

export function footer(data, path) {
  const g = data.general;
  const cierre = library('cierre');
  const note = 'Osorno, Región de Los Lagos';
  return `<section class="closing noche">${path === '/agendar/' ? '' : `<div class="closing-hero">${cierre ? `<img class="closing-photo parallax" src="${cierre}" alt="" width="1440" height="960" loading="lazy" decoding="async" data-source="library-commons">` : ''}<div class="wrap"><h2 data-reveal>¿Tu equipo falló?<br>Vamos a revisarlo.</h2><div class="closing-actions">${agendarVisita(data, path)}${link(`tel:${g.telefono}`, 'Llamar', 'outline')}</div></div></div>`}<div class="wrap"><footer class="footer"><a class="logo logo-grande" href="/" aria-label="ZÉROK, inicio">${logo()}</a><p>Refrigeración &amp;<br>Climatización Profesional</p><div><a href="tel:${g.telefono}">${g.telefonoVisible}</a><p>${hours(g)}<br>Osorno y sectores de Los Lagos</p></div><div><a href="${g.instagram}" rel="noopener noreferrer" target="_blank">Instagram</a><a href="/contacto/">Contacto</a><a href="/fallas/">Fallas</a><a href="/cobertura/">Cobertura</a><a href="/preguntas-frecuentes/">Preguntas frecuentes</a><a href="/privacidad/">Privacidad</a><a href="/creditos/">Créditos</a></div></footer><div class="footer-bottom"><span>© ${new Date().getFullYear()} ZÉROK</span><span>${note}</span><a href="/admin/">Administración</a></div></div></section><aside class="contact-bar" aria-label="Contacto rápido">${agendarVisita(data, path)}${link(`tel:${g.telefono}`, 'Llamar', 'outline')}</aside>`;
}

export const equipment = [['Refrigerador', 'refrigerador'], ['Vitrina o conservador', '/img/trabajos/servicio-vitrinas.webp'], ['Aire acondicionado', 'aire'], ['Aire acondicionado de auto', '/img/trabajos/selector-auto.webp'], ['Lavadora o secadora', 'lavadora'], ['Calefón o calefacción', 'calefon'], ['Equipo comercial', '/img/trabajos/antes/sierra-despues.webp'], ['Otro equipo', 'manometros']];
// Before and after pairs sent by the client: cropped, with exposure and sharpness adjusted. Never generated.
const pares = [
  ['serpentin', 'Serpentín de un equipo de frío', 'Serpentín cubierto de pelusa y polvo', 'El mismo serpentín con las aletas limpias y brillantes'],
  ['sierra', 'Sierra de cinta de carnicería', 'Mesa de una sierra de cinta de carnicería con restos y espuma', 'La misma mesa de acero limpia'],
  ['filtro', 'Serpentín dentro del gabinete', 'Serpentín tapado por una capa de polvo dentro de un gabinete', 'El serpentín con las aletas a la vista']
];
const antesDespues = `<div class="wrap antes" data-visible><h3 class="mono">Antes y después</h3><div class="antes-grid">${pares.map(([id, titulo, antes, despues], i) => `<figure class="antes-par" style="--i:${i}"><div class="antes-fotos"><div class="antes-foto">${photo(`/img/trabajos/antes/${id}-antes.webp`, antes)}<b class="mono">Antes</b></div><div class="antes-foto es-despues">${photo(`/img/trabajos/antes/${id}-despues.webp`, despues)}<b class="mono">Después</b></div></div><figcaption>${titulo}</figcaption></figure>`).join('')}</div></div>`;
// Home and business as two lists of equipment; each name opens the diagnosis with that equipment marked.
const audiencias = [
  ['En tu casa', [['Refrigeradores', 'Refrigerador'], ['Lavadoras y secadoras', 'Lavadora o secadora'], ['Calefones', 'Calefón o calefacción'], ['Splits', 'Aire acondicionado'], ['A/A de auto', 'Aire acondicionado de auto']]],
  ['En tu negocio', [['Vitrinas refrigeradas', 'Vitrina o conservador'], ['Conservadores', 'Vitrina o conservador'], ['Máquinas cecineras', 'Equipo comercial'], ['Máquinas de panadería', 'Equipo comercial']]]
];
const fotoEquipo = nombre => { const foto = equipment.find(([n]) => n === nombre)?.[1] || ''; return foto.startsWith('/') ? foto : library(foto); };
// One request flow: the selector is step one of the visit request. With the agenda off it
// keeps the WhatsApp handoff; the free text never travels in a URL (POST to /agendar/preparar/).
export function selector(data) {
  const g = data.general;
  const on = data.agenda === true;
  const off = on ? '' : ' disabled';
  return `<form class="message-form" data-message data-solicitud="${on ? 'agenda' : 'whatsapp'}" data-whatsapp="${g.whatsapp}"${on ? ' method="post" action="/agendar/preparar/" data-native-submit' : ''} data-sintomas="${esc(JSON.stringify(sintomas))}"><div class="message-result noche ficha"><div class="ficha-head"><span class="mono">Ficha de visita</span><span class="ficha-estado mono" data-ficha-estado aria-hidden="true"></span></div><div class="ficha-cuerpo"><fieldset class="ficha-fila paso" data-paso="equipo"><legend class="ficha-pregunta">¿Qué equipo es?</legend><div class="equipo-grid">${equipment.map(([name, foto], index) => `<label class="equipment-option"><input${off} type="radio" name="equipo" value="${esc(name)}" aria-label="${esc(name)}" ${index === 0 ? 'checked' : ''}${on ? ' required' : ''}><span>${photo(foto.startsWith('/') ? foto : library(foto), '')}<b><span class="nombre-largo">${esc(name)}</span><span class="nombre-corto">${esc(corto[name] || name)}</span></b></span></label>`).join('')}</div></fieldset><fieldset class="ficha-fila sintomas paso" data-paso="falla"><legend class="ficha-pregunta">¿Qué le pasa?</legend><div class="sintoma-lista" data-sintomas-lista></div><label class="problem-field"><span class="sr-only">Cuéntanos lo que ves</span><textarea${off} name="problema" rows="2" maxlength="600"${on ? ' required' : ''} placeholder="Por ejemplo: no enfría o hace un ruido extraño."></textarea></label></fieldset><div class="ficha-accion"><label class="ficha-fila sector-field paso" data-paso="sector"><span class="ficha-pregunta">¿En qué sector o comuna estás?</span><input${off} name="sector" autocomplete="address-level2" maxlength="80"${on ? ' required' : ''}></label><div class="ficha-termo" aria-hidden="true"><div class="ficha-termo-barra"><i data-ficha-termo></i></div><div class="ficha-termo-ejes mono"><span>Falla</span><span>Visita</span></div></div><span class="sr-only" aria-live="polite" data-anuncio></span>  <p class="message-note">${on ? 'Siguiente: eliges el día y el bloque de horario que te acomode; igualmente te llamaremos para confirmar.' : 'Se abrirá WhatsApp con la ficha escrita. Tú decides cuándo enviarla.'}</p><button${off} class="button primary" type="submit"><span>${on ? 'Elegir día y hora' : 'Enviar por WhatsApp'}</span>${arrow}</button>${on ? `<a class="button text-button ficha-wa" href="${wa(g)}" data-message-wa>${icon('whatsapp')}<span>Prefiero WhatsApp</span></a>` : ''}<p class="form-error" role="alert" hidden></p></div></div></div>${on ? '' : `<noscript><p>Para contactarnos, ${agendarVisita(data)}. También puedes llamar al ${link(`tel:${g.telefono}`, g.telefonoVisible, 'text-button')}.</p></noscript>`}</form>`;
}

function coverage(g, detalle = false) {
  return `<section id="cobertura" class="coverage section wrap" data-visible><div class="coverage-copy"><h2 data-reveal>De Osorno<br>a tu domicilio.</h2><p>Osorno y sectores de la Región de Los Lagos. Si estás fuera de la ciudad, pregúntanos por tu sector.</p><ul class="sectors" aria-label="Sectores confirmados">${g.cobertura.map((s, i) => `<li style="--i:${i}">${esc(s)}</li>`).join('')}</ul>${link(detalle ? '/contacto/' : '/cobertura/', detalle ? 'Consultar cobertura de tu sector' : 'Cobertura a domicilio en Osorno y Los Lagos', 'text-button')}</div><figure class="coverage-map" data-visible><img src="/img/mapa-osorno.webp" alt="Mapa de Osorno y sus alrededores" width="1200" height="750" loading="lazy" decoding="async" data-source="openstreetmap"><span class="map-pin" aria-hidden="true"></span><figcaption><span class="map-label mono">Osorno, Los Lagos</span><a class="map-credit mono" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></figcaption></figure></section>`;
}

export function productList(items, g) {
  return `<div class="product-grid">${items.map(p => `<article class="product" data-category="${esc(p.categoria)}">${photo(p.foto, p.nombre)}<span class="mono">${esc(p.categoria)}</span><h2>${esc(p.nombre)}</h2><p>${esc(p.descripcion)}</p><p class="price mono">${p.desde ? '<span>Desde </span>' : ''}${money(p.precio)}</p>${p.disponible ? link(wa(g, `Hola ZÉROK, quisiera consultar por ${p.nombre}, publicado a ${p.desde ? 'partir de ' : ''}${money(p.precio)}.`), 'Pedir por WhatsApp', 'outline') : '<span class="stock mono">Sin stock</span>'}</article>`).join('')}</div>`;
}

const blogList = posts => `<div class="blog-list">${posts.map(p => `<article><a href="/blog/${esc(p.slug)}/">${photo(p.foto, p.titulo)}<div><time class="mono" datetime="${p.fecha}">${esc(p.fecha.split('-').reverse().join('/'))}</time><h2>${esc(p.titulo)} ${arrow}</h2><p>${esc(p.extracto)}</p></div></a></article>`).join('')}</div>`;

// One index for every width: rows open in place; from 1024 px a sticky stage beside the list shows the photo of the row in use.
const serviceMenu = data => {
  const inicial = Math.max(0, data.servicios.findIndex(s => fotoDe(s)));
  return `<div class="service-menu wrap" data-visible><div class="service-list">${data.servicios.map((s, i) => `<details class="service-item" name="servicios-movil" style="--i:${i}"><summary><span class="service-item-num mono">${pad(i + 1)}</span><h3 class="service-item-title">${esc(s.titulo)}</h3><span class="service-item-plus" aria-hidden="true"></span></summary><div class="service-item-body"><div class="service-item-content">${fotoDe(s) ? `<figure class="service-item-media">${photo(fotoDe(s), altOf(fotoDe(s), s.titulo), 'service-photo')}</figure>` : ''}<div><p>${esc(s.resumen)}</p><div class="service-actions">${link(serviceMessage(data, s), 'Agendar visita')}${link(`/servicios/${s.id}/`, `${s.titulo} en Osorno`, 'text-button')}</div></div></div></div></details>`).join('')}</div><div class="service-stage" data-stage style="--p:${(inicial + 1) / Math.max(1, data.servicios.length)}">${data.servicios.map((s, i) => `<figure class="stage-slide${fotoDe(s) ? '' : ' is-plate'}${i === inicial ? ' is-active' : ''}">${fotoDe(s) ? photo(fotoDe(s), altOf(fotoDe(s), s.titulo), 'stage-photo') : ''}<figcaption class="mono" aria-hidden="true"><b>${pad(i + 1)}</b><span>/ ${pad(data.servicios.length)}</span></figcaption></figure>`).join('')}</div></div>`;
};

export function home(data) {
  const g = data.general;
  const thermal = g.hero === '/img/refrigeracion.webp' && !g.heroReal;
  const facts = ['Fugas de gas', 'Refrigeradores', 'Problemas de enfriamiento', 'Splits', 'Cambio de motores', 'Calefones', 'Ruidos extraños', 'Vitrinas'];
  const strip = hidden => `<ul${hidden ? ' aria-hidden="true"' : ''}>${facts.map(f => `<li>${f}</li>`).join('')}</ul>`;
  const route = library('manometros');
  const steps = [['Escribes', 'Eliges el equipo y nos cuentas la falla.'], ['Agendamos', 'Te llamamos para acordar el día y la hora.'], ['Diagnosticamos', 'Revisamos el equipo donde está.'], ['Reparamos', 'Te explicamos la falla y la reparamos.']];
  return `<section class="hero"><div class="hero-visual" data-thermal>${photo(g.hero, g.heroAlt, 'hero-photo', g.heroReal ? 'client' : 'generated', true)}${thermal ? `${photo('/img/termica.webp', '', 'hero-thermal', 'generated')}<span class="thermal-lens" aria-hidden="true"></span><div class="thermal-guide" aria-hidden="true"><span>FRÍO</span><i></i><span>CALOR</span></div>` : ''}</div><div class="hero-copy wrap"><div class="hero-lockup"><span class="hero-giro" aria-hidden="true"><svg class="hero-simbolo" width="150" height="151" focusable="false"><use href="/img/logo.svg#simbolo"/></svg></span><h1><span class="sr-only">ZÉROK</span><svg class="hero-brand" width="520" height="144" aria-hidden="true" focusable="false"><use href="/img/logo.svg#palabra"/></svg><span class="hero-trade">Refrigeración &amp; Climatización Profesional</span></h1></div><p>${esc(g.bajada)}</p><div class="hero-actions">${agendarVisita(data)}${link(`tel:${g.telefono}`, 'Llamar', 'outline')}</div><nav class="hero-equipos" aria-label="Elige tu equipo"><p>¿Qué equipo falló?</p><div class="hero-chips">${equipment.map(([name]) => `<a class="hero-chip" href="#diagnostico" data-equipo="${esc(name)}">${esc(corto[name] || name)}</a>`).join('')}</div></nav></div></section>`
    + `<div class="franja-marco"><div class="franja noche"><div class="franja-pista">${strip(false)}${strip(true)}</div></div></div>`
    + `<section id="diagnostico" class="section wrap diagnosis"><div class="diagnosis-head"><p class="eyebrow">${data.agenda ? 'Solicitud de visita' : 'Diagnóstico por WhatsApp'}</p><h2 data-reveal>¿Qué está fallando?</h2><p>${data.agenda ? 'Te dejamos la solicitud lista para enviar.' : 'Te dejamos el mensaje listo para WhatsApp.'}</p></div>${selector(data)}</section>`
    + (data.trabajos.length ? `<section class="trabajos section"><div class="wrap trabajos-head"><h2 data-reveal>Trabajo real,<br>en terreno.</h2><p>Fotos de visitas recientes, contadas por quien hizo el trabajo.</p></div><div class="wrap trabajos-rail" data-visible>${data.trabajos.map((p, i) => `<figure class="trabajo" style="--i:${i}"><div class="trabajo-media">${photo(p.foto, '', 'parallax')}</div><figcaption><span class="mono">Trabajo ${pad(i + 1)}</span><blockquote>«${esc(p.texto.replace(/[.«»]+$/, ''))}.»</blockquote></figcaption><a class="trabajo-open" href="${esc(p.foto)}" data-trabajo-open data-dialog-n="${pad(i + 1)}" data-dialog-texto="${esc(p.texto.replace(/[.«»]+$/, ''))}" aria-label="Ampliar foto del trabajo ${pad(i + 1)}"></a></figure>`).join('')}</div><dialog class="trabajo-dialog" data-trabajo-dialog><a class="trabajo-dialog-foto" href target="_blank" rel="noopener noreferrer"><img alt=""></a><figure><p class="mono" data-dialog-n></p><blockquote data-dialog-texto></blockquote><form method="dialog"><button class="trabajo-cerrar" type="submit">Cerrar</button></form></figure></dialog>${antesDespues}<div class="wrap trabajos-pie">${agendarVisita(data)}<a class="button outline" href="${esc(g.instagram)}" target="_blank" rel="noopener noreferrer">${icon('instagram')}<span>Ver más en Instagram</span></a></div></section>` : '')
    + `<section class="services-home noche"><div class="wrap section-title"><h2 data-reveal>El frío, el calor.<br>Y todo lo que los hace funcionar.</h2></div>${serviceMenu(data)}</section>`
    + `<section class="section wrap audience" data-visible><h2 data-reveal>Donde lo necesitas.</h2><div class="audience-columns">${audiencias.map(([titulo, filas]) => `<div class="audience-col"><h3 class="mono">${titulo}</h3><ul>${filas.map(([nombre, equipo], i) => `<li style="--i:${i}"><a href="#diagnostico" data-equipo="${esc(equipo)}"><span>${nombre}</span>${photo(fotoEquipo(equipo), '', 'audience-thumb')}<i aria-hidden="true"></i></a></li>`).join('')}</ul></div>`).join('')}</div></section>`
    + `<section class="presentation wrap section"><h2 data-reveal>Quiénes somos.</h2><p data-words>${esc(g.presentacion)}</p></section>`
    + `<section class="journey section wrap"><div class="journey-intro"><h2 data-reveal>De tu mensaje<br>a la visita técnica.</h2>${photo(route, altOf(route, ''), 'journey-photo foto-revela')}</div><ol>${steps.map(([title, text], i) => `<li><span class="journey-step mono" aria-hidden="true">${pad(i + 1)}</span><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol></section>`
    + `${data.productos.some(p => p.destacado) ? `<section class="section wrap"><h2 data-reveal>Precios y productos</h2>${productList(data.productos.filter(p => p.destacado).slice(0, 6), g)}${link('/precios/', 'Ver todos', 'text-button')}</section>` : ''}${coverage(g)}${data.blog.length ? `<section class="section wrap"><h2 data-reveal>Del blog</h2>${blogList(data.blog.slice(0, 3))}</section>` : ''}${data.faq.length ? `<section class="section wrap faq"><h2 data-reveal>Preguntas frecuentes</h2>${data.faq.map(p => `<details><summary>${esc(p.pregunta)}<span aria-hidden="true">+</span></summary><p>${esc(p.respuesta)}</p></details>`).join('')}</section>` : ''}`;
}

const opcion = ([name], elegido, err = '', i = 0) => `<label class="agenda-equipo"><input type="radio" name="equipo"${i === 0 ? ' id="campo-equipo"' : ''} value="${esc(name)}"${err}${name === elegido ? ' checked' : ''} required><span><b>${esc(name)}</b><i aria-hidden="true"></i></span></label>`;
// The complete form remains usable without JavaScript.
export function agendar(data, oferta, v = {}, error = '', status, errores = []) {
  const g = data.general;
  const dias = oferta?.dias || [];
  const libres = oferta?.libres || [];
  const horarios = oferta?.horarios || {};
  const val = k => esc(v[k] || '');
  const elegido = equipment.some(([n]) => n === v.equipo) ? v.equipo : equipment[0][0];
  // Per-field messages sit next to their input and the summary links each one.
  const nota = c => { const e = errores.find(x => x.campo === c); return e ? `<p class="field-error" id="error-${c}">${esc(e.mensaje)}</p>` : ''; };
  const atr = c => errores.some(x => x.campo === c) ? ` aria-invalid="true" aria-describedby="error-${c}"` : '';
  const meta = { title: 'Agenda tu visita técnica en Osorno | ZÉROK', description: 'Pide una visita técnica a domicilio en Osorno y sectores de Los Lagos. Elige el día y la hora que más te acomode.', status };
  if (!libres.length) {
    const corta = s => String(s || '').trim().replace(/^[¿¡]+/, '').replace(/[.\s]+$/, '');
    const punto = s => (/[.!?]$/.test(s) ? s : `${s}.`);
    const sector = corta(v.sector).replace(/^en\s+/i, '');
    const mensaje = `Hola ZÉROK, necesito una visita para ${elegido === 'Otro equipo' ? 'un equipo' : `mi ${elegido.toLowerCase()}`}.${v.problema ? ` Le pasa lo siguiente: ${punto(corta(v.problema))}` : ''}${sector ? ` Estoy en ${sector}.` : ''}`;
    return { ...meta, html: `${heading('Agenda tu visita.', 'Por ahora no hay horas disponibles para agendar en línea. Llámanos o escríbenos y coordinamos la visita.')}<div class="wrap section hero-actions" id="solicitud">${link(`tel:${g.telefono}`, 'Llamar')}${link(wa(g, mensaje), 'Escribir por WhatsApp', 'outline')}</div>` };
  }
  const legend = (n, text) => `<legend><span class="mono">${n}</span>${text}</legend>`;
  const diaActual = libres.includes(v.dia) ? v.dia : '';
  const resumenDia = diaActual ? etiqueta(diaActual) : 'Elige tu día';
  const slotsDia = diaActual ? (horarios[diaActual] || []) : [];
  const slotElegido = slotsDia.find(s => !s.ocupada && s.hora === v.hora);
  const resumenHora = slotElegido ? slotElegido.label : 'Elige una hora';
  const primeraLibreHora = slotsDia.find(s => !s.ocupada)?.hora || '';
  const hoyRef = oferta?.hoy || hoy();
  const lunesDe = d => sumar(d, -((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7));
  const lunesHoy = lunesDe(hoyRef);
  const semanasMap = new Map();
  for (const d of dias) {
    const l = lunesDe(d);
    if (!semanasMap.has(l)) semanasMap.set(l, []);
    semanasMap.get(l).push(d);
  }
  let primerDiaMarcado = false;
  const semanasHtml = [...semanasMap.entries()].map(([lunes, lista]) => {
    const titulo = lunes === lunesHoy ? 'Esta semana'
      : lunes === sumar(lunesHoy, 7) ? 'Próxima semana'
      : `Semana del ${etiqueta(lunes, { day: 'numeric', month: 'short' })}`;
    const porCol = new Map(lista.map(d => [(new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7, d]));
    const celdas = [];
    for (let col = 0; col < 6; col++) {
      const d = porCol.get(col);
      if (!d) { celdas.push('<span class="day-spacer" aria-hidden="true"></span>'); continue; }
      const libresDia = (horarios[d] || []).filter(s => !s.ocupada).length;
      const llena = !libresDia;
      const idAttr = !llena && !primerDiaMarcado ? (primerDiaMarcado = true, ' id="campo-dia"') : '';
      const diaLabel = d === hoyRef ? 'Hoy' : etiqueta(d, { weekday: 'short' });
      const cupo = llena ? 'Completo' : `${libresDia} ${libresDia === 1 ? 'libre' : 'libres'}`;
      celdas.push(`<label class="day-option"><input type="radio" name="dia" value="${d}"${idAttr}${llena ? ' disabled' : ''}${atr('dia')}${!llena && d === diaActual ? ' checked' : ''} required><span><b>${diaLabel}</b><strong>${etiqueta(d, { day: 'numeric' })}</strong><small>${etiqueta(d, { month: 'short' })}</small><em class="day-cupo${llena ? ' lleno' : ''}">${cupo}</em></span></label>`);
    }
    return `<div class="day-week"><p class="day-week-label mono">${titulo}</p><div class="day-options">${celdas.join('')}</div></div>`;
  }).join('');
  const pintarGrupoHoras = (titulo, lista) => lista.length
    ? `<div class="hour-group"><p class="hour-group-label mono">${titulo}</p><div class="hour-grid">${lista.map(s => `<label class="hour-option"><input type="radio" name="hora" value="${s.hora}"${s.hora === primeraLibreHora ? ' id="campo-hora"' : ''}${s.ocupada ? ' disabled' : ''}${atr('hora')}${!s.ocupada && s.hora === v.hora ? ' checked' : ''} required><span><b>${esc(s.label)}</b>${s.ocupada ? '<small>Ocupada</small>' : ''}</span></label>`).join('')}</div></div>`
    : '';
  const horasHtml = diaActual ? `${pintarGrupoHoras('Mañana', slotsDia.filter(s => s.hora < '13:00'))}${pintarGrupoHoras('Tarde', slotsDia.filter(s => s.hora >= '13:00'))}` : '';
  const campos1 = `<div class="agenda-equipos">${equipment.map((e, i) => opcion(e, elegido, atr('equipo'), i)).join('')}</div>${nota('equipo')}<label>Cuéntanos qué le pasa<textarea id="campo-problema" name="problema" rows="3" maxlength="600" required placeholder="Por ejemplo: no enfría o hace un ruido extraño."${atr('problema')}>${val('problema')}</textarea>${nota('problema')}</label>`;
  // A completed step one collapses into a summary; it stays editable without JavaScript.
  const paso1 = v.problema
    ? `<fieldset class="form-fields agenda-paso agenda-resuelto" data-reveal>${legend('01', '¿Qué equipo revisamos?')}<details class="agenda-detalle" open><summary><span class="agenda-detalle-linea"><b>${esc(elegido)}</b><span class="agenda-detalle-falla">${esc(v.problema)}</span></span><span class="agenda-cambiar">Cambiar</span></summary>${campos1}</details></fieldset>`
    : `<fieldset class="form-fields agenda-paso" data-reveal>${legend('01', '¿Qué equipo revisamos?')}<p class="agenda-ayuda">Elige el equipo que necesita atención.</p>${campos1}</fieldset>`;
  return { ...meta, html: `<div class="agenda-layout wrap"><aside class="agenda-presentacion"><a class="backlink mono" href="/">ZÉROK / Osorno</a><h1>Agenda tu<br>visita.</h1><p class="agenda-intro">Elige un bloque de horario que te acomode para tu visita.<br>Igualmente te llamaremos para confirmar.</p><div class="agenda-foto">${photo('/img/trabajos/servicio-vitrinas.webp', reales['/img/trabajos/servicio-vitrinas.webp'])}<span class="mono">Trabajo real · ZÉROK</span></div><div class="agenda-resumen noche" data-agenda-resumen hidden><p class="mono">Tu solicitud</p><dl><div><dt>Equipo</dt><dd data-agenda-equipo>${esc(elegido)}</dd></div><div><dt>Falla</dt><dd data-agenda-problema>${v.problema ? esc(v.problema) : 'Cuéntanos qué le pasa'}</dd></div><div><dt>Día</dt><dd data-agenda-dia>${esc(resumenDia)}</dd></div><div><dt>Horario</dt><dd data-agenda-hora>${esc(resumenHora)}</dd></div></dl></div><p class="agenda-urgencia">¿No puedes esperar? <a href="tel:${g.telefono}">Llámanos ${icon('arrow')}</a></p></aside><div class="agenda-contenido"><div class="agenda-encabezado"><div><h2>Vamos paso a paso.</h2></div><ol class="agenda-riel mono" aria-hidden="true"><li>Equipo</li><li>Día y hora</li><li>Dirección</li><li>Contacto</li></ol></div><form class="agenda-form" id="solicitud" method="post" action="/agendar/"${v.problema ? ' data-prefill' : ''} data-horarios="${esc(JSON.stringify(horarios))}"${v.hora ? ` data-hora="${esc(v.hora)}"` : ''} data-native-submit>${errores.length ? `<div class="form-error agenda-error" role="alert" tabindex="-1"><p>Revisa estos datos para enviar tu solicitud:</p><ul>${errores.map(e => `<li><a href="#campo-${e.campo}">${esc(e.mensaje)}</a></li>`).join('')}</ul></div>` : error ? `<p class="form-error agenda-error" role="alert" tabindex="-1">${esc(error)}</p>` : ''}`
    + paso1
    + `<fieldset class="form-fields agenda-paso" data-reveal>${legend('02', 'Elige día y hora')}<p class="agenda-ayuda">Elige el día y un bloque de horario que te acomode para tu visita; igualmente te llamaremos para confirmar.</p><div class="day-weeks">${semanasHtml}</div>${nota('dia')}<div class="agenda-horas" data-agenda-horas${primeraLibreHora ? '' : ' id="campo-hora" tabindex="-1"'}><p class="agenda-horas-titulo">Elige un bloque de horario (1 hora)</p><p class="agenda-horas-vacio" data-horas-vacio${diaActual ? ' hidden' : ''}>Elige un día arriba para ver los horarios disponibles.</p><noscript><button class="button outline agenda-ver-horas" type="submit" name="paso" value="horas" formnovalidate>Ver horas disponibles del día elegido</button></noscript><div class="hour-options" data-hour-options>${horasHtml}</div>${nota('hora')}</div></fieldset>`
    + `<fieldset class="form-fields agenda-paso" data-reveal>${legend('03', '¿Dónde vamos?')}<div class="agenda-campos"><label class="agenda-ancho">Dirección<input id="campo-direccion" name="direccion" autocomplete="street-address" maxlength="150" required${atr('direccion')} value="${val('direccion')}">${nota('direccion')}</label><label>Sector o comuna<input id="campo-sector" name="sector" autocomplete="address-level2" maxlength="80" required${atr('sector')} value="${val('sector')}">${nota('sector')}</label><label><span>Referencia <span class="agenda-opcional">(opcional)</span></span><input name="referencia" maxlength="150" value="${val('referencia')}"></label></div></fieldset>`
    + `<fieldset class="form-fields agenda-paso" data-reveal>${legend('04', 'Sigamos en contacto')}<div class="agenda-campos"><label>Tu nombre<input id="campo-nombre" name="nombre" autocomplete="name" maxlength="80" required${atr('nombre')} value="${val('nombre')}">${nota('nombre')}</label><label>Teléfono<input id="campo-telefono" name="telefono" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required${atr('telefono')} value="${val('telefono')}">${nota('telefono')}</label></div><p class="field-help">Te llamamos a este número. Si prefieres, después puedes mandarnos fotos del equipo.</p><label class="trampa" aria-hidden="true">Empresa<input name="empresa" tabindex="-1" autocomplete="off"></label><label class="agenda-check"><input id="campo-consentimiento" type="checkbox" name="consentimiento" value="si"${atr('consentimiento')}${v.consentimiento === 'si' ? ' checked' : ''} required><span>Acepto que ZÉROK guarde estos datos para coordinar la visita y llamarme después. <a href="/privacidad/">Cómo los cuidamos</a>.</span></label>${nota('consentimiento')}</fieldset>`
    + `<div class="agenda-enviar"><p>Todo listo.<br><span>Igualmente te llamaremos para confirmar tu visita.</span></p><button class="button primary" type="submit"><span>Enviar solicitud</span>${arrow}</button></div></form></div></div>` };
}

export function agendaLista(data, dia, hora) {
  const g = data.general;
  const cuando = esFecha(dia) ? etiqueta(dia) : '';
  const bloque = rangoHora(hora);
  const icsParams = cuando && bloque ? new URLSearchParams({ dia, hora }).toString() : '';
  const fotos = `Hola ZÉROK, acabo de pedir una visita${cuando ? ` para el ${cuando}` : ''}${bloque ? ` de ${bloque}` : ''}. Les mando fotos del equipo.`;
  return { title: 'Solicitud recibida | ZÉROK', description: 'Recibimos tu solicitud de visita técnica.', noindex: true, html: `<div class="agenda-listo wrap section"><span class="listo-simbolo" aria-hidden="true"><svg width="120" height="121" focusable="false"><use href="/img/logo.svg#simbolo"/></svg></span><h1>Recibimos tu solicitud.</h1><ol class="listo-pasos"><li><b aria-hidden="true">1</b>Recibimos tu solicitud${cuando ? ` para el ${cuando}` : ''}${bloque ? ` de ${bloque}` : ''}.</li><li><b aria-hidden="true">2</b>Igualmente te llamaremos al número que dejaste para confirmar tu visita.</li><li><b aria-hidden="true">3</b>Visitamos tu casa o negocio.</li></ol><p class="listo-urgente">¿Es urgente?</p><div class="hero-actions">${link(`tel:${g.telefono}`, 'Llamar')}${link(wa(g, fotos), 'Mandar fotos del equipo', 'outline')}${icsParams ? `<a class="button outline" href="/agendar/calendario.ics?${icsParams}">Guardar en calendario</a>` : ''}${link('/', 'Volver al inicio', 'text-button')}</div></div>` };
}

const faultAnswer = (data, falla) => `ZÉROK atiende ${minuscula(falla.titulo)} a domicilio en Osorno y sectores de la Región de Los Lagos. Al agendar, indica qué equipo presenta la falla y describe lo que observas. La atención es ${hoursText(data.general)}. Después eliges un día y bloque disponible para la visita.`;
const faultHubAnswer = fallas => `ZÉROK atiende ${listaTexto(fallas.map(f => minuscula(f.titulo)))} a domicilio en Osorno y sectores de la Región de Los Lagos. Elige la falla para ver los servicios relacionados, preparar los datos del equipo y solicitar una visita en el horario publicado.`;
const coverageAnswer = g => `ZÉROK realiza servicio técnico a domicilio en Osorno y sectores de la Región de Los Lagos. Si estás fuera de la ciudad, puedes consultar tu sector antes de agendar. La atención es ${hoursText(g)}. En esta página puedes revisar los servicios disponibles y solicitar tu visita.`;
const serviceLinks = servicios => `<ul>${servicios.map(s => `<li><a href="/servicios/${s.id}/"><strong>${esc(s.titulo)} en Osorno</strong></a><p>${esc(s.resumen)}</p></li>`).join('')}</ul>`;
const faqItems = data => {
  const fallas = fallasActivas(data);
  return [
    {
      pregunta: '¿Atienden a domicilio en Osorno?',
      respuesta: 'ZÉROK realiza servicio técnico a domicilio en Osorno y sectores de la Región de Los Lagos. No publicamos una dirección de atención porque vamos al lugar donde está tu equipo. Si estás fuera de la ciudad, indica tu sector o comuna al solicitar la visita para consultar la cobertura.'
    },
    {
      pregunta: '¿Qué días y horarios atienden?',
      respuesta: `La atención es ${hoursText(data.general)}. El domingo no hay atención. Al agendar en línea puedes elegir uno de los días disponibles y un bloque de una hora. ZÉROK te llama después para confirmar la visita solicitada.`
    },
    {
      pregunta: '¿Qué equipos y servicios revisan?',
      respuesta: `ZÉROK atiende ${listaTexto(data.servicios.map(s => minuscula(s.titulo)))}. Revisa cada servicio para conocer los equipos incluidos y sus fallas declaradas. Después puedes agendar una visita a domicilio en Osorno y sectores de la Región de Los Lagos.`
    },
    {
      pregunta: '¿Qué fallas atienden?',
      respuesta: `ZÉROK atiende ${listaTexto(fallas.map(f => minuscula(f.titulo)))}. La relación entre fallas y servicios se construye con lo declarado para cada equipo. Entra a la falla que observas para revisar los servicios correspondientes y preparar la descripción antes de agendar tu visita a domicilio.`
    },
    {
      pregunta: '¿Cómo solicito una visita técnica?',
      respuesta: data.agenda
        ? 'Entra a Agendar, elige el equipo y describe la falla. Después selecciona un día disponible y un bloque de una hora, completa la dirección, el sector, tu nombre y tu teléfono, y envía la solicitud. ZÉROK te llama para confirmar la visita. El servicio se realiza a domicilio en Osorno y sectores de la Región de Los Lagos.'
        : 'Elige el equipo en el formulario de contacto y describe la falla. Se abrirá WhatsApp con la ficha preparada y tú decides cuándo enviarla. También puedes llamar a ZÉROK para coordinar. El servicio se realiza a domicilio en Osorno y sectores de la Región de Los Lagos, de lunes a sábado.'
    }
  ];
};

export function page(data, path) {
  const g = data.general;
  if (path === '/') return { title: 'Servicio técnico de refrigeración en Osorno | ZÉROK', description: 'Refrigeración, aire acondicionado y línea blanca a domicilio en Osorno y Los Lagos. Agenda tu visita con ZÉROK.', html: home(data) };
  if (path === '/servicios/') return {
    title: 'Servicios de refrigeración y climatización en Osorno | ZÉROK', description: 'Refrigeradores, aire acondicionado, lavadoras, calefones y equipos comerciales. Servicio técnico a domicilio en Osorno.',
    html: `${heading('Un servicio para cada equipo.', 'Revisión, mantención y reparación a domicilio en Osorno y sectores de Los Lagos.', photo(library('manometros'), altOf(library('manometros'), ''), 'page-photo foto-revela'))}<nav class="service-index" aria-label="Índice de servicios"><div class="wrap">${data.servicios.map((s, i) => `<a href="#${s.id}"><span aria-hidden="true">${pad(i + 1)}</span>${esc(corto[s.id] || s.titulo)}</a>`).join('')}</div></nav><div class="wrap service-details">${data.servicios.map(s => serviceSection(data, s)).join('')}</div>`
  };
  // Página propia por servicio (SEO local): cada una posiciona su título, descripción y schema Service.
  const servicio = data.servicios.find(s => path === `/servicios/${s.id}/`);
  if (servicio) {
    const otros = data.servicios.filter(s => s !== servicio);
    return {
      title: `${servicio.titulo} en Osorno | ZÉROK`, description: `${servicio.resumen} Servicio técnico a domicilio en Osorno y Los Lagos. Agenda tu visita con ZÉROK.`, servicio,
      html: `${heading(`${servicio.titulo}.`, 'A domicilio en Osorno y sectores de Los Lagos.', photo(fotoDe(servicio), altOf(fotoDe(servicio), servicio.titulo), 'page-photo foto-revela'))}<div class="wrap service-details">${serviceSection(data, servicio, true)}</div>${serviceDetail(data, servicio)}<nav class="service-index" aria-label="Otros servicios"><div class="wrap">${otros.map(s => `<a href="/servicios/${s.id}/">${esc(s.titulo)} en Osorno</a>`).join('')}</div></nav>`
    };
  }
  if (path === '/fallas/' && fallasActivas(data).length) {
    const fallas = fallasActivas(data);
    return {
      title: 'Fallas que atendemos en Osorno | ZÉROK',
      description: 'Fugas de gas, cambio de motores, problemas de enfriamiento y ruidos extraños. Servicio técnico a domicilio en Osorno.',
      migas: [{ name: 'Fallas', path: '/fallas/' }],
      html: `${heading('Fallas que atendemos.', 'Identifica lo que le pasa a tu equipo y revisa los servicios relacionados.')}<article class="article wrap"><h2>¿Qué fallas revisa ZÉROK a domicilio?</h2><p class="aeo-answer">${esc(faultHubAnswer(fallas))}</p><ul>${fallas.map(f => `<li><a href="/fallas/${f.id}/"><strong>${esc(f.titulo)} en Osorno</strong></a><p>Servicios relacionados: ${esc(listaTexto(f.servicios.map(s => s.titulo)))}.</p></li>`).join('')}</ul></article>`
    };
  }
  const falla = fallasActivas(data).find(f => path === `/fallas/${f.id}/`);
  if (falla) {
    const respuesta = faultAnswer(data, falla);
    return {
      title: `${falla.titulo} en Osorno | ZÉROK`,
      description: `Atención de ${minuscula(falla.titulo)} a domicilio en Osorno y sectores de Los Lagos. Revisa los servicios y agenda tu visita.`,
      servicio: { titulo: `Atención de ${minuscula(falla.titulo)}`, resumen: respuesta },
      migas: [{ name: 'Fallas', path: '/fallas/' }, { name: falla.titulo, path: `/fallas/${falla.id}/` }],
      html: `${heading(`${falla.titulo}.`, 'Servicio técnico a domicilio en Osorno y sectores de Los Lagos.')}<article class="article wrap"><h2>¿Atienden ${minuscula(falla.titulo)} a domicilio?</h2><p class="aeo-answer">${esc(respuesta)}</p><h2>Servicios que atienden esta falla</h2>${serviceLinks(falla.servicios)}<h2>Qué datos preparar para agendar</h2><ul><li>Qué equipo presenta la falla y qué observas.</li><li>La dirección y el sector o comuna donde está el equipo.</li><li>Tu nombre y teléfono de contacto.</li><li>Un día disponible y un bloque de 1 hora para solicitar la visita.</li></ul><p><strong>Horario:</strong> ${hours(data.general)}.<br><strong>Cobertura:</strong> Osorno y sectores de la Región de Los Lagos.</p>${agendarVisita(data, path)}</article>`
    };
  }
  if (path === '/cobertura/') return {
    title: 'Cobertura a domicilio en Osorno y Los Lagos | ZÉROK',
    description: 'Servicio técnico a domicilio en Osorno y sectores de la Región de Los Lagos. Revisa horario, servicios y cómo agendar.',
    migas: [{ name: 'Cobertura', path: '/cobertura/' }],
    html: `${heading('Cobertura a domicilio.', 'Osorno y sectores de la Región de Los Lagos.')}<article class="article wrap"><h2>¿Dónde atiende ZÉROK?</h2><p class="aeo-answer">${esc(coverageAnswer(g))}</p></article>${coverage(g, true)}<article class="article wrap"><h2>Horario de atención</h2><p>${hours(g)}.<br>Domingo cerrado.</p><h2>Servicios disponibles a domicilio</h2>${serviceLinks(data.servicios)}<h2>Cómo solicitar una visita</h2><ol><li>Elige el servicio y el equipo que necesitas revisar.</li><li>Describe la falla e indica tu sector o comuna.</li><li>Solicita un día y bloque horario en la agenda en línea.</li><li>ZÉROK te llama para confirmar la visita.</li></ol>${agendarVisita(data, path)}</article>`
  };
  if (path === '/preguntas-frecuentes/') {
    const faq = faqItems(data);
    return {
      title: 'Preguntas frecuentes sobre servicio técnico | ZÉROK',
      description: 'Cobertura, horario, equipos, fallas y solicitud de visitas técnicas a domicilio en Osorno y sectores de Los Lagos.',
      faq,
      migas: [{ name: 'Preguntas frecuentes', path: '/preguntas-frecuentes/' }],
      html: `${heading('Preguntas frecuentes.', 'Respuestas sobre el servicio técnico a domicilio y la solicitud de visitas.')}<section class="section wrap faq">${faq.map(p => `<details><summary>${esc(p.pregunta)}<span aria-hidden="true">+</span></summary><p class="aeo-answer">${esc(p.respuesta)}</p></details>`).join('')}</section>`
    };
  }
  if (path === '/contacto/') return {
    title: 'Contacto y cobertura en Osorno y Los Lagos | ZÉROK', description: 'Escribe a ZÉROK por WhatsApp o llama al +56 9 7789 6895. Servicio técnico a domicilio en Osorno y Los Lagos.',
    html: `${heading('Cuéntanos qué le pasa.', 'Coordinamos la visita contigo por teléfono o WhatsApp.')}<div class="contact-layout wrap section"><section class="contact-data"><h2>Hablemos.</h2><a class="contact-phone" href="tel:${g.telefono}">${g.telefonoVisible}</a><div class="contact-actions">${link(`tel:${g.telefono}`, 'Llamar', 'outline')}${link(wa(g), 'WhatsApp', 'outline')}</div><dl><dt>Horario</dt><dd>${g.horarioConfirmado ? hours(g) : 'Lunes a sábado'}</dd><dt>Cobertura</dt><dd>Osorno y sectores de Los Lagos.</dd><dt>Instagram</dt><dd><a href="${g.instagram}" target="_blank" rel="noopener noreferrer">${icon('instagram')}@zerok_osorno</a></dd></dl><p class="contact-privacy">${data.agenda ? 'El formulario prepara tu solicitud en esta página. Solo guardamos tus datos si la envías, para coordinar la visita.' : 'Este formulario prepara un mensaje en tu dispositivo. No guardamos tus datos.'}</p></section><section><h2 class="sr-only">Solicitud de visita</h2>${selector(data)}</section></div>`
  };
  if (path === '/precios/' && data.productos.length) return {
    title: 'Precios y productos de refrigeración en Osorno | ZÉROK', description: 'Consulta precios y productos de ZÉROK en Osorno. Solicita información directamente por WhatsApp.',
    html: `${heading('Precios y productos.', 'Consulta por WhatsApp y coordinamos contigo.')}<section class="wrap section"><div class="category-filters" role="group" aria-label="Filtrar por categoría"><button aria-pressed="true" data-filter="*">Todo</button>${[...new Set(data.productos.map(p => p.categoria))].map(c => `<button aria-pressed="false" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}</div>${productList(data.productos, g)}</section>`
  };
  if (path === '/blog/' && data.blog.length) return { title: 'Refrigeración y climatización | Blog ZÉROK Osorno', description: 'Artículos de ZÉROK sobre refrigeración, climatización y equipos del hogar y comercio en Osorno.', html: `${heading('El cuidado de tus equipos.') }<section class="wrap section">${blogList(data.blog)}</section>` };
  const post = data.blog.find(p => path === `/blog/${p.slug}/`);
  if (post) return {
    title: `${post.titulo} | ZÉROK Osorno`, description: post.extracto, post,
    html: `${heading(post.titulo)}<article class="article wrap"><time class="mono" datetime="${post.fecha}">${post.fecha.split('-').reverse().join('/')}</time>${photo(post.foto, post.titulo)}<p class="lead">${esc(post.extracto)}</p>${post.cuerpo.split(/\n\s*\n/).map(p => p.startsWith('## ') ? `<h2>${esc(p.slice(3))}</h2>` : `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}${post.servicio && data.servicios.some(s => s.id === post.servicio) ? link(`/servicios/#${esc(post.servicio)}`, 'Ver servicio relacionado', 'text-button') : ''}${agendarVisita(data)}</article>`
  };
  if (path === '/privacidad/') return { title: 'Privacidad | ZÉROK', description: 'Información sobre el uso de datos en el sitio ZÉROK.', html: `${heading('Tu privacidad.')}<article class="article wrap"><h2>Solicitud y contacto</h2><p>Al continuar una solicitud en línea, enviamos el equipo, la falla y el sector a nuestro servidor para completar el formulario, sin guardarlos todavía ni incluirlos en la URL. Solo guardamos la solicitud cuando la envías con tus datos y autorización. Si eliges WhatsApp, el mensaje se prepara en tu dispositivo y tú decides cuándo enviarlo. Al abrir WhatsApp o Instagram se aplican las políticas de cada plataforma.</p><h2>Agenda de visitas</h2><p>Si pides una visita en la página Agendar, guardamos tu nombre, teléfono, dirección, sector y referencia, el equipo, la falla que describes y el día y la hora que elegiste. Los usamos solo para coordinar la visita y para llamarte después y saber cómo quedó tu equipo. Si los avisos están habilitados, el técnico recibe estos datos en su correo electrónico. No vendemos tus datos ni los usamos para publicidad. Cloudflare los procesa para alojar el sitio y enviar los avisos; el buzón del técnico utiliza Gmail (Google).</p><p>Se guardan en el alojamiento del sitio y se borran después de 365 días sin cambios en tu solicitud. Los correos recibidos por el técnico se gestionan por separado; puedes solicitar también su eliminación. Puedes pedir que los corrijamos o los borremos antes llamándonos al <a href="tel:${g.telefono}">${g.telefonoVisible}</a>.</p><h2>Resumen de trabajos</h2><p>Cuando terminamos un trabajo, el técnico puede registrar tu nombre, teléfono, correo, dirección, lo que se hizo, el valor y fotos del equipo, para enviarte un resumen por correo o WhatsApp. Ese registro es privado, no se publica en el sitio y se borra junto con sus fotos después de 365 días sin cambios. Puedes pedir que lo borremos antes.</p><h2>Navegación</h2><p>Este sitio no utiliza cookies de publicidad ni herramientas de seguimiento. El proveedor de alojamiento puede procesar datos técnicos para entregar y proteger el sitio.</p><h2>Administración</h2><p>El panel utiliza una cookie de sesión segura, necesaria para mantener el acceso del administrador. Las imágenes y el contenido que publica el administrador se almacenan en el alojamiento del sitio.</p><h2>Consultas</h2><p>Para consultas sobre tus datos, puedes contactarnos al <a href="tel:${g.telefono}">${g.telefonoVisible}</a>.</p></article>` };
  if (path === '/creditos/') return { title: 'Créditos | ZÉROK', description: 'Créditos de las fotografías, el mapa y los íconos del sitio ZÉROK.', html: `${heading('Créditos.', 'Fotografías de apoyo, mapa e íconos usados en este sitio.')}<article class="article wrap"><ul class="credits">${g.heroReal ? '' : '<li><strong>Imagen de portada</strong>Imagen ilustrativa creada con IA. No muestra un trabajo de ZÉROK.</li>'}${fotos.map(f => `<li><strong>${esc(f.subject)}</strong>Autoría: ${esc(f.author)}. Licencia: ${esc(f.license)}. ${esc(f.cambios || 'Recortada y ajustada en color.')} <a href="${esc(f.source)}" target="_blank" rel="noopener noreferrer">Ver en Wikimedia Commons</a></li>`).join('')}<li><strong>Mapa de Osorno</strong>Datos © colaboradores de OpenStreetMap, licencia ODbL. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">Ver licencia</a></li><li><strong>Íconos</strong>Tabler Icons, licencia MIT.</li></ul></article>` };
  return { title: 'Página no encontrada | ZÉROK', description: 'Encuentra el servicio técnico ZÉROK en Osorno.', status: 404, html: `${heading('Por aquí no era.', 'Esta página no está disponible. Puedes volver al inicio o escribirnos para consultar por tu equipo.')}<div class="wrap section">${link('/', 'Volver al inicio')}${agendarVisita(data, path, 'outline')}</div>` };
}

export function structured(data, rendered, canonical) {
  const g = data.general;
  const origen = new URL('/', canonical).href;
  const negocio = { '@id': `${origen}#negocio` };
  const business = {
    '@context': 'https://schema.org', '@type': 'HVACBusiness', '@id': `${origen}#negocio`,
    name: 'ZÉROK Refrigeración & Climatización Profesional', alternateName: 'ZÉROK',
    description: 'Servicio técnico de refrigeración y climatización a domicilio en Osorno y sectores de la Región de Los Lagos.',
    url: origen, logo: new URL('/img/logo.png', origen).href, telephone: g.telefono, sameAs: [g.instagram],
    image: data.trabajos.length ? data.trabajos.slice(0, 3).map(p => new URL(p.foto, origen).href) : new URL('/img/logo.png', origen).href,
    address: { '@type': 'PostalAddress', addressLocality: 'Osorno', addressRegion: 'Los Lagos', addressCountry: 'CL' },
    geo: { '@type': 'GeoCoordinates', latitude: -40.5740, longitude: -73.1335 },
    areaServed: areaServed(g),
    contactPoint: { '@type': 'ContactPoint', telephone: g.telefono, contactType: 'customer service', availableLanguage: 'Spanish', areaServed: 'CL' },
    knowsAbout: [...data.servicios.map(s => s.titulo), 'Refrigeradores', 'Aire acondicionado', 'Lavadoras y secadoras', 'Calefones y calefacción', 'Equipos comerciales de refrigeración'],
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Servicios ZÉROK', itemListElement: data.servicios.map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.titulo, description: s.resumen, provider: negocio, areaServed: areaServed(g) } })) }
  };
  const horario = openingHours(g);
  if (horario.length) business.openingHoursSpecification = horario;
  if (data.agenda) business.potentialAction = { '@type': 'ReserveAction', name: 'Agendar visita técnica', target: { '@type': 'EntryPoint', urlTemplate: new URL('/agendar/', origen).href, actionPlatform: ['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform'] }, result: { '@type': 'Thing', name: 'Visita técnica a domicilio' } };
  const sitio = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${origen}#sitio`, name: 'ZÉROK', alternateName: 'ZÉROK Refrigeración & Climatización Profesional', url: origen, inLanguage: 'es-CL', publisher: negocio };
  const list = [business, sitio];
  if (!rendered.status) list.push({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${canonical}#pagina`, url: canonical, name: rendered.title, description: rendered.description, inLanguage: 'es-CL', isPartOf: { '@id': `${origen}#sitio` }, about: negocio });
  if (rendered.servicio) list.push({
    '@context': 'https://schema.org', '@type': 'Service', '@id': `${canonical}#servicio`,
    name: rendered.servicio.titulo, description: rendered.servicio.resumen, serviceType: rendered.servicio.titulo,
    provider: negocio, url: canonical, areaServed: areaServed(g),
    ...(horario.length ? { openingHoursSpecification: horario } : {}),
    offers: { '@type': 'Offer', availability: 'https://schema.org/InStock', url: canonical }
  });
  if (rendered.post) list.push({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: rendered.post.titulo, description: rendered.post.extracto, datePublished: rendered.post.fecha, inLanguage: 'es-CL', author: negocio, publisher: negocio, isPartOf: { '@id': `${origen}#sitio` }, mainEntityOfPage: canonical, ...(rendered.post.foto ? { image: new URL(rendered.post.foto, origen).href } : {}) });
  if (new URL(canonical).pathname === '/' && data.faq.length) list.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: data.faq.map(p => ({ '@type': 'Question', name: p.pregunta, acceptedAnswer: { '@type': 'Answer', text: p.respuesta } })) });
  if (rendered.faq?.length) list.push({ '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${canonical}#faq`, mainEntity: rendered.faq.map(p => ({ '@type': 'Question', name: p.pregunta, acceptedAnswer: { '@type': 'Answer', text: p.respuesta } })) });
  if (new URL(canonical).pathname !== '/') {
    const migas = rendered.migas || [{ name: rendered.post?.titulo || rendered.title.split('|')[0].trim(), path: new URL(canonical).pathname }];
    list.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: origen },
      ...migas.map((miga, i) => ({ '@type': 'ListItem', position: i + 2, name: miga.name, item: new URL(miga.path, origen).href }))
    ] });
  }
  return JSON.stringify(list).replace(/</g, '\\u003c');
}

// Documento para motores de IA (GEO): el negocio explicado en markdown, desde los datos reales del panel.
export function llmsTxt(data, origen) {
  const g = data.general;
  const fallas = fallasActivas(data);
  const paginas = [
    ['Inicio', '/'], ['Servicios', '/servicios/'], ...data.servicios.map(s => [`Servicio: ${s.titulo}`, `/servicios/${s.id}/`]),
    ...(fallas.length ? [['Fallas atendidas', '/fallas/'], ...fallas.map(f => [`Falla: ${f.titulo}`, `/fallas/${f.id}/`])] : []),
    ['Cobertura a domicilio', '/cobertura/'], ['Preguntas frecuentes', '/preguntas-frecuentes/'],
    ...(data.agenda ? [['Agendar visita técnica', '/agendar/']] : []), ['Contacto', '/contacto/'],
    ...(data.productos.length ? [['Precios y productos', '/precios/']] : []), ...data.blog.map(p => [`Blog: ${p.titulo}`, `/blog/${p.slug}/`])
  ];
  const seccionFallas = fallas.length ? `## Fallas atendidas\n${fallas.map(f => `- ${f.titulo}: ${listaTexto(f.servicios.map(s => s.titulo))}`).join('\n')}\n\n` : '';
  return `# ZÉROK Refrigeración & Climatización Profesional

> Servicio técnico de refrigeración y climatización a domicilio en Osorno y sectores de la Región de Los Lagos, Chile. Se solicita la visita en línea eligiendo día y bloque horario de 1 hora, y el técnico confirma por teléfono.

## Datos del negocio
- Teléfono y WhatsApp: ${g.telefono}
- Horario: ${g.horarioConfirmado ? `lunes a viernes, de ${g.abre} a ${g.cierra}; sábado, de ${g.abre} a ${cierreSab(g)}` : 'atención de lunes a sábado'}
- Cobertura: ${g.cobertura.join(', ')} y sectores de la Región de Los Lagos
- Instagram: ${g.instagram}
${data.agenda ? `- Agenda en línea: ${new URL('/agendar/', origen).href}` : ''}

## Servicios
${data.servicios.map(s => `- ${s.titulo}: ${s.resumen}`).join('\n')}

${seccionFallas}## Páginas
${paginas.map(([t, p]) => `- [${t}](${new URL(p, origen).href})`).join('\n')}
`;
}
