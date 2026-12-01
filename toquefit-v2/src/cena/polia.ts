// Cena da polia (crossover): duas torres com pilha de anilhas, roldanas que mudam de altura, cabos e pegadores.
// A mesma estação serve a vários exercícios; a "variante" do roteiro escolhe:
//   (padrão) crossover de cima para baixo, entre as duas torres
//   "triceps"  tríceps na corda, de frente para a torre, roldana no alto
//   "rosca"    rosca com a barra, de frente para a torre, roldana embaixo
//   "facepull" face pull com a corda, de frente para a torre, roldana na altura do rosto
// Coordenadas locais: x para a frente dela, y para cima, z para os lados; 1 unidade ≈ 85 cm.
import * as THREE from "three";
import type { CenaRoteiro, OpcoesCena } from "./motor";
import type { Enquadramento } from "./camera";
import { materiais, montarEstudio, sombra } from "./estudio";
import { criarPecas, criarPilhaPesos } from "./pecas";
import { carregarModelo, criarPessoa, type Pessoa } from "./pessoa";
import { cenaComRoteiro, type PoseBase } from "./roteiro3d";
import { V, ciclo, lerp, seg, type V3 } from "./util3d";
import type { Trecho } from "../player/timeline";

type Variante = "crossover" | "triceps" | "rosca" | "facepull";

interface Pose extends PoseBase {
  /** movimento: 0 = posição de partida, 1 = fim do movimento */
  k: number;
  /** tronco dando tranco (embalo) para mover o peso, de 0 a 1 */
  tranco: number;
}

/** câmeras do crossover (ela entre as torres, de frente para a câmera "front") */
const CAMS_CROSS: Record<string, Enquadramento> = {
  front: { p: [8.0, 0.9, 0.5], l: [0.1, 0.35, 0], u: [0, 1, 0] },
  side: { p: [0.8, 0.5, 7.4], l: [0.2, 0.3, 0], u: [0, 1, 0] },
  tq: { p: [5.8, 1.7, 5.2], l: [0.1, 0.35, 0], u: [0, 1, 0] },
  close: { p: [3.6, 1.3, 2.6], l: [0.35, 0.6, 0], u: [0, 1, 0] },
  lento: { p: [4.4, 1.2, 3.6], l: [0.25, 0.5, 0], u: [0, 1, 0] },
};
/** câmeras dos exercícios de frente para a torre (a torre fica à frente dela, em +x) */
const CAMS_TORRE: Record<string, Enquadramento> = {
  front: { p: [5.0, 1.1, 4.6], l: [0.4, 0.3, 0], u: [0, 1, 0] },
  side: { p: [0.6, 0.5, 7.2], l: [0.5, 0.3, 0], u: [0, 1, 0] },
  tq: { p: [-3.6, 1.6, 5.6], l: [0.3, 0.35, 0], u: [0, 1, 0] },
  close: { p: [1.6, 1.0, 3.8], l: [0.45, 0.45, 0], u: [0, 1, 0] },
  lento: { p: [1.4, 0.9, 4.6], l: [0.45, 0.4, 0], u: [0, 1, 0] },
};

export function criarPolia(o: OpcoesCena): CenaRoteiro {
  const variante: Variante = o.variante === "triceps" || o.variante === "rosca" || o.variante === "facepull" ? o.variante : "crossover";
  const iv = ["crossover", "triceps", "rosca", "facepull"].indexOf(variante);
  const corda_ = variante === "triceps" || variante === "facepull";
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  montarEstudio(scene);
  const mats = materiais();
  const { metal, neon, estofado } = mats;
  const maq = new THREE.Group();
  maq.scale.setScalar(1.7);
  maq.position.y = -1.62;
  scene.add(maq);
  sombra(maq, 0, 0, 1.4, 1.1);
  const { peca, tubo, ligar } = criarPecas(maq);
  const escuro = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6 });
  const corda = new THREE.MeshStandardMaterial({ color: 0x4a5a6e, roughness: 0.85 });

  // ---- torres: quadro, pilha de anilhas dentro e a roldana do lado de dentro (virada para ela) ----
  const ALTO = 2.05, BAIXO = 0.16;
  function torre(c: V3, paraDentro: V3) {
    const lado = V(-paraDentro.z, 0, paraDentro.x); // na horizontal, ao longo da frente da torre
    const P = (a: number, b: number, y: number) => c.clone().addScaledVector(paraDentro, a).addScaledVector(lado, b).setY(y);
    for (const [a, b] of [[0.18, 0.2], [0.18, -0.2], [-0.18, 0.2], [-0.18, -0.2]]) tubo(0.026, P(a, b, 0.02), P(a, b, 2.25), metal);
    peca(0.48, 0.05, 0.48, metal, P(0, 0, 2.25));
    peca(0.48, 0.04, 0.48, escuro, P(0, 0, 0.02));
    // trilho da roldana na frente da torre
    tubo(0.02, P(0.22, 0, 0.1), P(0.22, 0, 2.18), metal);
    const pilha = criarPilhaPesos(maq, c.clone().setY(0), mats, 0.36);
    // carrinho com a roldana (fica na altura que o exercício pede)
    const carro = new THREE.Group();
    maq.add(carro);
    const caixa = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.09), escuro);
    const roda = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 20), neon);
    roda.position.copy(paraDentro.clone().multiplyScalar(0.06));
    roda.lookAt(lado.clone().add(roda.position));
    carro.add(caixa, roda);
    return {
      pilha,
      roldana: (y: number) => { carro.position.copy(P(0.24, 0, y)); return P(0.3, 0, y); },
    };
  }
  const torres = variante === "crossover"
    ? [torre(V(-0.15, 0, -1.3), V(0, 0, 1)), torre(V(-0.15, 0, 1.3), V(0, 0, -1))]
    : [torre(V(0.95, 0, 0), V(-1, 0, 0)), torre(V(0.95, 0, -2.7), V(-1, 0, 0))];
  // barra de cima ligando as duas torres
  if (variante === "crossover") tubo(0.03, V(-0.15, 2.25, -1.3), V(-0.15, 2.25, 1.3), metal);
  else tubo(0.03, V(0.95, 2.25, 0), V(0.95, 2.25, -2.7), metal);
  const ALTURA_ROLDANA = variante === "rosca" ? BAIXO : variante === "facepull" ? 1.55 : ALTO;
  const roldanas = torres.map((t) => t.roldana(ALTURA_ROLDANA));
  // a segunda torre dos exercícios de frente fica com a roldana parada embaixo
  if (variante !== "crossover") roldanas[1] = torres[1].roldana(0.9);

  // ---- cabos e pegadores ----
  const cabo = (m = metal) => tubo(0.006, V(), V(0, 1, 0), m);
  const cabos = [cabo(), cabo()];
  function pegadorD() {
    const g = new THREE.Group();
    const pega = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12), estofado);
    const arco = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.009, 6, 16, Math.PI), metal);
    arco.position.y = 0; arco.rotation.z = -Math.PI / 2; arco.position.x = 0.0;
    g.add(pega, arco);
    maq.add(g);
    return g;
  }
  const pegadores = variante === "crossover" ? [pegadorD(), pegadorD()] : [];
  // corda do tríceps: dois ramos do ponto de engate até as mãos, com pontas pretas
  const ramos = corda_ ? [tubo(0.02, V(), V(0, 1, 0), corda), tubo(0.02, V(), V(0, 1, 0), corda)] : [];
  const pontas = ramos.map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), escuro); maq.add(b); return b; });
  // barra curta da rosca
  const barra = variante === "rosca" ? tubo(0.017, V(), V(0, 1, 0), metal) : null;

  // ---- medidas (trocadas ao carregar o modelo) ----
  let HUM: Pessoa | null = null;
  const tornozelos = [V(), V()], pontasPe = [V(), V()];
  const ombros = [V(), V()], cotovelos = [V(), V()], maos = [V(), V()], alvos = [V(), V()];
  const peito = V(0, 1.4, 0);

  function pose(tr: Trecho, u: number): Pose {
    const P: Pose = { k: 0, tranco: 0, labels: [] };
    const D = tr.t1 - tr.t0;
    const maoLbl = () => maos[1].clone().add(V(0.06, 0.08, 0.14));
    switch (tr.id) {
      case "posicao": {
        if (u > tr.cue("pés") - 0.2) P.labels.push({ tx: ["Um pé à frente do outro", "Pés na largura do quadril", "Pés na largura do quadril", "Pés na largura do quadril"][iv], at: V(0.12, 0.05, 0.3) });
        break;
      }
      case "pegada": {
        if (u > tr.cue("Segure") - 0.2) P.labels.push({ tx: ["Cotovelos levemente dobrados", "Cotovelos colados ao corpo", "Cotovelos colados ao corpo", "Braços esticados à frente"][iv], at: cotovelos[1].clone().add(V(-0.02, 0.02, 0.16)) });
        break;
      }
      case "subida": {
        const c = tr.cue(["Feche", "Estenda", "Suba", "Puxe"][iv]), e = c + 1.6;
        P.k = seg(u, c, e);
        if (u > e - 0.3) P.labels.push({ tx: ["Mãos se encontram à frente", "Braços estendidos", "Só o cotovelo dobra", "Cotovelos na altura dos ombros"][iv], at: maoLbl() });
        break;
      }
      case "pico": {
        P.k = 1;
        if (u > tr.cue("aperte") - 0.2) P.labels.push({ tx: ["Peito contraído", "Tríceps contraído", "Bíceps contraído", "Escápulas juntas"][iv], at: peito.clone().add(V(0.12, iv === 0 || iv === 3 ? 0 : -0.25, 0.24)) });
        break;
      }
      case "descida": {
        const c = tr.cue("Volte");
        P.k = 1 - seg(u, c, c + 2);
        if (u > c + 1.2) P.labels.push({ tx: "Sem deixar o peso bater", at: torres[0].pilha.meio, tom: "dim" });
        break;
      }
      case "tranco-errado": {
        // repetições com embalo do tronco
        const c = Math.max(0.2, tr.cue("Jogar") - 0.5), fim = tr.cue("Assim") + 0.9;
        if (u > c && u < fim) {
          const k = ciclo(u - c, 0.4, 0.1, 0.5, 0.12, fim - c);
          P.k = k;
          P.tranco = k;
        }
        if (u > tr.cue("Jogar") && u < fim) P.labels.push({ tx: "Embalo do tronco", at: peito.clone().add(V(-0.2, -0.1, 0.22)), tom: "bad" });
        break;
      }
      case "certo": {
        const c = Math.max(0.2, tr.cue("certo") - 0.3);
        if (u > c) P.k = ciclo(u - c, 1.1, 0.4, 2, 0.4, D - c - 0.4);
        if (u > c + 0.3) P.labels.push({ tx: "Tronco parado, movimento controlado", at: peito.clone().add(V(-0.2, 0.1, 0.24)) });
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
  /** ponto da mão, eixo do pegador, palma e cotovelo de cada exercício */
  function braco(i: number, k: number) {
    const h = HUM!, s = h.side[i], sd = s.sd, S = h.ombro(s);
    const L1 = s.L1, L2 = s.L2 + s.hand.palmLen * 0.62;
    if (variante === "crossover") {
      // arco: das mãos abertas no alto (vindo das roldanas) até se encontrarem à frente, um pouco abaixo do peito
      const ini = S.clone().add(V(0.12, 0.12, 0.62 * sd)), fim = S.clone().add(V(0.58, -0.42, 0.05 * sd - S.z));
      const G = ini.clone().lerp(fim, k).add(V(0.12 * Math.sin(Math.PI * k), 0, 0));
      return { G, eixo: V(0.35, 1, 0.25 * sd).normalize(), palma: V(0.25, -0.35, -sd).normalize(), bend: V(-0.4, 0.45, 1 * sd) };
    }
    if (variante === "facepull") {
      // dos braços esticados à frente, na altura do ombro, até as mãos ao lado das orelhas, cotovelos altos e abertos
      const R = L1 + L2;
      const ini = S.clone().add(V(R * 0.9, 0.0, -S.z + 0.06 * sd)), fim = S.clone().add(V(0.1, 0.1, 0.1 * sd));
      return { G: ini.lerp(fim, k), eixo: V(0, 1, 0), palma: V(0, 0, -sd), bend: V(-0.3, 0.6, 1 * sd) };
    }
    // tríceps e rosca: cotovelo parado ao lado do corpo, o antebraço gira em volta dele
    const E = S.clone().add(V(0.06, -L1 * 0.97, 0.04 * sd));
    if (variante === "triceps") {
      const a = lerp(80, 8, k) * (Math.PI / 180);
      const d = V(Math.sin(a), -Math.cos(a), 0.12 * k * sd).normalize();
      return { G: E.clone().addScaledVector(d, L2 * 0.92), eixo: V(Math.cos(a), Math.sin(a), 0), palma: V(0, 0, -sd), bend: V(-1, -0.15, 0.15 * sd) };
    }
    const a = lerp(12, 135, k) * (Math.PI / 180);
    const d = V(Math.sin(a), -Math.cos(a), 0);
    return { G: E.clone().addScaledVector(d, L2).setZ(0.2 * sd), eixo: Z, palma: V(Math.cos(a), Math.sin(a), 0), bend: V(-1, -0.15, 0.15 * sd) };
  }

  function aplicar(P: Pose, now: number) {
    // carga sobe com o movimento (no crossover, as duas pilhas)
    const subida = variante === "crossover" ? P.k : P.k * 0.85;
    torres[0].pilha.subir(subida, 0, now);
    torres[1].pilha.subir(variante === "crossover" ? subida : 0, 0, now);
    if (!HUM) return;
    const h = HUM;
    // crossover com o tronco um pouco à frente; o tranco joga o corpo para trás e para a frente
    const base = variante === "crossover" ? 10 : variante === "triceps" ? 6 : variante === "facepull" ? -4 : 0;
    h.girarCorpo(base + (variante === "rosca" || variante === "facepull" ? -8 : 9) * P.tranco, V(0, 0.95, 0), V(0, -0.015, 0));
    h.curvarColuna(variante === "rosca" || variante === "facepull" ? -9 * P.tranco : 4 + 6 * P.tranco);
    for (let i = 0; i < 2; i++) {
      const s = h.side[i];
      h.setLeg(s, tornozelos[i], V(1, 0, 0.1 * s.sd), pontasPe[i]);
      const b = braco(i, P.k);
      const { E, W, S } = h.segurar(s, b.G, { eixo: b.eixo, palma: b.palma, bend: b.bend, clavicula: 0.15 });
      ombros[i].copy(S); cotovelos[i].copy(E); maos[i].copy(W); alvos[i].copy(b.G);
      if (pegadores[i]) {
        pegadores[i].position.copy(b.G);
        pegadores[i].quaternion.setFromUnitVectors(V(0, 1, 0), b.eixo);
      }
    }
    peito.copy(ombros[0]).add(ombros[1]).multiplyScalar(0.5).add(V(0.06, -0.2, 0));
    // cabos: das roldanas até os pegadores (crossover), até o engate da corda (tríceps) ou até a barra (rosca)
    if (variante === "crossover") {
      for (let i = 0; i < 2; i++) ligar(cabos[i], roldanas[i], alvos[i]);
    } else if (corda_) {
      // engate da corda: acima das mãos no tríceps, à frente delas no face pull
      const J = alvos[0].clone().add(alvos[1]).multiplyScalar(0.5).add(variante === "facepull" ? V(0.2, 0.0, 0) : V(0.03, 0.2, 0));
      ligar(cabos[0], roldanas[0], J);
      for (let i = 0; i < 2; i++) {
        const fimR = alvos[i].clone().add(variante === "facepull" ? V(0, -0.06, 0) : V(0, -0.07, 0));
        ligar(ramos[i], J, fimR);
        pontas[i].position.copy(fimR);
      }
    } else {
      const meio = alvos[0].clone().add(alvos[1]).multiplyScalar(0.5);
      ligar(cabos[0], roldanas[0], meio);
      ligar(barra!, alvos[0].clone().add(V(0, 0, -0.08)), alvos[1].clone().add(V(0, 0, 0.08)));
    }
    cabos[1].visible = variante === "crossover";
    if (variante !== "crossover") ligar(cabos[1], roldanas[1], roldanas[1].clone().add(V(0.02, -0.1, 0)));
    const pesc = h.loc(h.B.Neck);
    h.aim(h.B.Neck, pesc.clone().add(V(0.08, 0.25, 0)));
  }

  return cenaComRoteiro<Pose>(o, {
    scene, camera, raiz: maq, cams: variante === "crossover" ? CAMS_CROSS : CAMS_TORRE,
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
          const q = loc(B.LeftUpLeg).add(loc(B.RightUpLeg)).multiplyScalar(0.5);
          const chao = Math.min(loc(B.LeftToe_End).y, loc(B.RightToe_End).y, loc(B.LeftFoot).y - 0.09);
          return V(-q.x, 0.02 - chao, -q.z);
        },
      });
      // crossover: um pé à frente do outro; nos outros, pés paralelos
      for (let i = 0; i < 2; i++) {
        const s = h.side[i], A = h.loc(s.Ft);
        const passo = variante === "crossover" ? (i ? 0.16 : -0.14) : 0;
        tornozelos[i].copy(A).setZ(A.z * 0.9 + 0.01 * s.sd).add(V(passo, 0, 0));
        pontasPe[i].copy(tornozelos[i]).add(V(0.2, -0.08, 0.05 * s.sd));
      }
      HUM = h;
    },
  });
}
