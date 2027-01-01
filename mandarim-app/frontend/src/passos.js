// Primeiros passos: o caminho de quem nunca viu um caractere. Cada aula ensina poucos, com desenho, história e traços,
// e só pergunta o que já foi ensinado.
import { MAPA_PALAVRAS, embaralhar, exOrdenar } from "./exercicios.js";

const LISTA = `人 rén pessoa|口 kǒu boca|山 shān montanha|日 rì sol; dia|月 yuè lua; mês|木 mù árvore; madeira|水 shuǐ água|火 huǒ fogo
林 lín bosque|森 sēn floresta|明 míng claro, brilhante|休 xiū descansar|一 yī um|二 èr dois|三 sān três|十 shí dez
大 dà grande|小 xiǎo pequeno|上 shàng em cima; subir|下 xià embaixo; descer|女 nǚ mulher|子 zǐ criança|好 hǎo bom
马 mǎ cavalo|妈 mā mãe|吗 ma faz a frase virar pergunta|我 wǒ eu|你 nǐ você|他 tā ele|她 tā ela|手 shǒu mão|目 mù olho|看 kàn olhar, ver|心 xīn coração
吃 chī comer|喝 hē beber|米 mǐ arroz cru|茶 chá chá|很 hěn muito|不 bù não|是 shì ser|门 mén porta|们 men plural de pessoas|家 jiā casa; família|中 zhōng meio|国 guó país`;
/** caractere -> { h, p, t } */
export const CARACTERES = new Map(LISTA.split(/[|\n]/).map((x) => { const [, h, p, t] = /^(\S+) (\S+) (.+)$/.exec(x); return [h, { h, p, t }]; }));

const W = (h, p, t) => ({ h, p, t });
const F = (tokens, p, t, ponto = "。") => ({ tokens: tokens.split(" "), h: tokens.replace(/ /g, "") + ponto, p, t, auto: false });

// x: explicações antes dos caracteres; c: caracteres novos; w: palavras feitas só com o que já se sabe; f: frases para montar.
export const PASSOS = [
  { id: "p1", titulo: "Desenhos que viraram escrita", c: "人口山", x: [
    { titulo: "O chinês não tem alfabeto", texto: ["Em português, as letras guardam sons. Em chinês, cada sinal guarda uma ideia e uma sílaba. Esse sinal se chama caractere.", "Muitos nasceram como desenhos. Com o tempo, os desenhos foram simplificados, mas dá para reconhecer a ideia em vários deles."], figura: "山", nome: "montanha" },
    { titulo: "Como estudar aqui", texto: ["Você não vai decorar risco por risco. Para cada caractere novo, siga três passos:"], passos: ["Veja o desenho e leia a história.", "Escreva com o dedo, seguindo os traços.", "Responda às perguntas. Errar faz parte: a pergunta volta no fim."] },
  ] },
  { id: "p2", titulo: "Os quatro tons", c: "日月", tons: true, x: [
    { titulo: "As letras embaixo: o pinyin", texto: ["Como o caractere não mostra o som, usamos o pinyin: o som escrito com as nossas letras. 人, por exemplo, se escreve rén.", "O pinyin é só um apoio para a pronúncia. Na China, as pessoas leem os caracteres."] },
    { titulo: "A melodia muda o sentido", texto: ["Cada sílaba tem um tom, que é a melodia da voz. A mesma sílaba “ma” pode ser mãe, cavalo ou xingar. Toque em cada uma para ouvir:"], tons: true },
  ] },
  { id: "p3", titulo: "Árvore, água e fogo", c: "木水火", x: [
    { titulo: "A ordem dos traços", texto: ["Cada caractere tem uma ordem para ser escrito. Seguir sempre a mesma ordem ajuda a mão a lembrar."], passos: ["De cima para baixo.", "Da esquerda para a direita.", "Primeiro o traço deitado, depois o que passa por cima dele."], depois: "Se esquecer, tudo bem: o app mostra." },
  ] },
  { id: "p4", titulo: "Juntando peças", c: "林森明休", x: [
    { titulo: "O segredo: caracteres são feitos de peças", texto: ["Você já sabe 木 (árvore). Duas árvores viram 林, um bosque. Três viram 森, uma floresta.", "É assim que se aprende milhares de caracteres: reconhecendo peças que você já conhece, e não decorando desenhos novos.", "Às vezes a peça fica espremida e muda de forma. 人 (pessoa), do lado esquerdo, vira 亻."] },
  ] },
  { id: "p5", titulo: "Contando", c: "一二三十", x: [
    { titulo: "Números são lógicos", texto: ["Com poucos números você já forma outros: dez e dois é doze, dois dez é vinte."] },
  ], w: [W("十二", "shí èr", "12"), W("二十", "èr shí", "20"), W("三十", "sān shí", "30")] },
  { id: "p6", titulo: "Tamanho e posição", c: "大小上下", x: [], w: [W("大人", "dà rén", "adulto")] },
  { id: "p7", titulo: "Mulher, criança e bom", c: "女子好", x: [] },
  { id: "p8", titulo: "A peça que dá o som", c: "马妈吗", x: [
    { titulo: "Uma peça dá o sentido, outra dá o som", texto: ["A maioria dos caracteres funciona assim: uma peça diz do que se trata e a outra dá uma pista do som.", "Em 妈 (mãe), 女 avisa que é uma mulher e 马, que se lê mǎ, avisa que o som é parecido com “ma”.", "A pista do som nem sempre é exata, mas ajuda muito."] },
  ] },
  { id: "p9", titulo: "Eu, você, ele, ela", c: "我你他她", x: [], w: [W("你好", "nǐ hǎo", "olá")] },
  { id: "p10", titulo: "Mão, olho e coração", c: "手目看心", x: [], w: [W("小心", "xiǎo xīn", "cuidado!")] },
  { id: "p11", titulo: "Comer e beber", c: "吃喝米茶", x: [
    { titulo: "口 é uma boa pista", texto: ["Quando você vir 口 (boca) do lado esquerdo, pense em algo que se faz com a boca: comer, beber, falar, cantar."] },
  ], w: [W("喝茶", "hē chá", "beber chá"), W("喝水", "hē shuǐ", "beber água")] },
  { id: "p12", titulo: "Suas primeiras frases", c: "很不是", x: [
    { titulo: "Montar frases é mais simples do que parece", texto: ["O verbo não muda: 是 serve para sou, é, são, era. Não há conjugação.", "Com adjetivo não se usa 是, e sim 很: 我很好 é “eu estou bem”.", "Para perguntar, é só pôr 吗 no fim: 你好吗？ é “você está bem?”."] },
  ], f: [F("我 很 好", "wǒ hěn hǎo.", "Eu estou bem."), F("你 好 吗", "nǐ hǎo ma?", "Você está bem?", "？"), F("他 不 好", "tā bù hǎo.", "Ele não está bem."), F("我 喝 茶", "wǒ hē chá.", "Eu bebo chá."), F("她 是 我 妈", "tā shì wǒ mā.", "Ela é minha mãe.")] },
  { id: "p13", titulo: "Casa, nós e China", c: "门们家中国", x: [], w: [W("我们", "wǒ men", "nós"), W("中国", "Zhōng guó", "China")],
    f: [F("他 是 中国 人", "tā shì Zhōng guó rén.", "Ele é chinês."), F("我们 是 一 家 人", "wǒ men shì yì jiā rén.", "Nós somos uma família.")] },
  { id: "p14", titulo: "Tudo junto", c: "", x: [
    { titulo: "Olhe o quanto você já sabe", texto: ["Vamos rever um pouco de tudo. Não precisa acertar todas: o que você errar volta no fim, com a dica.", "Depois desta aula, a trilha normal abre com palavras que você já conhece."] },
  ] },
];
const indice = (id) => PASSOS.findIndex((x) => x.id === id);
export const novosDe = (p) => [...p.c].map((c) => CARACTERES.get(c));
export const proximoPasso = (s) => PASSOS.find((p) => !s.passos[p.id]) || null;
export const passosFeitos = (s) => PASSOS.filter((p) => s.passos[p.id]).length;
/** Caracteres e palavras das aulas já feitas; quando a trilha tem a mesma palavra, usa a dela. */
export const sabidosDosPassos = (s) => PASSOS.filter((p) => s.passos[p.id]).flatMap((p) => [...novosDe(p), ...(p.w || [])]).map((w) => MAPA_PALAVRAS.get(w.h) || w);
/** A pessoa está no caminho de quem começa do zero. */
export const comecandoDoZero = (s) => s.iniciante && !!proximoPasso(s);

// ---------------------------------------------------------------- exercícios

const semTomIgual = (a, b) => a.p.toLowerCase() === b.p.toLowerCase();
/** A certa e até 3 erradas, só com o que já foi ensinado. campo: h (caractere) ou t (significado). */
function opcoes(w, pool, campo) {
  const iguais = (x) => x.h === w.h || x[campo] === w[campo] || semTomIgual(x, w);
  const outras = embaralhar(pool.filter((x) => !iguais(x)));
  // primeiro as do mesmo tamanho, para a resposta não se entregar
  outras.sort((a, b) => Math.abs(a.h.length - w.h.length) - Math.abs(b.h.length - w.h.length));
  return embaralhar([w[campo], ...outras.slice(0, 3).map((x) => x[campo])]);
}
const base = (w) => ({ tipo: "escolha", h: w.h, falar: w.h, pinyin: w.p, mudo: true, dica: `${w.h} · ${w.p} · ${w.t}` });
const exFigura = (w, pool) => ({ ...base(w), titulo: "Que caractere é este desenho?", figura: w.h, nome: w.t, opcoes: opcoes(w, pool, "h"), certa: w.h });
const exSentido = (w, pool) => ({ ...base(w), titulo: "O que significa?", destaque: w.h, opcoes: opcoes(w, pool, "t"), certa: w.t });
const exCaractere = (w, pool) => ({ ...base(w), titulo: w.h.length > 1 ? "Como se escreve?" : "Qual é o caractere?", destaque: w.t, opcoes: opcoes(w, pool, "h"), certa: w.h });
const exOuvir = (w, pool) => ({ ...base(w), titulo: "Ouça e escolha", destaque: "", mudo: false, auto: true, opcoes: opcoes(w, pool, "h"), certa: w.h });
const MAS = [["妈", "mā", "1º tom: alto e reto"], ["麻", "má", "2º tom: sobe"], ["马", "mǎ", "3º tom: desce e fica grave"], ["骂", "mà", "4º tom: cai"]];
const exTom = ([h, p, nome]) => ({ tipo: "escolha", h: null, titulo: "Que melodia você ouviu?", auto: true, falar: h, pinyin: p, opcoes: MAS.map((m) => m[1]), certa: p, dica: `${p}, ${nome}` });
/** Peça + peça = ? Só para caracteres em que as duas peças já foram ensinadas. */
const SOMAS = { 林: "木 + 木", 森: "木 + 木 + 木", 明: "日 + 月", 休: "亻 + 木", 好: "女 + 子", 妈: "女 + 马", 吗: "口 + 马", 看: "手 + 目", 们: "亻 + 门" };
const exSoma = (w, pool) => ({ ...base(w), titulo: "Junte as peças: que caractere se forma?", destaque: SOMAS[w.h], sub: "", opcoes: opcoes(w, pool, "h"), certa: w.h });
const exPares = (ws) => ({ tipo: "pares", titulo: "Una os pares", h: null, pares: ws.map((w) => ({ a: w.h, b: w.t, p: w.p })) });
/** Um por som e por significado, para os pares e as alternativas não terem duas respostas certas. */
const semRepetir = (ws) => ws.filter((w, i) => ws.findIndex((x) => x.h === w.h || x.t === w.t) === i);

const anteriores = (i) => PASSOS.slice(0, i).flatMap((p) => [...novosDe(p), ...(p.w || [])]);

/** temFigura(c): se há desenho para o caractere. */
export function montarPasso(id, temFigura = () => false) {
  const i = indice(id), passo = PASSOS[i], novos = novosDe(passo), antes = anteriores(i);
  const sabe = [...antes, ...novos];
  const simples = sabe.filter((w) => w.h.length === 1);
  const ver = (w, pool) => (temFigura(w.h) ? exFigura(w, pool) : exSentido(w, pool));
  const ex = passo.x.map((x) => ({ tipo: "explica", ...x }));
  if (passo.tons) ex.push(...embaralhar(MAS).slice(0, 3).map(exTom));
  if (!novos.length) {
    const rev = embaralhar(simples), tipos = [exSentido, exOuvir, exCaractere];
    ex.push(...rev.slice(0, 12).map((w, k) => (w.h === "吗" || w.h === "们" ? exSentido : tipos[k % 3])(w, simples)));
    ex.push(exPares(semRepetir(rev.slice(12)).slice(0, 5)));
    ex.push(...embaralhar(PASSOS.flatMap((p) => p.f || [])).slice(0, 4).map((f) => exOrdenar(f)));
    return ex;
  }
  // De dois em dois: conhecer, escrever e logo perguntar.
  for (let k = 0; k < novos.length; k += 2) {
    const dupla = novos.slice(k, k + 2), ja = [...antes.filter((w) => w.h.length === 1), ...novos.slice(0, k + 2)];
    for (const w of dupla) ex.push({ tipo: "hanzi", ...w }, { tipo: "tracar", modo: "guia", ...w });
    ex.push(...embaralhar(dupla).map((w) => ver(w, ja)));
  }
  const mistura = novos.flatMap((w) => [SOMAS[w.h] ? exSoma(w, simples) : temFigura(w.h) ? exSentido(w, simples) : exCaractere(w, simples), ...(w.h === "他" || w.h === "她" ? [] : [exOuvir(w, simples)])]);
  // Revisão do que veio antes: duas perguntas, de preferência das aulas mais próximas.
  const volta = embaralhar(antes.filter((w) => w.h.length === 1).slice(-9)).slice(0, 2).map((w) => exSentido(w, simples));
  for (const w of passo.w || []) { ex.push({ tipo: "cartao", ...w }); mistura.push(exSentido(w, sabe)); }
  ex.push(...embaralhar([...mistura, ...volta]));
  const pares = semRepetir([...novos, ...(passo.w || []), ...embaralhar(antes)]).slice(0, 5);
  if (pares.length > 2) ex.push(exPares(pares));
  ex.push(...(passo.f || []).map((f) => exOrdenar(f)));
  ex.push({ tipo: "tracar", modo: "memoria", ...embaralhar(novos)[0] });
  return ex;
}
