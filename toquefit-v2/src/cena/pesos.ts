// Cena dos pesos livres: a instrutora em pé com um halter em cada mão, e o suporte de halteres atrás.
// A mesma cena serve a vários exercícios; a "variante" do roteiro escolhe o movimento dos braços:
//   (padrão) rosca direta · "desenvolvimento" acima da cabeça · "lateral" elevação lateral
// Coordenadas locais: x para a frente dela, y para cima, z para os lados; 1 unidade ≈ 85 cm.
import * as THREE from "three";
import type { CenaRoteiro, OpcoesCena } from "./motor";
import type { Enquadramento } from "./camera";
import { materiais, montarEstudio, sombra } from "./estudio";
import { criarPecas } from "./pecas";
import { carregarModelo, criarPessoa, type Pessoa } from "./pessoa";
import { cenaComRoteiro, type PoseBase } from "./roteiro3d";
import { V, ciclo, lerp, seg, type V3 } from "./util3d";
import type { Trecho } from "../player/timeline";

type Variante = "rosca" | "martelo" | "desenvolvimento" | "lateral";

interface Pose extends PoseBase {
  /** movimento dos braços: 0 = posição de partida, 1 = fim do movimento */
  k: number;
  /** tronco jogando para trás (roubando com a lombar), de 0 a 1 */
  arco: number;
}

const CAMS: Record<string, Enquadramento> = {
  side: { p: [0.4, 0.4, 7.0], l: [0.1, 0.2, 0], u: [0, 1, 0] },
  front: { p: [8.2, 0.75, 0.6], l: [0.0, 0.15, 0], u: [0, 1, 0] },
  tq: { p: [5.4, 1.5, 5.6], l: [0.1, 0.2, 0], u: [0, 1, 0] },
  // braços e tronco de perto, de lado e um pouco à frente
  close: { p: [2.6, 0.95, 4.4], l: [0.25, 0.6, 0], u: [0, 1, 0] },
  lento: { p: [2.0, 0.9, 5.0], l: [0.2, 0.5, 0], u: [0, 1, 0] },
};

export function criarPesos(o: OpcoesCena): CenaRoteiro {
  const variante: Variante = o.variante === "desenvolvimento" || o.variante === "lateral" || o.variante === "martelo" ? o.variante : "rosca";
  const rosca = variante === "rosca" || variante === "martelo";
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  montarEstudio(scene);
  const mats = materiais();
  const { metal, anilha, neon, estofado } = mats;
  const maq = new THREE.Group();
  maq.scale.setScalar(1.7);
  maq.position.y = -1.62;
  scene.add(maq);
  sombra(maq, 0, 0, 1.3, 1.0);
  const { peca, tubo } = criarPecas(maq);

  // ---- halter: pegador, duas anilhas sextavadas e um friso neon ----
  function halter(pai: THREE.Object3D, escala = 1) {
    const g = new THREE.Group();
    const pega = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.15, 12), metal);
    pega.rotation.x = Math.PI / 2;
    g.add(pega);
    for (const sd of [-1, 1]) {
      const an = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 6), anilha);
      an.rotation.x = Math.PI / 2;
      an.position.z = 0.1 * sd;
      const friso = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.008, 6), neon);
      friso.rotation.x = Math.PI / 2;
      friso.position.z = 0.076 * sd;
      g.add(an, friso);
    }
    g.scale.setScalar(escala);
    pai.add(g);
    return g;
  }
  const halteres = [halter(maq), halter(maq)];

  // ---- suporte de halteres atrás dela: duas prateleiras inclinadas ----
  const RX = -1.25;
  for (const sd of [-1, 1]) {
    tubo(0.022, V(RX, 0, 0.75 * sd), V(RX, 0.72, 0.75 * sd), metal);
    tubo(0.022, V(RX - 0.25, 0, 0.75 * sd), V(RX - 0.25, 0.45, 0.75 * sd), metal);
  }
  peca(0.18, 0.025, 1.55, estofado, V(RX + 0.02, 0.68, 0), V(1, -0.25, 0));
  peca(0.18, 0.025, 1.55, estofado, V(RX - 0.24, 0.42, 0), V(1, -0.25, 0));
  for (let i = 0; i < 5; i++) {
    const z = -0.6 + i * 0.3, e = 0.8 + i * 0.07;
    for (const [x, y] of [[RX + 0.02, 0.76], [RX - 0.24, 0.5]] as const) {
      const h = halter(maq, e);
      h.position.set(x, y + 0.02 * e, z);
      h.rotation.y = Math.PI / 2; // pegador de frente para quem chega
    }
  }

  // ---- medidas (trocadas ao carregar o modelo) ----
  let HUM: Pessoa | null = null;
  const tornozelos = [V(), V()], pontas = [V(), V()];
  const ombros = [V(), V()], cotovelos = [V(), V()], maos = [V(), V()];
  const peito = V(0, 1.4, 0);

  function pose(tr: Trecho, u: number): Pose {
    const P: Pose = { k: 0, arco: 0, labels: [] };
    const D = tr.t1 - tr.t0;
    const maoLbl = () => maos[1].clone().add(V(0.08, 0.06, 0.12));
    const cotLbl = () => cotovelos[1].clone().add(V(-0.04, 0, 0.16));
    switch (tr.id) {
      case "posicao": {
        if (u > tr.cue("largura") - 0.2) P.labels.push({ tx: "Pés na largura do quadril", at: V(0.08, 0.05, 0.3) });
        if (u > tr.cue("palmas") - 0.2) P.labels.push({ tx: variante === "rosca" ? "Palmas para a frente" : variante === "martelo" ? "Palmas viradas para o corpo" : "Halteres firmes nas mãos", at: maoLbl() });
        break;
      }
      case "cotovelos": {
        if (u > tr.cue("cotovelos") - 0.2) P.labels.push({ tx: rosca ? "Cotovelos ao lado do corpo" : variante === "lateral" ? "Cotovelos levemente dobrados" : "Cotovelos abaixo das mãos", at: cotLbl() });
        break;
      }
      case "subida": {
        const c = tr.cue("Suba"), e = tr.cue("cotovelo") + 0.4;
        P.k = seg(u, c, e);
        if (u > e - 0.3) P.labels.push({ tx: rosca ? "Só o cotovelo dobra" : variante === "lateral" ? "Até a linha do ombro" : "Quase estender", at: maoLbl() });
        break;
      }
      case "pico": {
        P.k = 1;
        if (u > tr.cue("aperte") - 0.2) P.labels.push({ tx: variante === "rosca" ? "Bíceps contraído" : variante === "martelo" ? "Bíceps e antebraço" : "Ombro trabalhando", at: ombros[1].clone().add(V(0.02, -0.12, 0.2)) });
        break;
      }
      case "descida": {
        const c = tr.cue("Desça");
        P.k = 1 - seg(u, c, c + 2);
        if (u > c + 1.4) P.labels.push({ tx: "Volta controlada", at: maoLbl() });
        break;
      }
      case "balanco-errado": {
        // sobe jogando o tronco para trás a cada repetição
        const c = Math.max(0.2, tr.cue("Jogar") - 0.5), fim = tr.cue("Assim") + 0.9;
        if (u > c && u < fim) {
          const k = ciclo(u - c, 0.45, 0.1, 0.6, 0.15, fim - c);
          P.k = k;
          P.arco = k;
        }
        if (u > tr.cue("lombar") - 0.2 && u < fim) P.labels.push({ tx: "Tronco jogando para trás", at: peito.clone().add(V(-0.25, -0.15, 0.2)), tom: "bad" });
        break;
      }
      case "certo": {
        const c = Math.max(0.2, tr.cue("certo") - 0.3);
        if (u > c) P.k = ciclo(u - c, 1.1, 0.4, 2, 0.4, D - c - 0.4);
        if (u > tr.cue("parado") - 0.2) P.labels.push({ tx: "Tronco parado", at: peito.clone().add(V(-0.2, -0.1, 0.22)) });
        break;
      }
      case "final": {
        const r = Math.max(0.1, tr.cue("repetições") - 0.2), d = tr.cue("descanse");
        P.k = ciclo(u - r, 1.1, 0.3, 1.6, 0, 3.0);
        if (u > Math.max(d, r + 3.0)) P.labels.push({ tx: "1 min entre as séries", at: V(0.1, 0.35, 0.35), tom: "dim" });
        break;
      }
    }
    return P;
  }

  const Z = V(0, 0, 1);
  /** onde fica o halter (meio da mão), a palma e o cotovelo, para cada exercício */
  function braco(i: number, k: number) {
    const h = HUM!, s = h.side[i], sd = s.sd, S = h.ombro(s);
    const L1 = s.L1, L2 = s.L2 + s.hand.palmLen * 0.62;
    if (rosca) {
      // cotovelo parado ao lado do corpo; o antebraço gira para a frente e para cima
      // (no martelo, a pegada é neutra: palmas para o corpo e o halter em pé)
      const E = S.clone().add(V(0.03, -L1 * 0.98, 0.03 * sd));
      const a = lerp(10, 140, k) * (Math.PI / 180);
      const dir = V(Math.sin(a), -Math.cos(a), 0);
      if (variante === "martelo") return { G: E.clone().addScaledVector(dir, L2), eixo: V(Math.cos(a), Math.sin(a), 0), palma: V(0, 0, -sd), bend: V(-1, -0.15, 0.15 * sd) };
      return { G: E.clone().addScaledVector(dir, L2), eixo: Z, palma: V(Math.cos(a), Math.sin(a), 0), bend: V(-1, -0.15, 0.15 * sd) };
    }
    if (variante === "desenvolvimento") {
      // da altura da orelha até quase estender acima da cabeça, cotovelos para fora
      const y = lerp(S.y + 0.12, S.y + (L1 + L2) * 0.94, k);
      const z = lerp(S.z + 0.16 * sd, S.z + 0.04 * sd, k);
      return { G: V(S.x + 0.02, y, z), eixo: V(1, 0, 0), palma: V(1, 0, 0), bend: V(0, -0.3, 1 * sd) };
    }
    // elevação lateral: braço quase reto abrindo para o lado até a linha do ombro
    const a = lerp(12, 88, k) * (Math.PI / 180), R = (L1 + L2) * 0.96;
    return { G: S.clone().add(V(0.06, -R * Math.cos(a), R * Math.sin(a) * sd)), eixo: V(1, 0, 0), palma: V(0, -1, 0), bend: V(-0.2, -1, 0.2 * sd) };
  }

  function aplicar(P: Pose) {
    if (!HUM) return;
    const h = HUM;
    // joelhos destravados: o corpo baixa um pouco e os pés continuam no chão
    h.girarCorpo(-7 * P.arco, V(0, 0.95, 0), V(0, -0.015, 0));
    h.curvarColuna(-10 * P.arco);
    for (let i = 0; i < 2; i++) {
      const s = h.side[i];
      h.setLeg(s, tornozelos[i], V(1, 0, 0.1 * s.sd), pontas[i]);
      const b = braco(i, P.k);
      const { E, W, S } = h.segurar(s, b.G, { eixo: b.eixo, palma: b.palma, bend: b.bend, clavicula: variante === "desenvolvimento" ? 0.3 : 0.12 });
      ombros[i].copy(S); cotovelos[i].copy(E); maos[i].copy(W);
      const g = halteres[i];
      g.position.copy(b.G);
      g.quaternion.setFromUnitVectors(Z, b.eixo.clone().normalize());
    }
    peito.copy(ombros[0]).add(ombros[1]).multiplyScalar(0.5).add(V(0.05, -0.2, 0));
    const pesc = h.loc(h.B.Neck);
    h.aim(h.B.Neck, pesc.clone().add(V(0.05, 0.25, 0)));
  }

  return cenaComRoteiro<Pose>(o, {
    scene, camera, raiz: maq, cams: CAMS,
    pessoa: () => HUM,
    obstaculos() {
      const pts: { a: V3; b: V3 }[] = [];
      for (let i = 0; i < 2; i++) pts.push({ a: ombros[i], b: cotovelos[i] }, { a: cotovelos[i], b: maos[i] });
      if (HUM) { const cab = HUM.cabeca(); pts.push({ a: cab, b: cab.clone().add(V(0, 0.16, 0)) }); }
      return pts;
    },
    pose,
    aposReplay(P, k) { P.k = lerp(P.k, 0, k); },
    aplicar,
    async carregar(onProg) {
      const modelo = await carregarModelo(onProg);
      const h = criarPessoa(modelo, maq, {
        inclinacao: 90,
        posicao(loc, B) {
          // em pé no meio da cena: quadril em x = 0 e a sola no chão
          const q = loc(B.LeftUpLeg).add(loc(B.RightUpLeg)).multiplyScalar(0.5);
          const chao = Math.min(loc(B.LeftToe_End).y, loc(B.RightToe_End).y, loc(B.LeftFoot).y - 0.09);
          return V(-q.x, 0.02 - chao, -q.z);
        },
      });
      // pés na largura do quadril, pontas um pouco para fora
      for (let i = 0; i < 2; i++) {
        const s = h.side[i], A = h.loc(s.Ft);
        tornozelos[i].copy(A).setZ(A.z * 0.9 + 0.01 * s.sd);
        pontas[i].copy(tornozelos[i]).add(V(0.2, -0.08, 0.05 * s.sd));
      }
      HUM = h;
    },
  });
}
