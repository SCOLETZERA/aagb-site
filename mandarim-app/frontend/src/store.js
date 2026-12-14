import { useEffect, useState } from "react";

const KEY = "mandarim_v2";
export const MAX_VIDAS = 5;
export const MIN_POR_VIDA = 10;

const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const ontem = () => { const d = new Date(Date.now() - 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const inicial = () => ({
  xp: 0, streak: 0, melhor: 0, ultimoDia: "", xpHoje: 0, dia: hoje(), meta: 30,
  vidas: MAX_VIDAS, vidaTs: Date.now(),
  feitas: {},        // id da lição -> estrelas (1-3)
  forca: {},         // palavra -> 0..5
  lembrete: { ativo: false, hora: 19 },
});

let estado = (() => { try { return { ...inicial(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return inicial(); } })();
const ouvintes = new Set();

function normalizar() {
  if (estado.dia !== hoje()) { estado.dia = hoje(); estado.xpHoje = 0; }
  if (estado.ultimoDia && estado.ultimoDia !== hoje() && estado.ultimoDia !== ontem()) estado.streak = 0;
  if (estado.vidas < MAX_VIDAS) {
    const ganhas = Math.floor((Date.now() - estado.vidaTs) / (MIN_POR_VIDA * 60000));
    if (ganhas > 0) { estado.vidas = Math.min(MAX_VIDAS, estado.vidas + ganhas); estado.vidaTs += ganhas * MIN_POR_VIDA * 60000; }
  } else estado.vidaTs = Date.now();
}
normalizar();

function salvar() { localStorage.setItem(KEY, JSON.stringify(estado)); ouvintes.forEach((f) => f({ ...estado })); }

export function useEstado() {
  const [s, setS] = useState({ ...estado });
  useEffect(() => {
    ouvintes.add(setS);
    const t = setInterval(() => { const antes = estado.vidas; normalizar(); if (estado.vidas !== antes) salvar(); }, 15000);
    return () => { ouvintes.delete(setS); clearInterval(t); };
  }, []);
  return s;
}

export const ler = () => estado;
export function perderVida() { normalizar(); if (estado.vidas === MAX_VIDAS) estado.vidaTs = Date.now(); estado.vidas = Math.max(0, estado.vidas - 1); salvar(); }
export function minutosParaVida() { return Math.max(1, Math.ceil((MIN_POR_VIDA * 60000 - (Date.now() - estado.vidaTs)) / 60000)); }
export function ganharXP(n) {
  normalizar();
  estado.xp += n; estado.xpHoje += n;
  if (estado.ultimoDia !== hoje()) { estado.streak += 1; estado.ultimoDia = hoje(); estado.melhor = Math.max(estado.melhor, estado.streak); }
  salvar();
}
export function concluirLicao(id, estrelas) { estado.feitas[id] = Math.max(estado.feitas[id] || 0, estrelas); salvar(); }
export function ajustarForca(h, ok) { estado.forca[h] = Math.max(0, Math.min(5, (estado.forca[h] || 0) + (ok ? 1 : -1))); salvar(); }
export function definir(parcial) { estado = { ...estado, ...parcial }; salvar(); }
export function reiniciar() { estado = inicial(); salvar(); }
