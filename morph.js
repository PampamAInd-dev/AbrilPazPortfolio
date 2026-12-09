// Texto que muta letra por letra: las letras compartidas se deslizan a su nuevo lugar,
// las que sobran se van y las nuevas entran. Alternativa libre a "Text Morph" de React Bits Pro,
// sin React ni licencia: solo Web Animations API.
export function createMorph(el, words, { interval = 2600, reduce } = {}) {
  let i = 0, timer = 0, playing = false;
  el.style.display = 'inline-block';
  el.style.position = 'relative';
  el.style.whiteSpace = 'pre';
  const spans = w => [...w].map(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.display = 'inline-block'; return s; });
  el.replaceChildren(...spans(words[0]));

  function to(word) {
    const oldSpans = [...el.children];
    const host = el.getBoundingClientRect();
    const oldRects = oldSpans.map(s => s.getBoundingClientRect());
    const oldW = host.width;
    const next = spans(word);
    el.replaceChildren(...next);
    if (reduce && reduce.matches) return;
    const newW = el.getBoundingClientRect().width;
    const used = new Set();
    const D = 700, ease = 'cubic-bezier(.2,.8,.2,1)';
    next.forEach((s, k) => {
      const r = s.getBoundingClientRect();
      // la letra igual más cercana que no se usó
      let best = -1, bd = Infinity;
      oldSpans.forEach((o, j) => {
        if (used.has(j) || o.textContent !== s.textContent) return;
        const d = Math.abs(j / Math.max(1, oldSpans.length - 1) - k / Math.max(1, next.length - 1));
        if (d < bd) { bd = d; best = j; }
      });
      if (best >= 0) {
        used.add(best);
        const dx = oldRects[best].left - r.left;
        s.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: D, easing: ease });
      } else {
        s.animate([{ opacity: 0, transform: 'translateY(.35em)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
          { duration: D * 0.8, delay: 120 + k * 24, easing: ease, fill: 'backwards' });
      }
    });
    oldSpans.forEach((o, j) => {
      if (used.has(j)) return;
      const ghost = o.cloneNode(true);
      Object.assign(ghost.style, { position: 'absolute', left: `${oldRects[j].left - host.left}px`, top: 0, pointerEvents: 'none' });
      el.append(ghost);
      ghost.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(-.35em)', filter: 'blur(6px)' }],
        { duration: D * 0.55, easing: ease, fill: 'forwards' }).onfinish = () => ghost.remove();
    });
    el.animate([{ width: `${oldW}px` }, { width: `${newW}px` }], { duration: D, easing: ease });
  }
  const tick = () => { i = (i + 1) % words.length; to(words[i]); timer = setTimeout(tick, interval); };
  return {
    play() { if (playing || (reduce && reduce.matches)) return; playing = true; timer = setTimeout(tick, interval); },
    pause() { playing = false; clearTimeout(timer); },
    to,
  };
}
