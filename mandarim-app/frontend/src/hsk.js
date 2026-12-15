import { UNIDADES, SECOES } from "./data.js";
import { reconstruirPalavras } from "./exercicios.js";

// Vocabulário oficial HSK 3.0 (níveis 1–6 e 7–9). Os níveis 7–9 formam uma única lista oficial;
// aqui ela é dividida em três etapas por frequência de uso (Avançado I, II e III).
const NIVEIS = [
  { id: "n1", nivel: 1, nome: "一级 · HSK 1 (restante)", cor: "#c4622d", num: "一" },
  { id: "n2", nivel: 2, nome: "二级 · HSK 2 (restante)", cor: "#4a6b8a", num: "二" },
  { id: "n3", nivel: 3, nome: "三级 · HSK 3", cor: "#6b7f4e", num: "三" },
  { id: "n4", nivel: 4, nome: "四级 · HSK 4", cor: "#7b5ea7", num: "四" },
  { id: "n5", nivel: 5, nome: "五级 · HSK 5", cor: "#b3562d", num: "五" },
  { id: "n6", nivel: 6, nome: "六级 · HSK 6", cor: "#3f7a78", num: "六" },
  { id: "n7a", nivel: 7, parte: 0, nome: "七–九级 · Avançado I", cor: "#8a3f5f", num: "七" },
  { id: "n7b", nivel: 7, parte: 1, nome: "七–九级 · Avançado II", cor: "#5f4a8a", num: "八" },
  { id: "n7c", nivel: 7, parte: 2, nome: "七–九级 · Avançado III", cor: "#2f5f6f", num: "九" },
];

let carregado = null;
export function carregarHSK() {
  if (carregado) return carregado;
  carregado = fetch("data/hsk.json").then((r) => r.json()).then((lista) => {
    const ja = new Set(UNIDADES.flatMap((u) => u.palavras.map((w) => w.h)));
    const porNivel = {};
    for (const w of lista) {
      if (ja.has(w.h)) continue; ja.add(w.h);
      (porNivel[w.n] ||= []).push(w);
    }
    for (const sec of NIVEIS) {
      let ws = porNivel[sec.nivel] || [];
      if (sec.nivel === 7) { const t = Math.ceil(ws.length / 3); ws = ws.slice(sec.parte * t, (sec.parte + 1) * t); }
      SECOES.push({ id: sec.id, nome: sec.nome, cor: sec.cor, gerada: true });
      for (let i = 0, k = 1; i < ws.length; i += 10, k++) {
        const grupo = ws.slice(i, i + 10);
        UNIDADES.push({
          id: `${sec.id}-${k}`, secao: sec.id, gerada: true, icone: grupo[0].h[0],
          titulo: `Vocabulário ${k}`, desc: grupo.slice(0, 3).map((w) => w.h).join(" · "),
          palavras: grupo.map((w) => ({ h: w.h, p: w.p, t: w.t, e: w.e, n: w.n })), frases: [],
        });
      }
    }
    reconstruirPalavras();
    return true;
  });
  return carregado;
}
