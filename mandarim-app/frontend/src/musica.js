import { useEffect, useState } from "react";
import { noIPhone } from "./ponte.js";

// Faixas originais (compostas para o app, sem direitos de terceiros).
export const FAIXAS = [
  { id: "glicinias", nome: "Chuva de Glicínias", zh: "紫藤雨", desc: "Guzheng suave · ideal para estudar", arq: "musica/glicinias.mp3" },
  { id: "bambuzal", nome: "Bambuzal ao Amanhecer", zh: "竹林清晨", desc: "Dizi e cordas · calma e foco", arq: "musica/bambuzal.mp3" },
  { id: "noite-de-lua", nome: "Noite de Lua", zh: "月夜", desc: "Guqin lento · para relaxar", arq: "musica/noite-de-lua.mp3" },
  { id: "lanternas", nome: "Lanternas", zh: "灯笼", desc: "Mais animada · energia para revisar", arq: "musica/lanternas.mp3" },
  { id: "montanha-e-agua", nome: "Montanha e Água", zh: "山水", desc: "Fluida e contemplativa", arq: "musica/montanha-e-agua.mp3" },
];

const KEY = "mandarim_musica";
const salvo = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } })();
const audio = new Audio();
audio.preload = "auto";
// escondida: o tocador só aparece depois que a pessoa toca alguma música (e some quando ela fecha).
let st = { atual: salvo.atual || null, escondida: true, tocando: false, vol: salvo.vol ?? 0.3, usuario: [], aleatorio: !!salvo.aleatorio };
let duckAtivo = false, urlAtual = null, voltar = false;
const ouvintes = new Set();
const emitir = () => { localStorage.setItem(KEY, JSON.stringify({ atual: st.atual, vol: st.vol, aleatorio: st.aleatorio })); ouvintes.forEach((f) => f({ ...st })); };
// No iPhone o volume do <audio> não muda: a música passa por um controle próprio, criado no primeiro toque.
let som = null, ganho = null;
function ligarGanho() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!noIPhone || !C) return;
  if (!ganho) { som = new C(); ganho = som.createGain(); som.createMediaElementSource(audio).connect(ganho); ganho.connect(som.destination); aplicarVol(); }
  if (som.state !== "running") som.resume().catch(() => {});
}
const aplicarVol = () => { const v = Math.max(0, Math.min(1, st.vol * (duckAtivo ? 0.35 : 1))); if (ganho) ganho.gain.value = v; else audio.volume = v; };
aplicarVol();

// ---- músicas do próprio usuário (ficam só no aparelho, em IndexedDB) ----
function abrirDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("mandarim-musicas", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("faixas", { keyPath: "id", autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const tx = async (modo, fn) => { const db = await abrirDB(); return new Promise((res, rej) => { const t = db.transaction("faixas", modo); const q = fn(t.objectStore("faixas")); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
export async function carregarUsuario() { try { st.usuario = (await tx("readonly", (s) => s.getAll())) || []; } catch { st.usuario = []; } emitir(); }
export async function adicionarMusicas(arquivos) {
  for (const f of arquivos) await tx("readwrite", (s) => s.add({ nome: f.name.replace(/\.[^.]+$/, ""), blob: f }));
  await carregarUsuario();
}
export async function removerMusica(id) { if (st.atual === "u" + id) pausar(); await tx("readwrite", (s) => s.delete(id)); await carregarUsuario(); }

export const todas = () => [...FAIXAS, ...st.usuario.map((u) => ({ id: "u" + u.id, nome: u.nome, zh: "♪", desc: "Minha música", usuario: true, blob: u.blob }))];

export function tocar(id) {
  const f = todas().find((x) => x.id === id); if (!f) return;
  if (urlAtual) { URL.revokeObjectURL(urlAtual); urlAtual = null; }
  if (st.atual !== id || !audio.src) {
    if (f.blob) { urlAtual = URL.createObjectURL(f.blob); audio.src = urlAtual; } else audio.src = f.arq;
    st.atual = id;
  }
  ligarGanho();
  audio.play().then(() => { st.tocando = true; st.escondida = false; emitir(); }).catch(() => { st.tocando = false; emitir(); });
}
export function pausar() { audio.pause(); st.tocando = false; emitir(); }
export function fecharMusica() { st.escondida = true; pausar(); }
export function alternar() { if (st.tocando) pausar(); else tocar(st.atual || FAIXAS[0].id); }
export function proxima() {
  const l = todas(); if (!l.length) return;
  const i = l.findIndex((x) => x.id === st.atual);
  const prox = st.aleatorio ? l[Math.floor(Math.random() * l.length)] : l[(i + 1) % l.length];
  st.atual = null; tocar(prox.id);
}
export function volume(v) { st.vol = v; aplicarVol(); emitir(); }
export function aleatorio(v) { st.aleatorio = v; emitir(); }
// abaixa a música enquanto a voz de estudo fala
export function duck(on) { duckAtivo = on; aplicarVol(); }

audio.addEventListener("ended", proxima);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { voltar = st.tocando; if (st.tocando) audio.pause(); }
  else if (voltar) { ligarGanho(); audio.play().catch(() => {}); voltar = false; }
});
carregarUsuario();

export function useMusica() {
  const [s, setS] = useState({ ...st });
  useEffect(() => { ouvintes.add(setS); setS({ ...st }); return () => { ouvintes.delete(setS); }; }, []);
  return s;
}
