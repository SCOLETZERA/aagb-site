// Onde a pessoa está na trilha: etapas, unidades abertas e palavras já estudadas.
import { UNIDADES, PROVERBIOS } from "./data.js";
import { MAPA_PALAVRAS } from "./exercicios.js";
import { sabidosDosPassos } from "./passos.js";

export const PARTES = [{ n: 1, nome: "Palavras 1" }, { n: 2, nome: "Palavras 2" }, { n: 3, nome: "Frases" }, { n: 4, nome: "Teste" }];

export function proverboDoDia() {
  const d = new Date();
  return PROVERBIOS[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % PROVERBIOS.length];
}

/** Palavras já estudadas, sem repetir, na ordem da trilha. */
export function palavrasAprendidas(s) {
  const out = new Map(sabidosDosPassos(s).map((w) => [w.h, w]));
  for (const h of s.sabidas) { const w = MAPA_PALAVRAS.get(h); if (w) out.set(h, w); }
  for (const u of UNIDADES) {
    if (s.feitas[u.id + "-1"]) for (const w of u.palavras.slice(0, 5)) out.set(w.h, w);
    if (s.feitas[u.id + "-2"]) for (const w of u.palavras.slice(5)) out.set(w.h, w);
  }
  return [...out.values()];
}

/** A unidade abre quando a anterior foi concluída, quando um teste de nível pulou para a seção dela
    ou quando já estava aberta antes de o vocabulário ser reorganizado. */
export function liberada(s, ui) {
  if (ui === 0) return true;
  const u = UNIDADES[ui], ant = UNIDADES[ui - 1];
  if (s.feitas[u.id + "-1"] || s.feitas[ant.id + "-4"]) return true;
  if ((s.livres[u.secao] || 0) >= u.k) return true;
  return ant.secao !== u.secao && !!s.pulos[u.secao];
}

/** As próximas n etapas: começa na unidade aberta mais adiantada que ainda não foi concluída. */
export function proximasEtapas(s, n) {
  let inicio = 0;
  for (let ui = 0; ui < UNIDADES.length; ui++) if (liberada(s, ui)) inicio = ui;
  if (s.feitas[UNIDADES[inicio].id + "-4"]) inicio = UNIDADES.findIndex((u, ui) => !s.feitas[u.id + "-4"] && liberada(s, ui));
  const out = [];
  for (let ui = inicio; ui >= 0 && ui < UNIDADES.length && out.length < n; ui++) {
    if (!liberada(s, ui)) break;
    for (const pt of PARTES) if (!s.feitas[`${UNIDADES[ui].id}-${pt.n}`] && out.length < n) out.push({ ui, u: UNIDADES[ui], pt });
  }
  return out;
}

/** Conta só as etapas que existem na trilha de hoje. */
export const etapasFeitas = (s) => UNIDADES.reduce((n, u) => n + PARTES.filter((p) => s.feitas[`${u.id}-${p.n}`]).length, 0);
