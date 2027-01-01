// Primeiros passos: cada aula só pergunta o que já foi ensinado, e nenhuma pergunta tem duas respostas certas.
import { readFileSync } from "node:fs";
import { carregarApp, confere, fim, json, publico } from "./apoio.mjs";

const m = await carregarApp({ "passos.js": ["PASSOS", "CARACTERES", "montarPasso", "novosDe", "proximoPasso", "comecandoDoZero"], "figuras.js": ["FIGURAS"], "hsk.js": ["carregarHSK"], "store.js": ["ler", "definir"], "progresso.js": ["palavrasAprendidas"], "cartoes.js": ["adicionar", "lerCartoes", "paraHoje"] });
await m.carregarHSK();
const memoria = json("data/memoria.json"), hz = (t) => [...(t || "").matchAll(/[\u3400-\u9fff]/g)].map((x) => x[0]);
const traco = (c) => JSON.parse(readFileSync(publico(`hanzi/t/${c.charCodeAt(0) % 128}.json`), "utf8"))[c];

const ensinados = m.PASSOS.flatMap((p) => [...p.c]);
confere("cada caractere é ensinado uma vez", ensinados.length === new Set(ensinados).size && ensinados.length === m.CARACTERES.size, String(ensinados.length));
confere("todos têm explicação e traços", ensinados.every((c) => memoria[c] && traco(c)), ensinados.filter((c) => !memoria[c]).join(""));
confere("as peças pintadas cabem no caractere", Object.entries(memoria).every(([c, [ps]]) => ps.every((p) => p[2].every((i) => i < traco(c).s.length))));

const ruins = [], lons = [];
for (let volta = 0; volta < 60; volta++) {
  const sabe = new Set();
  for (const p of m.PASSOS) {
    const ex = m.montarPasso(p.id, (c) => !!m.FIGURAS[c]);
    if (!volta) lons.push(ex.length);
    for (const e of ex) {
      if (e.tipo === "hanzi") { sabe.add(e.h); continue; }
      if (e.tipo === "explica" || /^Que melodia/.test(e.titulo)) continue;
      const usados = [e.h, e.destaque?.replace(/亻/g, ""), ...(e.opcoes || []), ...(e.tokens || []), ...(e.pares || []).map((x) => x.a)].flatMap(hz);
      const novos = usados.filter((c) => !sabe.has(c));
      if (novos.length) ruins.push(`${p.id} ${e.titulo || e.tipo}: ${novos.join("")}`);
      if (e.opcoes) {
        if (e.opcoes.filter((o) => o === e.certa).length !== 1 || new Set(e.opcoes).size !== e.opcoes.length || e.opcoes.length < 2) ruins.push(`${p.id} ${e.titulo}: ${e.opcoes}`);
        if (e.auto && e.h && e.opcoes.some((o) => o !== e.h && m.CARACTERES.get(o)?.p === e.pinyin)) ruins.push(`${p.id} mesmo som: ${e.opcoes}`);
      }
      if (e.pares && (new Set(e.pares.map((x) => x.b)).size !== e.pares.length || e.pares.length < 3)) ruins.push(`${p.id} pares`);
    }
  }
}
confere("só usa o que já foi ensinado, com uma resposta certa", !ruins.length, [...new Set(ruins)].slice(0, 8).join(" | "));
confere("aulas curtas", Math.max(...lons) <= 36, lons.join(" "));

confere("quem começa do zero vê a primeira aula", (m.definir({ iniciante: true }), m.comecandoDoZero(m.ler()) && m.proximoPasso(m.ler()).id === "p1"));
m.definir({ passos: { p1: 3, p4: 2 } });
confere("caracteres aprendidos contam como palavras", ["人", "林"].every((h) => m.palavrasAprendidas(m.ler()).some((w) => w.h === h)) && m.proximoPasso(m.ler()).id === "p2");
m.definir({ passos: Object.fromEntries(m.PASSOS.map((p) => [p.id, 1])) });
confere("depois da última aula, o painel completo", !m.comecandoDoZero(m.ler()));
m.adicionar([{ h: "人", p: "rén", t: "pessoa" }], "passos", { vistos: true, nome: "Primeiros passos" });
const c = Object.values(m.lerCartoes().c)[0], h = m.paraHoje();
confere("a primeira revisão é amanhã", c.b === "passos" && c.i === 1 && h.revisar.length + h.novos.length === 0 && m.lerCartoes().baralhos.some((b) => b.id === "passos"));
fim();
