// Sobre mí como relato: cada capítulo trae su foto al escenario fijo y se enciende al pasar.
import { PROJECTS, FILMS } from './data.js';

export function mountAbout() {
  const story = document.getElementById('story');
  if (!story) return;
  const chs = [...story.querySelectorAll('.ch')];
  const pics = [...story.querySelectorAll('.stage .ph')];
  const cap = document.getElementById('stageCap');
  const count = document.getElementById('chCount');
  const years = PROJECTS.map(p => p.year);
  document.getElementById('nums').innerHTML = [
    [PROJECTS.length, 'proyectos de foto'],
    [FILMS.length, 'cortos y videos'],
    [`${Math.min(...years)}—${String(Math.max(...years)).slice(2)}`, 'de recorrido'],
  ].map(([n, t]) => `<div><dt>${n}</dt><dd class="label">${t}</dd></div>`).join('');

  let cur = -1;
  const set = i => {
    if (i === cur) return; cur = i;
    chs.forEach((c, j) => { c.classList.toggle('on', j === i); c.classList.toggle('seen', j < i); });
    pics.forEach((p, j) => p.classList.toggle('on', j === i));
    cap.textContent = chs[i].dataset.cap;
    if (count) count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(chs.length).padStart(2, '0')}`;
  };
  let raf = 0;
  const update = () => {
    raf = 0;
    const line = innerHeight * 0.55;
    let i = 0;
    chs.forEach((c, j) => { if (c.getBoundingClientRect().top < line) i = j; });
    set(i);
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  addEventListener('resize', update);
  update();
  window.__about = { get cur() { return cur; } };
}
