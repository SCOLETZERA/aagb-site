// Cartões de memória com repetição espaçada (parecido com o SM-2 do Anki). Ficam só no aparelho.
import { useEffect, useState } from "react";

const KEY = "mandarim_cartoes";
const MEUS = "meus";
const DIA = 86400000;
/** Número do dia (no fuso do aparelho), para contar intervalos. */
export const diaDeHoje = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DIA);

// c: chave -> { h, p, t, b: baralho, i: intervalo em dias, f: facilidade, v: dia da próxima revisão (null = novo), n: vezes vistas, e: erros }
const inicial = () => ({ baralhos: [{ id: MEUS, nome: "Meus cartões" }], ativos: {}, c: {}, porDia: 15, frente: "zh", novasHoje: { dia: 0, n: 0 } });
let st = (() => { try { return { ...inicial(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return inicial(); } })();
const ouvintes = new Set();
function salvar() {
  st = { ...st };
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sem espaço: vale até fechar o app */ }
  ouvintes.forEach((f) => f(st));
}
export function useCartoes() {
  const [s, setS] = useState(st);
  useEffect(() => { ouvintes.add(setS); setS(st); return () => { ouvintes.delete(setS); }; }, []);
  return s;
}
export const lerCartoes = () => st;
export const configurar = (parcial) => { Object.assign(st, parcial); salvar(); };

export const chave = (h, p = "") => `${h}|${p.toLowerCase().replace(/\s+/g, "")}`;
export const temCartao = (h, p) => !!st.c[chave(h, p)];

/** vistos: a pessoa acabou de estudar, então a primeira revisão é amanhã e eles não contam como novos. */
export function adicionar(itens, baralho = MEUS, { vistos = false, nome = "" } = {}) {
  const c = { ...st.c };
  let n = 0;
  for (const { h, p = "", t } of itens) {
    const k = chave(h, p);
    if (!c[k]) { c[k] = { h, p, t, b: baralho, ...(vistos ? { v: diaDeHoje() + 1, i: 1, n: 1 } : { v: null, i: 0, n: 0 }), f: 2.5, e: 0 }; n++; }
  }
  if (nome && n && !st.baralhos.some((b) => b.id === baralho)) st.baralhos = [...st.baralhos, { id: baralho, nome }];
  st.c = c; salvar();
  return n;
}
export function editar(k, parcial) { if (st.c[k]) { st.c = { ...st.c, [k]: { ...st.c[k], ...parcial } }; salvar(); } }
export function remover(k) { const c = { ...st.c }; delete c[k]; st.c = c; salvar(); }
export function criarBaralho(nome) { const id = "b" + Date.now().toString(36); st.baralhos = [...st.baralhos, { id, nome }]; salvar(); return id; }
export function removerBaralho(id) {
  st.baralhos = st.baralhos.filter((b) => b.id !== id);
  st.c = Object.fromEntries(Object.entries(st.c).filter(([, c]) => c.b !== id));
  salvar();
}

// ---------------------------------------------------------------- agenda

/** Cartões para hoje: { revisar: [chaves], novos: [chaves] }. baralho: id ou "" para todos. */
export function paraHoje(baralho = "", s = st) {
  const h = diaDeHoje(), revisar = [], novos = [];
  for (const [k, c] of Object.entries(s.c)) {
    if (baralho && c.b !== baralho) continue;
    if (c.v === null) novos.push(k); else if (c.v <= h) revisar.push(k);
  }
  const feitas = s.novasHoje.dia === h ? s.novasHoje.n : 0;
  return { revisar: revisar.sort((a, b) => s.c[a].v - s.c[b].v), novos: novos.slice(0, Math.max(0, s.porDia - feitas)), novosTotal: novos.length };
}

/** O que acontece com o cartão em cada resposta: 0 errei, 1 difícil, 2 bom, 3 fácil. */
export function calcular(c, nota) {
  const f = Math.max(1.3, Math.min(3, c.f + [-0.2, -0.15, 0, 0.15][nota]));
  if (nota === 0) return { f, i: 0 };
  if (c.i === 0) return { f, i: [0, 1, 1, 4][nota] };
  if (c.i === 1) return { f, i: [0, 2, 3, 6][nota] };
  const i = [0, c.i * 1.2, c.i * f, c.i * f * 1.3][nota];
  return { f, i: Math.min(730, Math.max(c.i + 1, Math.round(i))) };
}
export const prazo = (i) => (i === 0 ? "já já" : i < 30 ? `${i} ${i === 1 ? "dia" : "dias"}` : i < 365 ? `${Math.round(i / 30)} ${Math.round(i / 30) === 1 ? "mês" : "meses"}` : `${(i / 365).toFixed(i % 365 < 40 ? 0 : 1).replace(".", ",")} ano${i >= 700 ? "s" : ""}`);

export function responder(k, nota) {
  const c = st.c[k];
  if (!c) return;
  const h = diaDeHoje();
  if (c.v === null) st.novasHoje = { dia: h, n: (st.novasHoje.dia === h ? st.novasHoje.n : 0) + 1 };
  const { f, i } = calcular(c, nota);
  st.c = { ...st.c, [k]: { ...c, f, i, v: h + i, n: c.n + 1, e: c.e + (nota === 0 ? 1 : 0) } };
  salvar();
}
/** aprendendo: ainda com intervalo curto; firme: 21 dias ou mais. */
export const situacao = (c) => (c.v === null ? "novo" : c.i >= 21 ? "firme" : "aprendendo");
