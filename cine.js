// MOTOR "CINEMA" (30/12/2026): cada quadro = soma de N amostras (lente, tempo e luz sorteados) -> desfoque de lente,
// rastro de movimento, sombra macia e borda lisa de verdade. Fundo separado (ceu com nuvem volumetrica ou estudio).
// Uso: ver arrasto.html. Render: render-hq.sh (GitHub) + juntar-hq.sh (VPS).
import * as THREE from "three";
export { THREE };
export const W = 1080, H = 1920;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const suave = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const mix = (a, b, k) => a + (b - a) * k;
export const sorteio = (sem) => () => { sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const tela = (w, h, f, srgb = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const CEU = `
 uniform vec3 uSol; 
 vec3 ceu(vec3 d){ float h=max(d.y,0.), mu=max(dot(d,uSol),0.);
  vec3 c=mix(vec3(.82,.40,.20),vec3(.40,.31,.42),smoothstep(-.01,.17,h)); c=mix(c,vec3(.045,.10,.27),smoothstep(.08,.55,h));
  c=mix(c,c*vec3(.72,.80,1.02),smoothstep(.2,-.9,dot(d,uSol))*.7);
  return c+vec3(1.,.50,.20)*(pow(mu,6.)*.20+pow(mu,48.)*.34)+vec3(1.,.78,.48)*(pow(mu,700.)*1.3+pow(mu,6000.)*14.); }`;

function ruido3D() { // R = formas grandes, G = detalhe (perlin/worley repetivel)
  const S = 64, rnd = sorteio(77), out = new Uint8Array(S * S * S * 2);
  const worley = (n) => { const p = Array.from({ length: n * n * n }, () => [rnd(), rnd(), rnd()]), r = new Float32Array(S * S * S); let k = 0;
    for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const fx = x / S * n, fy = y / S * n, fz = z / S * n, ix = fx | 0, iy = fy | 0, iz = fz | 0; let m = 9;
      for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = p[((iz + c + n) % n) * n * n + ((iy + b + n) % n) * n + (ix + a + n) % n], dx = ix + a + q[0] - fx, dy = iy + b + q[1] - fy, dz = iz + c + q[2] - fz, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
      r[k++] = 1 - Math.min(1, Math.sqrt(m)); } return r; };
  const a = worley(3), b = worley(6), c = worley(12), d = worley(22), junta = (f, canal) => { let lo = 9, hi = -9; const v = new Float32Array(S ** 3); for (let i = 0; i < v.length; i++) { v[i] = f(i); lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); } for (let i = 0; i < v.length; i++) out[i * 2 + canal] = 255 * (v[i] - lo) / (hi - lo); };
  junta((i) => a[i] * .6 + b[i] * .28 + c[i] * .12, 0); junta((i) => b[i] * .25 + c[i] * .45 + d[i] * .3, 1);
  const t = new THREE.Data3DTexture(out, S, S, S); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

export function criar({ N = 32, obturador = .55 / 30 } = {}) {
  const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, alpha: true });
  R.setSize(W, H); R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(R.domElement);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, W / H, .1, 400);
  const sol = new THREE.DirectionalLight(0xffd0a0, 3), contra = new THREE.DirectionalLight(0xffffff, 0); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 60 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; cena.add(sol, contra);
  const pm = new THREE.PMREMGenerator(R), envs = {};
  const envCeu = (v) => { const k = "c" + v.toArray().map((x) => x.toFixed(2)); return envs[k] ||= (() => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uSol: { value: v.clone() } }, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 p;" + CEU + "void main(){vec3 d=normalize(p);vec3 c=min(ceu(d),vec3(6.));if(d.y<0.){float n=.5+.5*sin(d.x*9.+sin(d.z*7.)*2.)*sin(d.z*8.);c=mix(vec3(.70,.40,.26),mix(vec3(.13,.14,.24),vec3(.46,.31,.27),n),smoothstep(0.,-.25,d.y));}gl_FragColor=vec4(c,1.);}" }))); return pm.fromScene(s, .01).texture; })(); };
  const envEstudio = (nome, paineis, base = 0x05070c) => envs[nome] ||= (() => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50), new THREE.MeshBasicMaterial({ color: base, side: THREE.BackSide })));
    for (const [cor, f, w, h, x, y, z] of paineis) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } return pm.fromScene(s, .01).texture; })();

  // ---------- telas intermediarias ----------
  R.extensions.get("EXT_float_blend"); R.extensions.get("OES_texture_float_linear"); R.extensions.get("EXT_color_buffer_float");
  const alvo = (w, h, type = THREE.HalfFloatType, depthBuffer = false) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const wb = W / 2, hb = H / 2, aF = alvo(W, H, undefined, true), sF = alvo(W, H, THREE.FloatType), sB = alvo(wb, hb), b1 = alvo(wb, hb), b2 = alvo(wb, hb), c0 = alvo(W, H), g0 = alvo(270, 480), g1 = alvo(270, 480), g2 = alvo(135, 240), g3 = alvo(135, 240);
  const cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sq = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sq.add(quad);
  const passe = (frag, u, o = {}) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 v;" + frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...o });
  const roda = (m, dst) => { quad.material = m; R.setRenderTarget(dst); R.render(sq, cq); };
  const um = THREE.OneFactor, soma = passe("uniform sampler2D a;uniform float p;void main(){gl_FragColor=min(texture2D(a,v),vec4(12.))*p;}", { a: null, p: 1 }, { blending: THREE.CustomBlending, blendSrc: um, blendDst: um, blendSrcAlpha: um, blendDstAlpha: um, transparent: true });
  const borra = passe("uniform sampler2D a;uniform vec2 d;uniform float s;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-14;i<=14;i++){float f=float(i),g=exp(-f*f/(2.*s*s));c+=texture2D(a,v+d*f)*g;w+=g;}gl_FragColor=c/w;}", { a: null, d: new THREE.Vector2(), s: 4 });
  const borrar = (de, tmp, para, w, h, s) => { borra.uniforms.s.value = s; borra.uniforms.a.value = de.texture; borra.uniforms.d.value.set(1 / w, 0); roda(borra, tmp); borra.uniforms.a.value = tmp.texture; borra.uniforms.d.value.set(0, 1 / h); roda(borra, para); };
  const compor = passe("uniform sampler2D f,b;void main(){vec4 c=texture2D(f,v);gl_FragColor=vec4(c.rgb+texture2D(b,v).rgb*(1.-clamp(c.a,0.,1.)),1.);}", { f: sF.texture, b: b2.texture });
  const claro = passe("uniform sampler2D a;void main(){vec3 c=vec3(0.);for(int x=0;x<4;x++)for(int y=0;y<4;y++)c+=min(texture2D(a,v+(vec2(x,y)-1.5)/vec2(1080.,1920.)).rgb,vec3(5.))/16.;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.7,1.5,l),1.);}", { a: c0.texture });
  const final = passe(`uniform sampler2D a,g,k;uniform float t,b,ex,fl;
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t*37.)*43758.5453);}
   vec3 s(vec3 x){return mix(12.92*x,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x));}
   void main(){vec2 q=v-.5;vec2 ca=q*dot(q,q)*.0035;vec3 c=vec3(texture2D(a,v+ca).r,texture2D(a,v).g,texture2D(a,v-ca).b);
   c+=(texture2D(g,v).rgb*.22+texture2D(k,v).rgb*.26)*b; c*=ex*(1.-1.05*dot(q*vec2(.95,.8),q*vec2(.95,.8)));
   c=mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c)); c=s(c); c=mix(c,c*c*(3.-2.*c),.28); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.08);
   c=mix(vec3(.010,.013,.026),vec3(1.),c); c=mix(c,vec3(1.,.96,.9),fl); c+=(h(gl_FragCoord.xy)-.5)*.016; gl_FragColor=vec4(c,1.);}`, { a: c0.texture, g: g0.texture, k: g2.texture, t: 0, b: 1, ex: 1, fl: 0 });
  // ---------- fundos ----------
  const mCeu = passe(`precision highp sampler3D; uniform sampler3D uR; uniform mat4 uInv; uniform vec3 uCam; uniform vec2 uVento; uniform float uSem,uTopo;` + CEU + `
   const float FUNDO=170.;
   float dens(vec3 p,bool det){ float h=(p.y-uTopo+FUNDO)/FUNDO; if(h<0.||h>1.)return 0.; vec3 q=p+vec3(uVento.x,0.,uVento.y);
    float g=texture(uR,q/vec3(1500.,900.,1500.)+.3).r, n=texture(uR,q/vec3(430.,330.,430.)).r; n=mix(n,g,.42);
    float d=clamp((n-mix(.20,.90,h*h*.4+h*.6))*4.6,0.,1.); if(d<=0.||!det)return d; float e=texture(uR,q/vec3(105.,90.,105.)).g*.65+texture(uR,q/vec3(37.)).g*.35; return clamp(d-(1.-e)*.72*(1.-d*.65),0.,1.); }
   void main(){ vec4 f=uInv*vec4(v*2.-1.,1.,1.); vec3 d=normalize(f.xyz/f.w-uCam); vec3 cor=ceu(d), ac=vec3(0.); float T=1.;
    if(d.y<-.004){ float t0=max(0.,(uTopo-uCam.y)/d.y), t1=min((uTopo-FUNDO-uCam.y)/d.y,5200.); float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uSem)*43758.5453), t=t0, mu=dot(d,uSol);
     float fase=.55+.9*pow(max(mu,0.),6.)+.25*max(mu,0.); bool pr=true;
     for(int i=0;i<84;i++){ float ps=max(2.6,t*.021); if(pr){t+=ps*r;pr=false;} if(t>t1||T<.015)break; vec3 p=uCam+d*t; float de=dens(p,true);
      if(de>.005){ float o=0.,l=6.; for(int j=0;j<5;j++){ o+=dens(p+uSol*l,j<2)*l*.75; l*=1.75; } float h=clamp((p.y-uTopo+FUNDO)/FUNDO,0.,1.);
       float luz=exp(-o*.075)*.95+exp(-o*.016)*.17; float po=1.-exp(-de*7.*.05);
       vec3 c=vec3(1.35,.70,.34)*1.5*luz*fase*(.35+.65*po+.35*h)+mix(vec3(.045,.06,.15),vec3(.15,.17,.31),h);
       c=mix(ceu(normalize(vec3(d.x,.012,d.z)))*.92,c,exp(-t/2300.)); float a=1.-exp(-de*ps*.055); ac+=T*a*c; T*=1.-a; }
      t+=ps; }
     vec3 hz=ceu(normalize(vec3(d.x,.012,d.z))); cor=mix(mix(vec3(.16,.20,.30),hz,exp(d.y*9.)),hz,.25); }
    gl_FragColor=vec4(ac+cor*T,1.); }`, { uR: ruido3D(), uInv: new THREE.Matrix4(), uCam: new THREE.Vector3(), uSol: new THREE.Vector3(), uVento: new THREE.Vector2(), uSem: 0, uTopo: -26 });
  const mEst = passe("uniform vec3 c1,c2,c3;uniform vec2 p;void main(){vec2 q=(v-p)*vec2(1.,1.25);float r=length(q);vec3 c=mix(c1,c2,smoothstep(0.,.75,r));c+=c3*exp(-pow((v.y-.30)*4.5,2.))*.5;gl_FragColor=vec4(c,1.);}", { c1: new THREE.Color(), c2: new THREE.Color(), c3: new THREE.Color(), p: new THREE.Vector2(.5, .55) });

  const vx = new THREE.Vector3(), vy = new THREE.Vector3(), pv = new THREE.Matrix4(), alvoV = new THREE.Vector3();
  // plano da tomada: { grupos, cam(t) -> {pos,alvo,fov,foco,abertura,roll}, estado(t), fundo:"ceu"|{c1,c2,c3}, sol:{dir,cor,f}, contra, env, borraFundo, brilho, exp, vento(t) }
  function apontar(c, lx, ly, jx, jy) {
    cam.fov = c.fov; cam.aspect = W / H; cam.position.copy(c.pos); cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); cam.lookAt(c.alvo); cam.updateMatrix();
    vx.setFromMatrixColumn(cam.matrix, 0); vy.setFromMatrixColumn(cam.matrix, 1); cam.position.addScaledVector(vx, lx).addScaledVector(vy, ly);
    const fh = 2 * Math.tan(c.fov * Math.PI / 360) * c.foco, fw = fh * W / H; cam.setViewOffset(W, H, -lx / fw * W + jx, ly / fh * H + jy, W, H); cam.updateMatrixWorld();
  }
  let todos = [];
  function quadro(t, tm, i0 = 0) {
    for (const g of todos) g.visible = tm.grupos.includes(g);
    cena.environment = tm.env; cena.environmentIntensity = tm.envF ?? 1; sol.color.set(tm.sol.cor); sol.intensity = tm.sol.f; contra.intensity = tm.contra?.f || 0; if (tm.contra) { contra.color.set(tm.contra.cor); contra.position.copy(tm.contra.dir).multiplyScalar(20); }
    tm.porQuadro?.(t);
    // fundo
    tm.estado?.(t); apontar(tm.cam(t), 0, 0, 0, 0);
    if (tm.fundo === "ceu") { const u = mCeu.uniforms; pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); u.uInv.value.copy(pv); u.uCam.value.copy(cam.position); u.uSol.value.copy(tm.sol.dir).normalize(); u.uVento.value.copy(tm.vento(t)); u.uSem.value = (t * 91.7) % 10; u.uTopo.value = tm.topo ?? -26; roda(mCeu, sB); }
    else { for (const k of ["c1", "c2", "c3"]) mEst.uniforms[k].value.set(tm.fundo[k]); mEst.uniforms.p.value.set(...(tm.fundo.p || [.5, .55])); roda(mEst, sB); }
    borrar(sB, b1, b2, wb, hb, tm.borraFundo ?? 2);
    // frente
    R.setRenderTarget(sF); R.clear(); const n = tm.n || N;
    for (let i = 0; i < n; i++) {
      const tt = Math.max(0, t + (halton(i + 1, 5) - .5) * obturador), c = tm.cam(tt), r = c.abertura * Math.sqrt((i + .5) / n), a = i * 2.399963; tm.estado?.(tt, i);
      apontar(c, Math.cos(a) * r, Math.sin(a) * r, halton(i + 1, 2) - .5, halton(i + 1, 3) - .5);
      sol.position.copy(tm.sol.dir).normalize().multiplyScalar(25).add(alvoV.set(halton(i + 1, 7) - .5, halton(i + 1, 11) - .5, halton(i + 1, 13) - .5).multiplyScalar(tm.sol.macia ?? 1.5));
      R.autoClear = true; R.setRenderTarget(aF); R.render(cena, cam); R.autoClear = false; soma.uniforms.a.value = aF.texture; soma.uniforms.p.value = 1 / n; roda(soma, sF);
    }
    R.autoClear = true; roda(compor, c0); roda(claro, g0); borrar(g0, g1, g0, 270, 480, 4); borrar(g0, g3, g2, 135, 240, 8);
    const f = final.uniforms; f.t.value = t % 1; f.b.value = tm.brilho ?? 1; f.ex.value = tm.exp ?? 1; f.fl.value = tm.flash?.(t) || 0; roda(final, null); R.getContext().finish();
  }
  return { R, cena, cam, quadro, envCeu, envEstudio, grupo: () => { const g = new THREE.Group(); cena.add(g); todos.push(g); return g; } };
}

// Legenda palavra por palavra. frases: "linha 1 / linha 2 | proxima frase", *destaque* vira caixinha; os tempos saem do tempos.json na ordem
export function legendador(el, frases, cenas) {
  const F = []; cenas.forEach((c, i) => { let k = 0; const conta = (s) => s.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
    frases[i].split("|").forEach((f) => { const linhas = f.trim().split("/").map((l) => (l.trim().match(/\*[^*]+\*|[^\s*]+/g) || []).map((p) => { const d = p[0] === "*", w = p.replace(/\*/g, ""), t = c.palavras[Math.min(k, c.palavras.length - 1)].t; k += conta(w); return { w, d, t }; })); F.push({ linhas, ini: linhas[0][0].t - .06, fimCena: c.fim }); }); });
  F.forEach((f, i) => { f.fim = Math.min(F[i + 1]?.ini ?? 1e9, f.fimCena + .35); });
  return (t) => { const f = F.find((x) => t >= x.ini && t < x.fim); if (!f) { el.innerHTML = ""; return; } const todas = f.linhas.flat(); el.style.opacity = 1 - suave(t, f.fim - .12, f.fim);
    el.innerHTML = f.linhas.map((l) => `<div class="l">${l.map((p) => { const i = todas.indexOf(p), k = suave(t, p.t - .06, p.t + .12), atual = p.d || !(todas[i + 1] && t > todas[i + 1].t);
      const cx = p.d ? `<span class="cx" style="opacity:${k};width:calc(${k * 100}% + ${32 * k}px)"><i style="left:0;top:0"></i><i style="left:100%;top:0"></i><i style="left:0;top:100%"></i><i style="left:100%;top:100%"></i></span>` : "";
      return `<span class="w" style="${p.d ? "margin:0 24px;" : ""}">${cx}<span style="display:inline-block;font-weight:${atual ? 800 : 600};opacity:${k};filter:blur(${((1 - k) * 9).toFixed(1)}px)">${p.w}</span></span>`; }).join("")}</div>`).join(""); };
}
