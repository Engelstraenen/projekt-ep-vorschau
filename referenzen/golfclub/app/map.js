// 3D-Platzkarte Hohe Weide (fiktiver Platz, prozedural erzeugt)
import * as THREE from './vendor/three.module.min.js';

export const HOLES = [[4,345,7,'See links, Fairway treffen.'],[3,152,15,'Über das Wasser, Wind beachten.'],[5,488,3,'Dogleg rechts durch die Birken.'],[4,362,9,'Erhöhtes Grün, zwei Bunker vorn.'],[4,331,13,'Kurzes Par 4, mutig über den Bunker.'],[3,168,17,'Kleines Grün in der Heide.'],[4,398,1,'Lang und bergauf.'],[5,472,5,'Graben vor dem Grün.'],[4,356,11,'Zurück zum Clubhaus.'],[4,370,8,'Zwischen alten Eichen.'],[3,141,18,'Kürzestes Loch am Teich.'],[5,505,2,'Drei gute Schläge nötig.'],[4,340,14,'Schräglage nach links.'],[4,385,6,'Bunker rechts in der Landezone.'],[3,175,16,'Bergab, zweistufiges Grün.'],[4,352,10,'Wasser rechts.'],[5,480,4,'Heide auf beiden Seiten.'],[4,360,12,'Schlussloch vor der Terrasse.']];

const W = 2300, D = 1450;            // Gelände in Metern
const TEAL = '#1f5c5a';
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function segPt(p, a, b) { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1; let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); }
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

// ---------- Layout: zwei Schleifen à 9 Löcher um das Clubhaus ----------
function layout() {
  const segs = [], holes = [], CH = { x: 0, y: 0 };
  let p = { x: -50, y: 40 }, ang = 180;
  for (let i = 0; i < 18; i++) {
    if (i === 9) { p = { x: 50, y: -40 }; ang = 0; }
    const [par, L] = HOLES[i], side = i < 9 ? -1 : 1, k = i % 9;
    let best = null;
    for (let da = -130; da <= 130; da += 10) for (const dog of (par >= 4 ? [-28, -14, 0, 14, 28] : [0])) {
      const a = ang + da, r = a * Math.PI / 180, r2 = (a + dog) * Math.PI / 180;
      const c = { x: p.x + Math.cos(r) * L * .62, y: p.y + Math.sin(r) * L * .62 };
      const g = { x: c.x + Math.cos(r2) * L * .38, y: c.y + Math.sin(r2) * L * .38 };
      let s = -Math.abs(da) * .25 - Math.abs(dog) * .05;
      for (const q of [c, g]) { if (Math.abs(q.x) > W / 2 - 140 || Math.abs(q.y) > D / 2 - 120) s -= 2000; if (q.x * side < 20) s -= 900; }
      for (let t = 0.12; t <= 1; t += .11) { const q = t < .62 ? lerp(p, c, t / .62) : lerp(c, g, (t - .62) / .38); for (const sg of segs) { const d = segPt(q, sg[0], sg[1]); if (d < 95) s -= (95 - d) * 30; } if (dist(q, CH) < 90) s -= 400; }
      if (k === 8) s -= dist(g, CH) * 3; else if (k >= 6) s -= dist(g, CH) * .5; else if (k < 4) s += dist(g, CH) * .25;
      if (!best || s > best.s) best = { s, c, g, a: a + dog };
    }
    holes.push({ n: i + 1, par, len: L, hcp: HOLES[i][2], tip: HOLES[i][3], tee: p, c: best.c, g: best.g });
    segs.push([p, best.c], [best.c, best.g]);
    const r = best.a * Math.PI / 180; p = { x: best.g.x + Math.cos(r) * 34, y: best.g.y + Math.sin(r) * 34 }; ang = best.a;
  }
  return holes;
}
export const COURSE = layout();

// Teiche
const PONDS = [];
{ const h2 = COURSE[1]; PONDS.push({ ...lerp(h2.tee, h2.g, .5), r: 34 }); const h11 = COURSE[10]; PONDS.push({ ...lerp(h11.tee, h11.g, .55), r: 30 });
  const h16 = COURSE[15], m = lerp(h16.tee, h16.c, .7), dx = h16.c.x - h16.tee.x, dy = h16.c.y - h16.tee.y, l = Math.hypot(dx, dy); PONDS.push({ x: m.x + dy / l * 52, y: m.y - dx / l * 52, r: 26 }); }

function baseH(x, y) { return 9 * Math.sin(x * .0042 + 1) * Math.cos(y * .0051) + 5 * Math.sin(x * .011 + y * .007) + 2.4 * Math.cos(x * .019 - y * .013) + 1.2 * Math.sin(x * .041 + y * .033); }
const PL = PONDS.map(p => baseH(p.x, p.y) - 1.4);
export function heightAt(x, y) {
  let h = baseH(x, y);
  PONDS.forEach((p, i) => { const d = Math.hypot(x - p.x, y - p.y); if (d < p.r * 1.9) { const t = Math.min(1, Math.max(0, (d - p.r * .8) / (p.r * 1.1))); h = (PL[i] - 1.5) * (1 - t) + h * t; } });
  return h;
}
function nearFair(q) { let m = 1e9; for (const h of COURSE) { m = Math.min(m, segPt(q, h.tee, h.c), segPt(q, h.c, h.g)); } return m; }

// ---------- Textur ----------
function texture(mobile) {
  const CW = mobile ? 2048 : 3072, CHh = Math.round(CW * D / W), cv = document.createElement('canvas'); cv.width = CW; cv.height = CHh;
  const x = cv.getContext('2d'), s = CW / W, P = q => [(q.x + W / 2) * s, (D / 2 - q.y) * s];
  x.fillStyle = '#e4e3d6'; x.fillRect(0, 0, CW, CHh);
  // Rough-Flecken + Heide
  const R = rng(11);
  for (let i = 0; i < 2600; i++) { const q = { x: (R() - .5) * W, y: (R() - .5) * D }, [px, py] = P(q); x.fillStyle = R() < .5 ? 'rgba(196,201,180,.35)' : 'rgba(214,206,196,.32)'; x.beginPath(); x.arc(px, py, (8 + R() * 30) * s, 0, 7); x.fill(); }
  // Höhenlinien
  const gw = 640, gh = Math.round(gw * D / W), hc = document.createElement('canvas'); hc.width = gw; hc.height = gh; const hx = hc.getContext('2d'), id = hx.createImageData(gw, gh);
  const band = (i, j) => Math.floor(heightAt(-W / 2 + i / gw * W, D / 2 - j / gh * D) / 2);
  const B = []; for (let j = 0; j < gh; j++) { B[j] = []; for (let i = 0; i < gw; i++) B[j][i] = band(i, j); }
  for (let j = 1; j < gh; j++) for (let i = 1; i < gw; i++) if (B[j][i] !== B[j][i - 1] || B[j][i] !== B[j - 1][i]) { const o = (j * gw + i) * 4; id.data[o] = 31; id.data[o + 1] = 92; id.data[o + 2] = 90; id.data[o + 3] = B[j][i] % 5 === 0 ? 120 : 62; }
  hx.putImageData(id, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(hc, 0, 0, CW, CHh);
  // Wasser
  PONDS.forEach(p => { const [px, py] = P(p); x.fillStyle = '#d7e3df'; x.beginPath(); x.ellipse(px, py, p.r * 1.25 * s, p.r * 1.05 * s, 0, 0, 7); x.fill(); });
  // Fairways, Abschläge, Grüns, Bunker
  const path = h => { x.beginPath(); x.moveTo(...P(h.tee)); x.quadraticCurveTo(...P(h.c), ...P(h.g)); };
  x.lineCap = 'round'; x.lineJoin = 'round';
  COURSE.forEach(h => { path(h); x.strokeStyle = '#bfd2ae'; x.lineWidth = 50 * s; x.stroke(); path(h); x.strokeStyle = '#a9c796'; x.lineWidth = 36 * s; x.stroke();
    path(h); x.setLineDash([10 * s, 10 * s]); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 36 * s; x.stroke(); x.setLineDash([]); });
  COURSE.forEach(h => {
    const [tx, ty] = P(h.tee); x.fillStyle = '#a9c39c'; x.fillRect(tx - 9 * s, ty - 9 * s, 18 * s, 18 * s);
    const [gx, gy] = P(h.g); x.fillStyle = '#8db67f'; x.beginPath(); x.ellipse(gx, gy, 19 * s, 15 * s, 0, 0, 7); x.fill();
    const dx = h.g.x - h.c.x, dy = h.g.y - h.c.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    x.fillStyle = '#efe6d2';
    [[1, -.3], [-1, .2]].slice(0, h.par === 3 ? 1 : 2).forEach(([sd, back]) => { const [bx, by] = P({ x: h.g.x + nx * 25 * sd + dx / l * back * 20, y: h.g.y + ny * 25 * sd + dy / l * back * 20 }); x.beginPath(); x.ellipse(bx, by, 9 * s, 6 * s, Math.atan2(-ny, nx), 0, 7); x.fill(); });
    if (h.par >= 4) { const q = lerp(h.c, h.g, .1), [bx, by] = P({ x: q.x - nx * 30, y: q.y - ny * 30 }); x.beginPath(); x.ellipse(bx, by, 11 * s, 6 * s, 0, 0, 7); x.fill(); }
  });
  // Graben Loch 8
  { const h = COURSE[7], a = lerp(h.c, h.g, .55), dx = h.g.x - h.c.x, dy = h.g.y - h.c.y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l; x.strokeStyle = '#cfdcd8'; x.lineWidth = 6 * s; x.beginPath(); x.moveTo(...P({ x: a.x + nx * 60, y: a.y + ny * 60 })); x.lineTo(...P({ x: a.x - nx * 60, y: a.y - ny * 60 })); x.stroke(); }
  // Wege
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3 * s; x.setLineDash([]);
  for (let i = 0; i < 17; i++) { if (i === 8) continue; x.beginPath(); x.moveTo(...P(COURSE[i].g)); x.lineTo(...P(COURSE[i + 1].tee)); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- Szene ----------
export function createMap(canvas, labelsEl) {
  const mobile = innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), BG = new THREE.Color('#efede6'); scene.background = BG; scene.fog = new THREE.Fog(BG, 1300, 2600);
  const cam = new THREE.PerspectiveCamera(34, 1, 5, 6000);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9c4b4', 1.55));
  const sun = new THREE.DirectionalLight('#fff6e8', 2.1); sun.position.set(-700, 900, 500); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -1250, right: 1250, top: 800, bottom: -800, near: 10, far: 3000 }); sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); sun.shadow.bias = -.0006; scene.add(sun);

  // Gelände
  const seg = mobile ? [230, 145] : [345, 218], g = new THREE.PlaneGeometry(W, D, ...seg); const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, heightAt(pos.getX(i), pos.getY(i)));
  g.computeVertexNormals(); g.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texture(mobile), roughness: .95 })); ground.receiveShadow = true; scene.add(ground);
  // Sockel (Relief-Modell)
  const edge = new THREE.Mesh(new THREE.BoxGeometry(W, 40, D), new THREE.MeshStandardMaterial({ color: '#dcd8cc', roughness: 1 })); edge.position.y = -36; scene.add(edge);
  // Wasser
  PONDS.forEach((p, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(p.r * 1.12, 48), new THREE.MeshStandardMaterial({ color: '#b9d2cd', roughness: .15, metalness: .1 })); m.rotation.x = -Math.PI / 2; m.scale.set(1.1, .95, 1); m.position.set(p.x, PL[i] - .4, -p.y); scene.add(m); });
  // Bäume
  const R = rng(5), tp = [];
  for (let k = 0; k < 9000 && tp.length < (mobile ? 650 : 1100); k++) { const q = { x: (R() - .5) * (W - 60), y: (R() - .5) * (D - 60) }; const n = Math.sin(q.x * .013) * Math.cos(q.y * .011) + Math.sin(q.x * .031 + q.y * .02) * .5; if (n < .15) continue; if (nearFair(q) < 46) continue; if (PONDS.some(p => Math.hypot(q.x - p.x, q.y - p.y) < p.r * 1.6)) continue; if (Math.hypot(q.x, q.y) < 110) continue; tp.push(q); }
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), tp.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .7, 1, 5), new THREE.MeshStandardMaterial({ color: '#8a7b68' }), tp.length);
  const M = new THREE.Matrix4(), C = new THREE.Color(), pal = ['#6f8c72', '#7f9a7c', '#5e7a66', '#8fa58a', '#a9b494'];
  tp.forEach((q, i) => { const s = 6 + R() * 6, h = heightAt(q.x, q.y); M.compose(new THREE.Vector3(q.x, h + s * 1.35, -q.y), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.25, s)); crown.setMatrixAt(i, M); crown.setColorAt(i, C.set(pal[Math.floor(R() * pal.length)]));
    M.compose(new THREE.Vector3(q.x, h + s * .4, -q.y), new THREE.Quaternion(), new THREE.Vector3(s * .25, s * .8, s * .25)); trunk.setMatrixAt(i, M); });
  crown.castShadow = trunk.castShadow = true; scene.add(crown, trunk);
  // Clubhaus
  const club = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: '#f7f5ef', roughness: .7 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(70, 12, 30), cm); b1.position.y = 6; const roof = new THREE.Mesh(new THREE.BoxGeometry(76, 2, 36), new THREE.MeshStandardMaterial({ color: '#58625d' })); roof.position.y = 13;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 24), cm); b2.position.set(40, 4, 14); club.add(b1, roof, b2); club.traverse(o => { o.castShadow = o.receiveShadow = true; }); club.position.set(0, heightAt(0, 0), 0); club.rotation.y = .4; scene.add(club);
  // Fahnen
  const flags = COURSE.map(h => { const f = new THREE.Group(), y = heightAt(h.g.x, h.g.y); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 16, 6), new THREE.MeshStandardMaterial({ color: '#f5f3ee' })); pole.position.y = 8;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.4), new THREE.MeshStandardMaterial({ color: TEAL, side: THREE.DoubleSide })); fl.position.set(3.5, 13.6, 0); f.add(pole, fl); f.position.set(h.g.x, y, -h.g.y); scene.add(f); return f; });
  // Buchungs-Pin am Abschlag 1
  const pin = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: TEAL, roughness: .4 }); const head = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), m); head.position.y = 30; const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 20, 24), m); cone.rotation.x = Math.PI; cone.position.y = 18; const dot = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), new THREE.MeshStandardMaterial({ color: '#f5f3ee' })); dot.position.set(0, 31, 6.2); pin.add(head, cone, dot); pin.traverse(o => o.castShadow = true); }
  pin.visible = false; scene.add(pin);
  // Schlaglinie
  let shot = null;

  // Labels (DOM)
  const labels = COURSE.map(h => { const e = document.createElement('button'); e.className = 'hl'; e.textContent = h.n; e.setAttribute('aria-label', 'Loch ' + h.n); labelsEl.append(e); return e; });
  const v = new THREE.Vector3();
  function placeLabels() {
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    const placed = [], oc = api.occl ? api.occl() : [];
    COURSE.forEach((h, i) => { v.set(h.g.x, heightAt(h.g.x, h.g.y) + 26, -h.g.y).project(cam); const px = (v.x * .5 + .5) * w, py = (-v.y * .5 + .5) * hh; let on = v.z < 1 && px > 24 && px < w - 24 && py > 70 && py < hh - 24 && !placed.some(q => Math.abs(q[0] - px) < 40 && Math.abs(q[1] - py) < 40); if (on && oc.some(r => px > r.left - 16 && px < r.right + 16 && py > r.top - 16 && py < r.bottom + 16)) on = false; if (on && api.labels) placed.push([px, py]);
      labels[i].style.transform = `translate(${(v.x * .5 + .5) * w}px,${(-v.y * .5 + .5) * hh}px) translate(-50%,-50%)`; labels[i].style.opacity = on && api.labels ? 1 : 0; labels[i].style.visibility = on && api.labels ? 'visible' : 'hidden'; });
  }

  // Kamera
  const look = new THREE.Vector3(), camPos = new THREE.Vector3();
  let anim = null, t0 = performance.now(), idle = true;
  const home = () => { const asp = canvas.clientWidth / canvas.clientHeight; if (asp < .8) return { pos: new THREE.Vector3(1950, 2300, 260), at: new THREE.Vector3(400, 0, 40) }; return { pos: new THREE.Vector3(-260, 1150, 1250), at: new THREE.Vector3(0, 0, 0) }; };
  const mobileOff = () => (canvas.clientWidth < 768 ? 260 : 0);
  function setView(p, a, ms = 1600, cb) { const sp = cam.position.clone(), sa = look.clone(), s = performance.now(); anim = t => { let k = Math.min(1, (t - s) / ms); k = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; cam.position.lerpVectors(sp, p, k); look.lerpVectors(sa, a, k); if (k >= 1) { anim = null; cb && cb(); } }; }
  function holeView(h, back = 1) { const dx = h.g.x - h.tee.x, dy = h.g.y - h.tee.y, l = Math.hypot(dx, dy); const ux = dx / l, uy = dy / l; const m = lerp(h.tee, h.g, .55), th = heightAt(h.tee.x, h.tee.y);
    const narrow = canvas.clientWidth < 768; const bk = (narrow ? 230 : 170) * back + l * .25, up = (narrow ? 260 : 190) + l * .32;
    return { pos: new THREE.Vector3(h.tee.x - ux * bk, th + up, -(h.tee.y - uy * bk)), at: new THREE.Vector3(m.x, heightAt(m.x, m.y), -m.y).add(new THREE.Vector3(0, 0, 0)).add(narrow ? new THREE.Vector3(ux * 60, -40, -uy * 60) : new THREE.Vector3()) }; }

  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .8 ? 44 : 34; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const hv = home(); cam.position.copy(hv.pos).add(new THREE.Vector3(300, 500, 400)); look.copy(hv.at);
  setView(hv.pos, hv.at, 2600);

  // Ziehen zum Drehen (nur Übersicht)
  let drag = null, yaw = 0, yawT = 0;
  canvas.addEventListener('pointerdown', e => { if (api.mode === 'home') drag = { x: e.clientX, y0: yawT }; });
  addEventListener('pointermove', e => { if (drag) yawT = drag.y0 + (e.clientX - drag.x) * .004; });
  addEventListener('pointerup', () => drag = null);

  let running = true; document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(loop); });
  function loop(t) {
    if (!running) return;
    if (anim) anim(t);
    yaw += (yawT - yaw) * .08;
    const sway = api.mode === 'home' && !anim ? Math.sin((t - t0) / 6000) * .05 : 0;
    camPos.copy(cam.position).sub(look).applyAxisAngle(new THREE.Vector3(0, 1, 0), api.mode === 'home' ? yaw + sway : 0).add(look);
    const keep = cam.position.clone(); cam.position.copy(camPos); cam.lookAt(look);
    flags.forEach((f, i) => f.children[1].rotation.y = Math.sin(t / 500 + i) * .25);
    pin.position.y = pin.userData.y + Math.sin(t / 420) * 2.2; pin.rotation.y = t / 1600;
    { const dd = cam.position.distanceTo(look); scene.fog.near = Math.max(900, dd * .95); scene.fog.far = Math.max(2600, dd * 2.1); }
    renderer.render(scene, cam); placeLabels(); cam.position.copy(keep);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  const api = {
    mode: 'home', labels: true,
    home(ms) { api.mode = 'home'; api.labels = true; clearShot(); const v = home(); setView(v.pos, v.at, ms || 1600); },
    hole(n, ms) { api.mode = 'hole'; api.labels = false; yawT = yaw = 0; const h = COURSE[n - 1], v = holeView(h); setView(v.pos, v.at, ms || 1400); drawShot(h); },
    fly(n, cb) { api.mode = 'fly'; api.labels = false; yawT = yaw = 0; clearShot(); const h = COURSE[n - 1]; const a = holeView(h, .35);
      setView(a.pos, a.at, 1300, () => { const g = new THREE.Vector3(h.g.x, heightAt(h.g.x, h.g.y), -h.g.y); const dx = h.g.x - h.tee.x, dy = h.g.y - h.tee.y, l = Math.hypot(dx, dy);
        const p2 = new THREE.Vector3(h.g.x - dx / l * 140, g.y + 70, -(h.g.y - dy / l * 140)); setView(p2, g, 2600, () => { api.hole(n, 1500); cb && cb(); }); }); },
    pinAt(n, on) { const h = COURSE[(n || 1) - 1]; pin.visible = !!on; pin.userData.y = heightAt(h.tee.x, h.tee.y); pin.position.set(h.tee.x, pin.userData.y, -h.tee.y); },
    onLabel(fn) { labels.forEach((e, i) => e.onclick = () => fn(i + 1)); },
    resize
  };
  function clearShot() { if (shot) { scene.remove(shot); shot = null; } }
  function drawShot(h) { clearShot(); const pts = []; for (let k = 0; k <= 40; k++) { const t = k / 40, a = lerp(h.tee, h.c, t), b = lerp(h.c, h.g, t), q = lerp(a, b, t); pts.push(new THREE.Vector3(q.x, heightAt(q.x, q.y) + 1.5 + Math.sin(t * Math.PI) * 0, -q.y)); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 1.6, 6); shot = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: .85 })); scene.add(shot); }
  return api;
}
