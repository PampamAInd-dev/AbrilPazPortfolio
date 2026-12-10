// El hilo, v8: un recorrido con paradas. Baja por el margen como una línea de subte; en cada
// sección hay una parada numerada que se enciende y de ella nace la línea del título. En Sobre mí
// el hilo se mete en el relato y marca cada capítulo; al final entra en la flecha de "Escribime".
// La punta es el punto lila. Con movimiento reducido queda dibujado entero y quieto.
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };

export function mountThread({ reduce }) {
  const svg = el('svg', { id: 'thread', 'aria-hidden': 'true' });
  const defs = el('defs');
  const grad = el('linearGradient', { id: 'threadGrad', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0 });
  ['--g1', '--g2', '--g3', '--g2', '--g1', '--g2', '--g3'].forEach((v, i, a) => {
    const st = el('stop', { offset: i / (a.length - 1) }); st.style.stopColor = `var(${v})`; grad.append(st);
  });
  const blur = el('filter', { id: 'threadGlow', x: '-50%', y: '-50%', width: '200%', height: '200%' });
  blur.append(el('feGaussianBlur', { stdDeviation: 5 }));
  defs.append(grad, blur); svg.append(defs);
  const glow = el('path', { class: 'glow' });
  const rail = el('path', { class: 'rail' });          // el recorrido entero, apenas visible
  const path = el('path', { class: 'line' });
  const stops = el('g', { class: 'stops' });
  const tip = el('circle', { r: 4.5, class: 'tip' });
  svg.append(rail, glow, path, stops, tip);
  // En el celular el trazo no se redibuja: la línea entera queda pintada una sola vez en su propia
  // capa y se va destapando con una caja que crece (mucho más liviano para Safari en iPhone).
  const lite = matchMedia('(max-width:760px),(pointer:coarse)');
  const clip = document.createElement('div'); clip.id = 'threadClip'; clip.setAttribute('aria-hidden', 'true');
  const svg2 = el('svg'); const path2 = el('path', { class: 'line' }); svg2.append(path2); clip.append(svg2);
  document.body.prepend(clip, svg);
  const setLite = () => document.documentElement.classList.toggle('thread-lite', lite.matches);
  setLite(); lite.addEventListener('change', () => { setLite(); shownY = null; queue(); });
  let shownY = null;
  document.documentElement.classList.add('has-thread');

  const sections = ['trabajo', 'video', 'sobre', 'contacto'].map(id => document.getElementById(id));
  const navLinks = [...document.querySelectorAll('#menu a')];
  let samples = [], total = 0, crossings = [], nodes = [], raf = 0;

  const docY = e => e.getBoundingClientRect().top + scrollY;
  const docX = e => e.getBoundingClientRect().left + scrollX;

  function build() {
    const W = document.documentElement.clientWidth;
    svg.style.height = '0px';
    const H = document.documentElement.scrollHeight;
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.style.height = H + 'px';
    grad.setAttribute('y2', H);
    const wrap = document.querySelector('#trabajo .wrap');
    const g = parseFloat(getComputedStyle(wrap).paddingLeft) || 20;
    const left = Math.max(10, docX(wrap) + g / 2);
    const big = g >= 44;                                  // con margen ancho las paradas llevan número
    const R = big ? 13 : 5, r2 = big ? 6 : 4;
    document.documentElement.style.setProperty('--stop-x', `${left + R - docX(wrap) - g}px`);

    crossings = sections.map(s => {
      const head = s.querySelector('.head');
      if (head) return docY(head) + head.offsetHeight;
      const first = s.querySelector('.story');
      return docY(first) - 28;
    });

    nodes = [];
    const hero = document.getElementById('hero');
    let x = left, y = docY(hero) + hero.offsetHeight - 12;
    let d = `M${x},${y}`;
    const line = y2 => { d += `L${x},${y2}`; y = y2; };
    
    sections.forEach((s, i) => {
      line(crossings[i]);
      nodes.push({ x, y, r: R, n: String(i + 1).padStart(2, '0'), big, sec: i });
      if (s.id !== 'sobre') return;
      // Sobre mí: el hilo entra al relato y pasa por cada capítulo
      const chs = [...s.querySelectorAll('.ch')];
      const stage = s.querySelector('.stage');
      const wide = stage && stage.offsetParent !== null;
      const cx = wide ? docX(s.querySelector('.chapters')) - Math.min(40, g * 0.7) : left;
      const rr = Math.min(28, g / 2);
      const turn = (x2, yy) => {                         // tramo horizontal con curvas redondeadas
        const dir = x2 > x ? 1 : -1;
        line(yy - rr); d += `Q${x},${yy} ${x + dir * rr},${yy}L${x2 - dir * rr},${yy}Q${x2},${yy} ${x2},${yy + rr}`;
        x = x2; y = yy + rr;
      };
      // sigue la línea del título hasta la columna del relato y baja por los capítulos
      if (cx !== x) { d += `L${cx - rr},${y}Q${cx},${y} ${cx},${y + rr}`; x = cx; y += rr; }
      chs.forEach((c, j) => {
        const k = c.querySelector('.k');
        line(docY(k) + k.offsetHeight / 2);
        nodes.push({ x, y, r: r2, chapter: j });
      });
      if (x !== left) turn(left, docY(s) + s.offsetHeight - 36);
    });

    // Final: baja por el margen, dobla por debajo de "Escribime" (sin tocar las letras)
    // y termina justo debajo de la flecha.
    const mail = document.getElementById('mailLink');
    const arrow = mail.querySelector('em');
    const mr = mail.getBoundingClientRect(), ar = arrow.getBoundingClientRect();
    const rr = Math.min(28, g / 2);
    const ty = mr.bottom + scrollY + 14, tx = ar.left + scrollX + ar.width / 2;
    line(ty - rr);
    d += `Q${x},${ty} ${x + rr},${ty}L${tx},${ty}`;
    [path, glow, rail, path2].forEach(p => p.setAttribute('d', d));
    svg2.setAttribute('width', W); svg2.setAttribute('height', H); svg2.style.height = H + 'px';

    stops.replaceChildren(...nodes.map(n => {
      const gEl = el('g', { class: n.chapter != null ? 'stop ch' : 'stop', transform: `translate(${n.x},${n.y})` });
      gEl.append(el('circle', { r: n.r }));
      if (n.big && n.n) { const t = el('text', { 'text-anchor': 'middle', dy: '0.35em' }); t.textContent = n.n; gEl.append(t); }
      n.el = gEl; return gEl;
    }));

    total = path.getTotalLength();
    [path, glow].forEach(p => { p.style.strokeDasharray = `${total} ${total}`; });
    samples = [];
    for (let l = 0; l <= total; l += 6) { const p = path.getPointAtLength(l); samples.push([l, p.x, p.y]); }
    const end = path.getPointAtLength(total); samples.push([total, end.x, end.y]);
    update();
  }

  // Largo del hilo para una altura dada: la última muestra que todavía está por encima.
  function lengthAt(yTarget) {
    let lo = 0, hi = samples.length - 1;
    if (yTarget <= samples[0][2]) return 0;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (samples[mid][2] <= yTarget) lo = mid; else hi = mid - 1; }
    while (lo + 1 < samples.length && Math.abs(samples[lo + 1][2] - samples[lo][2]) < 0.5 && samples[lo + 1][2] <= yTarget + 0.5) lo++;
    return samples[lo];
  }

  function update() {
    raf = 0;
    if (!samples.length) return;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const last = samples[samples.length - 1];
    let s = reduce.matches || atEnd ? last : lengthAt(scrollY + innerHeight * 0.62);
    if (lite.matches) {
      // la punta sigue al scroll con un poco de suavizado, así no salta con la inercia del iPhone
      const ty = s ? s[2] : samples[0][2] - 1;
      if (shownY == null || reduce.matches || Math.abs(ty - shownY) > 1500) shownY = ty;
      else shownY += (ty - shownY) * 0.28;
      if (Math.abs(ty - shownY) > 0.5) raf = requestAnimationFrame(update); else shownY = ty;
      if (shownY !== ty) s = shownY < samples[0][2] ? null : lengthAt(shownY);
      clip.style.height = s ? `${Math.round(s === last ? s[2] + 6 : s[2])}px` : '0px';
    }
    if (!s) { path.style.strokeDashoffset = glow.style.strokeDashoffset = total; tip.style.opacity = 0; nodes.forEach(n => n.el.classList.remove('on')); return; }
    if (!lite.matches) path.style.strokeDashoffset = glow.style.strokeDashoffset = total - s[0];
    tip.setAttribute('cx', s[1]); tip.setAttribute('cy', s[2]);
    tip.style.opacity = s[0] > 0 ? 1 : 0;
    nodes.forEach(n => n.el.classList.toggle('on', s[2] >= n.y - 1));
    let cur = -1;
    crossings.forEach((cy, i) => { if (s[2] >= cy - 1) cur = i; });
    sections.forEach((sec, i) => sec.classList.toggle('reached', i <= cur));
    const id = cur >= 0 ? sections[cur].id : '';
    navLinks.forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }

  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  let t = 0;
  const rebuild = () => { clearTimeout(t); t = setTimeout(build, 120); };
  let lastBH = 0;
  new ResizeObserver(() => { const bh = document.body.offsetHeight; if (Math.abs(bh - lastBH) > 1) { lastBH = bh; rebuild(); } }).observe(document.body);
  // En el celular la barra del navegador cambia el alto al scrollear: solo rearmar si cambia el ancho.
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; rebuild(); } });
  document.fonts && document.fonts.ready.then(rebuild);
  reduce.addEventListener('change', update);
  build();
  window.__thread = { path, tip, get total() { return total; }, get nodes() { return nodes; }, lengthAt };
}
