// Peças de interface usadas em várias telas.
import { createContext, useContext, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { falar } from "./tts.js";
import { ehHanzi, tons, tomDe } from "./pinyin.js";
import { useEstado } from "./store.js";
import { useVoltar } from "./voltar.js";

const TRACOS = {
  painel: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  aulas: "M12 4.5L2.5 9l9.5 4.5L21.5 9 12 4.5zM6.5 11v5c0 1.4 2.6 2.8 5.5 2.8s5.5-1.4 5.5-2.8v-5M21.5 9v5",
  leitura: "M12 6.5C10 5 7 4.6 3 4.6v13.2c4 0 7 .4 9 1.9 2-1.5 5-1.9 9-1.9V4.6c-4 0-7 .4-9 1.9zM12 6.5v13",
  escrever: "M4 20l1-4.2L15.8 5l3.2 3.2L8.2 19 4 20zM13.5 7.3l3.2 3.2",
  dicionario: "M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM15.3 15.3L21 21",
  mais: "M4 7h16M4 12h16M4 17h16",
  som: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.3 9a4.2 4.2 0 010 6M17.8 6.5a7.8 7.8 0 010 11",
  lento: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 10.5a2.2 2.2 0 010 3",
  mic: "M12 3.5a3 3 0 00-3 3V12a3 3 0 006 0V6.5a3 3 0 00-3-3zM5.5 11.5a6.5 6.5 0 0013 0M12 18v3",
  cartao: "M8 8h12v11H8zM4 15V5h12",
  adicionar: "M12 5v14M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  fechar: "M6 6l12 12M18 6L6 18",
  voltar: "M15 5l-7 7 7 7",
  ir: "M9 5l7 7-7 7",
  abrir: "M5 9l7 7 7-7",
  recolher: "M5 15l7-7 7 7",
  teclado: "M3 6h18v12H3zM7 10h.01M10.3 10h.01M13.6 10h.01M17 10h.01M8 14h8",
  desenho: "M4 20c3 .5 5-1 5-3.4C9 14.3 7 13 5.6 14.4 4.4 15.6 5 18.6 4 20zM9 14.3L18.8 4.5l1.7 1.7L10.7 16",
  radical: "M4 4h7v16H4zM14 4h6v6h-6zM14 14h6v6h-6z",
  desfazer: "M8.5 14L3.5 9l5-5M3.5 9H14a6 6 0 010 12h-3",
  apagar: "M4.5 7h15M10 7V4h4v3M6.8 7l1 13h8.4l1-13",
  cadeado: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3",
  fogo: "M12 3c1 3.6 5 5.5 5 10.6a5 5 0 01-10 0C7 11 8.4 10 9 8c1 .5 1.5 1.5 1.6 2.6C12 9 12.4 6 12 3z",
  brilho: "M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3zM19 16v4M17 18h4",
  musica: "M9 18V6l11-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z",
  link: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  ajustes: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.7a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6zM9 14.7a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6z",
  repetir: "M4 12a8 8 0 0113.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 01-13.7 5.6L4 15.5M4 20v-4.5h4.5",
  olho: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6z",
  editar: "M4 20l1-4.2L15.8 5l3.2 3.2L8.2 19 4 20z",
};
export function Icone({ nome, t = 22 }) {
  if (nome === "tocar") return <svg viewBox="0 0 24 24" width={t} height={t} fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 001.2.7l10.6-6.8a.8.8 0 000-1.4L9.2 4.5A.8.8 0 008 5.2z" /></svg>;
  if (nome === "pausar") return <svg viewBox="0 0 24 24" width={t} height={t} fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>;
  return <svg viewBox="0 0 24 24" width={t} height={t} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRACOS[nome]} /></svg>;
}

/* ---------- caracteres e pinyin com a cor do tom ---------- */
const Cores = createContext(true);
export function ComCores({ children }) { return <Cores.Provider value={useEstado().prefs.cores}>{children}</Cores.Provider>; }

export function Hz({ h, p = "", className = "" }) {
  const cores = useContext(Cores);
  const t = cores && p ? tons(h, p) : null;
  return <span lang="zh" className={className}>{t ? [...h].map((c, i) => <span key={i} className={t[i] >= 0 ? "t" + t[i] : undefined}>{c}</span>) : h}</span>;
}
export function Py({ p, className = "" }) {
  const cores = useContext(Cores);
  if (!p) return null;
  return <span className={"py " + className}>{cores ? p.split(/(\s+)/).map((s, i) => (s.trim() ? <span key={i} className={"t" + tomDe(s)}>{s}</span> : s)) : p}</span>;
}
/** Texto em português com trechos em chinês: usa a fonte certa e toca o trecho ao tocar nele. */
export function Misto({ texto }) {
  return texto.split(/([\u3400-\u9fff][\u3400-\u9fff，。！？、：；…“”]*)/).map((s, i) =>
    ehHanzi(s) ? <button key={i} type="button" className="zh-toque" lang="zh" onClick={(e) => { e.stopPropagation(); falar(s); }}>{s}</button> : s);
}

/** Português com trechos em chinês: marca o idioma de cada trecho (para a letra certa e o leitor de tela). */
export const ComZh = ({ texto }) => texto.split(/([\u3400-\u9fff]+)/).map((s, i) => (i % 2 ? <span key={i} lang="zh">{s}</span> : s));

/* ---------- botões de som ---------- */
export function Ouvir({ texto, pinyin = "", lento = false, rotulo, className = "btn-i" }) {
  const nome = lento ? "Ouvir devagar" : "Ouvir";
  return <button type="button" className={className} aria-label={rotulo ? undefined : `${nome} ${texto}`} onClick={(e) => { e.stopPropagation(); falar(texto, { lento, pinyin }); }}><Icone nome={lento ? "lento" : "som"} />{rotulo && <span>{rotulo}</span>}</button>;
}

/* ---------- abas dentro de uma tela ---------- */
export function Abas({ abas, atual, trocar, rotulo }) {
  return (
    <div className="abas" role="tablist" aria-label={rotulo}>
      {abas.map(([id, nome]) => <button key={id} type="button" role="tab" aria-selected={atual === id} className={atual === id ? "on" : ""} onClick={() => trocar(id)}>{nome}</button>)}
    </div>
  );
}

export function Interruptor({ rotulo, desc, ligado, onChange }) {
  return (
    <button type="button" className="interruptor" role="switch" aria-checked={ligado} onClick={() => onChange(!ligado)}>
      <span><b>{rotulo}</b>{desc && <small>{desc}</small>}</span><i className={ligado ? "on" : ""}><em /></i>
    </button>
  );
}

/** Barra de arrastar (volume, velocidade), pintada até o valor atual. */
export function Deslizador({ min, max, value, ...p }) {
  return <input type="range" min={min} max={max} value={value} style={{ "--v": `${((value - min) / (max - min)) * 100}%` }} {...p} />;
}
export function CampoBusca({ valor, aoMudar, ...p }) {
  return (
    <div className="busca">
      <span aria-hidden="true"><Icone nome="dicionario" t={20} /></span>
      <input type="search" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" value={valor} onChange={(e) => aoMudar(e.target.value)} {...p} />
      {valor && <button type="button" className="btn-i" aria-label="Limpar" onClick={() => aoMudar("")}><Icone nome="fechar" t={20} /></button>}
    </div>
  );
}

/* ---------- janelas ---------- */
export function Janela({ titulo, aoFechar, children }) {
  useVoltar(true, aoFechar);
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return createPortal(
    <div className="modal-fundo" onClick={aoFechar}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <h3>{titulo}</h3>{children}
      </div>
    </div>, document.body);
}
export function Modal({ titulo, texto, confirmar, cancelar = "Cancelar", onOk, onCancel, onFundo, perigo }) {
  return (
    <Janela titulo={titulo} aoFechar={onFundo || onCancel}>
      <p>{texto}</p>
      <button className={"btn" + (perigo ? " btn-err" : "")} onClick={onOk}>{confirmar}</button>
      <button className="btn-ghost cheio" onClick={onCancel}>{cancelar}</button>
    </Janela>
  );
}

/** Tela inteira por cima da atual, com botão de voltar. A última aberta fica por cima das outras. */
export function Tela({ titulo, aoVoltar, acoes, rodape, className = "", children, corpo }) {
  useVoltar(true, aoVoltar);
  return createPortal(
    <div className={"tela " + className} role="dialog" aria-modal="true" aria-label={typeof titulo === "string" ? titulo : undefined}>
      <div className="tela-in">
        <header className="tela-cab">
          <button type="button" className="btn-i" aria-label="Voltar" onClick={aoVoltar}><Icone nome="voltar" /></button>
          <h2>{titulo}</h2>
          <div className="tela-acoes">{acoes}</div>
        </header>
        <div className="tela-corpo" ref={corpo}>{children}</div>
        {rodape}
      </div>
    </div>, document.body);
}

export const Selo = ({ n }) => (n ? <span className={`hsk hsk${n}`}>HSK {n >= 7 ? "7–9" : n}</span> : null);
export const Estrelas = ({ n }) => <span className="est" aria-label={n ? `${n} de 3 estrelas` : "ainda não feito"}>{"★".repeat(n || 0)}{"☆".repeat(3 - (n || 0))}</span>;
export const Vazio = ({ zh, children }) => <div className="vazio"><span lang="zh">{zh}</span><p>{children}</p></div>;
export const Carregando = ({ texto = "Carregando…" }) => <div className="vazio" role="status"><p>{texto}</p></div>;
