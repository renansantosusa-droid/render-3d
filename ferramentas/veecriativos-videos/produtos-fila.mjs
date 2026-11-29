// Video de fala da Vee no formato "duvida -> ferramenta": cada produto que ela cita entra numa FILA
// VERTICAL de capas no lado direito (pop + som), balao com a duvida da seguidora no alto, tarja rosa com
// o nome do produto, zoom leve alternando por bloco e fechamento "11 PRODUTOS / POR R$97 / COMENTA BLACK".
// Voz original, sem musica. Primeiro video: roteiros/fila01-ferramentas-black.json (29/11/2026).
// Uso: node produtos-fila.mjs roteiro.json [--previa]   (--previa = so um JPG de quadros pra conferir; o
//      video inteiro roda no GitHub: node enviar-fila-gh.mjs <lote> roteiros/x.json)
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { createRequire } from "module";

const RAIZ = path.resolve(import.meta.dirname, "../..");
const LAYOUT = path.join(RAIZ, "ferramentas/layout-post-instagram");
const require = createRequire(path.join(LAYOUT, "package.json"));
const { createCanvas, GlobalFonts, loadImage } = require("@napi-rs/canvas");
const FFMPEG = process.env.FFMPEG || path.join(LAYOUT, "node_modules/ffmpeg-static/ffmpeg.exe");
const FONTES = path.join(import.meta.dirname, "fonts");
GlobalFonts.registerFromPath(path.join(FONTES, "Inter-SemiBold.ttf"), "VC-texto");
GlobalFonts.registerFromPath(path.join(FONTES, "Inter-Bold.otf"), "VC-forte");
GlobalFonts.registerFromPath(path.join(LAYOUT, "fonts/NotoColorEmoji.ttf"), "VC-emoji");
const SONS = path.join(import.meta.dirname, "sons");

const W = 1080, H = 1920, FPS = 30;
const ROSA = "#ff4f9a";
const rot = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const PREVIA = process.argv.includes("--previa");
const SRC = path.join(RAIZ, rot.arquivo);
const SAIDA = path.join(RAIZ, rot.saida || "dados/veecriativos/videos-novos");
const TMP = path.join(SAIDA, `.tmp-fila-${process.pid}`);
fs.mkdirSync(TMP, { recursive: true });

function ffmpeg(args) {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("ffmpeg falhou");
}
const info = spawnSync(FFMPEG, ["-hide_banner", "-i", SRC], { encoding: "utf8" }).stderr;
const [, hh, mm, ss] = info.match(/Duration: (\d+):(\d+):([\d.]+)/);
const TOTAL = +hh * 3600 + +mm * 60 + +ss;
const NQ = Math.floor(TOTAL * FPS);

// ---------- capas (3:4) ----------
// margem de seguranca: fora da barra de cima (~230), dos botoes da direita (~120) e da legenda embaixo (~380)
const CW = 170, CH = 227, GAP = 12, CX = W - CW - 125, CY0 = 250;
function capaCover(img, w, h) {
  const c = createCanvas(w, h), g = c.getContext("2d");
  const s = Math.max(w / img.width, h / img.height);
  g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
  return c;
}
const capas = [];
for (const p of rot.produtos) {
  const img = await loadImage(path.join(RAIZ, p.img));
  const c = capaCover(img, 600, 800), g = c.getContext("2d");
  if (p.montarCapa) { // mesmo estilo das capas oficiais: degrade escuro + 1a linha branca, 2a rosa
    const gr = g.createLinearGradient(0, 380, 0, 800);
    gr.addColorStop(0, "rgba(40,12,30,0)"); gr.addColorStop(0.55, "rgba(60,18,45,0.92)"); gr.addColorStop(1, "rgba(35,10,28,1)");
    g.fillStyle = gr; g.fillRect(0, 380, 600, 420);
    g.textAlign = "center"; g.font = "64px VC-forte";
    g.fillStyle = "#fff"; g.fillText(p.montarCapa[0], 300, 640);
    g.fillStyle = ROSA; g.fillText(p.montarCapa[1], 300, 712);
    g.font = "20px VC-texto"; g.fillStyle = "rgba(255,255,255,0.75)"; g.fillText("@ V E E C R I A T I V O S", 300, 765);
  }
  capas.push(c);
}

// ---------- desenho ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const easeBack = x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const r3 = x => Math.round(x * 1000) / 1000;
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function quebrar(g, texto, larg) {
  const linhas = []; let at = "";
  for (const p of texto.split(" ")) { const t = at ? at + " " + p : p; if (g.measureText(t).width > larg && at) { linhas.push(at); at = p; } else at = t; }
  if (at) linhas.push(at); return linhas;
}
const F = rot.final;

function estado(t) {
  const st = { cards: [], q: null, pill: null, fim: null };
  rot.produtos.forEach((p, i) => {
    if (t < p.t) return;
    const a = t - p.t, k = clamp(a / 0.45);
    let s = k < 1 ? easeBack(k) : 1, ativo = false;
    const prox = rot.produtos[i + 1]?.t ?? F.onze;
    if (t < prox) ativo = true;
    if (t >= F.onze) { // onda: cada capa pulsa uma vez, de cima pra baixo
      const b = t - F.onze - i * 0.12; if (b > 0 && b < 0.5) s *= 1 + 0.1 * Math.sin(Math.PI * b / 0.5);
      ativo = true;
    }
    st.cards.push([i, r3(s), r3(clamp(a / 0.15)), r3(k < 1 ? (1 - k) : 0), ativo]);
  });
  const q = rot.perguntas.find(q => t >= q.de && t < q.ate);
  if (q) st.q = [rot.perguntas.indexOf(q), r3(clamp((t - q.de) / 0.3)), r3(clamp((q.ate - t) / 0.2))];
  const iP = rot.produtos.findLastIndex(p => t >= p.t);
  if (iP >= 0) {
    const p = rot.produtos[iP], fimP = Math.min(rot.perguntas.find(q => q.de > p.t)?.de ?? F.onze, F.onze);
    if (t < fimP) st.pill = [iP, r3(clamp((t - p.t) / 0.3)), r3(clamp((fimP - t) / 0.2))];
  }
  if (t >= F.onze) st.fim = [r3(clamp((t - F.onze) / 0.3)), t >= F.preco ? r3(clamp((t - F.preco) / 0.3)) : -1, t >= F.black ? r3(clamp((t - F.black) / 0.3)) : -1];
  return st;
}

function quadroOverlay(t) {
  const st = estado(t), chave = JSON.stringify(st);
  const c = createCanvas(W, H), g = c.getContext("2d");
  // fila de capas
  for (const [i, s, al, desliza, ativo] of st.cards) {
    const x = CX + desliza * 90, y = CY0 + i * (CH + GAP), cx = x + CW / 2, cy = y + CH / 2;
    g.save(); g.globalAlpha = al; g.translate(cx, cy); g.rotate(-desliza * 0.12); g.scale(s, s); g.translate(-cx, -cy);
    g.shadowColor = ativo ? "rgba(255,79,154,0.85)" : "rgba(0,0,0,0.45)"; g.shadowBlur = ativo ? 34 : 18; g.shadowOffsetY = ativo ? 0 : 6;
    rr(g, x - 5, y - 5, CW + 10, CH + 10, 20); g.fillStyle = ativo ? ROSA : "#fff"; g.fill();
    g.shadowColor = "transparent";
    g.save(); rr(g, x, y, CW, CH, 15); g.clip(); g.drawImage(capas[i], x, y, CW, CH); g.restore();
    g.restore();
  }
  // balao da duvida
  if (st.q) {
    const [iq, ent, sai] = st.q, al = Math.min(ent, sai), s = 0.85 + 0.15 * easeBack(ent);
    g.save(); g.globalAlpha = al; g.translate(100, 270); g.scale(s, s); g.translate(-100, -270);
    g.font = "42px VC-forte"; const lin = quebrar(g, rot.perguntas[iq].texto, 600);
    const bx = 80, by = 250, bw = 680, bh = 92 + lin.length * 56 + 18;
    g.shadowColor = "rgba(0,0,0,0.35)"; g.shadowBlur = 24; g.shadowOffsetY = 8;
    rr(g, bx, by, bw, bh, 34); g.fillStyle = "#fff"; g.fill(); g.shadowColor = "transparent";
    g.beginPath(); g.moveTo(bx + 70, by + bh - 2); g.lineTo(bx + 60, by + bh + 34); g.lineTo(bx + 112, by + bh - 2); g.fill();
    g.font = "28px VC-forte, VC-emoji"; g.fillStyle = ROSA; g.fillText("💬 DÚVIDA DE SEGUIDORA", bx + 40, by + 62);
    g.font = "42px VC-forte"; g.fillStyle = "#1d1d1f";
    lin.forEach((l, k) => g.fillText(l, bx + 40, by + 124 + k * 54));
    g.restore();
  }
  // tarja rosa com o produto
  if (st.pill) {
    const [ip, ent, sai] = st.pill, al = Math.min(ent, sai), s = 0.7 + 0.3 * easeBack(ent);
    const nome = rot.produtos[ip].nome;
    g.save(); g.globalAlpha = al;
    let fs_ = 58; g.font = `${fs_}px VC-forte`; while (g.measureText(nome).width > 600) { fs_ -= 2; g.font = `${fs_}px VC-forte`; }
    const tw = g.measureText(nome).width, bw = tw + 72, bx = 80, by = 250, bh = 150;
    g.translate(bx + bw / 2, by + bh / 2); g.scale(s, s); g.rotate(-0.025); g.translate(-(bx + bw / 2), -(by + bh / 2));
    g.shadowColor = "rgba(0,0,0,0.35)"; g.shadowBlur = 22; g.shadowOffsetY = 8;
    rr(g, bx, by, bw, bh, 30); g.fillStyle = ROSA; g.fill(); g.shadowColor = "transparent";
    g.font = "26px VC-forte, VC-emoji"; g.fillStyle = "rgba(255,255,255,0.92)"; g.fillText("✨ A FERRAMENTA CERTA:", bx + 36, by + 50);
    g.font = `${fs_}px VC-forte`; g.fillStyle = "#fff"; g.fillText(nome, bx + 36, by + 118);
    g.restore();
  }
  // fechamento
  if (st.fim) {
    const [e1, e2, e3] = st.fim, bx = 80, bw = 680, by = 1170;
    g.save(); g.globalAlpha = e1;
    const bh = 350;
    g.shadowColor = "rgba(0,0,0,0.5)"; g.shadowBlur = 30;
    rr(g, bx, by, bw, bh, 36); g.fillStyle = "rgba(18,8,16,0.93)"; g.fill(); g.shadowColor = "transparent";
    g.lineWidth = 5; g.strokeStyle = ROSA; g.stroke();
    g.textAlign = "center"; const cx = bx + bw / 2;
    if (e3 < 0) {
      const s1 = 0.8 + 0.2 * easeBack(e1);
      g.save(); g.translate(cx, by + 140); g.scale(s1, s1); g.font = "84px VC-forte"; g.fillStyle = "#fff"; g.fillText("11 PRODUTOS", 0, 0); g.restore();
      if (e2 >= 0) {
        const s2 = 0.6 + 0.4 * easeBack(e2);
        g.save(); g.globalAlpha = e1 * e2; g.translate(cx, by + 290); g.scale(s2, s2); g.font = "120px VC-forte"; g.fillStyle = ROSA; g.fillText("POR R$97", 0, 0); g.restore();
      }
    } else {
      const s3 = 0.6 + 0.4 * easeBack(e3);
      g.save(); g.globalAlpha = e3; g.translate(cx, by + 120); g.scale(s3, s3);
      g.font = "80px VC-forte, VC-emoji"; g.fillStyle = "#fff"; g.fillText("COMENTA 👇", 0, 0);
      g.font = "170px VC-forte"; g.fillStyle = ROSA; g.fillText("BLACK", 0, 180);
      g.restore();
    }
    g.restore();
  }
  return { c, chave };
}

// ---------- zoom por bloco (duvida = 1.0, resposta = punch 1.07, fechamento = 1.1) ----------
const blocos = [{ de: 0, zoom: 1 }];
for (const q of rot.perguntas) blocos.push({ de: q.de, zoom: 1 });
for (const p of rot.produtos) blocos.push({ de: p.t, zoom: 1.07 });
blocos.push({ de: F.onze, zoom: 1.1 });
blocos.sort((a, b) => a.de - b.de);
const q = t => Math.round(t * FPS);
const pedacos = blocos.filter((b, i) => i === 0 || q(b.de) > q(blocos[i - 1].de))
  .map((b, i, arr) => ({ f0: q(b.de), f1: i + 1 < arr.length ? q(arr[i + 1].de) : NQ, zoom: b.zoom }));
const filtroBase = p => [`scale=${Math.round(W * p.zoom)}:${Math.round(H * p.zoom)}`,
  `crop=${W}:${H}:(iw-${W})*0.42:(ih-${H})*0.3`, `fps=${FPS}`, "setsar=1", "format=yuv420p"].join(",");

if (PREVIA) {
  const tempos = rot.previa || [1.5, 5.9, 24, 27.6, 45, 62.4, 83.4, 98.3, 113, 123.2, 126.4, 129];
  const quadros = tempos.map((t, i) => {
    const p = pedacos.filter(p => p.f0 <= q(t)).at(-1), ov = path.join(TMP, `po${i}.png`), out = path.join(TMP, `pq${i}.png`);
    fs.writeFileSync(ov, quadroOverlay(t).c.toBuffer("image/png"));
    ffmpeg(["-ss", String(t), "-i", SRC, "-i", ov, "-frames:v", "1", "-filter_complex",
      `[0:v]${filtroBase(p)}[b];[b][1:v]overlay=0:0,scale=360:-2,drawtext=text='${t.toFixed(1)}s':x=6:y=6:fontsize=22:fontcolor=yellow:box=1:boxcolor=black`, out]);
    return out;
  });
  const col = 6;
  const saida = path.join(SAIDA, `${rot.nome}_previa.jpg`);
  ffmpeg([...quadros.flatMap(x => ["-i", x]), "-filter_complex",
    `${quadros.map((_, i) => `[${i}:v]`).join("")}xstack=inputs=${quadros.length}:layout=${quadros.map((_, i) => `${(i % col) * 360}_${Math.floor(i / col) * 640}`).join("|")}`, saida]);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log("previa:", path.relative(RAIZ, saida));
  process.exit(0);
}

// 1) camada de desenho: so grava PNG quando muda
let ultimo = null, listaOv = [], nPng = 0;
for (let f = 0; f < NQ; f++) {
  const t = f / FPS, st = JSON.stringify(estado(t));
  if (ultimo && st === ultimo.chave) { ultimo.n++; continue; }
  const arq = path.join(TMP, `o${String(nPng++).padStart(5, "0")}.png`);
  fs.writeFileSync(arq, quadroOverlay(t).c.toBuffer("image/png"));
  ultimo = { chave: st, arq, n: 1 }; listaOv.push(ultimo);
}
fs.writeFileSync(path.join(TMP, "ov.txt"), listaOv.map(o => `file '${o.arq.replace(/\\/g, "/")}'\nduration ${(o.n / FPS).toFixed(6)}`).join("\n")
  + `\nfile '${listaOv.at(-1).arq.replace(/\\/g, "/")}'\n`);
console.log(`camada: ${nPng} desenhos em ${NQ} quadros`);

// 2) base com zoom por bloco
const clipes = pedacos.map((p, i) => {
  const out = path.join(TMP, `c${String(i).padStart(2, "0")}.mp4`);
  ffmpeg(["-ss", (p.f0 / FPS).toFixed(4), "-i", SRC, "-an", "-frames:v", String(p.f1 - p.f0), "-vf", filtroBase(p),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", out]);
  console.log(`pedaco ${i + 1}/${pedacos.length} ok`);
  return out;
});
fs.writeFileSync(path.join(TMP, "base.txt"), clipes.map(c => `file '${c.replace(/\\/g, "/")}'`).join("\n"));

// 3) sons: pop em cada produto e no "11", acerto no preco, magia no "comenta black"
const sons = [...rot.produtos.map(p => ["pop.wav", p.t, 0.55]), ["pop.wav", F.onze, 0.55], ["certo.wav", F.preco, 0.45], ["magia.wav", F.black, 0.6]];
const entradasSom = sons.flatMap(([s]) => ["-i", path.join(SONS, s)]);
// vozFora: quem pergunta fora da camera (sem microfone) fica mais baixo -> ganho so nesses trechos, com rampa de 60 ms
const ganho = (rot.vozFora || []).map(v => `${(Math.pow(10, v.db / 20) - 1).toFixed(4)}*clip(min((t-${v.de})/0.06\,(${v.ate}-t)/0.06)\,0\,1)`);
const vozBase = ganho.length ? `[2:a]volume=eval=frame:volume='1+${ganho.join("+")}'[voz]` : `[2:a]anull[voz]`;
const filtroSom = vozBase + ";" + sons.map(([, t, v], i) => `[${i + 3}:a]volume=${v},adelay=${Math.round(t * 1000)}:all=1[s${i}]`).join(";")
  + `;[voz]${sons.map((_, i) => `[s${i}]`).join("")}amix=inputs=${sons.length + 1}:normalize=0:duration=first,alimiter=limit=0.95:level=0[a]`;

const final = path.join(SAIDA, `${rot.nome}.mp4`);
ffmpeg(["-f", "concat", "-safe", "0", "-i", path.join(TMP, "base.txt"),
  "-f", "concat", "-safe", "0", "-i", path.join(TMP, "ov.txt"), "-i", SRC, ...entradasSom,
  "-filter_complex", `[1:v]fps=30,format=rgba[ov];[0:v][ov]overlay=0:0:eof_action=repeat,format=yuv420p[v];${filtroSom}`,
  "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-profile:v", "high",
  "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-map_metadata", "-1", "-t", TOTAL.toFixed(3), final]);
fs.rmSync(TMP, { recursive: true, force: true });
console.log("pronto:", path.relative(RAIZ, final), `${TOTAL.toFixed(1)}s`);
