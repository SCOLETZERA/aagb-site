// Voz gravada: todo texto que o app lê tem som, com a leitura do pinyin mostrado. node testes/gravadas.mjs
import { existsSync, readdirSync, statSync } from "node:fs";
import { carregarApp, confere, fim, json, publico } from "./apoio.mjs";

const app = await carregarApp({ "tts.js": ["trechos", "chaveDoSom"], "data.js": ["UNIDADES", "PROVERBIOS", "ELOGIOS"], "hsk.js": ["carregarHSK"], "dados.js": ["lerFrase", "pinyinDaFrase"] });
await app.carregarHSK();
const m = json("audio/manifest.json"), arquivos = new Set(readdirSync(publico("audio")).filter((f) => f !== "manifest.json"));
const usados = new Set(Object.values(m));
confere("todo arquivo do manifesto existe", [...usados].every((f) => arquivos.has(f)), [...usados].filter((f) => !arquivos.has(f)).slice(0, 5).join(" "));
confere("nenhum arquivo sobrando", [...arquivos].every((f) => usados.has(f)), [...arquivos].filter((f) => !usados.has(f)).slice(0, 5).join(" "));
confere("nenhum arquivo vazio", [...arquivos].every((f) => statSync(publico(`audio/${f}`)).size > 400));

confere("nome do som", ["hǎo", "de", "lǜ", "Shěn", "wánr", "nǚ"].map(app.chaveDoSom).join(" ") === "hao3 de0 lv4 shen3 wanr2 nv3");
const t = (h, p) => app.trechos(h, p);
confere("caractere com duas leituras segue o pinyin", t("长", "cháng")[0] === m.chang2 && t("长", "zhǎng")[0] === m.zhang3 && m.chang2 !== m.zhang3);
confere("儿 que enrola a língua não fala duas vezes", t("鸟儿", "niǎor").length === 1);
const faltam = { palavra: [], frase: [] };
for (const u of app.UNIDADES) for (const w of u.palavras) { const r = t(w.h, w.p); if (r.length !== 1) faltam.palavra.push(w.h); }
confere("toda palavra da trilha tem uma gravação inteira", !faltam.palavra.length, `${faltam.palavra.length}: ${faltam.palavra.slice(0, 20).join(" ")}`);
const frases = [...json("data/livro.json").flatMap((l) => l.x), ...json("data/gramatica.json").flatMap((g) => g.f), ...json("data/historias.json").flatMap((h) => h.x.flat())].map(app.lerFrase);
for (const f of [...frases, ...app.PROVERBIOS, ...app.ELOGIOS.map(([h]) => ({ h }))]) if (!m[f.h] && !/[a-z]/i.test(f.h)) faltam.frase.push(f.h);
confere("livro, gramática, histórias e provérbios têm gravação", !faltam.frase.length, `${faltam.frase.length}: ${faltam.frase.slice(0, 5).join(" ")}`);

// Dicionário: qualquer verbete com pinyin fala todas as sílabas.
const { readFileSync } = await import("node:fs");
let mudos = [], n = 0;
for (const l of readFileSync(publico("data/dic.txt"), "utf8").split("\n")) {
  const [h, , p] = l.split("\t");
  if (!p || /[^\u3400-\u9fff]/.test(h)) continue;
  n++;
  if (!t(h, p).length || (h.length === 1 && !m[app.chaveDoSom(p)])) mudos.push(h);
}
confere(`dicionário: ${n} palavras com som`, !mudos.length, `${mudos.length}: ${mudos.slice(0, 20).join(" ")}`);
fim();
