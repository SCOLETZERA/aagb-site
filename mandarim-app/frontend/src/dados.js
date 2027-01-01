// Arquivos de conteúdo (public/data), carregados só quando a tela precisa.
import { useEffect, useState } from "react";

const cargas = {}, prontos = {};

export function carregar(nome) {
  return (cargas[nome] ||= fetch(`data/${nome}`)
    .then((r) => { if (!r.ok) throw new Error(`${nome}: ${r.status}`); return nome.endsWith(".json") ? r.json() : r.text(); })
    .then((d) => (prontos[nome] = d))
    .catch((e) => { delete cargas[nome]; throw e; }));
}

/** Devolve o conteúdo do arquivo, ou null enquanto ele carrega. */
export function useDados(nome) {
  const [d, setD] = useState(prontos[nome] || null);
  useEffect(() => {
    let vivo = true;
    carregar(nome).then((x) => vivo && setD(x)).catch(() => {});
    return () => { vivo = false; };
  }, [nome]);
  return d;
}

/** Frase guardada como ["我|喝|茶|。", "wǒ|hē|chá|", "Eu tomo chá.", quem fala] -> objeto com palavras e pinyin separados. */
export function lerFrase([k, p, t, quem]) {
  const palavras = k.split("|"), pinyins = p.split("|");
  return { palavras: palavras.map((h, i) => ({ h, p: pinyins[i] || "" })), h: palavras.join(""), t, quem: quem || "" };
}

export const PONTO = /^[\s，。！？、；：“”‘’《》（）…—·,.!?;:"'()\d]+$/;
/** Pinyin da frase inteira, para mostrar numa linha só. */
export const pinyinDaFrase = (f) => f.palavras.map((w) => w.p || (PONTO.test(w.h) ? w.h : "")).filter(Boolean).join(" ").replace(/\s+([，。！？、；：”’》）…])/g, "$1").replace(/([“‘《（])\s+/g, "$1");
