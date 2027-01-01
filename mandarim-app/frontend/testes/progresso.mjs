// O progresso salvo por versões antigas (1.x) precisa continuar valendo na trilha reorganizada.
import { carregarApp, confere, fim, json } from "./apoio.mjs";

const MODULOS = { "hsk.js": ["carregarHSK"], "data.js": ["UNIDADES", "SECOES"], "store.js": ["ler", "reiniciar"], "progresso.js": ["palavrasAprendidas", "liberada", "proximasEtapas", "etapasFeitas"], "exercicios.js": ["TODAS_PALAVRAS", "MAPA_PALAVRAS"] };
const mapa = json("data/migracao.json");
const etapas = (prefixo, ate, partes = 4) => Object.fromEntries(Array.from({ length: ate }, (_, i) => i + 1).flatMap((u) => Array.from({ length: partes }, (_, p) => [`${prefixo}${u}-${p + 1}`, 2])));
const cru = { xp: 900, streak: 4, melhor: 9, boasVindas: true, nome: "Teste", forca: { 我: 5 } };
async function com(feitas, pulos = {}) {
  const m = await carregarApp(MODULOS, { mandarim_v2: { ...cru, feitas, pulos } });
  await m.carregarHSK();
  return m;
}

{ // pessoa nova
  const m = await carregarApp(MODULOS); await m.carregarHSK();
  const secoes = [...new Set(m.UNIDADES.map((u) => u.secao))];
  confere("ordem da trilha", secoes.join() === "inicio,base,jornada,hsk1,v1,hsk2,v2,v3,v4,v5,v6,v7a,v7b,v7c", secoes.join());
  confere("seções na mesma ordem", m.SECOES.map((x) => x.id).join() === secoes.join());
  confere("só a primeira unidade aberta", m.UNIDADES.filter((_, i) => m.liberada(m.ler(), i)).length === 1);
  const p = m.proximasEtapas(m.ler(), 3);
  confere("começa na primeira etapa", p.length === 3 && p[0].u.id === "u1" && p[0].pt.n === 1);
  confere("ids das unidades sem repetir", new Set(m.UNIDADES.map((u) => u.id)).size === m.UNIDADES.length);
}
{ // parou na unidade 5 (início)
  const m = await com(etapas("u", 4));
  confere("unidades 1 a 4: continua na 5", m.proximasEtapas(m.ler(), 1)[0].u.id === "u5");
  confere("xp e sequência guardados", m.ler().xp === 900 && m.ler().melhor === 9 && m.ler().versao === 2 && m.ler().forca["我"] === 5);
}
{ // terminou a parte 1 do HSK 1 e ainda não tinha começado o HSK 2
  const m = await com(etapas("u", 22));
  const i = m.UNIDADES.findIndex((u) => u.id === "u23");
  confere("o HSK 2 que já estava aberto continua aberto", m.liberada(m.ler(), i));
}
{ // terminou o curso inicial e 7 unidades do antigo HSK 3
  const feitas = { ...etapas("u", 32), ...etapas("n3-", 7) };
  const m = await com(feitas, { n3: true });
  const s = m.ler(), sabe = new Set(m.palavrasAprendidas(s).map((w) => w.h));
  const antes = mapa.n3.split(" ").slice(0, 70), perdidas = antes.filter((h) => m.MAPA_PALAVRAS.has(h) && !sabe.has(h));
  confere("nenhuma palavra estudada se perde", perdidas.length === 0, perdidas.join(" "));
  console.log(`     ${antes.filter((h) => !m.MAPA_PALAVRAS.has(h)).length} de 70 palavras antigas não estão mais na trilha`);
  const abertas = m.UNIDADES.filter((u, i) => u.secao === "v3" && m.liberada(s, i)).length;
  confere("continua com 8 unidades do HSK 3 abertas", abertas >= 8, String(abertas));
  confere("o teste de nível feito continua valendo", s.pulos.v3 === true && !s.pulos.n3);
  confere("nenhuma etapa com nome antigo", !Object.keys(s.feitas).some((k) => k[0] === "n"));
  confere("a próxima etapa é do HSK 3", m.proximasEtapas(s, 1)[0].u.secao === "v3", m.proximasEtapas(s, 1)[0]?.u.id);
}
for (const sec of Object.keys(mapa)) { // todas as seções antigas, inteiras
  const n = Math.ceil(mapa[sec].split(" ").length / 10), m = await com(etapas(sec + "-", n));
  const sabe = new Set(m.palavrasAprendidas(m.ler()).map((w) => w.h)), perdidas = mapa[sec].split(" ").filter((h) => m.MAPA_PALAVRAS.has(h) && !sabe.has(h));
  confere(`seção antiga ${sec}: ${n} unidades`, perdidas.length === 0, perdidas.slice(0, 8).join(" "));
}
fim();
