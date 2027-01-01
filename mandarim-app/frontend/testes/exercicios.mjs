// Todos os exercícios que o app pode montar: a resposta certa está entre as alternativas, e só ela serve.
import { carregarApp, confere, fim, json } from "./apoio.mjs";

const m = await carregarApp({ "hsk.js": ["carregarHSK"], "data.js": ["UNIDADES", "SECOES"], "exercicios.js": ["montarLicao", "montarTesteNivel", "revisaoDePalavras", "exerciciosDeGramatica", "exerciciosDaLicao", "TODAS_PALAVRAS", "pinyinCerto", "mesmaFrase", "palavrasDaLicao"] });
await m.carregarHSK();
const ruins = [];
const soma = { total: 0 };
const som = (p) => p.toLowerCase().replace(/\s/g, "");
function ver(onde, exs) {
  if (!exs.length) ruins.push([onde, "sem exercícios"]);
  for (const e of exs) {
    soma.total++; soma[e.tipo] = (soma[e.tipo] || 0) + 1;
    const ruim = (x) => ruins.push([onde, e.tipo, x, e.destaque || e.h || e.falar]);
    if (JSON.stringify(e).includes("undefined")) ruim("undefined");
    if (e.opcoes) {
      if (e.opcoes.filter((o) => o === e.certa).length !== 1) ruim("resposta certa aparece " + e.opcoes.filter((o) => o === e.certa).length + " vezes: " + e.certa + " em " + e.opcoes.join(" / "));
      if (new Set(e.opcoes).size !== e.opcoes.length) ruim("alternativas repetidas: " + e.opcoes.join(" / "));
      if (e.opcoes.length < 3) ruim("poucas alternativas: " + e.opcoes.join(" / "));
      if (e.opcoes.some((o) => !o || !o.trim())) ruim("alternativa vazia");
    }
    if (e.titulo === "Ouça e escolha") { const lidos = e.opcoes.filter((o) => o !== e.certa && m.TODAS_PALAVRAS.some((w) => w.h === o && som(w.p) === som(e.pinyin))); if (lidos.length) ruim("homófono entre as alternativas: " + lidos.join()); }
    if (e.tipo === "ordenar") {
      const falta = [...e.tokens]; if (!e.certa.every((t) => { const i = falta.indexOf(t); if (i < 0) return false; falta.splice(i, 1); return true; })) ruim("faltam peças");
      if (e.certa.length < 2) ruim("frase de uma peça só: " + e.certa.join());
    }
    if (e.tipo === "pares" && (e.pares.length < 3 || new Set(e.pares.map((p) => p.b)).size !== e.pares.length)) ruim("pares: " + e.pares.map((p) => p.a + "=" + p.b).join(" "));
    if (e.tipo === "digitar" && !m.pinyinCerto(e.certa, e.certa)) ruim("pinyin não confere: " + e.certa);
  }
}
for (const u of m.UNIDADES) {
  for (let parte = 1; parte <= 4; parte++) ver(`${u.id}-${parte}`, m.montarLicao(u.id, parte));
  if (u.palavras.length < 6) ruins.push([u.id, "só " + u.palavras.length + " palavras"]);
}
for (const s of m.SECOES) ver("nível " + s.id, m.montarTesteNivel(s.id));
for (let i = 0; i < 40; i++) ver("treino", m.revisaoDePalavras(m.TODAS_PALAVRAS.slice(i * 90, i * 90 + 5 + i)));
const livro = json("data/livro.json"), gram = json("data/gramatica.json");
for (const l of livro) for (const p of ["leitura", "gramatica", "audicao", "tudo"]) ver(`livro ${l.id} ${p}`, m.exerciciosDaLicao(l, p));
for (const g of gram) ver("gramática " + g.id, m.exerciciosDeGramatica(g));
console.log(JSON.stringify(soma));
confere("todos os exercícios", ruins.length === 0, `${ruins.length}\n` + ruins.slice(0, 40).map((r) => "     " + r.join(" | ")).join("\n"));
confere("aceita as duas ordens com expressão de tempo", m.mesmaFrase(["明天", "我", "去"], ["我", "明天", "去"]) && !m.mesmaFrase(["我", "去", "明天"], ["我", "明天", "去"]));
confere("aceita o advérbio antes ou depois do sujeito", m.mesmaFrase(["也许", "他", "不", "来"], ["他", "也许", "不", "来"]) && !m.mesmaFrase(["他", "不", "也许", "来"], ["也许", "他", "不", "来"]));
confere("pinyin com e sem tom", m.pinyinCerto("nihao", "nǐ hǎo") && m.pinyinCerto("nǐ hǎo", "nǐ hǎo") && !m.pinyinCerto("ni", "nǐ hǎo") && m.pinyinCerto("lvse", "lǜ sè") && !m.pinyinCerto("", "nǐ"));
confere("toda lição do livro traz palavras", livro.every((_, i) => m.palavrasDaLicao(livro, i).length > 0));
fim();
