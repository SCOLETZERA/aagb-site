// Voz do app, nesta ordem: 1) voz do próprio celular (Android ou iPhone) em mandarim; 2) voz gravada que vem no app;
// 3) voz gravada palavra por palavra (ou sílaba por sílaba, pelo pinyin), para o que não tem gravação própria.
import { useEffect, useState } from "react";
import { noCelular, noIPhone, ponte } from "./ponte.js";
import { duck } from "./musica.js";
import { ler } from "./store.js";
import { HOMOFONOS } from "./homofonos.js";
import { alinhar, ehHanzi, semTom, tomDe } from "./pinyin.js";


let manifesto = {};
const carga = fetch("audio/manifest.json").then((r) => r.json()).then((m) => { manifesto = m; }).catch(() => {});

// ---------------------------------------------------------------- situação da voz do celular

// situacao: verificando | instalada | internet | baixar | ausente | sem-celular (navegador)
let estadoVoz = { situacao: noCelular ? "verificando" : "sem-celular", vozes: [], atual: "", motorNome: "" };
const ouvintes = new Set();
// Depois de uma falha, usa a gravada por 10 s em vez de esperar de novo; se continuar falhando, por até 1 minuto.
let semRespostaAte = 0, falhas = 0;

function emitir(novo) { estadoVoz = { ...estadoVoz, ...novo }; ouvintes.forEach((f) => f(estadoVoz)); }

export async function conferirVoz(recarregar = false) {
  if (!noCelular) return estadoVoz;
  const antes = estadoVoz.situacao;
  try { emitir(await ponte.estado({ voz: ler().prefs.vozId, recarregar })); }
  catch { emitir({ situacao: "ausente", vozes: [], atual: "" }); }
  if (estadoVoz.situacao !== antes) semRespostaAte = falhas = 0;
  return estadoVoz;
}
const primeiraConferencia = conferirVoz();
if (noCelular) {
  ponte.addListener("mudou", () => conferirVoz());
  // Enquanto o Android baixa a voz, confere de tempos em tempos.
  setInterval(() => { if (estadoVoz.situacao === "baixar" && !document.hidden) conferirVoz(); }, 15000);
}

// Enquanto lê, o celular avisa em que palavra está (só para quem pediu, pela chave).
const avisosDePalavra = new Map();
let ultimaChave = 0;
if (noCelular) ponte.addListener("palavra", ({ chave, inicio, fim }) => avisosDePalavra.get(chave)?.(inicio, fim));

export function useVoz() {
  const [v, setV] = useState(estadoVoz);
  useEffect(() => { ouvintes.add(setV); setV(estadoVoz); return () => { ouvintes.delete(setV); }; }, []);
  return v;
}

export const instalarVoz = () => ponte.instalar();
export const abrirAjustesDeVoz = () => ponte.ajustes();

const usaCelular = () => noCelular && ler().prefs.voz !== "gravada" && Date.now() > semRespostaAte
  && ["instalada", "internet", "baixar"].includes(estadoVoz.situacao);

// ---------------------------------------------------------------- voz gravada

let atual = null;
function pausarGravacao() { if (atual) { atual.pause(); atual = null; } }

function tocarArquivo(arq, velocidade) {
  return new Promise((fim) => {
    pausarGravacao();
    const a = new Audio("audio/" + arq);
    atual = a;
    a.playbackRate = velocidade;
    a.onended = () => fim(true);
    a.onpause = () => { if (!a.ended) fim(false); };
    a.onerror = () => fim(false);
    a.play().catch(() => fim(false));
  });
}

// "hǎo" -> "hao3", "de" -> "de0", "lǜ" -> "lv4": é com esse nome que cada sílaba está no manifesto.
export const chaveDoSom = (silaba) => semTom(silaba).replace(/ü/g, "v").replace(/[^a-z]/g, "") + tomDe(silaba);

/** Divide o texto nos maiores pedaços que têm gravação. Caractere que sobra sozinho usa o som do pinyin, se a tela informou. */
export function trechos(texto, pinyin = "", m = manifesto) {
  const sons = pinyin ? alinhar(texto, pinyin.replace(/[^\p{L}\p{M}\s]/gu, " ")) : null;
  const letras = [...texto];
  const som = (i) => (sons && ehHanzi(letras[i]) ? sons[i][1] && m[chaveDoSom(sons[i][1])] : "") || (sons && sons[i][1] === "" ? "" : m[letras[i]]);
  if (letras.length > 1 && m[texto]) return [m[texto]];
  const lista = [];
  for (let i = 0; i < letras.length;) {
    let n = Math.min(8, letras.length - i);
    while (n > 1 && !m[letras.slice(i, i + n).join("")]) n--;
    const arq = n > 1 ? m[letras.slice(i, i + n).join("")] : som(i);
    if (arq) lista.push(arq);
    i += n;
  }
  return lista;
}

async function dizerGravada(texto, pinyin, velocidade, valendo) {
  await carga;
  const partes = trechos(texto, pinyin);
  for (const arq of partes) if (!valendo() || !(await tocarArquivo(arq, velocidade))) return false;
  return partes.length > 0 && valendo();
}

// ---------------------------------------------------------------- falar

let turno = 0;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function dizer(texto, { lento = false, pinyin = "", ritmo = 1, aoPalavra = null }, valendo) {
  // Caractere solto com mais de uma leitura (还 hái/huán): fala outro caractere com o mesmo som.
  const dito = (pinyin && HOMOFONOS[`${texto} ${pinyin.toLowerCase()}`]) || texto;
  await Promise.race([primeiraConferencia, esperar(1500)]);
  if (!valendo()) return false;
  if (usaCelular()) {
    const p = ler().prefs;
    const chave = aoPalavra ? `p${++ultimaChave}` : "";
    if (chave) avisosDePalavra.set(chave, aoPalavra);
    try {
      const velocidade = Math.max(0.3, Math.min(2, p.velocidade * (lento ? 0.6 : 1) * ritmo));
      const r = await ponte.falar({ texto: dito, velocidade, tom: p.tom, voz: p.vozId, chave });
      falhas = 0;
      return r.ateOFim && valendo();
    } catch {
      if (!valendo()) return false;
      semRespostaAte = Date.now() + Math.min(60, 10 * 2 ** falhas++) * 1000;
    } finally { avisosDePalavra.delete(chave); }
  }
  return dizerGravada(texto, pinyin, (lento ? 0.65 : 1) * ritmo, valendo);
}

/** Fala um texto. opcoes: { lento, pinyin, ritmo, aoPalavra(inicio, fim) }. Devolve true se falou até o fim. */
export async function falar(texto, opcoes = {}) {
  const meu = ++turno, valendo = () => meu === turno;
  pausarGravacao();
  duck(true);
  const ok = await dizer(texto, opcoes, valendo);
  if (valendo()) duck(false);
  return ok;
}

/** Lê vários textos em sequência. aoMudar(i) avisa qual está sendo lido e aoMudar(-1), que acabou.
    textos: ["文字"] ou [{ texto, pinyin }]; aoPalavra(i, inicio, fim): onde a voz está dentro do texto i. */
export async function falarLista(textos, { de = 0, lento = false, ritmo = 1, pausa = 300, aoMudar = () => {}, aoPalavra = null } = {}) {
  const meu = ++turno, valendo = () => meu === turno;
  pausarGravacao();
  duck(true);
  let ok = true;
  for (let i = de; i < textos.length && ok; i++) {
    aoMudar(i);
    const { texto, pinyin } = typeof textos[i] === "string" ? { texto: textos[i] } : textos[i];
    ok = await dizer(texto, { lento, ritmo, pinyin, aoPalavra: aoPalavra && ((a, b) => aoPalavra(i, a, b)) }, valendo);
    if (ok) await esperar(pausa);
    ok = ok && valendo();
  }
  if (valendo()) { duck(false); aoMudar(-1); }
  return ok;
}

export function calar() {
  turno++;
  pausarGravacao();
  duck(false);
  if (noCelular) ponte.parar().catch(() => {});
}

// ---------------------------------------------------------------- microfone (reconhecimento de voz do celular)

export const temMicrofone = noCelular;
/** Abre a escuta em chinês. Devolve a lista de textos entendidos (vazia se a pessoa cancelar). */
export async function escutar(aviso = "") {
  calar();
  return (await ponte.ouvir({ aviso })).textos;
}
/** O que dizer quando a escuta falha. */
export const erroDaEscuta = (e) => ({
  SEM_RECONHECIMENTO: noIPhone ? "Este iPhone não reconhece fala em chinês." : "Este celular não tem a digitação por voz do Google. Instale ou ative o app Google para usar.",
  SEM_PERMISSAO: "Permita o microfone e o reconhecimento de fala em Ajustes, Mandarim.",
  SEM_INTERNET: "O reconhecimento de fala precisa de internet agora. Conecte e tente de novo.",
}[e?.code] || "Não consegui ouvir agora. Confira a internet e a permissão do microfone.");
