// iPhone: com pouco espaço livre, o iOS pode limpar o localStorage. Uma segunda cópia do progresso fica na área do app.
import { noIPhone, ponte } from "./ponte.js";

const PRINCIPAL = "mandarim_v2";
const CHAVES = [PRINCIPAL, "mandarim_cartoes", "mandarim_musica"];
let ultima = "";

async function espelhar() {
  if (!localStorage.getItem(PRINCIPAL)) return;
  const agora = JSON.stringify(Object.fromEntries(CHAVES.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v)));
  if (agora === ultima) return;
  try { await ponte.guardar({ texto: agora }); ultima = agora; } catch { /* tenta de novo na próxima */ }
}

/** Roda antes de o app abrir: se o progresso sumiu e existe a cópia, ele volta. */
export async function prepararCopia() {
  if (!noIPhone) return;
  if (!localStorage.getItem(PRINCIPAL)) {
    try {
      const { texto } = await ponte.recuperar();
      const dados = texto ? JSON.parse(texto) : {};
      for (const k of CHAVES) if (typeof dados[k] === "string") localStorage.setItem(k, dados[k]);
    } catch { /* começa do zero */ }
  }
  setInterval(espelhar, 20000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) espelhar(); });
}
