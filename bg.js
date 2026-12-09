// Fondo vivo: un gradiente de malla (Paper Shaders) con los colores de luz de escenario de las fotos.
// Un solo canvas fijo detrás de todo; se mueve lento, nítido y sin grano. Con movimiento reducido queda quieto.
import { ShaderMount, meshGradientFragmentShader, getShaderColorFromString, ShaderFitOptions } from './vendor/paper-shaders.min.js';

const PALETTES = {
  dark: ['#07061a', '#24137a', '#1530c4', '#3b1d9e', '#6a4be0', '#0a0820'],
  light: ['#f4f4f7', '#b9a6ff', '#f4f4f7', '#8fa6ff', '#e9e4ff', '#f4f4f7'],
};

export function mountBackground({ reduce }) {
  const host = document.createElement('div');
  host.id = 'bg'; host.setAttribute('aria-hidden', 'true');
  document.body.prepend(host);
  const theme = () => (document.documentElement.dataset.mode === 'light' ? 'light' : 'dark');
  const colors = t => PALETTES[t].map(getShaderColorFromString);
  let mount;
  try {
    mount = new ShaderMount(host, meshGradientFragmentShader, {
      u_colors: colors(theme()), u_colorsCount: PALETTES.dark.length,
      u_distortion: 0.6, u_swirl: 0.2, u_grainMixer: 0, u_grainOverlay: 0,
      u_fit: ShaderFitOptions.cover, u_scale: 1, u_rotation: 0, u_originX: 0.5, u_originY: 0.5,
      u_offsetX: 0, u_offsetY: 0, u_worldWidth: 0, u_worldHeight: 0,
    }, undefined, reduce.matches ? 0 : 0.22, 1200, 1, 1920 * 1200);
  } catch (e) { host.remove(); document.documentElement.classList.add('no-bg'); return null; }
  document.documentElement.classList.add('has-bg');
  addEventListener('themechange', () => mount.setUniforms({ u_colors: colors(theme()) }));
  reduce.addEventListener('change', () => mount.setSpeed(reduce.matches ? 0 : 0.22));
  document.addEventListener('visibilitychange', () => mount.setSpeed(document.hidden || reduce.matches ? 0 : 0.22));
  window.__bg = mount;
  return mount;
}
