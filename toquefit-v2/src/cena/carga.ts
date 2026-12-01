// Tudo o que depende do three.js fica neste pedaço, baixado só quando o player aparece na tela.
import type { CenaRoteiro, OpcoesCena } from "./motor";
import { criarDesenvolvimento } from "./desenvolvimento";
import { criarExtensora } from "./extensora";
import { criarFlexora } from "./flexora";
import { criarLegPress } from "./legpress";
import { criarPesos } from "./pesos";
import { criarPolia } from "./polia";
import { criarPuxada } from "./puxada";
import { criarRemada } from "./remada";
import { criarSupino } from "./supino";

export { descartarCena, motor } from "./motor";
export { criarPilha } from "./pilha";

/** Cena 3D de cada roteiro gravado (a chave é o slug do roteiro). */
export const CENAS: Record<string, (o: OpcoesCena) => CenaRoteiro> = {
  "supino-reto": criarSupino,
  "leg-press-45": criarLegPress,
  "cadeira-extensora": criarExtensora,
  "cadeira-flexora": criarFlexora,
  desenvolvimento: criarDesenvolvimento,
  "remada-baixa": criarRemada,
  "puxada-frontal": criarPuxada,
  // variações: mesma cena do aparelho, ajustada pela "variante" do roteiro
  "cadeira-extensora-pausa": criarExtensora,
  "supino-reto-fechada": criarSupino,
  "leg-press-45-pes-altos": criarLegPress,
  // pesos livres: uma estação com vários exercícios na mesma cena
  "pesos-livres": criarPesos,
  "pesos-livres-desenvolvimento": criarPesos,
  "pesos-livres-lateral": criarPesos,
  // polia: crossover entre as torres e os exercícios de frente para uma torre
  crossover: criarPolia,
  "crossover-triceps": criarPolia,
  "crossover-rosca": criarPolia,
  "cadeira-flexora-lenta": criarFlexora,
  "puxada-frontal-supinada": criarPuxada,
  "pesos-livres-martelo": criarPesos,
  "crossover-facepull": criarPolia,
};
