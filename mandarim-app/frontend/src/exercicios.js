import { UNIDADES } from "./data.js";

export const TODAS_PALAVRAS = UNIDADES.flatMap((u) => u.palavras.map((w) => ({ ...w, u: u.id })));
export const TODAS_FRASES = UNIDADES.flatMap((u) => u.frases.map((f) => ({ ...f, u: u.id })));

const emb = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const amostra = (a, n) => emb(a).slice(0, n);

function opcoes(correta, pool, chave, n = 4) {
  const outros = emb(pool.filter((x) => x[chave] !== correta[chave])).filter((x, i, arr) => arr.findIndex((y) => y[chave] === x[chave]) === i).slice(0, n - 1);
  return emb([correta, ...outros]).map((x) => x[chave]);
}
const semTom = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ü/g, "u").replace(/[^a-z]/g, "");
export const normPinyin = semTom;
export const normPt = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, "").trim();

function exPalavra(w, pool) {
  const tipos = ["sig", "han", "pin", "ouvir", "digitar"];
  const tipo = tipos[Math.floor(Math.random() * tipos.length)];
  switch (tipo) {
    case "sig": return { tipo: "escolha", titulo: "O que significa?", destaque: w.h, sub: w.p, falar: w.h, opcoes: opcoes(w, pool, "t"), certa: w.t, h: w.h };
    case "han": return { tipo: "escolha", titulo: "Qual é o caractere?", destaque: w.t, opcoes: opcoes(w, pool, "h"), certa: w.h, grande: true, h: w.h };
    case "pin": return { tipo: "escolha", titulo: "Como se lê?", destaque: w.h, opcoes: opcoes(w, pool, "p"), certa: w.p, h: w.h };
    case "ouvir": return { tipo: "escolha", titulo: "Toque e escolha o que ouviu", destaque: "🔊", falar: w.h, auto: true, opcoes: opcoes(w, pool, "h"), certa: w.h, grande: true, h: w.h, dica: `${w.h} · ${w.p} · ${w.t}` };
    default: return { tipo: "digitar", titulo: "Escreva o pinyin (tons opcionais)", destaque: w.h, sub: w.t, falar: w.h, certa: w.p, h: w.h };
  }
}
function exPares(ws) {
  return { tipo: "pares", titulo: "Una os pares", pares: ws.map((w) => ({ a: w.h, b: w.t })), h: null };
}
function exFrase(f, pool) {
  const r = Math.random();
  if (r < 0.4) {
    const extra = amostra(TODAS_PALAVRAS.filter((w) => !f.tokens.includes(w.h)), 2).map((w) => w.h);
    return { tipo: "ordenar", titulo: "Monte a frase em chinês", destaque: f.t, tokens: emb([...f.tokens, ...extra]), certa: f.tokens, resposta: f.h, h: null };
  }
  if (r < 0.7) return { tipo: "escolha", titulo: "Traduza a frase", destaque: f.h, sub: f.p, falar: f.h, opcoes: opcoes(f, pool, "t"), certa: f.t, h: null };
  return { tipo: "ordenar", titulo: "Ouça e monte a frase", destaque: "🔊", falar: f.h, auto: true, tokens: emb([...f.tokens]), certa: f.tokens, resposta: `${f.h}  (${f.t})`, h: null };
}

export function montarLicao(unidade, parte) {
  const u = UNIDADES.find((x) => x.id === unidade);
  const pool = TODAS_PALAVRAS.filter((w) => u.palavras.some((p) => p.h === w.h)).concat(amostra(TODAS_PALAVRAS, 20));
  const fpool = TODAS_FRASES;
  if (parte === 1 || parte === 2) {
    const ws = parte === 1 ? u.palavras.slice(0, 5) : u.palavras.slice(5);
    const cartas = ws.map((w) => ({ tipo: "cartao", ...w }));
    const ex = emb(ws.flatMap((w) => [exPalavra(w, pool), exPalavra(w, pool)]));
    return [...cartas, ...ex.slice(0, 6), exPares(ws), ...ex.slice(6)];
  }
  if (parte === 3) {
    const ex = u.frases.flatMap((f) => [exFrase(f, fpool), exFrase(f, fpool)]);
    return [...emb(ex), ...amostra(u.palavras, 3).map((w) => exPalavra(w, pool))];
  }
  // parte 4 = teste da unidade
  const ex = [...amostra(u.palavras, 8).map((w) => exPalavra(w, pool)), ...u.frases.map((f) => exFrase(f, fpool)), exPares(amostra(u.palavras, 5))];
  return emb(ex);
}

export function revisaoDePalavras(palavras) {
  const pool = TODAS_PALAVRAS;
  return emb([...palavras.slice(0, 8).map((w) => exPalavra(w, pool)), exPares(amostra(palavras, 5))]);
}
