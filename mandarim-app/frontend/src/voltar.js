import { useEffect, useRef } from "react";

// Botão "voltar" do Android: cada tela aberta por cima registra como se fecha; a última aberta fecha primeiro.
const pilha = [];

export function useVoltar(ativo, fechar) {
  const f = useRef(fechar);
  f.current = fechar;
  useEffect(() => {
    if (!ativo) return;
    const item = () => f.current();
    pilha.push(item);
    return () => { pilha.splice(pilha.indexOf(item), 1); };
  }, [ativo]);
}

/** Fecha a tela de cima. Devolve false se não havia nenhuma aberta. */
export function voltar() {
  const f = pilha[pilha.length - 1];
  if (f) f();
  return !!f;
}
