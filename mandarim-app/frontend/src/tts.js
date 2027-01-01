// Voz do app, nesta ordem: 1) voz do próprio Android em mandarim; 2) voz gravada que vem no app;
// 3) voz gravada palavra por palavra, para frases que não têm gravação.
import { useEffect, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { duck } from "./musica.js";
import { ler } from "./store.js";
import { HOMOFONOS } from "./homofonos.js";

const noAndroid = Capacitor.isPluginAvailable("VozAndroid");
const VozAndroid = registerPlugin("VozAndroid");

let manifesto = {};
const carga = fetch("audio/manifest.json").then((r) => r.json()).then((m) => { manifesto = m; }).catch(() => {});

// ---------------------------------------------------------------- situação da voz do Android

// situacao: verificando | instalada | internet | baixar | ausente | sem-android (navegador)
let estadoVoz = { situacao: noAndroid ? "verificando" : "sem-android", vozes: [], atual: "", motorNome: "" };
const ouvintes = new Set();
let semRespostaAte = 0; // depois de uma falha, usa a gravada por um tempo em vez de esperar de novo

function emitir(novo) { estadoVoz = { ...estadoVoz, ...novo }; ouvintes.forEach((f) => f(estadoVoz)); }

export async function conferirVoz(recarregar = false) {
  if (!noAndroid) return estadoVoz;
  semRespostaAte = 0;
  try { emitir(await VozAndroid.estado({ voz: ler().prefs.vozId, recarregar })); }
  catch { emitir({ situacao: "ausente", vozes: [], atual: "" }); }
  return estadoVoz;
}
const primeiraConferencia = conferirVoz();
if (noAndroid) VozAndroid.addListener("mudou", () => conferirVoz());

export function useVoz() {
  const [v, setV] = useState(estadoVoz);
  useEffect(() => { ouvintes.add(setV); setV(estadoVoz); return () => { ouvintes.delete(setV); }; }, []);
  return v;
}

export const instalarVoz = () => VozAndroid.instalar();
export const abrirAjustesDeVoz = () => VozAndroid.ajustes();

const usaAndroid = () => noAndroid && ler().prefs.voz !== "gravada" && Date.now() > semRespostaAte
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

// Divide a frase nos maiores pedaços que têm gravação.
function trechos(texto) {
  if (manifesto[texto]) return [manifesto[texto]];
  const lista = [];
  for (let i = 0; i < texto.length;) {
    let n = Math.min(8, texto.length - i);
    while (n > 0 && !manifesto[texto.slice(i, i + n)]) n--;
    if (n) lista.push(manifesto[texto.slice(i, i + n)]);
    i += n || 1;
  }
  return lista;
}

async function dizerGravada(texto, lento, valendo) {
  await carga;
  const partes = trechos(texto);
  for (const arq of partes) if (!valendo() || !(await tocarArquivo(arq, lento ? 0.65 : 1))) return false;
  return partes.length > 0 && valendo();
}

// ---------------------------------------------------------------- falar

let turno = 0;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function dizer(texto, { lento = false, pinyin = "" }, valendo) {
  // Caractere solto com mais de uma leitura (还 hái/huán): fala outro caractere com o mesmo som.
  const dito = (pinyin && HOMOFONOS[`${texto} ${pinyin.toLowerCase()}`]) || texto;
  await Promise.race([primeiraConferencia, esperar(1500)]);
  if (!valendo()) return false;
  if (usaAndroid()) {
    const p = ler().prefs;
    try {
      const r = await VozAndroid.falar({ texto: dito, velocidade: p.velocidade * (lento ? 0.6 : 1), tom: p.tom, voz: p.vozId });
      return r.ateOFim && valendo();
    } catch {
      if (!valendo()) return false;
      semRespostaAte = Date.now() + 60000;
    }
  }
  return dizerGravada(dito, lento, valendo);
}

/** Fala um texto. opcoes: { lento, pinyin }. Devolve true se falou até o fim. */
export async function falar(texto, opcoes = {}) {
  const meu = ++turno, valendo = () => meu === turno;
  pausarGravacao();
  duck(true);
  const ok = await dizer(texto, opcoes, valendo);
  if (valendo()) duck(false);
  return ok;
}

/** Lê vários textos em sequência. aoMudar(i) avisa qual está sendo lido e aoMudar(-1), que acabou. */
export async function falarLista(textos, { de = 0, lento = false, pausa = 300, aoMudar = () => {} } = {}) {
  const meu = ++turno, valendo = () => meu === turno;
  pausarGravacao();
  duck(true);
  let ok = true;
  for (let i = de; i < textos.length && ok; i++) {
    aoMudar(i);
    ok = await dizer(textos[i], { lento }, valendo);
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
  if (noAndroid) VozAndroid.parar().catch(() => {});
}

// ---------------------------------------------------------------- microfone (digitação por voz do Android)

export const temMicrofone = noAndroid;
/** Abre a escuta do Android em chinês. Devolve a lista de textos entendidos (vazia se a pessoa cancelar). */
export async function escutar(aviso = "") {
  calar();
  return (await VozAndroid.ouvir({ aviso })).textos;
}
