/* SolVouch 3D world: builds the neighbourhood with three.js. No renderer here. */
export function createWorld(T, Label, N = 20, COLS = 5) {
  const scene = new T.Scene();
  // sky gradient
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
  const sg = sky.getContext('2d'); const gr = sg.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#050816'); gr.addColorStop(0.55, '#0B1020'); gr.addColorStop(0.8, '#1a1f4a'); gr.addColorStop(1, '#3a2a4a');
  sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256);
  const skyT = new T.CanvasTexture(sky); skyT.colorSpace = T.SRGBColorSpace; scene.background = skyT;
  scene.fog = new T.Fog(0x0e1330, 110, 260);

  scene.add(new T.HemisphereLight(0x8fb8ff, 0x0b1020, 0.55));
  const moon = new T.DirectionalLight(0xbcd4ff, 1.4); moon.position.set(-40, 70, 35); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -70, right: 70, top: 60, bottom: -60, near: 1, far: 220 }); moon.shadow.bias = -0.0005;
  scene.add(moon);
  const warm = new T.PointLight(0xffb347, 300, 120, 2); warm.position.set(60, 18, -60); scene.add(warm);

  // eclipse "sun" on the horizon (brand motif)
  const ecl = new T.Group(); ecl.position.set(90, 34, -150);
  ecl.add(new T.Mesh(new T.TorusGeometry(22, 2.2, 16, 96), new T.MeshBasicMaterial({ color: 0xffb020 })));
  const eclIn = new T.Mesh(new T.CircleGeometry(20, 64), new T.MeshBasicMaterial({ color: 0x070b18 })); ecl.add(eclIn);
  ecl.lookAt(0, 20, 0); scene.add(ecl);

  // stars
  const sp = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const a = Math.random() * Math.PI * 2, e = 0.15 + Math.random() * 1.2, r = 230; sp.set([r * Math.cos(e) * Math.cos(a), r * Math.sin(e), r * Math.cos(e) * Math.sin(a)], i * 3); }
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.BufferAttribute(sp, 3));
  scene.add(new T.Points(sgeo, new T.PointsMaterial({ color: 0xcfe3ff, size: 0.9, sizeAttenuation: true, fog: false })));

  // ground, roads
  const ground = new T.Mesh(new T.CircleGeometry(170, 64), new T.MeshStandardMaterial({ color: 0x0f1631, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const grid = new T.GridHelper(300, 75, 0x1b2a5c, 0x141e45); grid.position.y = 0.02; grid.material.transparent = true; grid.material.opacity = 0.5; scene.add(grid);
  const roadM = new T.MeshStandardMaterial({ color: 0x1a2142, roughness: 0.9 });
  const dashM = new T.MeshBasicMaterial({ color: 0xffc93c });
  const dx = 13, dz = 12, x0 = -18, z0 = -18;
  for (let r = 0; r <= 4; r++) {
    const z = z0 - 6 + r * dz;
    const road = new T.Mesh(new T.PlaneGeometry(110, 3), roadM); road.rotation.x = -Math.PI / 2; road.position.set(4, 0.03, z); road.receiveShadow = true; scene.add(road);
    for (let k = -50; k < 58; k += 6) { const d = new T.Mesh(new T.PlaneGeometry(2, 0.18), dashM); d.rotation.x = -Math.PI / 2; d.position.set(k, 0.05, z); scene.add(d); }
  }

  // solar panel texture
  const pc = document.createElement('canvas'); pc.width = 128; pc.height = 80; const px = pc.getContext('2d');
  px.fillStyle = '#0b2a52'; px.fillRect(0, 0, 128, 80); px.strokeStyle = '#3ec7f0'; px.lineWidth = 2;
  for (let x = 0; x <= 128; x += 21.3) { px.beginPath(); px.moveTo(x, 0); px.lineTo(x, 80); px.stroke(); }
  for (let y = 0; y <= 80; y += 20) { px.beginPath(); px.moveTo(0, y); px.lineTo(128, y); px.stroke(); }
  const panelT = new T.CanvasTexture(pc); panelT.colorSpace = T.SRGBColorSpace;
  const panelM = new T.MeshStandardMaterial({ map: panelT, emissive: 0x0a5a8a, emissiveIntensity: 0.55, emissiveMap: panelT, metalness: 0.5, roughness: 0.25 });
  const wallCols = [0x8e9cc4, 0x8394bd, 0x9c97a8, 0x8a99b8];
  const roofM = new T.MeshStandardMaterial({ color: 0x29335f, roughness: 0.7, flatShading: true });
  const winM = new T.MeshBasicMaterial({ color: 0xffd27a });

  const houses = [];
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / COLS), c = i % COLS;
    const g = new T.Group(); g.position.set(x0 + c * dx, 0, z0 + r * dz); g.rotation.y = (i % 2 ? 0.06 : -0.06);
    const wallM = new T.MeshStandardMaterial({ color: wallCols[i % 4], roughness: 0.85 });
    const body = new T.Mesh(new T.BoxGeometry(5.2, 3.4, 4.4), wallM); body.position.y = 1.7; body.castShadow = body.receiveShadow = true; g.add(body);
    const roof = new T.Mesh(new T.ConeGeometry(4.3, 2.3, 4), roofM); roof.position.y = 4.55; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.86; roof.castShadow = true; g.add(roof);
    const pM = panelM.clone(); const pan = new T.Mesh(new T.BoxGeometry(3.6, 0.12, 2), pM); pan.position.set(0, 4.6, 1.1); pan.rotation.x = 0.72; pan.castShadow = true; g.add(pan);
    const alM = new T.MeshBasicMaterial({ color: 0xff2a44, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    const al = new T.Mesh(new T.PlaneGeometry(3.8, 2.2), alM); al.position.set(0, 4.72, 1.14); al.rotation.x = 0.72 - Math.PI / 2; g.add(al);
    const chim = new T.Mesh(new T.BoxGeometry(0.6, 1.4, 0.6), roofM); chim.position.set(-1.4, 5.2, -0.9); g.add(chim);
    const door = new T.Mesh(new T.BoxGeometry(1, 1.9, 0.1), new T.MeshStandardMaterial({ color: 0x1b2347 })); door.position.set(-1.3, 0.95, 2.22); g.add(door);
    const win = new T.Mesh(new T.PlaneGeometry(1.1, 0.8), winM); win.position.set(0.6, 2.2, 2.23); g.add(win);
    const invM = new T.MeshStandardMaterial({ color: 0x39436e, roughness: 0.5 });
    const inv = new T.Mesh(new T.BoxGeometry(0.95, 1.15, 0.4), invM); inv.position.set(1.9, 1.5, 2.4); inv.castShadow = true; g.add(inv);
    const ledM = new T.MeshBasicMaterial({ color: 0x3ddc97 }); const led = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), ledM); led.position.set(1.9, 1.85, 2.62); g.add(led);
    const ringM = new T.MeshBasicMaterial({ color: 0x3DDC97, transparent: true, opacity: 0.95 });
    const ring = new T.Mesh(new T.TorusGeometry(1.25, 0.17, 12, 48), ringM); ring.position.y = 8; ring.rotation.x = Math.PI / 2; g.add(ring);
    const beamM = new T.MeshBasicMaterial({ color: 0x3DDC97, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending });
    const beam = new T.Mesh(new T.CylinderGeometry(0.3, 0.55, 2.6, 16, 1, true), beamM); beam.position.y = 6.5; g.add(beam);
    const domeM = new T.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
    const dome = new T.Mesh(new T.SphereGeometry(4.8, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeM); g.add(dome);
    const num = Label(String(i + 1), 'num'); num.position.set(0, 9.6, 0); g.add(num);
    g.traverse(o => { o.userData.i = i; });
    scene.add(g);
    houses.push({ g, invM, ledM, ringM, beamM, ring, dome, domeM, num, pM, alM });
  }

  // trees & lamps
  const trunkM = new T.MeshStandardMaterial({ color: 0x3b2a22 }), leafM = new T.MeshStandardMaterial({ color: 0x1f6b5a, flatShading: true, roughness: 0.8 });
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let k = 0; k < 34; k++) {
    const x = k < 17 ? rnd(-30, 50) : rnd(-30, 50), z = k < 17 ? rnd(30, 44) : rnd(-44, -30);
    const t = new T.Group(); t.position.set(x, 0, z);
    const tr = new T.Mesh(new T.CylinderGeometry(0.25, 0.35, 1.6, 6), trunkM); tr.position.y = 0.8; tr.castShadow = true; t.add(tr);
    const lf = new T.Mesh(new T.IcosahedronGeometry(rnd(1.3, 2.1), 0), leafM); lf.position.y = 2.6; lf.castShadow = true; t.add(lf);
    scene.add(t);
  }
  const poleM = new T.MeshStandardMaterial({ color: 0x2c365f, metalness: 0.3 }), bulbM = new T.MeshBasicMaterial({ color: 0xffd98a });
  for (let r = 0; r <= 4; r++) for (let k = 0; k < 5; k++) {
    const p = new T.Group(); p.position.set(-24 + k * 13 + 6.5, 0, z0 - 6 + r * dz + 2);
    const pole = new T.Mesh(new T.CylinderGeometry(0.1, 0.13, 4.2, 6), poleM); pole.position.y = 2.1; p.add(pole);
    const b = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), bulbM); b.position.y = 4.3; p.add(b); scene.add(p);
  }

  // operator HQ
  const op = new T.Group(); op.position.set(-44, 0, 0);
  const wc = document.createElement('canvas'); wc.width = 64; wc.height = 128; const wx = wc.getContext('2d'); wx.fillStyle = '#121a3d'; wx.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 128; y += 12) for (let x = 5; x < 64; x += 12) { wx.fillStyle = Math.random() < 0.6 ? '#5fd6f5' : '#1d2a5a'; wx.fillRect(x, y, 7, 6); }
  const wT = new T.CanvasTexture(wc); wT.colorSpace = T.SRGBColorSpace;
  const tower = new T.Mesh(new T.BoxGeometry(9, 16, 10), new T.MeshStandardMaterial({ color: 0xffffff, map: wT, emissive: 0xffffff, emissiveMap: wT, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.3 }));
  tower.position.y = 8; tower.castShadow = true; op.add(tower);
  const base = new T.Mesh(new T.BoxGeometry(14, 1.2, 14), new T.MeshStandardMaterial({ color: 0x1b2550 })); base.position.y = 0.6; base.receiveShadow = true; op.add(base);
  const dish = new T.Mesh(new T.SphereGeometry(1.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0xcfd6ee, side: T.DoubleSide })); dish.position.set(0, 16.6, 0); dish.rotation.x = Math.PI; op.add(dish);
  const opl = Label('مشغّل الشبكة', 'big'); opl.position.set(0, 19.5, 0); op.add(opl);
  scene.add(op);

  // SolVouch gate (eclipse rings) between town and HQ
  const gate = new T.Group(); gate.position.set(-32, 5.5, 0); gate.rotation.y = Math.PI / 2;
  const gM = new T.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 1 });
  const g2M = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 });
  const gr1 = new T.Mesh(new T.TorusGeometry(4.8, 0.42, 16, 96), gM), gr2 = new T.Mesh(new T.TorusGeometry(3.9, 0.15, 10, 96), g2M);
  const shM = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.08, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
  const shield = new T.Mesh(new T.CircleGeometry(3.8, 6), shM);
  gate.add(gr1, gr2, shield);
  const gl = Label('SolVouch', 'gate'); gl.position.set(0, 6.6, 0); gate.add(gl);
  scene.add(gate);

  // wires (tubes) house -> row bus -> trunk -> gate -> HQ
  const wireM = new T.MeshBasicMaterial({ color: 0x2b5ea8, transparent: true, opacity: 0.8 });
  const paths = [], wires = [];
  const trunkX = -27, gateP = new T.Vector3(-32, 5.5, 0), hqP = new T.Vector3(-40, 5.5, 0);
  for (let i = 0; i < N; i++) {
    const h = houses[i].g.position, r = Math.floor(i / COLS), bz = z0 + r * dz + 6;
    const pts = [new T.Vector3(h.x + 1.9, 1.6, h.z + 2.6), new T.Vector3(h.x + 1.9, 3.4, bz), new T.Vector3(trunkX, 3.4, bz), new T.Vector3(trunkX, 5.5, 0), gateP.clone(), hqP.clone()];
    paths.push(pts);
    const wm = wireM.clone(); const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.slice(0, 3), false, 'catmullrom', 0.01), 24, 0.07, 6, false), wm);
    scene.add(tube); wires.push(wm);
  }
  for (let r = 0; r < 4; r++) { const bz = z0 + r * dz + 6; scene.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(trunkX, 3.4, bz), new T.Vector3(trunkX, 5.5, 0)), 4, 0.11, 6), wireM)); }
  scene.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(trunkX, 5.5, 0), hqP), 4, 0.16, 8), wireM));

  return { scene, houses, paths, wires, gate, gM, g2M, shM, gr1, gr2, gl, opl, ecl, center: new T.Vector3(-6, 2, 0) };
}
