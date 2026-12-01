// Converte um personagem FBX da Mixamo em GLB usando o three.js do projeto num Chrome sem janela.
// Uso: node ferramentas/fbx-para-glb.mjs assets/james.fbx assets/james.glb [--clarear]
// Depois comprima como o da instrutora:
//   npx gltf-transform optimize assets/james.glb public/models/james.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify false
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLAREAR_ARG = process.argv.includes("--clarear");
const [entrada, saida] = process.argv.slice(2).filter((x) => !x.startsWith("--"));
if (!entrada || !saida) { console.log("Uso: node ferramentas/fbx-para-glb.mjs <entrada.fbx> <saida.glb>"); process.exit(1); }

const three = pathToFileURL(join(RAIZ, "node_modules/three/")).href;
const pagina = `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"${three}build/three.module.js","three/addons/":"${three}examples/jsm/"}}</script>`;
const arquivo = join(RAIZ, "ferramentas/.conversor.html");
writeFileSync(arquivo, pagina);

console.log("abrindo o navegador");
const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
const p = await b.newPage();
p.on("console", (m) => console.log("[página]", m.text()));
await p.goto(pathToFileURL(arquivo).href);
const fbx = readFileSync(resolve(entrada)).toString("base64");
console.log("arquivo lido", (fbx.length / 1e6).toFixed(1), "MB em base64");
const glb = await p.evaluate(async ([b64, CLAREAR]) => {
  const THREE = await import("three");
  const { FBXLoader } = await import("three/addons/loaders/FBXLoader.js");
  const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const obj = new FBXLoader().parse(bytes.buffer, "");
  // a malha fica com o material padrão do glTF (cor + textura), como a da instrutora
  let ossos = 0, malhas = 0;
  obj.traverse((o) => {
    if (o.isBone) ossos++;
    if (o.isMesh) {
      malhas++;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      const novos = ms.map((m) => new THREE.MeshStandardMaterial({ name: m.name, map: m.map || null, color: m.map ? 0xffffff : m.color, roughness: 0.75, metalness: 0, transparent: m.transparent, alphaTest: m.alphaTest }));
      o.material = Array.isArray(o.material) ? novos : novos[0];
    }
  });
  obj.animations = [];
  console.log(`ossos: ${ossos}, malhas: ${malhas}`);
  // as texturas embutidas no FBX carregam depois do parse: espera todas (ou tira a que não carregar)
  const mats = [];
  obj.traverse((o) => { if (o.isMesh) mats.push(...(Array.isArray(o.material) ? o.material : [o.material])); });
  // a imagem só aparece em map.image quando termina de carregar: espera até 20 s por cada uma
  await Promise.all(mats.map(async (m) => {
    if (!m.map) return;
    for (let i = 0; i < 200; i++) {
      const img = m.map.image;
      if (img && (img.naturalWidth || img.width)) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    console.log("sem imagem: " + m.name);
    m.map = null;
  }));
  console.log("texturas: " + mats.map((m) => m.name + (m.map ? " ✓" : " ✗")).join(", "));
  // --clarear: roupa preta vira grafite (cinza azulado), para o personagem não sumir no fundo escuro do estúdio.
  // Só mexe em pixel escuro e quase sem cor (tecido preto); pele, cabelo colorido e detalhes ficam iguais.
  if (CLAREAR) {
    for (const m of mats) {
      const img = m.map?.image;
      if (!img) continue;
      const cv = document.createElement("canvas");
      cv.width = img.naturalWidth || img.width; cv.height = img.naturalHeight || img.height;
      const cx = cv.getContext("2d");
      cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, cv.width, cv.height), px = d.data;
      let n = 0;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b);
        // tecido escuro e frio (preto ou azul-marinho): azul não menor que o vermelho; a pele é quente e fica igual
        if (mx < 80 && b >= r - 4) {
          const k = (r + g + b) / 3;
          px[i] = Math.min(255, 58 + k * 1.5); px[i + 1] = Math.min(255, 66 + k * 1.5); px[i + 2] = Math.min(255, 80 + k * 1.5);
          n++;
        }
      }
      cx.putImageData(d, 0, 0);
      m.map.image = cv;
      m.map.needsUpdate = true;
      console.log(`clareado ${m.name}: ${(100 * n / (px.length / 4)).toFixed(0)}% dos pixels`);
      window.__previas = window.__previas || [];
      window.__previas.push(cv.toDataURL("image/png"));
    }
  }
  console.log("exportando");
  const r = await new GLTFExporter().parseAsync(obj, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  console.log("exportado " + r.byteLength);
  let s = "";
  const u = new Uint8Array(r);
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}, [fbx, CLAREAR_ARG]);
// prévias das texturas clareadas, para conferir
const previas = await p.evaluate(() => window.__previas || []);
previas.forEach((u, i) => writeFileSync(resolve(saida).replace(/\.glb$/, `-textura${i}.png`), Buffer.from(u.split(",")[1], "base64")));
writeFileSync(resolve(saida), Buffer.from(glb, "base64"));
await b.close();
console.log("ok:", saida, (Buffer.from(glb, "base64").length / 1e6).toFixed(1), "MB");
