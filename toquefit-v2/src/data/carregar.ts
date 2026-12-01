// Carrega os dados de exemplo e o roteiro. Hoje vêm de JSON estático; depois viram chamadas à API.
import dados from "./aparelhos.json";
import roteiroExtensora from "./roteiros/cadeira-extensora.json";
import roteiroFlexora from "./roteiros/cadeira-flexora.json";
import roteiroDesenvolvimento from "./roteiros/desenvolvimento.json";
import roteiroPuxada from "./roteiros/puxada-frontal.json";
import roteiroRemada from "./roteiros/remada-baixa.json";
import roteiroLegPress from "./roteiros/leg-press-45.json";
import roteiroSupino from "./roteiros/supino-reto.json";
import roteiroExtensoraPausa from "./roteiros/cadeira-extensora-pausa.json";
import roteiroSupinoFechada from "./roteiros/supino-reto-fechada.json";
import roteiroLegPressAltos from "./roteiros/leg-press-45-pes-altos.json";
import roteiroPesos from "./roteiros/pesos-livres.json";
import roteiroPesosDev from "./roteiros/pesos-livres-desenvolvimento.json";
import roteiroPesosLat from "./roteiros/pesos-livres-lateral.json";
import roteiroPolia from "./roteiros/crossover.json";
import roteiroPoliaTriceps from "./roteiros/crossover-triceps.json";
import roteiroPoliaRosca from "./roteiros/crossover-rosca.json";
import roteiroFlexoraLenta from "./roteiros/cadeira-flexora-lenta.json";
import roteiroPuxadaSupinada from "./roteiros/puxada-frontal-supinada.json";
import roteiroPesosMartelo from "./roteiros/pesos-livres-martelo.json";
import roteiroFacePull from "./roteiros/crossover-facepull.json";
import { montarLinha, type Linha, type TrechoRoteiro } from "../player/timeline";
import { nomeDoInstrutor, pastaAudio } from "../instrutor";

/** Outro exercício feito no mesmo aparelho, com aula 3D própria. O que não tiver aqui vem do aparelho. */
export interface Variacao {
  id: string; nome: string; foco?: string; roteiro: string;
  adjust?: string; sets?: string; rest?: string; steps: string[]; errs?: string[];
}
export interface Aparelho {
  slug: string; name: string; group: string; tag: string; w: number; video: boolean; dur: number;
  adjust: string; sets: string; rest: string; steps: string[]; errs: string[]; roteiro?: string;
  /** nome do exercício principal (o que o aparelho foi feito para fazer) e o músculo que ele trabalha */
  exercicio?: string; foco?: string;
  /** outros exercícios no mesmo aparelho */
  variacoes?: Variacao[];
}
export const DADOS = dados as Omit<typeof dados, "aparelhos"> & { aparelhos: Aparelho[] };

interface Roteiro {
  slug: string;
  instrutora: string;
  /** roteiro de uma variação: usa a cena do aparelho base, só com os trechos que precisa */
  variacaoDe?: string;
  /** ajuste da cena para a variação (ex.: "fechada" no supino) */
  variante?: string;
  trechos: (TrechoRoteiro & { selo?: { tx: string; tom: "bad" | "good" } })[];
}
const ROTEIROS: Record<string, Roteiro> = {
  "supino-reto": roteiroSupino as Roteiro,
  "leg-press-45": roteiroLegPress as Roteiro,
  "cadeira-extensora": roteiroExtensora as Roteiro,
  "cadeira-flexora": roteiroFlexora as Roteiro,
  desenvolvimento: roteiroDesenvolvimento as Roteiro,
  "remada-baixa": roteiroRemada as Roteiro,
  "puxada-frontal": roteiroPuxada as Roteiro,
  "cadeira-extensora-pausa": roteiroExtensoraPausa as Roteiro,
  "supino-reto-fechada": roteiroSupinoFechada as Roteiro,
  "leg-press-45-pes-altos": roteiroLegPressAltos as Roteiro,
  "pesos-livres": roteiroPesos as Roteiro,
  "pesos-livres-desenvolvimento": roteiroPesosDev as Roteiro,
  "pesos-livres-lateral": roteiroPesosLat as Roteiro,
  crossover: roteiroPolia as Roteiro,
  "crossover-triceps": roteiroPoliaTriceps as Roteiro,
  "crossover-rosca": roteiroPoliaRosca as Roteiro,
  "cadeira-flexora-lenta": roteiroFlexoraLenta as Roteiro,
  "puxada-frontal-supinada": roteiroPuxadaSupinada as Roteiro,
  "pesos-livres-martelo": roteiroPesosMartelo as Roteiro,
  "crossover-facepull": roteiroFacePull as Roteiro,
};
/** o exercício tem aula com a instrutora 3D */
export const temAula3d = (roteiro?: string) => !!roteiro && roteiro in ROTEIROS;

export interface RoteiroPronto {
  linha: Linha;
  instrutora: string;
  variante?: string;
  selos: Record<string, { tx: string; tom: "bad" | "good" }>;
}

const cache = new Map<string, Promise<RoteiroPronto>>();

/** Junta o roteiro com os tempos de palavra salvos ao lado de cada áudio. `so` filtra trechos. */
export function carregarRoteiro(slug: string, so?: string[]): Promise<RoteiroPronto> | null {
  const r = ROTEIROS[slug];
  if (!r) return null;
  const pasta = pastaAudio();
  const chave = pasta + ":" + slug + (so ? ":" + so.join(",") : "");
  if (!cache.has(chave)) {
    const base = `${import.meta.env.BASE_URL}${pasta}/${r.slug}/`;
    const trechos = so ? r.trechos.filter((t) => so.includes(t.id)) : r.trechos;
    cache.set(chave, Promise.all(trechos.map((t) =>
      fetch(base + t.id + ".json").then((x) => (x.ok ? x.json() : undefined)).catch(() => undefined),
    )).then((tempos) => {
      const map = Object.fromEntries(trechos.map((t, i) => [t.id, tempos[i]]));
      const selos = Object.fromEntries(trechos.filter((t) => t.selo).map((t) => [t.id, t.selo!]));
      return { linha: montarLinha(trechos, map, (id) => base + id + ".mp3"), instrutora: nomeDoInstrutor(r.instrutora), variante: r.variante, selos };
    }));
  }
  return cache.get(chave)!;
}
