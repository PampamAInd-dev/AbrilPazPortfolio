// Fotos destacadas a través de vidrio acanalado (Paper Shaders, la librería de Liquid Logo).
// Al entrar en pantalla cada foto "se revela": el vidrio se aclara de a una.
// Al pasar el cursor el vidrio vuelve apenas, como un reflejo. Con movimiento reducido, sin efecto.
import { ShaderMount, flutedGlassFragmentShader, getShaderColorFromString, GlassDistortionShapes, GlassGridShapes, ShaderFitOptions } from './vendor/paper-shaders.min.js';

const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });

export function mountFeatured(root, reduce) {
  if (reduce.matches) return;
  const tiles = [...root.querySelectorAll('.ph[data-glass]')];
  const mounts = new Map();
  const base = {
    u_colorBack: getShaderColorFromString('#00000000'),
    u_colorShadow: getShaderColorFromString('#08071a'),
    u_colorHighlight: getShaderColorFromString('#ffffff'),
    u_shadows: 0.2, u_size: 0.62, u_angle: 0, u_shift: 0, u_blur: 0.08, u_edges: 0.25, u_stretch: 0,
    u_distortionShape: GlassDistortionShapes.prism, u_highlights: 0.08, u_shape: GlassGridShapes.lines,
    u_marginLeft: 0, u_marginRight: 0, u_marginTop: 0, u_marginBottom: 0, u_grainMixer: 0, u_grainOverlay: 0.04,
    u_fit: ShaderFitOptions.cover, u_scale: 1, u_rotation: 0, u_originX: 0.5, u_originY: 0.5,
    u_offsetX: 0, u_offsetY: 0, u_worldWidth: 0, u_worldHeight: 0,
  };

  // Anima la distorsión de `from` a `to`. Solo se dibuja mientras cambia: nada corre en reposo.
  function tween(m, to, ms) {
    cancelAnimationFrame(m.raf);
    const from = m.d, t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      m.d = from + (to - from) * e;
      m.mount.setUniforms({ u_distortion: m.d, u_blur: m.d * 0.12, u_highlights: m.d * 0.12, u_shadows: m.d * 0.35, u_edges: m.d * 0.3 });
      // En reposo se ve la foto original, nítida; el vidrio solo aparece mientras se mueve.
      m.host.style.opacity = m.d < 0.004 ? 0 : 1;
      if (k < 1) m.raf = requestAnimationFrame(step);
    };
    m.raf = requestAnimationFrame(step);
  }

  async function init(tile, i) {
    const img = tile.querySelector('img');
    const host = document.createElement('div');
    host.className = 'glass'; host.setAttribute('aria-hidden', 'true');
    tile.insertBefore(host, img.nextSibling);
    try {
      const im = await loadImg(img.currentSrc || img.src);
      const mount = new ShaderMount(host, flutedGlassFragmentShader, { ...base, u_image: im, u_distortion: 1 }, undefined, 0, 0, 1.5);
      const m = { mount, host, d: 1, raf: 0 };
      mounts.set(tile, m);
      tile.classList.add('glassed');
      setTimeout(() => tween(m, 0, 1600), 180 + i * 220);
      tile.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tween(m, 0.32, 650); });
      tile.addEventListener('pointerleave', () => tween(m, 0, 900));
      tile.addEventListener('focus', () => tween(m, 0.32, 650));
      tile.addEventListener('blur', () => tween(m, 0, 900));
    } catch (e) { host.remove(); }
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      init(en.target, tiles.indexOf(en.target) % 4);
    });
  }, { threshold: 0.35 });
  tiles.forEach(t => io.observe(t));
  window.__glass = mounts;
  reduce.addEventListener('change', () => { if (reduce.matches) mounts.forEach(m => { cancelAnimationFrame(m.raf); m.mount.setUniforms({ u_distortion: 0 }); }); });
}
