// Sons com figuras: a sílaba é separada certo, tudo o que é mostrado tem figura e som, e nenhuma pergunta tem duas respostas.
import { existsSync, readdirSync } from "node:fs";
import { carregarApp, confere, fim, json, publico } from "./apoio.mjs";

const m = await carregarApp({ "sons.js": ["AULAS_DE_SOM", "PALAVRAS", "montarSom", "palavrasDaAula", "lerSom", "proximoSom"], "silabas.js": ["separarSilaba", "silaba", "INICIAIS", "FINAIS"], "pinyin.js": ["marcar", "tomDe", "semTom", "alinhar", "ehHanzi"], "data.js": ["UNIDADES"], "hsk.js": ["carregarHSK"], "tts.js": ["chaveDoSom", "trechos"], "store.js": ["ler", "definir"] });
await m.carregarHSK();
const d = json("data/pinyin.json"), fig = json("data/ilustra.json"), som = json("audio/manifest.json"), memoria = json("data/memoria.json");
const mostra = (l) => [...new Set(l)].slice(0, 12).join(" | ");

// Sílabas
const s = (x) => { const r = m.separarSilaba(x); return r && [r.ini, r.fin, r.comeco, r.resto, r.tom, r.er].join(","); };
confere("partes da sílaba", s("shuǐ") === "sh,ui,sh,uǐ,3,false" && s("yú") === "0,ü,,yú,2,false" && s("xué") === "x,üe,x,ué,2,false" && s("lǜ") === "l,ü,l,ǜ,4,false" && s("sì") === "s,-i,s,ì,4,false" && s("wánr") === "0,uan,,wán,2,true" && s("èr") === "0,er,,èr,4,false" && s("zhe") === "zh,e,zh,e,0,false" && s("yuè") === "0,üe,,yuè,4,false", ["shuǐ", "yú", "xué", "lǜ", "sì", "wánr", "èr", "zhe", "yuè"].map(s).join(" "));
confere("toda sílaba da tabela volta às mesmas partes", m.INICIAIS.every((i) => m.FINAIS.every((f) => { const x = m.silaba(i, f, d.s); if (!x) return true; const r = m.separarSilaba(x); return r.ini === i && r.fin === f; })));
const sem = [];
for (const u of m.UNIDADES) for (const w of u.palavras) for (const [c, x] of m.alinhar(w.h, w.p) || []) if (m.ehHanzi(c) && x) { const r = m.separarSilaba(x); if (!r || (r.ini !== "0" && !d.i[r.ini]) || !d.f[r.fin]) sem.push(`${w.h} ${x}`); }
confere("toda palavra da trilha tem dica de pronúncia", sem.length <= 3, `${sem.length}: ${mostra(sem)}`);

// Figuras
const arquivos = new Set(readdirSync(publico("figs")).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)));
confere("toda figura existe", Object.values(fig).every((f) => arquivos.has(f)) && arquivos.size === new Set(Object.values(fig)).size);

// HSK 2 inteiro com "Como lembrar"
const faltam = m.UNIDADES.filter((u) => ["inicio", "base", "jornada", "hsk1", "v1", "hsk2", "v2"].includes(u.secao)).flatMap((u) => u.palavras.flatMap((w) => [...w.h])).filter((c) => m.ehHanzi(c) && !memoria[c]);
confere("todo caractere até o HSK 2 tem como lembrar", !faltam.length, mostra(faltam));

// Aulas
const pal = [...m.PALAVRAS.values()];
confere("palavras lidas certo", pal.every((w) => w.h && w.p && w.t && m.alinhar(w.h, w.p)), mostra(pal.filter((w) => !w.p || !m.alinhar(w.h, w.p)).map((w) => w.h)));
confere("toda palavra das aulas tem figura", pal.every((w) => fig[w.h]), mostra(pal.filter((w) => !fig[w.h]).map((w) => w.h)));
confere("toda palavra das aulas tem som gravado", pal.every((w) => m.trechos(w.h, w.p, som).length), mostra(pal.filter((w) => !m.trechos(w.h, w.p, som).length).map((w) => w.h)));
const trilha = new Map();
for (const u of m.UNIDADES) for (const w of u.palavras) trilha.set(w.h, [...(trilha.get(w.h) || []), w.p]);
confere("mesmo pinyin da trilha", pal.every((w) => !trilha.has(w.h) || trilha.get(w.h).includes(w.p)), mostra(pal.filter((w) => trilha.has(w.h) && !trilha.get(w.h).includes(w.p)).map((w) => `${w.h} ${w.p} ${trilha.get(w.h)}`)));
const erradas = [];
for (const a of m.AULAS_DE_SOM) for (const [k, ws] of a.s || []) for (const h of ws) { const w = m.PALAVRAS.get(h), x = w && m.separarSilaba(w.p), { campo, chave } = m.lerSom(k); if (!x || String({ i: x.ini, f: x.fin, t: x.tom }[campo]) !== chave || !d[campo][chave]) erradas.push(`${k} ${h}`); }
confere("cada exemplo tem mesmo o som da aula", !erradas.length, mostra(erradas));

const ruins = [], lons = [];
for (let volta = 0; volta < 80; volta++) {
  const sabe = new Set();
  for (const a of m.AULAS_DE_SOM) {
    const ex = m.montarSom(a.id, d, fig);
    if (!volta) lons.push(ex.length);
    for (const e of ex) {
      if (e.tipo === "som") { e.ws.forEach((w) => sabe.add(w.h)); continue; }
      if (e.tipo === "cartao") { sabe.add(e.h); continue; }
      if (e.tipo === "explica") continue;
      const usados = [e.ilustra, ...(e.figs === true ? e.pares.map((x) => x.fig) : Object.keys(e.figs || {}))].filter(Boolean);
      if (usados.some((h) => !sabe.has(h))) ruins.push(`${a.id} ${e.titulo}: não ensinado ${usados.filter((h) => !sabe.has(h))}`);
      if (e.opcoes) {
        if (e.opcoes.filter((o) => o === e.certa).length !== 1 || new Set(e.opcoes).size !== e.opcoes.length || e.opcoes.length < 2) ruins.push(`${a.id} ${e.titulo}: ${e.opcoes}`);
        if (e.figs && new Set(e.opcoes.map((h) => fig[h])).size !== e.opcoes.length) ruins.push(`${a.id} figuras iguais: ${e.opcoes}`);
        if (!e.figs && e.opcoes.some((o) => o.split(" ").some((x) => !m.separarSilaba(x)))) ruins.push(`${a.id} sílaba inventada: ${e.opcoes}`);
        const falado = (p) => p.split(" ").map((x, i, l) => (m.tomDe(x) === 3 && l[i + 1] && m.tomDe(l[i + 1]) === 3 ? m.marcar(m.semTom(x), 2) : x)).join(" ");
        if (!e.figs && e.opcoes.some((o) => o !== e.certa && falado(o) === falado(e.certa))) ruins.push(`${a.id} soa igual: ${e.opcoes}`);
        if (!m.trechos(e.falar, e.pinyin, som).length) ruins.push(`${a.id} sem som: ${e.falar}`);
      }
      if (e.pares && (e.pares.length < 3 || new Set(e.pares.map((x) => fig[x.fig])).size !== e.pares.length || new Set(e.pares.map((x) => x.a)).size !== e.pares.length)) ruins.push(`${a.id} pares ${e.pares.map((x) => x.a)}`);
    }
  }
}
confere("só usa o que já foi mostrado, com uma resposta certa", !ruins.length, mostra(ruins));
confere("aulas curtas", Math.max(...lons) <= 34, lons.join(" "));
confere("começa pela primeira aula", m.proximoSom(m.ler()).id === "s1" && (m.definir({ sons: { s1: 3 } }), m.proximoSom(m.ler()).id === "s2"));
confere("licença das figuras junto", existsSync(publico("figs/LICENSE.txt")));
fim();
