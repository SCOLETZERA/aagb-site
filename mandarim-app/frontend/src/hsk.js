import { UNIDADES, SECOES } from "./data.js";
import { reconstruirPalavras } from "./exercicios.js";
import { carregar } from "./dados.js";
import { ler, definir } from "./store.js";

// Vocabulário do programa oficial do HSK 3.0 (níveis 1–6 e 7–9). Os níveis 7–9 são uma lista única;
// aqui ela vem em três etapas, da palavra mais usada para a mais rara (Avançado I, II e III).
const SECOES_HSK = [
  ["v1", "一级 · HSK 1 (restante)", "#c4622d"], ["v2", "二级 · HSK 2 (restante)", "#4a6b8a"], ["v3", "三级 · HSK 3", "#6b7f4e"],
  ["v4", "四级 · HSK 4", "#7b5ea7"], ["v5", "五级 · HSK 5", "#b3562d"], ["v6", "六级 · HSK 6", "#3f7a78"],
  ["v7a", "七–九级 · Avançado I", "#8a3f5f"], ["v7b", "七–九级 · Avançado II", "#5f4a8a"], ["v7c", "七–九级 · Avançado III", "#2f5f6f"],
];

let carregado = null;
export function carregarHSK() {
  return (carregado ||= carregar("hsk.json").then(async ({ u }) => {
    const quantas = {};
    for (const [id, nome, cor] of SECOES_HSK) SECOES.push({ id, nome, cor, gerada: true });
    for (const { s, i, t, d, w, f } of u) {
      const k = (quantas[s] = (quantas[s] || 0) + 1);
      UNIDADES.push({
        id: `${s}-${k}`, secao: s, k, gerada: true, icone: i, titulo: t, desc: d,
        palavras: w.map(([h, p, sig, n, c]) => ({ h, p, t: sig, n, c })),
        frases: f.map(([h, tokens, p, pt, auto]) => ({ h, tokens: tokens.split("|"), p, t: pt, auto: !!auto })),
      });
    }
    reconstruirPalavras();
    await migrar();
    return true;
  }));
}

// Até a versão 1.5 as unidades do HSK tinham outra ordem (n1-3-2). Aqui o progresso vira "palavras sabidas",
// e as unidades novas que só têm palavras já sabidas ficam prontas.
async function migrar() {
  const s = ler();
  if (s.versao >= 2) return;
  const antigas = Object.keys(s.feitas).filter((k) => /^n\d[abc]?-\d+-\d$/.test(k));
  const pulosAntigos = Object.keys(s.pulos || {}).filter((k) => k[0] === "n");
  const novo = { versao: 2 };
  if (antigas.length || pulosAntigos.length) {
    const mapa = await carregar("migracao.json");
    const sabidas = new Set(s.sabidas), feitas = { ...s.feitas }, livres = { ...s.livres }, pulos = {};
    for (const k of antigas) {
      const [sec, un, parte] = k.split("-"), u = Number(un);
      const ws = (mapa[sec] || "").split(" ").slice((u - 1) * 10, u * 10);
      if (parte === "1" || parte === "2") ws.slice(parte === "1" ? 0 : 5, parte === "1" ? 5 : 10).forEach((h) => sabidas.add(h));
      const nova = "v" + sec.slice(1);
      livres[nova] = Math.max(livres[nova] || 0, parte === "4" ? u + 1 : u);
      delete feitas[k];
    }
    for (const k of Object.keys(s.pulos || {})) pulos[k[0] === "n" ? "v" + k.slice(1) : k] = s.pulos[k];
    for (const un of UNIDADES) {
      if (!un.gerada) continue;
      const a = un.palavras.slice(0, 5).every((w) => sabidas.has(w.h)), b = un.palavras.slice(5).every((w) => sabidas.has(w.h));
      if (a) feitas[un.id + "-1"] = 1;
      if (b) feitas[un.id + "-2"] = 1;
      if (a && b) feitas[un.id + "-3"] = feitas[un.id + "-4"] = 1;
    }
    Object.assign(novo, { sabidas: [...sabidas], feitas, livres, pulos });
  }
  definir(novo);
}
