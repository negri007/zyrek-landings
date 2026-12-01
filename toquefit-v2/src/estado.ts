// Estado da demonstração: dados de exemplo + tudo o que o aluno faz (toques, avaliações, chamados).
// Fica no navegador; na versão real isso vem da API de cada academia.
import { DADOS, temAula3d, type Aparelho } from "./data/carregar";

export interface Maquina extends Aparelho {
  t7: number; // toques nos últimos 7 dias
  videoName: string;
}
/** id é número nos chamados de exemplo e texto nos que vêm da sala ao vivo */
export interface Chamado { id: number | string; slug: string; at: number; done: boolean; /** aluno conectado que chamou */ nome?: string }
export interface Estado {
  machines: Maquina[];
  extra: number; // toques feitos hoje nesta demonstração
  help: { yes: number; no: number };
  origem: { nfc: number; qr: number }; // de onde vieram os toques de hoje
  calls: Chamado[];
  nextTag: number;
  nextCall: number;
  /** vídeos assistidos até o fim hoje, por aparelho */
  fins: Record<string, number>;
  /** séries marcadas pelos alunos hoje, por aparelho */
  series: Record<string, number>;
  /** dia (aaaa-mm-dd) a que se referem os números de hoje */
  dia: string;
  /** por que o vídeo não ajudou, contado por motivo */
  motivos: Record<string, number>;
  /** aparelhos com problema avisados neste navegador (demonstração sem área do aluno) */
  problemas: import("./conta").Problema[];
}

export const CHAVE = "toquefit-demo-v2";
export const DAILY = DADOS.toquesPorDia;
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function fresh(): Estado {
  const ms: Maquina[] = DADOS.aparelhos.map((m) => ({ ...m, steps: m.steps.slice(), errs: m.errs.slice(), t7: 0, videoName: m.video ? m.slug + ".mp4" : "" }));
  // distribui os toques da semana pelo peso de cada aparelho, fechando a soma exata
  const total = DAILY.slice(7).reduce((a, b) => a + b, 0);
  const raw = ms.map((m) => (m.w * total) / 100);
  ms.forEach((m, i) => (m.t7 = Math.floor(raw[i])));
  const resto = total - ms.reduce((a, m) => a + m.t7, 0);
  ms.map((m, i) => [raw[i] - m.t7, i] as const).sort((a, b) => b[0] - a[0]).slice(0, resto).forEach(([, i]) => ms[i].t7++);
  const now = Date.now();
  return {
    machines: ms, extra: 0,
    origem: { nfc: DAILY[13] - Math.round(DAILY[13] * 0.14), qr: Math.round(DAILY[13] * 0.14) },
    help: { yes: DADOS.avaliacoes.ajudou, no: DADOS.avaliacoes.naoAjudou },
    calls: DADOS.chamados.map((c) => ({ id: c.id, slug: c.slug, at: now - c.minutosAtras * 60e3, done: c.atendido })),
    nextTag: ms.length + 1, nextCall: Math.max(...DADOS.chamados.map((c) => c.id)) + 1,
    dia: hojeISO(), fins: {}, series: {}, motivos: { ...DADOS.avaliacoes.motivos },
    problemas: [{ id: "ex1", slug: "cadeira-flexora", tipo: "peca", at: now - 50 * 60e3, ultimoEm: now - 20 * 60e3, vezes: 2, quem: "Aluno", resolvido: false }],
  };
}

function load(): Estado | null {
  try {
    const r = localStorage.getItem(CHAVE);
    if (!r) return null;
    const e = JSON.parse(r) as Estado;
    // roteiros gravados depois que o estado foi salvo passam a valer para os aparelhos de exemplo
    // (e também os exercícios de cada aparelho, que crescem a cada aula 3D nova)
    for (const m of e.machines) {
      const a = DADOS.aparelhos.find((x) => x.slug === m.slug);
      m.roteiro = a?.roteiro;
      if (a?.roteiro) m.video = true; // ganhou aula 3D depois que o estado foi salvo
      m.exercicio = a?.exercicio; m.foco = a?.foco; m.variacoes = a?.variacoes;
    }
    // aparelhos e estações novos nos dados de exemplo (ex.: pesos livres) entram também em estados já salvos
    for (const a of DADOS.aparelhos) {
      if (!e.machines.some((m) => m.slug === a.slug)) e.machines.push({ ...a, steps: a.steps.slice(), errs: a.errs.slice(), t7: 0, videoName: "" });
    }
    // estados salvos antes de existir o registro de treino e a origem do toque
    e.fins ||= {};
    e.series ||= {};
    e.motivos ||= { ...DADOS.avaliacoes.motivos };
    e.origem ||= { nfc: DAILY[13] + e.extra, qr: 0 };
    // chamados de exemplo ficam sempre "de agora": sem isso, dias depois o painel mostra milhares de minutos de espera
    const ex = new Map(DADOS.chamados.map((c) => [c.id, c]));
    const agora = Date.now();
    for (const c of e.calls) {
      const d = ex.get(c.id as number);
      if (d && agora - c.at > 12 * 3600e3) { c.at = agora - d.minutosAtras * 60e3; c.done = d.atendido; }
    }
    e.problemas ||= [];
    // virou o dia: séries, vídeos completos e toques de hoje começam do zero
    if (e.dia !== hojeISO()) { e.dia = hojeISO(); e.fins = {}; e.series = {}; e.extra = 0; e.origem = { nfc: DAILY[13], qr: 0 }; }
    return e;
  } catch { return null; }
}
export function save() {
  try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch { /* modo privado: segue só na memória */ }
}

export let S: Estado = load() || fresh();
export function restaurar() { S = fresh(); save(); }
/** outra aba (o celular do aluno ou o painel) salvou: lê o estado de novo */
export function recarregar() { const e = load(); if (e) S = e; }

export const bySlug = (s: string) => S.machines.find((m) => m.slug === s);
/** soma 1 num contador por aparelho e salva */
export function contarTreino(tipo: "fins" | "series", slug: string) {
  S[tipo][slug] = (S[tipo][slug] || 0) + 1;
  save();
}
/**
 * Vídeos próprios da academia enviados nesta sessão (só na memória), por exercício:
 * a chave é o aparelho ("supino-reto") ou o aparelho com a variação ("supino-reto/fechada").
 * Sem vídeo próprio, o exercício mostra a aula com a instrutora 3D.
 */
export const blobs: Record<string, string> = {};
export const nomesVideo: Record<string, string> = {};
export function usarVideo(chave: string, f: File) {
  if (blobs[chave]) URL.revokeObjectURL(blobs[chave]);
  blobs[chave] = URL.createObjectURL(f);
  nomesVideo[chave] = f.name;
}
export function voltarParaInstrutora(chave: string) {
  if (blobs[chave]) URL.revokeObjectURL(blobs[chave]);
  delete blobs[chave];
  delete nomesVideo[chave];
}

/** exercícios do aparelho com aula 3D: o principal primeiro, depois as variações */
export function exerciciosDe(m: Maquina) {
  return [{ id: "", nome: m.exercicio || m.name, foco: m.foco }, ...(m.variacoes || []).filter((v) => temAula3d(v.roteiro))];
}
