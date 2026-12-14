/* SolVouch 3D view: renderer, bloom, camera controls, packets and effects. */
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createWorld } from './scene.js';

const SIM = window.SIM;
try { start(); } catch (e) { console.warn('3D unavailable', e); SIM.fallback(); }

function start() {
  const cv = document.getElementById('c3d'), labelsEl = document.getElementById('labels');
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  if (!R.getContext()) throw new Error('no webgl');
  R.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;

  const Label = (text, kind) => { const d = document.createElement('div'); d.className = 'lbl ' + kind; d.textContent = text; return new CSS2DObject(d); };
  const W = createWorld(T, Label, SIM.N, SIM.COLS);
  const scene = W.scene;
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

  const cam = new T.PerspectiveCamera(40, 1, 0.1, 600);
  cam.position.set(30, 52, 70);
  const ctl = new OrbitControls(cam, cv);
  ctl.target.copy(W.center); ctl.enableDamping = true; ctl.dampingFactor = 0.06;
  ctl.minDistance = 25; ctl.maxDistance = 150; ctl.maxPolarAngle = 1.38; ctl.minPolarAngle = 0.25;
  ctl.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.autoRotateSpeed = 0.35; ctl.enablePan = false;
  ctl.addEventListener('start', () => { ctl.autoRotate = false; fly = null; });

  const labels = new CSS2DRenderer({ element: labelsEl });
  const composer = new EffectComposer(R);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.8, 0.5, 0.8);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  function size() { const w = cv.clientWidth, h = cv.clientHeight; ctl.maxDistance = w < 600 ? 190 : 150; if (w < 600 && !size.done) { cam.position.set(46, 80, 110); size.done = 1; } R.setSize(w, h, false); composer.setSize(w, h); labels.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(cv); size();

  // picking
  const ray = new T.Raycaster(), mv = new T.Vector2(); let down = null;
  cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return; down = null;
    const b = cv.getBoundingClientRect(); mv.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(mv, cam); const hit = ray.intersectObjects(W.houses.map(h => h.g), true)[0];
    if (hit && hit.object.userData.i != null) SIM.hack(hit.object.userData.i);
  });
  cv.addEventListener('pointermove', e => {
    const b = cv.getBoundingClientRect(); mv.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(mv, cam); cv.style.cursor = ray.intersectObjects(W.houses.map(h => h.g), true).length ? 'pointer' : 'grab';
  });

  // camera fly-to
  let fly = null;
  function flyTo(target, offset) { fly = { t0: performance.now(), from: ctl.target.clone(), to: target.clone(), cFrom: cam.position.clone(), cTo: target.clone().add(offset) }; ctl.autoRotate = false; }
  const focus = i => { const p = W.houses[i].g.position; flyTo(new T.Vector3(p.x, 3, p.z), new T.Vector3(22, 28, 34)); };
  const overview = () => { const m = cv.clientWidth < 600 ? 1.6 : 1; flyTo(W.center, new T.Vector3(36 * m, 50 * m, 64 * m)); };

  // packets
  const packets = [], pGeo = new T.SphereGeometry(0.38, 12, 10), bigGeo = new T.SphereGeometry(0.8, 16, 12);
  const pathLen = p => { let L = 0; for (let k = 1; k < p.length; k++) L += p[k].distanceTo(p[k - 1]); return L; };
  const along = (p, d, out) => { for (let k = 1; k < p.length; k++) { const s = p[k].distanceTo(p[k - 1]); if (d <= s) return out.copy(p[k - 1]).lerp(p[k], d / s); d -= s; } return out.copy(p[p.length - 1]); };
  const lens = W.paths.map(pathLen);
  const gateDist = i => lens[i] - W.paths[i][4].distanceTo(W.paths[i][5]);
  function packet(kind, i) {
    if (packets.length > 80) return;
    const c = { ok: 0x22d3ee, lie: 0x22d3ee, forge: 0xff3355, replay: 0xff9f1c }[kind];
    const m = new T.Mesh(kind === 'forge' || kind === 'replay' ? bigGeo : pGeo, new T.MeshBasicMaterial({ color: c, transparent: true }));
    m.position.copy(W.paths[i][0]); scene.add(m);
    packets.push({ m, i, d: 0, kind, speed: kind === 'ok' || kind === 'lie' ? 16 : 11 });
  }
  const waves = [];
  function shock(color) { const m = new T.Mesh(new T.RingGeometry(3.5, 4.2, 64), new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.copy(W.gate.position); m.rotation.y = Math.PI / 2; scene.add(m); waves.push({ m, a: 0 }); }

  // per-house effects
  const pulse = new Array(SIM.N).fill(0);
  const C = new T.Color();
  function sync() {
    const S = SIM.S;
    S.inv.forEach((v, i) => {
      const h = W.houses[i], st = SIM.state(v); C.set(SIM.col[st]);
      h.ringM.color.copy(C); h.beamM.color.copy(C); h.beamM.opacity = st === 'ok' || st === 'blind' ? 0.12 : 0.42;
      h.ledM.color.set(v.hacked ? 0xff2a44 : 0x3ddc97);
      h.num.element.classList.toggle('sel', i === S.sel);
      W.wires[i].color.set(S.on && v.caught ? 0x5a1a2a : (v.hacked && !S.on ? 0x2b5ea8 : 0x2b5ea8));
      W.wires[i].opacity = S.on && v.caught ? 0.35 : 0.8;
      h.num.element.dataset.st = st;
    });
    W.gM.opacity = S.on ? 1 : 0.12; W.g2M.opacity = S.on ? 0.85 : 0.06; W.shM.opacity = S.on ? 0.08 : 0;
    W.gl.element.classList.toggle('off', !S.on);
  }
  function caught(i) { pulse[i] = 1; shock(0xff3355); }
  function reset() { packets.forEach(p => { scene.remove(p.m); p.m.material.dispose(); }); packets.length = 0; pulse.fill(0); W.houses.forEach(h => h.domeM.opacity = 0); }

  const clock = new T.Clock(), tmp = new T.Vector3();
  function loop() {
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, S = SIM.S;
    if (fly) { const k = Math.min(1, (performance.now() - fly.t0) / 1400), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; ctl.target.lerpVectors(fly.from, fly.to, e); cam.position.lerpVectors(fly.cFrom, fly.cTo, e); if (k >= 1) fly = null; }
    ctl.update();
    W.gr1.rotation.z = t * 0.5; W.gr2.rotation.z = -t * 0.8; W.ecl.rotation.z = t * 0.02;
    W.houses.forEach((h, i) => {
      const v = S.inv[i]; h.ring.position.y = 8 + Math.sin(t * 2 + i) * 0.25; h.ring.rotation.z = t * 0.8;
      h.ring.scale.setScalar(v && v.hacked && !v.caught && S.on ? 1 + 0.18 * Math.sin(t * 10) : 1);
      if (v && v.hacked) { const k = Math.abs(Math.sin(t * 4 + i)); h.ledM.color.setHSL(0.98, 1, 0.45 + 0.2 * k); h.alM.opacity = (S.on && v.caught ? 0.35 : 0.55) + 0.4 * k; } else { h.alM.opacity = 0; }
      if (pulse[i] > 0) { pulse[i] = Math.max(0, pulse[i] - dt * 0.5); }
      h.domeM.opacity = S.on && v && v.caught ? 0.06 + 0.25 * pulse[i] + 0.04 * Math.sin(t * 3) : 0;
    });
    for (let k = packets.length - 1; k >= 0; k--) {
      const p = packets[k]; p.d += p.speed * dt;
      const bad = p.kind === 'forge' || p.kind === 'replay';
      if (bad && S.on && p.d >= gateDist(p.i)) { if (!p.hit) { p.hit = true; shock(p.kind === 'forge' ? 0xff3355 : 0xff9f1c); } p.m.scale.multiplyScalar(1 + dt * 5); p.m.material.opacity -= dt * 2; if (p.m.material.opacity <= 0) { scene.remove(p.m); p.m.material.dispose(); packets.splice(k, 1); } continue; }
      if (p.d >= lens[p.i]) { scene.remove(p.m); p.m.material.dispose(); packets.splice(k, 1); continue; }
      along(W.paths[p.i], p.d, tmp); p.m.position.copy(tmp);
    }
    for (let k = waves.length - 1; k >= 0; k--) { const w = waves[k]; w.a += dt; w.m.scale.setScalar(1 + w.a * 2.2); w.m.material.opacity = Math.max(0, 1 - w.a * 1.4); if (w.a > 0.75) { scene.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); waves.splice(k, 1); } }
    composer.render(); labels.render(scene, cam);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  SIM.attach({ sync, packet, caught, reset, focus, overview });
  window.__SV3D = { R, scene, cam };
}
