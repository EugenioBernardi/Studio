// The brain itself: one translucent cortex, the nuclei inside it, and the links a task uses.
// Colour and glow are not baked into the geometry. Every vertex carries the number of the structure it belongs to, and a
// small lookup texture holds one colour for each structure. A frame of animation rewrites 64 pixels, not a million vertices.
export const NV = 40962, NF = 81920, LUTW = 64;
export const VIEWS = { left: [-260, 8, 14], right: [260, 8, 14], front: [0, 250, 20], back: [0, -250, 20], top: [0, 0, 260], under: [0, -30, -250] };
const unpack = async (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
  return new T(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };
const VERT = `attribute float nid; varying float vId; varying vec3 vN; varying vec3 vV; varying float vSulc; attribute float sulc;
  void main(){ vId = nid; vSulc = sulc; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -normalize(mv.xyz); gl_Position = projectionMatrix * mv; }`;
const FRAG = `precision highp float; uniform sampler2D lut; uniform float glass; uniform float fres; varying float vId; varying vec3 vN; varying vec3 vV; varying float vSulc;
  void main(){ vec4 c = texture2D(lut, vec2((vId + 0.5) / ${LUTW}.0, 0.5));
    float lam = 0.42 + 0.58 * max(0.0, dot(normalize(vN), normalize(vec3(0.35, 0.55, 0.75))));
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
    vec3 col = c.rgb * (lam - 0.13 * vSulc) + fres * rim * c.rgb;
    float a = c.a <= 0.0 ? glass : c.a;
    if (a < 0.02) discard;
    gl_FragColor = vec4(col, a); }`;
export async function createBrain(canvas, BRAIN, { onPick, onHover } = {}) {
  const T = self.THREE, [pial, faces, sulc, surf, meshv, meshf, lines] = await Promise.all([
    unpack(BRAIN.bin.pial, Int16Array), unpack(BRAIN.bin.faces, Uint16Array), unpack(BRAIN.bin.sulc, Int8Array),
    unpack(BRAIN.bin.surf, Uint16Array), unpack(BRAIN.bin.meshv, Int16Array), unpack(BRAIN.bin.meshf, Uint16Array), unpack(BRAIN.bin.lines, Int16Array)]);
  const names = Object.keys(BRAIN.nodes), index = new Map(names.map((k, i) => [k, i + 1])); // 0 means "no structure of this task"
  const ofRegion = new Int32Array(BRAIN.regions.length + 1); // region number (1-based) -> structure number
  names.forEach(k => { for (const r of BRAIN.nodes[k].a) ofRegion[r + 1] = index.get(k); });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 2000), ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  ren.setClearColor(0x000000, 0); cam.up.set(0, 0, 1); cam.position.set(...VIEWS.left);
  const ctl = new T.OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = 0.09; ctl.minDistance = 90; ctl.maxDistance = 520; ctl.enablePan = false;
  const lut = new Uint8Array(LUTW * 4), tex = new T.DataTexture(lut, LUTW, 1, T.RGBAFormat); tex.needsUpdate = true;
  const matFor = (glass, fres, opaque) => new T.ShaderMaterial({ uniforms: { lut: { value: tex }, glass: { value: glass }, fres: { value: fres } }, vertexShader: VERT, fragmentShader: FRAG,
    transparent: !opaque, depthWrite: opaque, side: opaque ? T.FrontSide : T.DoubleSide });
  // --- the cortical surface: one triangle at a time, so that a triangle spanning two structures belongs to neither ---
  const nTri = NF * 2, pos = new Float32Array(nTri * 9), nor = new Float32Array(nTri * 9), nid = new Float32Array(nTri * 3), shade = new Float32Array(nTri * 3);
  { const tmp = new T.BufferGeometry(); let w = 0;
    for (let k = 0; k < 2; k++) { const f = faces.subarray(k * NF * 3, (k + 1) * NF * 3), p = Float32Array.from(pial.subarray(k * NV * 3, (k + 1) * NV * 3), v => v / 100);
      tmp.setAttribute('position', new T.BufferAttribute(p, 3)); tmp.setIndex(new T.BufferAttribute(f, 1)); tmp.computeVertexNormals();
      const n = tmp.attributes.normal.array, lab = surf.subarray(k * NV, (k + 1) * NV), sh = sulc.subarray(k * NV, (k + 1) * NV);
      for (let i = 0; i < NF; i++) { const a = f[i * 3], b = f[i * 3 + 1], c = f[i * 3 + 2], x = ofRegion[lab[a]], y = ofRegion[lab[b]], z = ofRegion[lab[c]], id = x === y && y === z ? x : 0;
        for (const v of [a, b, c]) { for (let j = 0; j < 3; j++) { pos[w * 3 + j] = p[v * 3 + j]; nor[w * 3 + j] = n[v * 3 + j]; } nid[w] = id; shade[w] = Math.max(0, sh[v] / 127); w++; } } } }
  const gc = new T.BufferGeometry();
  gc.setAttribute('position', new T.BufferAttribute(pos, 3)); gc.setAttribute('normal', new T.BufferAttribute(nor, 3));
  gc.setAttribute('nid', new T.BufferAttribute(nid, 1)); gc.setAttribute('sulc', new T.BufferAttribute(shade, 1));
  const cortex = new T.Mesh(gc, matFor(0.1, 0.6, false)), depth = new T.Mesh(gc, new T.MeshBasicMaterial({ colorWrite: false })); // the depth pass stops the far wall showing through the near one
  depth.renderOrder = 1; cortex.renderOrder = 3; scene.add(depth, cortex);
  // --- the nuclei: every closed shape the structures of this page are made of ---
  const want = BRAIN.meshes.map((m, i) => [i, ofRegion[m[0] + 1]]).filter(([, id]) => id > 0);
  const cover = new Set(BRAIN.regions.map((r, i) => r.c ? i : -1).filter(i => i >= 0));
  const build = pick => { const sel = want.filter(([i]) => pick(BRAIN.meshes[i][0])), nv = sel.reduce((a, [i]) => a + BRAIN.meshes[i][3], 0), nf = sel.reduce((a, [i]) => a + BRAIN.meshes[i][5], 0);
    const P = new Float32Array(nv * 3), I = new Uint32Array(nf * 3), D = new Float32Array(nv), Z = new Float32Array(nv), faceId = new Int32Array(nf); let vo = 0, fo = 0;
    for (const [i, id] of sel) { const [, , v0, n, f0, q] = BRAIN.meshes[i];
      for (let v = 0; v < n * 3; v++) P[vo * 3 + v] = meshv[v0 * 3 + v] / 100;
      for (let v = 0; v < n; v++) D[vo + v] = id;
      for (let t = 0; t < q * 3; t++) I[fo * 3 + t] = meshf[f0 * 3 + t] + vo;
      for (let t = 0; t < q; t++) faceId[fo + t] = id;
      vo += n; fo += q; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals();
    g.setAttribute('nid', new T.BufferAttribute(D, 1)); g.setAttribute('sulc', new T.BufferAttribute(Z, 1));
    return { g, faceId, n: nf }; };
  const solid = build(r => !cover.has(r)), veil = build(r => cover.has(r)); // the cerebellar cortex, putamen and brainstem are drawn see-through, like the cortex
  const nuclei = new T.Mesh(solid.g, matFor(0.26, 0.22, false)); nuclei.renderOrder = 0; scene.add(nuclei);
  let shell = null; if (veil.n) { shell = new T.Mesh(veil.g, matFor(0.055, 0.42, false)); shell.renderOrder = 2; scene.add(shell); }
  // --- links: a real streamline sample where the atlas has one for the pair, a drawn arc where it has not ---
  const centre = Object.fromEntries(names.map(k => [k, BRAIN.nodes[k].c]));
  let linkMesh = null, linkInfo = [], linkCol = null;
  const arc = (a, b, lift = 0.22) => { const p = []; const m = [0, 1, 2].map(j => (a[j] + b[j]) / 2), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    m[2] += lift * d; m[0] += 0.08 * d * Math.sign(m[0] || 1);
    for (let i = 0; i <= 24; i++) { const t = i / 24, u = (1 - t) * (1 - t), v = 2 * t * (1 - t), w = t * t; p.push([0, 1, 2].map(j => u * a[j] + v * m[j] + w * b[j])); } return p; };
  const streamline = name => { const [at, n] = BRAIN.tracts[name], NP = BRAIN.np, s = Math.floor(n / 2), p = [];
    for (let j = 0; j < NP; j++) { const o = ((at + s) * NP + j) * 3; p.push([lines[o] / 20, lines[o + 1] / 20, lines[o + 2] / 20]); } return p; };
  function setLinks(links) {
    if (linkMesh) { scene.remove(linkMesh); linkMesh.geometry.dispose(); linkMesh.material.dispose(); linkMesh = null; }
    linkInfo = []; if (!links || !links.length) return;
    const segs = [], cols = [];
    links.forEach(L => { const a = centre[L.from], b = centre[L.to]; if (!a || !b) return;
      let p = L.tract && BRAIN.tracts[L.tract] ? streamline(L.tract) : arc(a, b, L.lift ?? 0.22);
      if (L.tract && BRAIN.tracts[L.tract]) { const flip = dist(p[0], a) > dist(p.at(-1), a); if (flip) p = p.slice().reverse(); }
      const first = segs.length; // index of this link's first vertex, not of its first segment
      for (let i = 0; i < p.length - 1; i++) { segs.push(p[i], p[i + 1]); cols.push(i / (p.length - 1), (i + 1) / (p.length - 1)); }
      linkInfo.push({ ...L, from0: first, count: p.length - 1, real: !!(L.tract && BRAIN.tracts[L.tract]) }); });
    if (!segs.length) return;
    const g = new T.BufferGeometry(), P = new Float32Array(segs.length * 3); segs.forEach((q, i) => { P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; });
    linkCol = new Float32Array(segs.length * 3);
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(linkCol, 3));
    linkMesh = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.88, depthTest: false, blending: T.AdditiveBlending }));
    linkMesh.renderOrder = 4; linkMesh.frustumCulled = false; scene.add(linkMesh);
  }
  // paint the links: brightness at a point along the link is the activity that left the sending structure a travel time ago
  function setLinkGlow(at, act, t) {
    if (!linkMesh) return; const c = linkCol;
    linkInfo.forEach(L => { const hue = L.sign < 0 ? [0.36, 0.86, 0.94] : [1, 0.49, 0.67], travel = L.travel ?? 0.09;
      for (let i = 0; i < L.count; i++) { const u = i / Math.max(1, L.count - 1), a = at(L.from, t - u * travel), g = 0.45 + 0.55 * Math.min(1, a * 1.3);
        for (const v of [L.from0 + i * 2, L.from0 + i * 2 + 1]) for (let j = 0; j < 3; j++) c[v * 3 + j] = hue[j] * g; } });
    linkMesh.geometry.attributes.color.needsUpdate = true;
  }
  // paint the structures: JS writes 64 pixels, the shader does the rest
  function setColours(get) { for (let i = 0; i < LUTW; i++) { const k = names[i - 1], c = i === 0 || !k ? null : get(k);
      const o = i * 4; if (!c) { lut[o] = 118; lut[o + 1] = 112; lut[o + 2] = 136; lut[o + 3] = 0; continue; }
      lut[o] = c[0] * 255; lut[o + 1] = c[1] * 255; lut[o + 2] = c[2] * 255; lut[o + 3] = Math.round(Math.max(0, Math.min(1, c[3])) * 255); } tex.needsUpdate = true; }
  const ray = new T.Raycaster(), pt = new T.Vector2();
  const pickAt = (x, y) => { const r = canvas.getBoundingClientRect(); pt.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(pt, cam);
    for (const [mesh, info] of [[nuclei, solid], [shell, veil], [cortex, null]]) { if (!mesh) continue;
      const h = ray.intersectObject(mesh, false)[0]; if (!h) continue;
      const id = info ? info.faceId[h.faceIndex] : nid[h.faceIndex * 3]; if (id > 0) return names[id - 1]; }
    return null; };
  canvas.addEventListener('click', e => { const k = pickAt(e.clientX, e.clientY); if (onPick) onPick(k); });
  if (onHover) canvas.addEventListener('pointermove', e => onHover(pickAt(e.clientX, e.clientY)));
  let want_ = null;
  // A marker at the centre of each structure the task uses. Deep nuclei are a few millimetres across and would otherwise be
  // lost inside the cortex; the marker says where the structure is and how active it is, and is plainly a marker, not tissue.
  const halo = new T.Group(); halo.renderOrder = 4; scene.add(halo);
  const ball = new T.SphereGeometry(1, 14, 10);
  function setHalos(nodes) { while (halo.children.length) { const c = halo.children.pop(); c.material.dispose(); }
    for (const k of nodes || []) { const c = centre[k]; if (!c) continue;
      const m = new T.Mesh(ball, new T.MeshBasicMaterial({ color: 0xff7dab, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthTest: false }));
      m.position.set(c[0], c[1], c[2]); m.userData.node = k; halo.add(m); } }
  function setHaloGlow(get) { for (const m of halo.children) { const a = Math.max(0, Math.min(1, get(m.userData.node) ?? 0));
      m.scale.setScalar(2.1 + 4.4 * a); m.material.opacity = 0.16 + 0.5 * a; m.material.color.setRGB(1, 0.45 + 0.4 * a, 0.62 + 0.3 * a); } }
  let aim = null;
  function focus(nodes) { if (!nodes || !nodes.length) return; const pts = nodes.map(k => centre[k]).filter(Boolean); if (!pts.length) return;
    const mid = [0, 1, 2].map(j => pts.reduce((s, p) => s + p[j], 0) / pts.length);
    let span = 0; for (const p of pts) span = Math.max(span, dist(p, mid));
    aim = { mid, dist: Math.max(125, Math.min(400, 105 + span * 2.1)) }; }
  function lookAt(view, instant = false) { const dir = VIEWS[view] || VIEWS.left, m = aim ? aim.mid : [0, 0, 0], d = aim ? aim.dist : 260;
    const len = Math.hypot(...dir) || 1, p = [0, 1, 2].map(j => m[j] + dir[j] / len * d);
    ctl.target.set(m[0], m[1], m[2]); want_ = instant ? null : p; if (instant) { cam.position.set(...p); ctl.update(); } }
  function resize() { const r = canvas.getBoundingClientRect(), dpr = Math.min(2, self.devicePixelRatio || 1);
    ren.setPixelRatio(dpr); ren.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); }
  function render() { if (want_) { cam.position.lerp(new T.Vector3(...want_), 0.08); if (cam.position.distanceTo(new T.Vector3(...want_)) < 1.5) want_ = null; }
    ctl.update(); ren.render(scene, cam); }
  resize(); setColours(() => null);
  return { scene, cam, ctl, render, resize, setColours, setLinks, setLinkGlow, setHalos, setHaloGlow, lookAt, focus, pickAt, names, index, centre,
    hemiOf: k => BRAIN.nodes[k].s, dispose: () => { ren.dispose(); gc.dispose(); solid.g.dispose(); veil.g.dispose(); } };
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
