import { useEffect, useState } from "react";

const KEY = "mandarim_v2";

const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const ontem = () => { const d = new Date(Date.now() - 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const inicial = () => ({
  xp: 0, streak: 0, melhor: 0, ultimoDia: "", xpHoje: 0, dia: hoje(), meta: 30,
  boasVindas: false, nome: "", foto: "", dias: [], pulos: {}, escritos: 0,
  prefs: { auto: true, vibrar: true, voz: "android", vozId: "", velocidade: 0.9, tom: 1, cores: true, pinyin: true },
  feitas: {},        // id da lição -> estrelas (1-3)
  forca: {},         // palavra -> 0..5
  lembrete: { ativo: false, hora: 19 },
});

// Progresso salvo por versões antigas pode não ter preferências novas: completa com o padrão.
function juntar(salvo) { const i = inicial(); return { ...i, ...salvo, prefs: { ...i.prefs, ...salvo.prefs } }; }

let estado = (() => { try { return juntar(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { return inicial(); } })();
const ouvintes = new Set();

function normalizar() {
  if (estado.dia !== hoje()) { estado.dia = hoje(); estado.xpHoje = 0; }
  if (estado.ultimoDia && estado.ultimoDia !== hoje() && estado.ultimoDia !== ontem()) estado.streak = 0;
}
normalizar();

function salvar() { localStorage.setItem(KEY, JSON.stringify(estado)); ouvintes.forEach((f) => f({ ...estado })); }

export function useEstado() {
  const [s, setS] = useState({ ...estado });
  useEffect(() => {
    ouvintes.add(setS);
    return () => { ouvintes.delete(setS); };
  }, []);
  return s;
}

export const ler = () => estado;
export function ganharXP(n) {
  normalizar();
  estado.xp += n; estado.xpHoje += n;
  if (!estado.dias.includes(hoje())) estado.dias = [...estado.dias.slice(-400), hoje()];
  if (estado.ultimoDia !== hoje()) { estado.streak += 1; estado.ultimoDia = hoje(); estado.melhor = Math.max(estado.melhor, estado.streak); }
  salvar();
}
export function concluirLicao(id, estrelas) { estado.feitas[id] = Math.max(estado.feitas[id] || 0, estrelas); salvar(); }
export function ajustarForca(h, ok) { estado.forca[h] = Math.max(0, Math.min(5, (estado.forca[h] || 0) + (ok ? 1 : -1))); salvar(); }
export function definir(parcial) { estado = { ...estado, ...parcial }; salvar(); }
export function vibrar(ms = 15) { if (estado.prefs.vibrar && navigator.vibrate) navigator.vibrate(ms); }
export function reiniciar() { estado = inicial(); salvar(); }
