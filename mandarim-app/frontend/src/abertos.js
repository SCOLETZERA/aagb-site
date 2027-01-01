// Página de uma palavra e tela de escrita, que podem ser abertas de qualquer lugar do app.
import { useEffect, useState } from "react";

let pilha = [];
const ouvintes = new Set();
const emitir = () => ouvintes.forEach((f) => f(pilha));
let id = 0;

export function abrirVerbete(h, p = "") { pilha = [...pilha, { id: ++id, tipo: "verbete", h, p }]; emitir(); }
export function abrirEscrita(h, p = "") { pilha = [...pilha, { id: ++id, tipo: "escrita", h, p }]; emitir(); }
export function fecharUltimo() { pilha = pilha.slice(0, -1); emitir(); }
export function useAbertos() {
  const [p, setP] = useState(pilha);
  useEffect(() => { ouvintes.add(setP); return () => { ouvintes.delete(setP); }; }, []);
  return p;
}
