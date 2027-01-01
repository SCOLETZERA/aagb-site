// Busca no dicionário (public/data/dic.txt). O arquivo fica na memória como um texto só, em ordem de frequência:
// palavra \t tradicional \t pinyin \t letras+tons \t nível HSK \t classes \t português \t inglês \t classificadores
import { useEffect, useState } from "react";
import { carregar } from "./dados.js";
import { ehHanzi, lerPinyin, soLetras, temHanzi } from "./pinyin.js";

let texto = "", porPalavra = null, porTradicional = null;

export function abrirDicionario() {
  return carregar("dic.txt").then((t) => { if (!texto) { texto = t; indexar(); } return true; });
}
/** true quando o dicionário já pode ser consultado. */
export function useDicionario() {
  const [pronto, setPronto] = useState(!!porPalavra);
  useEffect(() => {
    let vivo = true;
    abrirDicionario().then(() => vivo && setPronto(true)).catch(() => {});
    return () => { vivo = false; };
  }, []);
  return pronto;
}

function indexar() {
  const m = new Map(), tr = new Map();
  for (let i = 1; i < texto.length;) {
    const fim = texto.indexOf("\n", i), a = texto.indexOf("\t", i), b = texto.indexOf("\t", a + 1);
    const h = texto.slice(i, a), ja = m.get(h);
    if (ja === undefined) m.set(h, i); else if (typeof ja === "number") m.set(h, [ja, i]); else ja.push(i);
    if (b > a + 1) for (const t of texto.slice(a + 1, b).split("/")) if (!tr.has(t)) tr.set(t, h);
    i = fim + 1;
  }
  porPalavra = m; porTradicional = tr;
}

function lerLinha(i) {
  const [h, trad, p, chave, n, c = "", pt = "", en = "", cl = ""] = texto.slice(i, texto.indexOf("\n", i)).split("\t");
  const auto = pt[0] === "~", port = auto ? pt.slice(1) : pt;
  return { i, h, trad: trad ? trad.split("/") : [], p, chave, n: Number(n) || 0, c, pt: port, auto, en, cl: cl ? cl.split(",") : [] };
}
export const sentidos = (v) => (v.pt ? v.pt.split("; ") : []);
/** Um significado curto, para listas. */
export const resumo = (v) => (v.pt ? sentidos(v).slice(0, 3).join("; ") : v.en.split("; ").slice(0, 2).join("; "));

/** Todas as leituras de uma palavra. Aceita a escrita tradicional. */
export function verbetes(h) {
  if (!porPalavra) return [];
  const i = porPalavra.get(h) ?? porPalavra.get(porTradicional.get(h));
  return i === undefined ? [] : (typeof i === "number" ? [i] : i).map(lerLinha);
}
export const existe = (h) => !!porPalavra && (porPalavra.has(h) || porTradicional.has(h));

const junto = (p) => p.toLowerCase().replace(/[\s'’]/g, "");
/** A leitura que casa com o pinyin dado; senão, a mais comum. */
export function verbete(h, p = "") {
  const vs = verbetes(h);
  return vs.find((v) => junto(v.p) === junto(p)) || vs.find((v) => p && soLetras(v.p) === soLetras(p)) || vs[0] || null;
}

/** Divide uma frase nas palavras mais compridas que o dicionário conhece. */
export function separar(frase) {
  const out = [];
  for (let i = 0; i < frase.length;) {
    if (!ehHanzi(frase[i])) { i++; continue; }
    let n = Math.min(8, frase.length - i);
    while (n > 1 && !existe(frase.slice(i, i + n))) n--;
    out.push(frase.slice(i, i + n));
    i += n;
  }
  return out;
}

/** Palavras que contêm este trecho, das mais comuns para as mais raras. */
export function palavrasCom(h, quantas = 60) {
  const out = [];
  if (porPalavra) for (const k of porPalavra.keys()) if (k.length > h.length && k.includes(h) && out.push(k) >= quantas) break;
  return out.map((k) => verbetes(k)[0]);
}

// ---------------------------------------------------------------- busca por pinyin

/** Compara os tons digitados. 一 e 不 mudam de tom dentro das palavras: neles qualquer tom serve (yī cì ou yí cì). */
const mesmosTons = (v, t, tons) => t === tons || (t.length === tons.length && v.h.length === t.length && [...t].every((x, i) => x === tons[i] || v.h[i] === "一" || v.h[i] === "不"));

function buscarPinyin({ letras, tons, trema }) {
  const exatos = [], comeco = [], alvo = "\t" + letras;
  for (let i = texto.indexOf(alvo); i >= 0 && exatos.length + comeco.length < 400;) {
    const ini = texto.lastIndexOf("\n", i) + 1;
    const v = lerLinha(ini), fim = texto.indexOf("\n", i);
    if (v.chave.startsWith(letras) && (!trema || /[üǖǘǚǜ]/i.test(v.p))) {
      const [, resto, t] = /^([a-z]*)(\d*)$/.exec(v.chave.slice(letras.length)) || [];
      if (resto === "" && (!tons || mesmosTons(v, t, tons))) exatos.push(v);
      else if (resto && !tons && letras.length > 1) comeco.push(v);
    }
    i = texto.indexOf(alvo, fim);
  }
  // 见 quase sempre é jiàn: a leitura rara (xiàn) vai para o fim da lista de "xian".
  const rara = (v) => { const i = porPalavra.get(v.h); return typeof i === "number" || i[0] === v.i ? 0 : 1; };
  return [exatos.sort((a, b) => rara(a) - rara(b)), comeco];
}

// ---------------------------------------------------------------- busca em português (e inglês)

const VARIANTES = { a: "[aáàâãä]", e: "[eéèêë]", i: "[iíìîï]", o: "[oóòôõö]", u: "[uúùûü]", c: "[cç]", n: "[nñ]" };
const semAcento = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const ANTES = "(?:^|[^a-zà-ÿ])", DEPOIS = "(?![a-zà-ÿ])";

function buscarPortugues(q) {
  const base = semAcento(q).replace(/[^a-z0-9 -]/g, " ").trim().replace(/[\s-]+/g, " ");
  if (base.length < 2) return [];
  const padrao = base.replace(/[aeioucn]/g, (l) => VARIANTES[l]).replace(/ /g, "[ -]+");
  const geral = new RegExp(padrao, "gi"), comeca = new RegExp(ANTES + padrao, "i"), inteira = new RegExp(ANTES + padrao + DEPOIS, "i"), igual = new RegExp(`^${padrao}$`, "i");
  const achados = [];
  for (let m, vistos = 0; (m = geral.exec(texto)) && vistos < 6000; vistos++) {
    const ini = texto.lastIndexOf("\n", m.index) + 1, fim = texto.indexOf("\n", m.index);
    geral.lastIndex = fim;
    const v = lerLinha(ini);
    let nota = 99;
    sentidos(v).forEach((s, k) => {
      const limpo = s.replace(/\([^)]*\)/g, "").trim();
      // "água, líquido" são sinônimos; "os quatro elementos: terra, água, fogo" não.
      const partes = limpo.includes(":") || limpo.length > 40 ? [limpo] : limpo.split(/,\s*/);
      const n = partes.length < 4 && partes.some((x) => igual.test(x)) ? 0 : inteira.test(limpo) ? 1.5 + limpo.length / 60 : comeca.test(limpo) ? 3 : inteira.test(s) ? 3.5 : 99;
      nota = Math.min(nota, n + k * 0.25);
    });
    if (nota === 99 && inteira.test(v.en)) nota = 5;
    if (nota < 99) achados.push([nota + (v.auto ? 0.5 : 0) + (v.n ? v.n * 0.05 : 0.7) + (ini / texto.length) * 1.5, v]);
  }
  return achados.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

/** Procura em chinês, pinyin, português ou inglês. Devolve grupos: [{ titulo, itens }]. */
export function buscar(q) {
  q = q.trim();
  if (!q || !porPalavra) return [];
  const grupos = [], por = (titulo, itens) => { if (itens.length) grupos.push({ titulo, itens }); };
  if (temHanzi(q)) {
    const h = [...q].filter(ehHanzi).join("");
    const exatos = verbetes(h);
    por(exatos.length > 1 ? "Leituras" : "", exatos);
    if (!exatos.length && h.length > 1) por("Palavras do texto", [...new Set(separar(q))].map((x) => verbete(x)).filter(Boolean));
    const simples = exatos[0]?.h || h;
    const outras = palavrasCom(simples, 300);
    por(`Começam com ${simples}`, outras.filter((v) => v.h.startsWith(simples)));
    por(`Contêm ${simples}`, outras.filter((v) => !v.h.startsWith(simples)));
    return grupos;
  }
  const py = lerPinyin(q);
  const [exatos, comeco] = py && py.letras ? buscarPinyin(py) : [[], []];
  const pt = py && py.tons && /\d/.test(q) ? [] : buscarPortugues(q);
  const nivel = (l) => Math.min(...l.slice(0, 6).map((v) => v.n || 9), 10);
  // "pai" é português e é pinyin: vem primeiro o lado que tem a palavra mais básica.
  const portuguesAntes = pt.length > 0 && nivel(pt.slice(0, 2)) < nivel(exatos);
  if (portuguesAntes) por("Em português", pt);
  por("Em pinyin", exatos);
  if (!portuguesAntes) por("Em português", pt);
  por("Pinyin que começa assim", comeco);
  return grupos;
}

// ---------------------------------------------------------------- caracteres (radical, traços, componentes)

let dosCaracteres = null;
export async function abrirCaracteres() {
  if (dosCaracteres) return dosCaracteres;
  const m = new Map();
  for (const l of (await carregar("caracteres.txt")).split("\n")) {
    const [c, r, resto, total, partes = ""] = l.split("\t");
    if (total) m.set(c, { c, r: Number(r), resto: Number(resto), total: Number(total), partes: [...partes] });
  }
  return (dosCaracteres = m);
}
export function useCaracteres() {
  const [m, setM] = useState(dosCaracteres);
  useEffect(() => { let vivo = true; abrirCaracteres().then((x) => vivo && setM(x)).catch(() => {}); return () => { vivo = false; }; }, []);
  return m;
}
