import { PROJECTS, FILMS } from './data.js';
import { createMorph } from './morph.js';

const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const bySlug = Object.fromEntries(PROJECTS.map(p => [p.slug, p]));
const cover = p => (p.color[0] && p.color[0][2] > p.color[0][1] ? p.color[0] : p.color.find(i => i[2] > i[1]) || p.color[0])[0];

/* ---------- Fondo vivo ---------- */
import('./bg.js').then(m => m.mountBackground({ reduce })).catch(err => { console.warn('Fondo desactivado:', err); document.documentElement.classList.add('no-bg'); });

/* ---------- Sol y luna ---------- */
const root = document.documentElement, themeBtn = $('#themeBtn');
// Oscuro por defecto (la estética del sitio); el sol pasa a claro y se recuerda.
const currentTheme = () => root.dataset.mode === 'light' ? 'light' : 'dark';
function paintThemeBtn() {
  const t = currentTheme();
  themeBtn.setAttribute('aria-pressed', t === 'light');
  themeBtn.setAttribute('aria-label', t === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
  $('#themeColor').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  dispatchEvent(new CustomEvent('themechange', { detail: t }));
}
themeBtn.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  if (next === 'light') root.dataset.mode = 'light'; else delete root.dataset.mode;
  try { localStorage.setItem('aby-theme', next); } catch (e) {}
  paintThemeBtn();
});
paintThemeBtn();

/* ---------- Nav ---------- */
const nav = $('#nav');
const menuBtn = $('#menuBtn');
const onScroll = () => nav.classList.toggle('solid', scrollY > innerHeight * 0.6);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') !== 'true';
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Cerrar' : 'Menú';
  nav.classList.toggle('open', open);
});
$('#menu').addEventListener('click', e => {
  if (e.target.closest('a') && nav.classList.contains('open')) menuBtn.click();
});

/* ---------- Índice ---------- */
const index = $('#index');
PROJECTS.forEach((p, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button class="row" data-open="${p.slug}" aria-haspopup="dialog">
    <img class="th" src="img/t/${cover(p)}.webp" alt="" width="64" height="96" loading="lazy">
    <span class="n label">${String(i + 1).padStart(2, '0')}</span>
    <span class="t">${p.name}</span>
    <span class="y label">${p.year}</span>
    <span class="v label">${p.bw.length ? 'Color · B&W' : 'Color'}</span>
  </button>`;
  index.append(li);
});

/* Foto que sigue al cursor sobre el índice */
const peek = $('#peek'), peekImg = peek.firstElementChild;
let px = 0, py = 0, tx = 0, ty = 0, peekRaf = 0;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
index.addEventListener('pointerover', e => {
  const row = e.target.closest('.row'); if (!row || !finePointer.matches) return;
  const src = `img/t/${cover(bySlug[row.dataset.open])}.webp`;
  if (!peekImg.src.endsWith(src)) peekImg.src = src;
  if (!peek.classList.contains('on')) { px = tx = e.clientX + 28; py = ty = e.clientY - peek.offsetHeight / 2; peek.style.transform = `translate(${px}px,${py}px)`; }
  peek.classList.add('on');
});
index.addEventListener('pointerleave', () => peek.classList.remove('on'));
index.addEventListener('pointermove', e => {
  tx = e.clientX + 28; ty = e.clientY - peek.offsetHeight / 2;
  if (!peekRaf) peekRaf = requestAnimationFrame(movePeek);
});
function movePeek() {
  const k = reduce.matches ? 1 : 0.18;
  px += (tx - px) * k; py += (ty - py) * k;
  const maxX = innerWidth - peek.offsetWidth - 16;
  peek.style.transform = `translate(${Math.min(px, maxX)}px,${py}px)`;
  peekRaf = Math.abs(tx - px) + Math.abs(ty - py) > 0.5 ? requestAnimationFrame(movePeek) : 0;
}

/* ---------- Selección ---------- */
const picks = [
  ['emma', 'emma-04'],
  ['banda-guerrera', 'banda-guerrera-04'],
  ['woods', 'woods-02'],
  ['blair', 'blair-00'],
];
$('#sel').innerHTML = picks.map(([slug, img], i) => {
  const p = bySlug[slug];
  const meta = [...p.color, ...p.bw].find(x => x[0] === img);
  return `<a class="ph${i === 0 ? ' big' : ''}" data-glass href="#proyecto/${slug}" data-open="${slug}">
    <img src="img/g/${img}.webp" width="${meta[1]}" height="${meta[2]}" alt="${p.name}, ${p.year}" loading="lazy">
    <span class="cap label">${p.name}, ${p.year}</span></a>`;
}).join('') + `<a class="tile" href="#index"><b>Todos</b><span class="label">Ver proyectos</span></a>`;
import('./featured.js').then(m => m.mountFeatured($('#sel'), reduce)).catch(err => console.warn('Vidrio desactivado:', err));

/* ---------- Proyecto (dialog) ---------- */
const dlg = $('#proj'), gal = $('#gal'), toggle = $('#pToggle');
let current = null, version = 'color', opener = null;
function renderGallery() {
  const p = bySlug[current];
  const list = version === 'bw' && p.bw.length ? p.bw : p.color;
  gal.innerHTML = list.map(([f, w, h], i) =>
    `<figure><img src="img/g/${f}.webp" width="${w}" height="${h}" alt="${p.name}, ${version === 'bw' ? 'B&W' : 'color'}, foto ${i + 1} de ${list.length}" ${i > 2 ? 'loading="lazy"' : ''}></figure>`).join('');
  toggle.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === version));
}
export function openProject(slug, from) {
  const p = bySlug[slug]; if (!p) return;
  current = slug; version = 'color';
  $('#pTitle').textContent = p.name;
  $('#pKind').textContent = String(p.year);
  toggle.hidden = !p.bw.length;
  const i = PROJECTS.indexOf(p), next = PROJECTS[(i + 1) % PROJECTS.length];
  $('#pNextT').textContent = next.name;
  $('#pNext').dataset.slug = next.slug;
  renderGallery();
  if (!dlg.open) { opener = from || document.activeElement; dlg.showModal(); document.documentElement.style.overflow = 'hidden'; }
  dlg.scrollTop = 0;
  $('#pClose').focus();
  history.replaceState(null, '', `#proyecto/${slug}`);
}
function closeProject() { dlg.close(); }
dlg.addEventListener('close', () => {
  document.documentElement.style.overflow = '';
  history.replaceState(null, '', location.pathname + location.search);
  opener && opener.focus && opener.focus({ preventScroll: true });
});
$('#pClose').addEventListener('click', closeProject);
$('#pNext').addEventListener('click', e => openProject(e.currentTarget.dataset.slug));
toggle.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.v === version) return;
  version = b.dataset.v; renderGallery();
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-open]'); if (!t) return;
  e.preventDefault(); openProject(t.dataset.open, t);
});
window.__openProject = openProject;
const fromHash = () => { const m = location.hash.match(/^#proyecto\/([\w-]+)/); if (m) openProject(m[1]); };
addEventListener('hashchange', fromHash); fromHash();

/* ---------- Bandas que corren ---------- */
{
  const fill = (el, words) => { const once = words.map(w => `<span>${w}</span>`).join(''); el.innerHTML = once + once; };
  fill($('#band1'), PROJECTS.map(p => p.name));
  fill($('#band2'), FILMS.map(f => f.title));
}

/* ---------- Videografía ---------- */
const films = $('#films'), vid = $('#vid'), vFrame = $('#vFrame');
let vOpener = null;
films.innerHTML = FILMS.map((f, i) => `<li><button class="film" data-film="${i}" aria-haspopup="dialog">
  <span class="ft">${f.title}</span><span class="fr label">Área: ${f.area}</span></button></li>`).join('');
function openFilm(i, from) {
  const f = FILMS[i]; if (!f) return;
  $('#vTitle').textContent = f.title;
  $('#vArea').textContent = `Área: ${f.area}`;
  vFrame.replaceChildren();
  if (f.src) {
    const v = document.createElement('video');
    v.src = f.src; v.controls = true; v.playsInline = true; v.preload = 'metadata';
    vFrame.append(v);
  } else {
    // Espacio reservado: acá se inserta el video cuando llegue el archivo.
    vFrame.innerHTML = '<div class="v-empty" data-empty><i aria-hidden="true"></i></div>';
  }
  vOpener = from || document.activeElement;
  vid.showModal(); $('#vClose').focus();
}
films.addEventListener('click', e => { const b = e.target.closest('[data-film]'); if (b) openFilm(+b.dataset.film, b); });
$('#vClose').addEventListener('click', () => vid.close());
vid.addEventListener('click', e => { if (e.target === vid) vid.close(); });
vid.addEventListener('close', () => { vFrame.querySelector('video')?.pause(); vFrame.replaceChildren(); vOpener?.focus?.({ preventScroll: true }); });

/* ---------- Entrada del hero (una vez) ---------- */
if (!reduce.matches && document.documentElement.animate) {
  const e = { easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' };
  $('[data-enter]').animate([{ opacity: 0, transform: 'translateY(4vh)', filter: 'blur(14px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { ...e, duration: 1400, delay: 150 });
  $('[data-enter-sub]').animate([{ opacity: 0, transform: 'translateY(1.2vh)' }, { opacity: 1, transform: 'none' }], { ...e, duration: 900, delay: 850 });
  $('[data-enter-foot]').animate([{ opacity: 0 }, { opacity: 1 }], { ...e, duration: 900, delay: 1100 });
  nav.animate([{ opacity: 0, transform: 'translateY(-1.2vh)' }, { opacity: 1, transform: 'none' }], { ...e, duration: 900, delay: 700 });
}

/* ---------- Luz lila dentro de "Abril Paz" ---------- */
{
  const ink = $('.wordmark .ink'), heroEl = $('#hero');
  let mx = 50, my = 60, tx = 50, ty = 60, last = 0, wRaf = 0, t0 = performance.now();
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  heroEl.addEventListener('pointermove', e => {
    if (!fine.matches) return;
    const r = ink.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100; last = performance.now();
  }, { passive: true });
  function glow(now) {
    // sin cursor: la luz pasea despacio por las letras
    if (now - last > 2500) { const k = (now - t0) / 1000; tx = 50 + Math.sin(k * 0.35) * 42; ty = 58 + Math.sin(k * 0.6) * 22; }
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    ink.style.setProperty('--mx', mx.toFixed(2) + '%'); ink.style.setProperty('--my', my.toFixed(2) + '%');
    wRaf = requestAnimationFrame(glow);
  }
  const startGlow = () => { if (!wRaf && !reduce.matches) wRaf = requestAnimationFrame(glow); };
  const stopGlow = () => { cancelAnimationFrame(wRaf); wRaf = 0; };
  new IntersectionObserver(([en]) => en.isIntersecting ? startGlow() : stopGlow()).observe(heroEl);
  reduce.addEventListener('change', () => reduce.matches ? stopGlow() : startGlow());
}

/* ---------- Texto que muta letra por letra ---------- */
const hero = $('#hero');
const morph = createMorph($('#morph'), ['Fotografía', 'Videografía'], { interval: 3200, reduce });
new IntersectionObserver(([en]) => en.isIntersecting ? morph.play() : morph.pause()).observe(hero);

/* ---------- El momento 3D ---------- */
// Las copias: una por proyecto y versión, intercaladas para alternar color y B&N.
const prints = [
  ['emma', 'emma-04'], ['croma', 'bw-03'], ['banda-guerrera', 'banda-guerrera-01'], ['caracterizacion', 'caracterizacion-03'],
  ['abril-olivera', 'abril-03'], ['planeadores', 'bw-planeadores-03'], ['woods', 'woods-03'], ['blair', 'blair-00'],
  ['croma', 'croma-05'], ['emma', 'bw-emma-00'], ['caracterizacion', 'caracterizacion-01'], ['banda-guerrera', 'banda-guerrera-06'],
  ['planeadores', 'planeadores-03'], ['abril-olivera', 'abril-07'], ['woods', 'woods-01'], ['croma', 'croma-07'],
  ['emma', 'emma-07'], ['blair', 'blair-02'], ['planeadores', 'planeadores-01'], ['croma', 'bw-06'],
  ['abril-olivera', 'abril-01'], ['banda-guerrera', 'banda-guerrera-03'], ['emma', 'emma-02'], ['woods', 'woods-02'],
];
const strip = $('#strip');
const showFallback = () => {
  hero.classList.add('no-gl');
  strip.innerHTML = prints.slice(0, 7).map(([, f]) => `<img src="img/t/${f}.webp" alt="">`).join('');
};
import('./scene.js')
  .then(m => m.mountScene({ canvas: $('#gl'), hero, tag: $('#tag'), prints, bySlug, reduce, onOpen: s => openProject(s) }))
  .then(ok => { if (!ok) showFallback(); })
  .catch(err => { console.warn('3D desactivado:', err); showFallback(); });

/* ---------- El hilo que recorre la página ---------- */
import('./about.js').then(m => m.mountAbout()).catch(err => console.warn('Sobre mí:', err));
import('./thread.js').then(m => m.mountThread({ reduce })).catch(err => console.warn('Hilo desactivado:', err));
