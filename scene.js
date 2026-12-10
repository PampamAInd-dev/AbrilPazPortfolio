// El único momento WebGL del sitio: una batea de vinilos con las fotos de Aby como tapas.
// Las que están cerca del cursor suben en una ola con resorte, como cuando se saca un disco
// para mirarlo, y el vinilo asoma por arriba de la funda.
import * as THREE from 'three';

export async function mountScene({ canvas, hero, tag, prints, bySlug, reduce, onOpen }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
  const look = new THREE.Vector3(-1.3, 0.05, -0.6);

  // Luz de escenario: llave cálida, contraluz frío, poca ambiente.
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x141018, 0.55));
  const key = new THREE.DirectionalLight(0xfff1df, 2.3); key.position.set(-4, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb7a6ff, 1.2); rim.position.set(6, 3, -4); scene.add(rim);
  const tally = new THREE.PointLight(0xb98cff, 4, 6, 2); tally.position.set(2.6, -0.2, 1.6); scene.add(tally);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x1b1830, roughness: 0.8 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x24203c, roughness: 0.75 });

  // El disco: surcos finos y etiqueta lila.
  const discCanvas = document.createElement('canvas'); discCanvas.width = discCanvas.height = 512;
  { const g = discCanvas.getContext('2d'), c = 256;
    g.fillStyle = '#17142a'; g.beginPath(); g.arc(c, c, 256, 0, Math.PI * 2); g.fill();
    for (let r = 250; r > 96; r -= 3) { g.strokeStyle = `rgba(200,190,255,${0.06 + (r % 9 === 0 ? 0.08 : 0)})`; g.lineWidth = 1; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); }
    const lg = g.createLinearGradient(c - 90, c - 90, c + 90, c + 90); lg.addColorStop(0, '#b69aff'); lg.addColorStop(0.5, '#7a5cff'); lg.addColorStop(1, '#4a6dff');
    g.fillStyle = lg; g.beginPath(); g.arc(c, c, 90, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#17142a'; g.beginPath(); g.arc(c, c, 8, 0, Math.PI * 2); g.fill();
    // reflejo de luz cruzando los surcos
    const cg = g.createConicGradient(0.6, c, c);
    [[0, 0], [0.08, 0.22], [0.16, 0], [0.5, 0], [0.58, 0.16], [0.66, 0], [1, 0]].forEach(([o, a]) => cg.addColorStop(o, `rgba(190,170,255,${a})`));
    g.globalCompositeOperation = 'lighter'; g.fillStyle = cg; g.beginPath(); g.arc(c, c, 252, 0, Math.PI * 2); g.arc(c, c, 92, 0, Math.PI * 2, true); g.fill(); }
  const discTex = new THREE.CanvasTexture(discCanvas); discTex.colorSpace = THREE.SRGBColorSpace;
  const discMat = new THREE.MeshPhysicalMaterial({ map: discTex, emissive: 0xffffff, emissiveMap: discTex, emissiveIntensity: 0.35, transparent: true, alphaTest: 0.5, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 });
  const discGeo = new THREE.CircleGeometry(0.53, 64);

  // Funda cuadrada de vinilo, con la foto a sangre.
  const W = 1.15, H = 1.15, T = 0.03;
  const geo = new THREE.BoxGeometry(W, H, T);
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  async function printTexture(file) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#1b1830'; g.fillRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    try {
      const im = await loadImg(`img/t/${file}.webp`);
      const b = 0, bw = 512, bh = 512;
      const s = Math.max(bw / im.width, bh / im.height);
      const sw = bw / s, sh = bh / s;
      g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, b, b, bw, bh);
      tex.needsUpdate = true;
      // brillo de funda: un reflejo suave en diagonal
      const gl = g.createLinearGradient(0, 0, 512, 512);
      gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(0.35, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, 512, 512);
      tex.needsUpdate = true;
    } catch (e) { /* queda la funda lisa */ }
    return tex;
  }

  const N = prints.length;
  const books = [];
  const textures = await Promise.all(prints.map(([, f]) => printTexture(f)));
  for (let i = 0; i < N; i++) {
    const front = new THREE.MeshPhysicalMaterial({ map: textures[i], emissive: 0xffffff, emissiveMap: textures[i], emissiveIntensity: 0.42, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.4 });
    const mesh = new THREE.Mesh(geo, [edgeMat, edgeMat, edgeMat, edgeMat, front, backMat]);
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.z = -T / 2 - 0.004;                    // detrás de la tapa, dentro de la funda
    disc.rotation.z = i * 0.7;
    mesh.add(disc);
    const group = new THREE.Group();
    group.position.set(1.6 - i * 0.42, -1.3, 0.9 - i * 0.19);
    group.rotation.y = 0.34;
    group.rotation.x = -0.1;                             // apoyados hacia atrás, como en la batea
    group.rotation.z = Math.sin(i * 12.9898) * 0.02;
    group.add(mesh); scene.add(group);
    mesh.userData = { i, slug: prints[i][0] };
    books.push({ mesh, group, disc, y: -3, vy: 0, z: 0, vz: 0, lift: 0 });
  }

  // Tamaño y cámara
  const isPhone = () => innerWidth < innerHeight || innerWidth <= 760;
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = isPhone() ? 25 : 16.5;                 // en el celular las fundas van más grandes
    if (isPhone()) { camera.position.set(4.0, 2.2, 8.8); camera.lookAt(look.x + 1.0, look.y - 1.05, look.z + 0.2); } else { camera.position.set(3.6, 2.15, 7.4); camera.lookAt(look.x + 0.35, look.y - 0.5, look.z); }
    camera.updateProjectionMatrix();
    if (!running) render();
  }

  // Puntero
  const pointer = { x: -1e4, y: -1e4, inside: false, last: -1e4 };
  const coarse = matchMedia('(pointer: coarse)');
  const onMove = e => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    pointer.inside = pointer.y >= 0 && pointer.y <= r.height; pointer.last = performance.now();
    if (e.pointerType === 'mouse') hover(e);
  };
  addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.inside = false; hideTag(); });
  addEventListener('blur', () => { pointer.inside = false; hideTag(); });

  // Hover y clic: la copia bajo el cursor muestra su proyecto y abre la galería.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered = null;
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(books.map(b => b.mesh), false)[0];
    return hit ? hit.object : null;
  }
  function hideTag() { tag.classList.remove('on'); canvas.style.cursor = ''; hovered = null; }
  function hover(e) {
    if (e.target !== canvas) { if (hovered) hideTag(); return; }
    const m = pick(e);
    if (!m) { if (hovered) hideTag(); return; }
    hovered = m;
    const p = bySlug[m.userData.slug];
    tag.textContent = `${p.name} · ${p.year}`;
    tag.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 16}px)`;
    tag.classList.add('on'); canvas.style.cursor = 'pointer';
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('click', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    const m = pick(e); if (m) { hideTag(); onOpen(m.userData.slug); }
  });

  // Animación
  const K = 70, C = 12.5, v3 = new THREE.Vector3();
  const clock = new THREE.Clock();
  let t = 0, running = false, raf = 0, visible = true;
  const screenOf = b => { v3.set(0, 0.1, 0); b.mesh.localToWorld(v3); v3.project(camera);
    return [(v3.x + 1) / 2 * canvas.clientWidth, (1 - v3.y) / 2 * canvas.clientHeight]; };

  function step() {
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const s = Math.max(w, h) * 0.085;
    let cx = pointer.x, cy = pointer.y, active = pointer.inside && document.hasFocus();
    // En táctil o tras 4 s quieto, un cursor virtual recorre la fila.
    if (coarse.matches || performance.now() - pointer.last > 4000) {
      const u = (Math.sin(t * 0.45) + 1) / 2;
      const a = screenOf(books[N - 4]), b = screenOf(books[1]);
      cx = a[0] + (b[0] - a[0]) * u; cy = a[1] + (b[1] - a[1]) * u; active = true;
    }
    for (let i = 0; i < N; i++) {
      const b = books[i];
      const [sx, sy] = screenOf(b);
      const inf = active ? Math.exp(-((sx - cx) ** 2 + ((sy - cy) * 0.55) ** 2) / (s * s)) : 0;
      const started = t > 0.25 + (N - i) * 0.035;
      const target = started ? 1.0 * inf + (b.mesh === hovered ? 0.14 : 0) : -3;
      const tz = started ? target * 0.35 : 0;
      const hs = dt / 4;
      for (let k = 0; k < 4; k++) {
        b.vy += ((target - b.y) * K - b.vy * C) * hs; b.y += b.vy * hs;
        b.vz += ((tz - b.z) * K - b.vz * C) * hs; b.z += b.vz * hs;
      }
      b.mesh.position.y = b.y; b.mesh.position.z = b.z;
      b.mesh.rotation.x = -b.vy * 0.012;
      // el vinilo asoma por arriba de la funda a medida que sube, y gira apenas
      const up = Math.max(0, b.y);
      b.disc.position.y = up * 0.42; b.disc.rotation.z += dt * up * 0.8;
    }
    render();
    raf = requestAnimationFrame(step);
  }
  const render = () => renderer.render(scene, camera);
  function start() { if (running || reduce.matches || !visible) return; running = true; clock.getDelta(); raf = requestAnimationFrame(step); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function rest() { // movimiento reducido: todas en su lugar, sin ola
    stop();
    books.forEach(b => { b.y = 0; b.vy = 0; b.z = 0; b.mesh.position.set(0, 0, 0); b.mesh.rotation.x = 0; b.disc.position.y = 0; });
    render();
  }

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduce.addEventListener('change', () => reduce.matches ? rest() : start());
  addEventListener('resize', resize);
  resize();
  canvas.style.opacity = 0;
  canvas.animate && !reduce.matches ? canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'forwards' }) : null;
  canvas.style.opacity = '';
  if (reduce.matches) rest(); else start();
  window.__scene = { books, camera, renderer };
  return true;
}
