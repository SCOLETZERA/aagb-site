// Sons com figuras: o pinyin ensinado um som de cada vez, sempre com a figura do que a palavra significa.
// Só pergunta palavras que já apareceram na aula ou nas anteriores.
import { embaralhar } from "./exercicios.js";
import { marcar, semTom, tomDe } from "./pinyin.js";
import { parecidas, separarSilaba } from "./silabas.js";

const LISTA = `八 bā oito|爸 bà pai|白 bái branco|跑 pǎo correr|怕 pà ter medo|猫 māo gato|马 mǎ cavalo|妈 mā mãe|飞 fēi voar|风 fēng vento|饭 fàn arroz; comida
刀 dāo faca|灯 dēng lâmpada|大 dà grande|糖 táng bala, açúcar|兔 tù coelho|鸟 niǎo pássaro|牛 niú boi|龙 lóng dragão|冷 lěng frio|辣 là picante
狗 gǒu cachorro|高 gāo alto|哭 kū chorar|看 kàn olhar|花 huā flor|火 huǒ fogo|喝 hē beber|虎 hǔ tigre|口 kǒu boca
鸡 jī galo, galinha|家 jiā casa|七 qī sete|球 qiú bola|钱 qián dinheiro|心 xīn coração|星 xīng estrela|雪 xuě neve|小 xiǎo pequeno|写 xiě escrever
猪 zhū porco|找 zhǎo procurar|车 chē carro|吃 chī comer|茶 chá chá|山 shān montanha|水 shuǐ água|手 shǒu mão|书 shū livro|树 shù árvore|十 shí dez|热 rè quente|肉 ròu carne|人 rén pessoa
走 zǒu andar|坐 zuò sentar-se|嘴 zuǐ boca|草 cǎo grama|菜 cài verdura|三 sān três|四 sì quatro|伞 sǎn guarda-chuva|二 èr dois
爱 ài amar|雷 léi trovão|海 hǎi mar|酒 jiǔ vinho; bebida alcoólica|快 kuài rápido|船 chuán navio; barco|床 chuáng cama|春 chūn primavera|困 kùn com sono|王 wáng rei|强 qiáng forte
婆 pó senhora idosa|鼻 bí nariz|鱼 yú peixe|雨 yǔ chuva|绿 lǜ verde|月 yuè lua|元 yuán yuan (dinheiro chinês)|犬 quǎn cão|云 yún nuvem|晕 yūn tonto|门 mén porta|冰 bīng gelo|听 tīng ouvir
妈妈 mā ma mãe|牛奶 niú nǎi leite|苹果 píng guǒ maçã|手机 shǒu jī celular|火车 huǒ chē trem|水果 shuǐ guǒ fruta|你好 nǐ hǎo olá|咖啡 kā fēi café|医生 yī shēng médico, médica|下雨 xià yǔ chover|西瓜 xī guā melancia|电脑 diàn nǎo computador`;
/** palavra -> { h, p, t } */
export const PALAVRAS = new Map(LISTA.split(/[|\n]/).map((x) => { const [h, ...r] = x.split(" "), p = r.splice(0, h.length).join(" "); return [h, { h, p, t: r.join(" ") }]; }));

// s: [o som, palavras]. Uma consoante é "b"; uma final, "-ao" ; um tom, "1".
export const AULAS_DE_SOM = [
  { id: "s1", titulo: "A melodia da voz: os tons", resumo: "mā má mǎ mà", x: [
    { titulo: "O pinyin escreve o som", texto: ["O caractere não diz como se lê. Por isso existe o pinyin: o som escrito com as nossas letras, para quem está aprendendo.", "Cada sílaba tem até três partes: uma consoante, uma final e o tom, que é a melodia da voz."], partes: "书", depois: "O acento em cima da vogal é o desenho da melodia." },
  ], s: [["1", "猫书"], ["2", "鱼牛"], ["3", "马手"], ["4", "树月"]] },
  { id: "s2", titulo: "As vogais", resumo: "a o e i u", x: [], s: [["-a", "八马"], ["-e", "喝车"], ["-i", "七鸡"], ["-u", "书哭"], ["-o", "婆"]] },
  { id: "s3", titulo: "Com e sem sopro", resumo: "b p m f", x: [
    { titulo: "O segredo é o ar", texto: ["Em português, “b” e “p” mudam porque a garganta vibra. Em chinês, a garganta não vibra em nenhum dos dois: o que muda é o sopro.", "Ponha a mão na frente da boca. Em b quase não sai ar. Em p você sente o vento. Vale o mesmo para d e t, g e k."] },
  ], s: [["b", "八爸"], ["p", "跑怕"], ["m", "猫马"], ["f", "飞饭"]] },
  { id: "s4", titulo: "Com a ponta da língua", resumo: "d t n l", x: [], s: [["d", "刀大"], ["t", "兔糖"], ["n", "鸟牛"], ["l", "龙冷"]] },
  { id: "s5", titulo: "No fundo da boca", resumo: "g k h", x: [], s: [["g", "狗高"], ["k", "哭看"], ["h", "花喝"]] },
  { id: "s6", titulo: "Duas vogais juntas", resumo: "ai ei ao ou", x: [], s: [["-ai", "爱菜"], ["-ei", "飞雷"], ["-ao", "猫刀"], ["-ou", "狗手"]] },
  { id: "s7", titulo: "Sorrindo", resumo: "j q x", x: [
    { titulo: "Três sons com sorriso", texto: ["Estique os lábios como num sorriso e encoste a ponta da língua atrás dos dentes de baixo. Ela fica parada ali nos três.", "Depois de j, q e x só vêm sons de “i” ou de “ü”."] },
  ], s: [["j", "鸡家"], ["q", "七球"], ["x", "心小"]] },
  { id: "s8", titulo: "Língua para trás", resumo: "zh ch sh r", x: [
    { titulo: "Duas letras, um som só", texto: ["zh, ch e sh são um som cada um. A ponta da língua se vira para trás e quase toca o céu da boca.", "Nesta aula aparece também um “i” que não é “i”: em chī e shí, só se segura a consoante."] },
  ], s: [["zh", "猪找"], ["ch", "茶车"], ["sh", "山书"], ["r", "热肉"], ["--i", "吃十"]] },
  { id: "s9", titulo: "Língua nos dentes", resumo: "z c s", x: [], s: [["z", "走坐"], ["c", "草菜"], ["s", "三伞"]] },
  { id: "s10", titulo: "O som que não temos: ü", resumo: "ü üe üan ün", x: [
    { titulo: "Diga “i” com boca de “u”", texto: ["Fale um “i” comprido. Sem mexer a língua, arredonde os lábios como quem assobia. O som que sai é ü.", "Depois de j, q, x e y os dois pontinhos somem: em yú e xuě está escrito u, mas se lê ü."] },
  ], s: [["-ü", "鱼绿"], ["-üe", "月雪"], ["-üan", "元犬"], ["-ün", "云晕"]] },
  { id: "s11", titulo: "Finais com i", resumo: "ia ie iao iu", x: [], s: [["-ia", "家"], ["-ie", "写"], ["-iao", "鸟小"], ["-iu", "牛酒"]] },
  { id: "s12", titulo: "Finais com u", resumo: "ua uo uai ui er", x: [], s: [["-ua", "花"], ["-uo", "火坐"], ["-uai", "快"], ["-ui", "水嘴"], ["-er", "二"]] },
  { id: "s13", titulo: "Terminar em n ou em ng", resumo: "an ang · en eng · in ing", x: [
    { titulo: "Onde a língua para", texto: ["No fim de n, a ponta da língua toca atrás dos dentes de cima. No fim de ng, ela não toca em nada: o som fica no fundo da boca, como em “manga”.", "Em português a gente nasaliza a vogal, como em “pão”. Em chinês, a vogal sai limpa e só depois vem o n."] },
  ], s: [["-an", "山饭"], ["-ang", "糖"], ["-en", "门人"], ["-eng", "冷灯"], ["-in", "心"], ["-ing", "冰星"]] },
  { id: "s14", titulo: "Mais finais com n e ng", resumo: "ong ian uan un uang iang", x: [], s: [["-ong", "龙"], ["-ian", "钱"], ["-uan", "船"], ["-un", "春困"], ["-uang", "床"], ["-iang", "强"]] },
  { id: "s15", titulo: "Palavras inteiras", resumo: "māma · shuǐguǒ · nǐ hǎo", x: [
    { titulo: "Duas sílabas, uma palavra", texto: ["Quase toda palavra do dia a dia tem duas sílabas. Diga as duas juntas, sem pausa no meio.", "Duas regras bastam para começar. Sílaba sem acento é curta e leve: māma. E dois 3º tons seguidos não cabem na voz: o primeiro sobe. Escreve-se nǐ hǎo, mas se fala “ní hǎo”."] },
  ], w: ["妈妈", "你好", "水果", "苹果", "牛奶", "咖啡", "手机", "电脑", "火车", "医生", "西瓜", "下雨"] },
];
export const palavrasDaAula = (a) => [...new Set([...(a.s || []).flatMap(([, ws]) => [...ws]), ...(a.w || [])])].map((h) => PALAVRAS.get(h));
export const proximoSom = (s) => AULAS_DE_SOM.find((a) => !s.sons[a.id]) || null;
export const sonsFeitos = (s) => AULAS_DE_SOM.filter((a) => s.sons[a.id]).length;
const ehVogal = (k) => k[0] === "-";
/** "-ao" -> { nome: "ao", campo: "f", chave: "ao" } */
export const lerSom = (k) => (/^\d$/.test(k) ? { nome: k + "º tom", campo: "t", chave: k } : ehVogal(k) ? { nome: k.replace(/^-+/, ""), campo: "f", chave: k.slice(1) } : { nome: k, campo: "i", chave: k });

// ---------------------------------------------------------------- exercícios

const dica = (w) => `${w.h} · ${w.p} · ${w.t}`;
const base = (w) => ({ tipo: "escolha", h: null, falar: w.h, pinyin: w.p, dica: dica(w) });
const um = (l) => l[Math.floor(Math.random() * l.length)];

/** Ouvir e tocar na figura. desenho(h): o arquivo da figura, para não pôr duas iguais. */
function exFigura(w, pool, desenho) {
  const outras = embaralhar(pool).filter((x, i, l) => x.p !== w.p && x.t !== w.t && desenho(x.h) !== desenho(w.h) && l.findIndex((y) => desenho(y.h) === desenho(x.h)) === i).slice(0, 3);
  return { ...base(w), titulo: "Ouça e toque na figura", auto: true, figs: Object.fromEntries([w, ...outras].map((x) => [x.h, x.t])), opcoes: embaralhar([w.h, ...outras.map((x) => x.h)]), certa: w.h, mostra: w.t };
}
/** Como a palavra soa: antes de outro 3º tom, o 3º vira 2º. "shuǐ guǒ" e "shuí guǒ" soam iguais, e uma não pode ser dada como erro da outra. */
const falado = (p) => p.split(" ").map((x, i, l) => (tomDe(x) === 3 && l[i + 1] && tomDe(l[i + 1]) === 3 ? marcar(semTom(x), 2) : x)).join(" ");
/** Ver a figura, ouvir e achar o pinyin entre sons parecidos. */
function exEscrita(w, d) {
  const sil = w.p.split(" "), k = sil.length > 1 ? Math.floor(Math.random() * sil.length) : 0;
  const trocar = (s) => sil.map((y, i) => (i === k ? s : y)).join(" ");
  const x = separarSilaba(sil[k]);
  const sons = parecidas(x.ini, x.fin, d).map((y) => trocar(marcar(y.s, x.tom)));
  const tons = [1, 2, 3, 4].filter((t) => t !== x.tom).map((t) => trocar(marcar(x.base, t)));
  const erradas = [...new Set([...embaralhar(sons).slice(0, 2), ...embaralhar(tons)])].filter((y) => falado(y) !== falado(w.p)).slice(0, 3);
  return { ...base(w), titulo: "Como se escreve este som?", ilustra: w.h, nome: w.t, auto: true, opcoes: embaralhar([w.p, ...erradas]), certa: w.p };
}
/** A mesma sílaba nas quatro melodias. */
const exMelodia = (w) => { const s = semTom(w.p); return { ...base(w), titulo: "Que melodia você ouviu?", ilustra: w.h, nome: w.t, auto: true, opcoes: [1, 2, 3, 4].map((t) => marcar(s, t)), certa: w.p }; };
/** Só o ouvido: dois sons vizinhos, qual foi? Os exemplos vêm da tabela de pinyin. */
function exVizinhos(k, d) {
  const { campo, chave } = lerSom(k);
  if (campo === "t") return null;
  const cand = [];
  for (const w of PALAVRAS.values()) {
    const x = w.p.includes(" ") ? null : separarSilaba(w.p);
    if (!x || (campo === "i" ? x.ini : x.fin) !== chave) continue;
    for (const y of parecidas(x.ini, x.fin, d)) if (d.s[y.s][x.tom - 1] && (campo === "i" ? y.ini !== x.ini : y.fin !== x.fin)) cand.push([w, { h: d.s[y.s][x.tom - 1].split("|")[0], p: marcar(y.s, x.tom), t: d.s[y.s][x.tom - 1].split("|")[1] }]);
  }
  if (!cand.length) return null;
  const par = um(cand), w = um(par);
  return { ...base(w), titulo: "Qual dos dois você ouviu?", auto: true, comparar: par.map((x) => ({ texto: x.h, pinyin: x.p })), opcoes: par.map((x) => x.p), certa: w.p };
}
const exPares = (ws) => ({ tipo: "pares", titulo: "Una o som e a figura", h: null, figs: true, pares: ws.map((w) => ({ a: w.p, b: w.t, p: w.p, fala: w.h, fig: w.h })) });

/** d: pinyin.json; figuras: ilustra.json. */
export function montarSom(id, d, figuras) {
  const i = AULAS_DE_SOM.findIndex((a) => a.id === id), aula = AULAS_DE_SOM[i], desenho = (h) => figuras[h] || h;
  const antes = AULAS_DE_SOM.slice(0, i).flatMap(palavrasDaAula), ex = aula.x.map((x) => ({ tipo: "explica", ...x }));
  const novas = palavrasDaAula(aula), fim = [];
  let vistas = [];
  for (const [k, ws] of aula.s || []) {
    const grupo = [...ws].map((h) => PALAVRAS.get(h));
    vistas = [...vistas, ...grupo];
    ex.push({ tipo: "som", som: k, ws: grupo });
    if (vistas.length + antes.length > 2) ex.push(exFigura(um(grupo), [...vistas, ...embaralhar(antes).slice(0, 6)], desenho));
    const v = exVizinhos(k, d);
    if (v) fim.push(v);
  }
  for (const w of aula.w ? novas : []) {
    vistas.push(w);
    ex.push({ tipo: "cartao", ...w });
    if (vistas.length > 2 && vistas.length % 2) ex.push(exFigura(um(vistas.slice(-3)), vistas, desenho));
  }
  const rev = embaralhar(novas);
  fim.push(...rev.slice(0, 6).map((w) => exEscrita(w, d)), ...embaralhar(novas.filter((w) => !w.p.includes(" ") && tomDe(w.p))).slice(0, aula.id === "s1" ? 6 : 2).map(exMelodia));
  fim.push(...embaralhar([...novas, ...embaralhar(antes).slice(0, 3)]).slice(0, 4).map((w) => exFigura(w, [...novas, ...antes], desenho)));
  ex.push(...embaralhar(fim));
  const pares = embaralhar([...novas, ...antes.slice(-4)]).filter((w, n, l) => l.findIndex((x) => x.p === w.p || x.t === w.t || desenho(x.h) === desenho(w.h)) === n).slice(0, 5);
  ex.push(exPares(pares));
  return ex;
}
