// Render "cinema" (cenas que somam muitas amostras por quadro, ex.: cartao5s). Roda no GitHub: render-hq.yml
//   node render-hq.mjs quadros <cena> <t1,t2,...> <amostras>      -> saida/q-<t>.png
//   node render-hq.mjs parte   <cena> <ini> <fim> <amostras>      -> saida/f-00000.png (quadros ini..fim-1, 30 fps)
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { chromium } from "playwright";
const RAIZ = process.cwd(), [modo, cena, a, b, c] = process.argv.slice(2);
const n = modo === "parte" ? c : b;
const lista = modo === "parte" ? Array.from({ length: b - a }, (_, i) => +a + i).map((i) => [i / 30, `f-${String(i).padStart(5, "0")}`]) : a.split(",").map((t) => [+t, `q-${t}`]);
const tipos = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": tipos[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
fs.mkdirSync("saida", { recursive: true });
const nav = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pg = await nav.newPage({ viewport: { width: 1080, height: 1920 } }); pg.setDefaultTimeout(600000);
let erro = false; pg.on("pageerror", (e) => { erro = true; console.error("ERRO NA PAGINA:", e.message); });
pg.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log("console:", m.text().slice(0, 1500)));
await pg.goto(`http://localhost:${srv.address().port}/${cena}.html?n=${n}`);
await pg.waitForFunction(() => window.pronto === true, null, { timeout: 90000 });
for (const [t, nome] of lista) { const i0 = Date.now(); await pg.evaluate((t) => window.renderFrame(t), t); await pg.screenshot({ path: `saida/${nome}.png` }); console.log(nome, ((Date.now() - i0) / 1000).toFixed(1) + "s"); }
await nav.close(); srv.close(); process.exit(erro ? 1 : 0);
