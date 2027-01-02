import { useEffect, useState } from "react";
import { noIPhone, ponte } from "./ponte.js";

const KEY = "mandarim_v2";

const dia = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const hoje = () => dia(new Date());
const ontem = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dia(d); };

const inicial = () => ({
  versao: 2,
  xp: 0, streak: 0, melhor: 0, ultimoDia: "", xpHoje: 0, dia: hoje(), meta: 30,
  boasVindas: false, nome: "", foto: "", dias: [], pulos: {}, escritos: 0,
  prefs: { auto: true, vibrar: true, voz: "android", vozId: "", velocidade: 0.9, tom: 1, cores: true, pinyin: true, traducao: false, ritmo: 1 },
  iniciante: false,  // nunca estudou chinês: o Painel mostra só os Primeiros passos
  passos: {},        // aula dos Primeiros passos -> estrelas
  passosVisto: false, // dispensou o convite dos Primeiros passos
  sons: {},          // aula dos Sons com figuras -> estrelas
  sonsVisto: false,  // dispensou o convite dos Sons com figuras
  feitas: {},        // etapa da trilha -> estrelas (1-3)
  sabidas: [],       // palavras já estudadas nas versões antigas do app, que não pertencem a uma etapa feita
  livres: {},        // seção -> quantas unidades já estavam abertas antes de o vocabulário ser reorganizado
  livro: {},         // lição do livro -> estrelas
  gramatica: {},     // ponto de gramática -> estrelas
  lidas: {},         // história -> vezes lida
  copiadas: {},      // texto -> nº de frases copiadas no caderno
  rotina: {},        // tarefa de hoje -> quantas vezes
  buscas: [],        // últimas palavras vistas no dicionário
  forca: {},         // palavra -> 0..5
  lembrete: { ativo: false, hora: 19 },
});

// Progresso salvo por versões antigas pode não ter campos novos: completa com o padrão.
// versao fica 1 até o vocabulário novo carregar e a migração rodar (ver hsk.js).
function juntar(salvo) {
  const i = inicial();
  return { ...i, versao: Object.keys(salvo).length ? 1 : 2, ...salvo, prefs: { ...i.prefs, ...salvo.prefs } };
}

let estado = (() => { try { return juntar(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { return inicial(); } })();
const ouvintes = new Set();

function normalizar() {
  if (estado.dia !== hoje()) { estado.dia = hoje(); estado.xpHoje = 0; estado.rotina = {}; }
  if (estado.ultimoDia && estado.ultimoDia !== hoje() && estado.ultimoDia !== ontem()) estado.streak = 0;
}
normalizar();

function salvar() {
  try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch { /* memória do aparelho cheia: segue com o que está aberto */ }
  ouvintes.forEach((f) => f({ ...estado }));
}

// O app pode ficar aberto de um dia para o outro: ao voltar para ele, zera o que é "de hoje".
document.addEventListener("visibilitychange", () => { if (!document.hidden && estado.dia !== hoje()) { normalizar(); salvar(); } });

export function useEstado() {
  const [s, setS] = useState({ ...estado });
  useEffect(() => {
    ouvintes.add(setS);
    return () => { ouvintes.delete(setS); };
  }, []);
  return s;
}

export const ler = () => estado;
export function ganharXP(n) {
  normalizar();
  estado.xp += n; estado.xpHoje += n;
  if (!estado.dias.includes(hoje())) estado.dias = [...estado.dias.slice(-400), hoje()];
  if (estado.ultimoDia !== hoje()) { estado.streak += 1; estado.ultimoDia = hoje(); estado.melhor = Math.max(estado.melhor, estado.streak); }
  salvar();
}
/** Conta uma tarefa da rotina de hoje: aula, cartoes, leitura, escrita ou som. */
export function cumprir(tarefa, n = 1) { normalizar(); estado.rotina = { ...estado.rotina, [tarefa]: (estado.rotina[tarefa] || 0) + n }; salvar(); }
/** Guarda a melhor nota de uma etapa. onde: feitas | passos | sons | livro | gramatica. */
export function concluirLicao(id, estrelas, onde = "feitas") { estado[onde] = { ...estado[onde], [id]: Math.max(estado[onde][id] || 0, estrelas) }; salvar(); }
export function ajustarForca(h, ok) { estado.forca = { ...estado.forca, [h]: Math.max(0, Math.min(5, (estado.forca[h] || 0) + (ok ? 1 : -1))) }; salvar(); }
export function definir(parcial) { estado = { ...estado, ...parcial }; salvar(); }
export const preferir = (parcial) => definir({ prefs: { ...estado.prefs, ...parcial } });
export function vibrar(ms = 15) { if (!estado.prefs.vibrar) return; if (noIPhone) ponte.vibrar({ ms }).catch(() => {}); else navigator.vibrate?.(ms); }
/** Apaga o progresso; nome, foto, meta, preferências e lembrete continuam. */
export function reiniciar() { const { nome, foto, meta, prefs, lembrete } = estado; estado = { ...inicial(), boasVindas: true, nome, foto, meta, prefs, lembrete }; salvar(); }
