// Quem dá a aula 3D: a instrutora (Michelle, voz da Thalita) ou o instrutor (James, voz do Antonio).
// A escolha fica neste celular (tf-instrutor); sem escolha, é a instrutora.
import { DADOS } from "./data/carregar";

export type Quem = "ela" | "ele";
const CHAVE = "tf-instrutor";

export function quem(): Quem {
  try { return localStorage.getItem(CHAVE) === "ele" ? "ele" : "ela"; } catch { return "ela"; }
}
export function trocarQuem(): Quem {
  const novo: Quem = quem() === "ele" ? "ela" : "ele";
  try { localStorage.setItem(CHAVE, novo); } catch { /* sem armazenamento: vale só nesta visita */ }
  return novo;
}
/** nome e CREF que aparecem no vídeo */
export const nomeDoInstrutor = (daInstrutora: string) => (quem() === "ele" ? DADOS.instrutorPadrao : daInstrutora);
/** arquivo do modelo 3D e pasta dos áudios */
export const modeloAtual = () => (quem() === "ele" ? "james.glb" : "michelle.glb");
export const pastaAudio = () => (quem() === "ele" ? "audio-m" : "audio");
