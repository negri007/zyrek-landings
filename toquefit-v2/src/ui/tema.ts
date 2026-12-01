// Modo claro e escuro. Sem escolha salva, segue o tema do celular ou do computador.
// A escolha fica neste navegador (tf-tema = "claro" | "escuro").
type Tema = "claro" | "escuro";
const CHAVE = "tf-tema";
const COR_BARRA: Record<Tema, string> = { escuro: "#14171B", claro: "#F2F3F5" };
const sistema = window.matchMedia("(prefers-color-scheme: light)");

function salvo(): Tema | null {
  try { const v = localStorage.getItem(CHAVE); return v === "claro" || v === "escuro" ? v : null; } catch { return null; }
}
export const temaAtual = (): Tema => salvo() ?? (sistema.matches ? "claro" : "escuro");

function aplicar(t: Tema) {
  const raiz = document.documentElement;
  if (t === "claro") raiz.dataset.tema = "claro"; else delete raiz.dataset.tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COR_BARRA[t]);
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tema-b]")) rotular(b, t);
}
function rotular(b: HTMLButtonElement, t: Tema) {
  const proximo = t === "claro" ? "escuro" : "claro";
  b.setAttribute("aria-label", `Mudar para o modo ${proximo}`);
  b.title = `Modo ${proximo}`;
}

const SOL = '<svg class="ic ic-sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
const LUA = '<svg class="ic ic-lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';

/** HTML do botão de sol e lua; `mini` para a barra do celular do aluno */
export const botaoTema = (mini = false) =>
  `<button type="button" class="tema-b${mini ? " mini" : ""}" data-tema-b aria-label="Mudar o tema">${SOL}${LUA}</button>`;

/** valor "r, g, b" de um token de cor do tema atual (para animações que não leem var()) */
export const corRgb = (nome: string) => getComputedStyle(document.documentElement).getPropertyValue(nome).trim() || "0, 0, 0";

/** aplica o tema já na carga e liga os botões (também os que forem desenhados depois) */
export function ligarTema() {
  aplicar(temaAtual());
  sistema.addEventListener("change", () => { if (!salvo()) aplicar(temaAtual()); });
  document.addEventListener("click", (e) => {
    const b = (e.target as Element | null)?.closest?.("[data-tema-b]");
    if (!b) return;
    const novo: Tema = temaAtual() === "claro" ? "escuro" : "claro";
    try { localStorage.setItem(CHAVE, novo); } catch { /* sem armazenamento: vale só nesta visita */ }
    const raiz = document.documentElement;
    raiz.classList.add("trocando-tema");
    aplicar(novo);
    setTimeout(() => raiz.classList.remove("trocando-tema"), 320);
  });
  // botões desenhados depois (ex.: barra do celular) recebem o rótulo certo
  new MutationObserver(() => {
    const t = temaAtual();
    for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tema-b]:not([title])")) rotular(b, t);
  }).observe(document.body, { childList: true, subtree: true });
}
