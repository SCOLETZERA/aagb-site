// Monta os exercícios da trilha, do livro, da gramática e do treino.
// Tipos: cartao | escolha | digitar | ordenar | lacuna | pares (telas em Licao.jsx).
import { UNIDADES } from "./data.js";
import { lerFrase, PONTO, pinyinDaFrase } from "./dados.js";
import { soLetras, temHanzi, tomDe } from "./pinyin.js";

const som = (p) => p.toLowerCase().replace(/[\s'’]/g, "");
export let TODAS_PALAVRAS = [];
export let TODAS_FRASES = [];
export const MAPA_PALAVRAS = new Map();
const LEITURAS = new Map();          // caracteres -> todas as palavras escritas assim (重 chóng e zhòng)
export function reconstruirPalavras() {
  TODAS_PALAVRAS = UNIDADES.flatMap((u) => u.palavras.map((w) => ({ ...w, u: u.id, secao: u.secao })));
  TODAS_FRASES = UNIDADES.flatMap((u) => u.frases.map((f) => ({ ...f, u: u.id, secao: u.secao })));
  MAPA_PALAVRAS.clear(); LEITURAS.clear();
  for (const w of TODAS_PALAVRAS) {
    if (!MAPA_PALAVRAS.has(w.h)) MAPA_PALAVRAS.set(w.h, w);
    const ls = LEITURAS.get(w.h) || [];
    if (!ls.some((x) => som(x.p) === som(w.p))) LEITURAS.set(w.h, [...ls, w]);
  }
}
reconstruirPalavras();

export const embaralhar = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const amostra = (a, n) => embaralhar(a).slice(0, n);
const silabas = (p) => p.trim().split(/\s+/).length;

// ---------------------------------------------------------------- alternativas

/** Partes de um significado, para não pôr duas alternativas que querem dizer a mesma coisa.
    O que está entre parênteses só conta quando é o significado inteiro: (partícula de pergunta). */
const partes = (t) => (t.replace(/\([^)]*\)/g, " ").trim() || t.replace(/[()]/g, " ")).toLowerCase().split(/[;,/]/).map((x) => x.trim()).filter(Boolean);
function mesmoSentido(a, b) {
  if (a === b) return true;
  const pb = new Set(partes(b));
  return partes(a).some((x) => pb.has(x));
}

/** Até n alternativas: a certa e outras que não poderiam estar certas também. Prefere as de tamanho parecido. */
function alternativas(certa, pool, campo, n = 4) {
  const vistas = new Set([certa[campo]]), boas = [];
  // nenhuma das leituras da outra palavra pode soar igual à certa (系 jì também se lê xì, como 戏)
  const soaIgual = (x) => (LEITURAS.get(x.h) || [x]).some((l) => som(l.p) === som(certa.p));
  const serve = (x) => x.h !== certa.h && som(x.p) !== som(certa.p) && !soaIgual(x) && !mesmoSentido(x.t, certa.t);
  const outras = embaralhar(pool.filter(serve));
  const perto = (x) => (x.h.length === certa.h.length ? 0 : 1) + (campo === "p" && silabas(x.p) !== silabas(certa.p) ? 1 : 0);
  for (const x of outras.sort((a, b) => perto(a) - perto(b))) {
    if (vistas.has(x[campo])) continue;
    vistas.add(x[campo]); boas.push(x[campo]);
    if (boas.length === n - 1) break;
  }
  return embaralhar([certa[campo], ...boas]);
}

// ---------------------------------------------------------------- palavras

const TIPOS = ["sig", "han", "pin", "ouvir", "digitar"];
/** "Como se lê?" mostra só os caracteres: não serve para os que têm mais de uma leitura. */
const tiposPara = (w) => TIPOS.filter((t) => t !== "pin" || LEITURAS.get(w.h)?.length === 1);
function exPalavra(w, pool, tipo = amostra(tiposPara(w), 1)[0]) {
  const base = { h: w.h, falar: w.h, pinyin: w.p };
  switch (tipo) {
    case "sig": return { ...base, tipo: "escolha", titulo: "O que significa?", destaque: w.h, sub: w.p, opcoes: alternativas(w, pool, "t"), certa: w.t };
    case "han": return { ...base, tipo: "escolha", titulo: "Qual é a palavra em chinês?", destaque: w.t, mudo: true, opcoes: alternativas(w, pool, "h"), certa: w.h, dica: `${w.h} · ${w.p}` };
    case "pin": return { ...base, tipo: "escolha", titulo: "Como se lê?", destaque: w.h, mudo: true, opcoes: alternativas(w, pool, "p"), certa: w.p, dica: `${w.h} · ${w.t}` };
    case "ouvir": return { ...base, tipo: "escolha", titulo: "Ouça e escolha", auto: true, opcoes: alternativas(w, pool, "h"), certa: w.h, dica: `${w.h} · ${w.p} · ${w.t}` };
    default: return { ...base, tipo: "digitar", titulo: "Escreva o pinyin (os tons são opcionais)", destaque: w.h, sub: w.t, certa: w.p };
  }
}
/** Dois exercícios diferentes para a mesma palavra. */
const doisDe = (w, pool) => amostra(tiposPara(w), 2).map((t) => exPalavra(w, pool, t));

/** Até 5 pares de palavras com significados diferentes; as de reserva entram só quando faltam para chegar a 4. */
function exPares(ws, reserva = []) {
  const pares = [], por = (w) => { if (!pares.some((x) => x.a === w.h || mesmoSentido(x.b, w.t))) pares.push({ a: w.h, b: w.t, p: w.p }); };
  for (const w of ws) if (pares.length < 5) por(w);
  for (const w of reserva) if (pares.length < 4) por(w);
  return { tipo: "pares", titulo: "Una os pares", pares, h: null };
}

// ---------------------------------------------------------------- frases

// Expressões que podem vir antes ou depois do sujeito: 明天我去 = 我明天去, 也许他不来 = 他也许不来.
const TEMPO = new Set("今天 明天 昨天 后天 前天 现在 今年 明年 去年 早上 上午 中午 下午 晚上 周末 平时 最近 每天 有时候 以前 从前 刚才 将来 也许 其实 突然 忽然 原来 当然 大概 果然 显然 本来 幸好 幸亏".split(" "));
// As primeiras unidades não têm a classe das palavras: estas são as que aparecem como sujeito.
const SUJEITOS = new Set("我 你 他 她 它 您 我们 你们 他们 她们 大家 爸爸 妈妈 哥哥 姐姐 弟弟 妹妹 老师 学生 同学 朋友 医生 孩子 妻子 丈夫 先生 小姐".split(" "));
const ehSujeito = (h) => SUJEITOS.has(h) || /^(pron|s)\b/.test(MAPA_PALAVRAS.get(h)?.c || "");
/** 明天我去 e 我明天去 são a mesma frase: leva a expressão de tempo (ou o advérbio que vale para a frase toda) para a frente do sujeito. */
function ordemPadrao(l) {
  const i = l.findIndex((x) => TEMPO.has(x));
  if (i <= 0) return l.join("|");
  let j = i;
  while (TEMPO.has(l[j])) j++;
  const antes = l.slice(0, i);
  if (!antes.every(ehSujeito)) return l.join("|");
  return [...l.slice(i, j), ...antes, ...l.slice(j)].join("|");
}
export const mesmaFrase = (a, b) => ordemPadrao(a) === ordemPadrao(b);

/** f: { h, tokens, p, t, auto }. */
export function exOrdenar(f, { ouvindo = false, extras = 0 } = {}) {
  const outras = extras ? amostra(TODAS_PALAVRAS.filter((w) => w.h.length < 4 && !f.h.includes(w.h)), extras).map((w) => w.h) : [];
  return {
    tipo: "ordenar", titulo: ouvindo ? "Ouça e monte a frase" : "Monte a frase em chinês", destaque: ouvindo ? "" : f.t, falar: f.h, pinyin: f.p, mudo: !ouvindo, auto: ouvindo,
    tokens: embaralhar([...f.tokens, ...outras]), certa: f.tokens, resposta: f.h, dica: `${f.p} ${f.t}${f.auto ? " (tradução automática)" : ""}`, h: null,
  };
}
/** k: peças da frase com pontuação; esconde n peças a partir de pos. */
function exLacuna(k, p, pos, n, erradas, t, auto = false, leitura = "") {
  const f = lerFrase([k, p, t]), certa = f.palavras.slice(pos, pos + n).map((w) => w.h).join("");
  return { tipo: "lacuna", titulo: "Complete a frase", palavras: f.palavras, pos, n, certa, opcoes: embaralhar([certa, ...erradas]), falar: f.h, pinyin: leitura || pinyinDaFrase(f), t, auto, dica: pinyinDaFrase(f), h: null };
}
/** O que a palavra faz na frase: verbos e adjetivos ocupam o mesmo lugar, e também substantivos e pronomes. */
const papeis = (c) => (c || "").split("/").filter(Boolean).map((x) => ({ adj: "v", pron: "s" }[x] || x));
/** Tira uma palavra da unidade de dentro de uma frase da trilha. */
function lacunaDaFrase(f, u) {
  const alvos = f.tokens.map((h, i) => [h, i]).filter(([h]) => u.palavras.some((w) => w.h === h) && f.tokens.indexOf(h) === f.tokens.lastIndexOf(h));
  if (!alvos.length) return null;
  const [h, pos] = amostra(alvos, 1)[0], w = u.palavras.find((x) => x.h === h);
  // as erradas são de outra função na frase, para não caberem na lacuna
  const papel = papeis(w.c);
  const erradas = papel.length ? amostra(u.palavras.filter((x) => x.h !== h && x.c && !papeis(x.c).some((k) => papel.includes(k)) && !f.h.includes(x.h)), 2).map((x) => x.h) : [];
  return erradas.length === 2 ? exLacuna(f.tokens.join("|"), f.tokens.map(() => "").join("|"), pos, 1, erradas, f.t, f.auto, f.p) : null;
}
function exTraduzir(f, pool) {
  const outras = embaralhar(pool.filter((x) => x.h !== f.h && !x.auto && x.t !== f.t)).sort((a, b) => Math.abs(a.h.length - f.h.length) - Math.abs(b.h.length - f.h.length)).slice(0, 8);
  return { tipo: "escolha", titulo: "O que a frase diz?", destaque: f.h, sub: f.p, falar: f.h, pinyin: f.p, opcoes: embaralhar([f.t, ...amostra(outras, 3).map((x) => x.t)]), certa: f.t, h: null };
}
/** Frase com tradução automática só é usada em exercícios que não dependem da tradução. */
function exFrase(f, u, qual) {
  if (f.auto) return (qual && lacunaDaFrase(f, u)) || exOrdenar(f, { ouvindo: true });
  const tipos = [() => exOrdenar(f, { extras: 2 }), () => exTraduzir(f, TODAS_FRASES), () => exOrdenar(f, { ouvindo: true })];
  return tipos[qual ? 0 : 1 + Math.floor(Math.random() * 2)]();
}

// ---------------------------------------------------------------- trilha

function poolDaUnidade(u) {
  const mesmaSecao = TODAS_PALAVRAS.filter((w) => w.secao === u.secao);
  return u.palavras.concat(amostra(mesmaSecao.length > 30 ? mesmaSecao : TODAS_PALAVRAS, 40));
}
export function montarLicao(unidade, parte) {
  const u = UNIDADES.find((x) => x.id === unidade);
  const pool = poolDaUnidade(u);
  if (parte === 1 || parte === 2) {
    const ws = parte === 1 ? u.palavras.slice(0, 5) : u.palavras.slice(5);
    const ex = embaralhar(ws.flatMap((w) => doisDe(w, pool)));
    return [...ws.map((w) => ({ tipo: "cartao", ...w })), ...ex.slice(0, 6), exPares(ws, u.palavras), ...ex.slice(6)];
  }
  if (parte === 3 && !u.frases.length) return embaralhar([...u.palavras.map((w) => exPalavra(w, pool)), exPares(u.palavras.slice(0, 5), u.palavras), exPares(u.palavras.slice(5), u.palavras)]);
  if (parte === 3) return [...embaralhar(u.frases.flatMap((f) => [exFrase(f, u, 0), exFrase(f, u, 1)])), ...amostra(u.palavras, 4).map((w) => exPalavra(w, pool))];
  // parte 4: teste da unidade
  return embaralhar([...amostra(u.palavras, u.frases.length ? 8 : 10).map((w) => exPalavra(w, pool)), ...u.frases.map((f, i) => exFrase(f, u, i % 2)), exPares(embaralhar(u.palavras))]);
}

export function revisaoDePalavras(palavras) {
  const perto = TODAS_PALAVRAS.filter((w) => palavras.some((x) => x.secao === w.secao));
  const pool = perto.length > 40 ? perto : TODAS_PALAVRAS;
  return embaralhar([...palavras.slice(0, 10).map((w) => exPalavra(w, pool)), exPares(amostra(palavras, 8))]);
}

/** Teste de nível: 20 perguntas com palavras sorteadas da seção inteira, para pular direto para ela. */
export function montarTesteNivel(secao) {
  const ws = TODAS_PALAVRAS.filter((w) => w.secao === secao);
  const pool = ws.length > 40 ? ws : TODAS_PALAVRAS;
  return [...amostra(ws, 17).map((w) => exPalavra(w, pool)), exPares(amostra(ws, 8)), exPares(amostra(ws, 8)), exPares(amostra(ws, 8))];
}

// ---------------------------------------------------------------- gramática e livro

/** ["我|喝|茶|。", "wǒ|hē|chá|", "Eu bebo chá."] -> frase para os exercícios de montar. */
function comoFrase(x) {
  const f = lerFrase(x);
  return { h: f.h, tokens: f.palavras.map((w) => w.h).filter((h) => !PONTO.test(h)), p: pinyinDaFrase(f), t: f.t, auto: false };
}
const lacuna = ([k, p, pos, n, erradas, t]) => exLacuna(k, p, pos, n, erradas, t);

export function exerciciosDeGramatica(g) {
  const frases = g.f.map(comoFrase).filter((f) => f.tokens.length > 2 && f.tokens.length < 13);
  return [...g.q.map(lacuna), ...frases.map((f) => exOrdenar(f)), ...amostra(g.f, 1).map(comoFrase).map((f) => ({ ...exTraduzir(f, TODAS_FRASES), falar: f.h }))];
}

/** parte: leitura | gramatica | audicao | tudo. */
export function exerciciosDaLicao(l, parte) {
  const frases = l.x.map(comoFrase);
  const curtas = frases.filter((f) => f.tokens.length > 2 && f.tokens.length < 11);
  const traduzir = (f, extra) => {
    const outras = amostra(frases.filter((x) => x.h !== f.h && x.t !== f.t), 3).map((x) => x.t);
    return { tipo: "escolha", h: null, falar: f.h, certa: f.t, opcoes: embaralhar([f.t, ...outras]), ...extra };
  };
  const leitura = () => [
    ...l.q.map(([pergunta, opcoes]) => ({ tipo: "escolha", titulo: "Leia o texto e responda", pergunta, texto: true, opcoes: embaralhar(opcoes), certa: opcoes[0], h: null })),
    ...amostra(frases, 2).map((f) => traduzir(f, { titulo: "O que a frase diz?", destaque: f.h, sub: f.p })),
  ];
  const gramatica = () => [...l.l.map(lacuna), ...amostra(curtas.length ? curtas : frases, 2).map((f) => exOrdenar(f))];
  const audicao = () => {
    const a = embaralhar(frases), b = embaralhar(curtas.length ? curtas : frases);
    return [
      ...a.slice(0, 3).map((f) => traduzir(f, { titulo: "Ouça: o que a pessoa disse?", auto: true, dica: `${f.h} ${f.p}` })),
      ...b.slice(0, 2).map((f) => exOrdenar(f, { ouvindo: true })),
    ];
  };
  return { leitura, gramatica, audicao, tudo: () => [...leitura(), ...gramatica(), ...audicao()] }[parte]();
}

/** A palavra das listas que tem a leitura do texto; aceita diferença de tom neutro (地方 dì fang, dì fāng) e de 一 e 不. */
function palavraDoTexto(h, p) {
  const ls = LEITURAS.get(h) || [], tons = (x) => x.split(" ").map(tomDe);
  return ls.find((w) => som(w.p) === som(p)) || ls.find((w) => soLetras(w.p) === soLetras(p) && (/[一不]/.test(h) || tons(w.p).every((t, i) => !t || !tons(p)[i] || t === tons(p)[i])));
}
/** Palavras da lição, na ordem do texto: as do nível dela que aparecem pela primeira vez no livro e as que não estão nas listas do HSK. */
export function palavrasDaLicao(livro, i) {
  const l = livro[i], vistas = new Set(), deFora = new Map(l.v.map((w) => [w[0], w])), r = [];
  for (const ant of livro.slice(0, i)) for (const x of ant.x) for (const h of x[0].split("|")) vistas.add(h);
  for (const [k, p] of l.x) {
    const ps = p.split("|");
    k.split("|").forEach((h, j) => {
      const w = !vistas.has(h) && !deFora.has(h) && palavraDoTexto(h, ps[j]);
      if (deFora.has(h)) r.push(deFora.get(h));
      else if (w && (w.n || (w.secao === "hsk2" ? 2 : 1)) >= l.n) r.push([w.h, w.p, w.t]);
      deFora.delete(h); vistas.add(h);
    });
  }
  return [...r, ...deFora.values()];
}

// ---------------------------------------------------------------- correção

/** Confere o pinyin digitado. Tons são opcionais, mas, se vierem, contam como acerto completo. */
export const pinyinCerto = (digitado, certo) => soLetras(digitado) === soLetras(certo) && soLetras(digitado) !== "";
export const emChines = (t) => temHanzi(t || "");
