// Aviao leve de instrucao, todo em codigo. Nariz = +x, asa direita = +z, metros. criarAviao() -> { g, helice, giro(t) }
import { THREE, tela } from "/cine.js";
const interp = (T, s, c) => { let i = 0; while (i < T.length - 2 && s > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], p = T[i - 1] || a, n = T[i + 2] || b, h = b[0] - a[0], u = Math.max(0, Math.min(1, (s - a[0]) / h)), m0 = (b[c] - p[c]) / (b[0] - p[0]) * h, m1 = (n[c] - a[c]) / (n[0] - a[0]) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * m1; };
//        s(do nariz) yc  meiaLarg topo  fundo
const EST = [[0, -.02, .34, .27, .30], [.10, -.02, .45, .345, .39], [.35, -.02, .52, .40, .46], [.9, -.01, .565, .44, .51], [1.5, 0, .585, .47, .54], [1.78, 0, .59, .50, .55], [2.2, 0, .60, .76, .56], [2.62, 0, .605, .965, .56], [3.1, 0, .60, 1.03, .55], [3.7, 0, .57, .98, .52], [4.3, .01, .50, .82, .46], [5.1, .04, .37, .59, .36], [6.0, .08, .245, .42, .24], [7.0, .13, .125, .31, .12], [7.55, .16, .06, .25, .05], [7.75, .17, .02, .2, .01]];
export const raioFus = (s) => s < 0 || s > 7.75 ? 0 : (interp(EST, s, 2) + (interp(EST, s, 3) + interp(EST, s, 4)) / 2) / 2;
const NX = 3, CS = 8;
const TW = 4096, TH = 1280, PX = TW / CS, Y0 = -.75, Y1 = 1.75; // textura lateral: x do rabo pro nariz, y de Y0 a Y1
function pintura(esp, canal) { return tela(TW, TH, (c) => {
  const X = (s) => TW - s * PX, Y = (y) => TH * (1 - (y - Y0) / (Y1 - Y0)), poli = (p, cor) => { c.fillStyle = cor; c.beginPath(); p.forEach(([s, y], i) => i ? c.lineTo(X(s), Y(y)) : c.moveTo(X(s), Y(y))); c.closePath(); c.fill(); };
  const cor = canal === "cor"; c.fillStyle = cor ? "#eceae4" : "rgb(0,70,0)"; c.fillRect(0, 0, TW, TH);
  if (cor) { // faixas
    const faixa = (d, h1, h2, corF) => { c.fillStyle = corF; c.beginPath(); const p = (s) => -.13 + d + .30 * Math.pow(Math.max(0, s - 1.6) / 6, 1.5) + .06 * Math.pow(Math.max(0, 1.6 - s), 2); for (let s = 0; s <= 8; s += .05) c.lineTo(X(s), Y(p(s) + h1 * (1 - s / 14))); for (let s = 8; s >= 0; s -= .05) c.lineTo(X(s), Y(p(s) - h2 * (1 - s / 14))); c.fill(); };
    faixa(0, .115, .115, "#b3121b"); faixa(-.165, .022, .022, "#14233f"); faixa(.15, .012, .012, "#14233f");
    poli([[0, -1], [0, 1], [.13, 1], [.13, -1]], "#b3121b");
    c.save(); c.translate(X(5.45), Y(-.005)); if (esp) c.scale(-1, 1); c.fillStyle = "#14233f"; c.font = "800 118px Nunito"; c.textAlign = "center"; c.fillText("PP-RDP", 0, 0); c.restore();
    c.strokeStyle = "rgba(30,34,44,.38)"; c.lineWidth = 3; const L = (...p) => { c.beginPath(); p.forEach(([s, y], i) => i ? c.lineTo(X(s), Y(y)) : c.moveTo(X(s), Y(y))); c.stroke(); };
    L([1.62, -1], [1.62, 1]); L([.13, .06], [1.62, .10]); L([4.55, -1], [4.55, 1]); L([6.35, -1], [6.35, 1]); L([2.5, .40], [2.46, -.32], [3.36, -.32], [3.4, .40]); L([.75, -.25], [1.2, -.25], [1.2, -.05], [.75, -.05], [.75, -.25]);
    c.fillStyle = "rgba(30,34,44,.30)"; for (let s = .2; s < 7.4; s += .055) for (const l of [.34, -.36]) if (s < 1.6 || s > 3.5) c.fillRect(X(s), Y(l + (s > 4 ? .02 * (s - 4) : 0)), 3, 3);
    c.fillStyle = "#22252c"; c.fillRect(X(3.28), Y(.02), 46, 9);
  }
  const vid = cor ? "#0a1016" : "rgb(0,8,0)", bor = cor ? "#d3d1cb" : "rgb(0,90,0)";
  const jan = (p) => { c.lineJoin = "round"; c.strokeStyle = bor; c.lineWidth = 20; c.beginPath(); p.forEach(([s, y], i) => i ? c.lineTo(X(s), Y(y)) : c.moveTo(X(s), Y(y))); c.closePath(); c.stroke(); poli(p, vid); };
  jan([[1.84, .47], [2.60, .95], [2.60, 1.6], [1.2, 1.6], [1.2, .56]].map(([s, y]) => s < 1.5 ? [1.80, y] : [s, y])); // para-brisa
  jan([[2.10, .43], [2.70, .84], [3.38, .86], [3.38, .43]]); jan([[3.52, .43], [3.52, .855], [3.95, .80], [4.42, .47]]);
}, canal === "cor"); }
const naca = (n, m, p, e) => { const up = [], lo = []; for (let i = 0; i <= n; i++) { const x = .5 - .5 * Math.cos(Math.PI * i / n), yt = 5 * e * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4), yc = m ? (x < p ? m / p / p * (2 * p * x - x * x) : m / (1 - p) ** 2 * (1 - 2 * p + 2 * p * x - x * x)) : 0; up.push([x, yc + yt]); lo.push([x, yc - yt]); } return [...up.reverse(), ...lo.slice(1)]; };
// secoes: [{x (bordo de ataque), y, z, corda, esp, torcao, vert}]
function asa(secs, m = .02, n = 22, uvf) { const pos = [], uv = [], idx = []; let k = 0; secs.forEach((q) => { const P = naca(n, m, .4, q.esp), a = q.torcao || 0; k = P.length; P.forEach(([x, y]) => { const cx = -x * q.corda, cy = y * q.corda, rx = cx * Math.cos(a) - cy * Math.sin(a), ry = cx * Math.sin(a) + cy * Math.cos(a); if (q.vert) pos.push(q.x + rx, q.y, q.z + ry); else pos.push(q.x + rx, q.y + ry, q.z); uv.push(...uvf(q, x)); }); });
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < k - 1; j++) { const a = i * k + j, b = a + k; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }

export function criarAviao(pai) {
  const g = new THREE.Group(); pai.add(g);
  const add = (geo, mat, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const tinta = (o) => new THREE.MeshPhysicalMaterial({ roughness: 1, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide, ...o }), liso = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .35, clearcoat: .8, clearcoatRoughness: .08, side: THREE.DoubleSide, ...o });
  // fuselagem
  { const NS = 170, NA = 96, pos = [], uv = [], D = [[], []];
    for (let i = 0; i <= NS; i++) { const f = i / NS, s = 7.75 * (f < .12 ? f * f / .12 * .5 + f * .5 : f), yc = interp(EST, s, 1), hw = interp(EST, s, 2), tp = interp(EST, s, 3), bt = interp(EST, s, 4);
      for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), e = sa > 0 ? .92 - .1 * Math.min(1, Math.max(0, s - 1.6)) * 0 : .80, z = hw * Math.sign(ca) * Math.abs(ca) ** (sa > 0 ? (s > 1.8 && s < 5 ? .80 : .86) : e), y = yc + (sa > 0 ? tp : bt) * Math.sign(sa) * Math.abs(sa) ** e;
        pos.push(NX - s, y, z); uv.push(1 - s / CS, (y - Y0) / (Y1 - Y0)); if (i < NS && j < NA) { const p = i * (NA + 1) + j, q = p + NA + 1; D[j < NA / 2 ? 0 : 1].push(p, p + 1, q, p + 1, q + 1, q); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex([...D[0], ...D[1]]); geo.addGroup(0, D[0].length, 0); geo.addGroup(D[0].length, D[1].length, 1); geo.computeVertexNormals();
    const nn = geo.attributes.normal; for (let i = 0; i <= NS; i++) { const a = i * (NA + 1), b = a + NA; for (const k of [a, b]) nn.setXYZ(k, nn.getX(a), nn.getY(a), 0); }
    add(geo, [0, 1].map((e) => { const r = pintura(e, "rug"); return tinta({ map: pintura(e, "cor"), roughnessMap: r }); }));
    const bc = add(new THREE.SphereGeometry(1, 32, 16), liso(0xb3121b), NX - .03, -.03, 0); bc.scale.set(.06, .285, .335);
    for (const z of [-.2, .2]) { const o = add(new THREE.SphereGeometry(1, 24, 12), liso(0x07080a, { clearcoat: 0, roughness: .9 }), NX + .012, .06, z); o.scale.set(.03, .085, .10); }
    const o = add(new THREE.SphereGeometry(1, 24, 12), liso(0x07080a, { clearcoat: 0, roughness: .9 }), NX + .01, -.2, 0); o.scale.set(.03, .06, .15);
    for (const z of [-.16, .16]) { const e = add(new THREE.CylinderGeometry(.035, .035, .4, 16), liso(0x6a6058, { metalness: 1 }), NX - 1.35, -.6, z); e.rotation.z = 1.15; }
    const an = add(new THREE.CylinderGeometry(.006, .012, .42, 8), liso(0x14161a), -.75, 1.05, 0); an.rotation.z = .5;
  }
  // asas
  const tAsa = tela(2048, 1024, (c, w, h) => { c.fillStyle = "#eceae4"; c.fillRect(0, 0, w, h); c.fillStyle = "#b3121b"; c.fillRect(w * .86, 0, w, h); c.fillStyle = "#14233f"; c.fillRect(w * .845, 0, w * .008, h); c.strokeStyle = "rgba(30,34,44,.45)"; c.lineWidth = 4; c.strokeRect(w * .52, h * .74, w * .33, h); c.strokeRect(w * .1, h * .74, w * .41, h); c.lineWidth = 2; c.strokeStyle = "rgba(30,34,44,.22)"; for (const x of [.2, .36, .52, .68, .84]) { c.beginPath(); c.moveTo(w * x, 0); c.lineTo(w * x, h * .74); c.stroke(); } c.beginPath(); c.moveTo(0, h * .26); c.lineTo(w, h * .26); c.stroke(); c.fillStyle = "#1a1c22"; c.fillRect(0, h * .3, w * .085, h * .6); });
  const mAsa = tinta({ map: tAsa, roughness: .27 }), secs = [];
  for (let i = 0; i <= 26; i++) { const k = i / 26, z = .42 + k * 4.95, p = z > 4.95 ? Math.sqrt(Math.max(0, 1 - ((z - 4.95) / .425) ** 2)) : 1, c0 = 1.46 - .5 * k, c = c0 * (.25 + .75 * p); secs.push({ x: .42 - .22 * k - (c0 - c) * .32, y: -.40 + (z - .42) * .09 + (1 - p) * .05, z, corda: c, esp: .15 * Math.max(.02, p), torcao: .035 - .035 * k }); }
  const gA = asa(secs, .025, 24, (q, x) => [(q.z - .42) / 4.95, 1 - x]); for (const l of [1, -1]) { const o = add(gA, mAsa); o.scale.z = l; const cr = add(new THREE.SphereGeometry(1, 24, 16), liso(0xeceae4), -.25, -.40, .46 * l); cr.scale.set(.95, .13, .22);
    const luz = add(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(l > 0 ? 0x22ff66 : 0xff2a1a).multiplyScalar(1.5) }), .02, .05, 5.3 * l); luz.scale.x = 2; }
  // empenagem
  const mCor = (cor) => { const t = tela(512, 512, (c) => { c.fillStyle = "#eceae4"; c.fillRect(0, 0, 512, 512); if (cor) { c.fillStyle = "#b3121b"; c.fillRect(0, 0, 512, 512); c.fillStyle = "#eceae4"; c.fillRect(120, 0, 26, 512); c.fillStyle = "#14233f"; c.fillRect(170, 0, 14, 512); } else { c.fillStyle = "#b3121b"; c.fillRect(430, 0, 90, 512); } c.strokeStyle = "rgba(20,24,34,.5)"; c.lineWidth = 3; c.strokeRect(-9, 320, 560, 300); }); return tinta({ map: t, roughness: .27 }); };
  const est = []; for (let i = 0; i <= 14; i++) { const k = i / 14, p = k > .9 ? Math.sqrt(Math.max(0, 1 - ((k - .9) / .1) ** 2)) : 1; est.push({ x: -3.42 - .3 * k - (1 - p) * .15, y: .20, z: .05 + 1.65 * k, corda: (.92 - .28 * k) * (.35 + .65 * p), esp: .10 * Math.max(.03, p) }); }
  const gE = asa(est, 0, 14, (q, x) => [q.z / 1.7, 1 - x]), mE = mCor(0); for (const l of [1, -1]) add(gE, mE).scale.z = l;
  const der = []; for (let i = 0; i <= 18; i++) { const k = i / 18, p = k > .9 ? Math.sqrt(Math.max(0, 1 - ((k - .9) / .1) ** 2)) : 1, r = k < .22 ? (1 - k / .22) ** 2 * .75 : 0; der.push({ x: -3.12 - .85 * k + r - (1 - p) * .16, y: .28 + 1.42 * k, z: 0, corda: (1.45 - .68 * k + r) * (.35 + .65 * p), esp: .09 * Math.max(.03, p) / (1 + r), vert: 1 }); }
  add(asa(der, 0, 14, (q, x) => [(q.y - .28) / 1.42, 1 - x]), mCor(1));
  // trem com carenagem
  const pneu = liso(0x0d0e10, { clearcoat: 0, roughness: .8 }), roda = (x, y, z) => { const s = add(new THREE.SphereGeometry(1, 32, 20), liso(0xeceae4), x - .06, y + .03, z); s.scale.set(.44, .165, .115); const f = add(new THREE.SphereGeometry(1, 32, 20), liso(0xb3121b), x + .10, y + .03, z); f.scale.set(.30, .162, .113); const p = add(new THREE.CylinderGeometry(.165, .165, .1, 28), pneu, x, y - .05, z); p.rotation.x = Math.PI / 2; };
  const perna = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = add(new THREE.CylinderGeometry(r, r * 1.3, A.distanceTo(B), 16), liso(0xeceae4), ...A.clone().add(B).multiplyScalar(.5).toArray()); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().sub(B).normalize()); o.scale.z = .45; };
  perna([2.2, -.45, 0], [2.32, -1.08, 0], .045); roda(2.34, -1.15, 0); for (const l of [1, -1]) { perna([-.35, -.4, .55 * l], [-.45, -1.08, 1.22 * l], .055); roda(-.45, -1.14, 1.24 * l); }
  // helice e spinner
  const helice = new THREE.Group(); helice.position.set(NX + .05, -.03, 0); g.add(helice);
  add(new THREE.LatheGeometry([[0, .40], [.04, .39], [.09, .345], [.14, .25], [.172, .13], [.18, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 40), liso(0xd9dadd, { metalness: 1, roughness: .12 }), 0, 0, 0, helice).rotation.z = -Math.PI / 2;
  const pa = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pa.push({ x: .10, y: 0, z: .10 + .86 * k, corda: .15 * Math.sin(Math.PI * (.22 + .66 * k)) * (k > .94 ? .55 : 1), esp: .13, torcao: 1.05 - .72 * k }); }
  const gP = asa(pa, .03, 10, (q) => [(q.z - .1) / .86, .5]), mP = tinta({ roughness: .35, map: tela(256, 8, (c) => { c.fillStyle = "#17181c"; c.fillRect(0, 0, 256, 8); c.fillStyle = "#e8e4da"; c.fillRect(222, 0, 40, 8); }) });
  for (let i = 0; i < 3; i++) add(gP, mP, 0, 0, 0, helice).rotation.x = i * Math.PI * 2 / 3;
  return { g, helice, giro: (t, w = 150) => { helice.rotation.x = -(t * w) % (Math.PI * 2); } };
}
