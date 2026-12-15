import { useEffect, useMemo, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import { MAPA_PALAVRAS, TODAS_PALAVRAS } from "./exercicios.js";
import { falar } from "./tts.js";
import { ganharXP, definir, vibrar } from "./store.js";

// Dados de traçado: Make Me a Hanzi / hanzi-writer-data (Arphic Public License), carregados sob demanda.
let tracos = null, carga = null;
const carregarTracos = () => (carga ||= fetch("hanzi/tracos.json").then((r) => r.json()).then((d) => { tracos = d; return d; }));
const ehHanzi = (c) => c >= "一" && c <= "鿿";

const REGRAS = [
  ["1. De cima para baixo", "Escreva primeiro o que está no alto. Ex.: 三 — traço de cima, do meio, de baixo."],
  ["2. Da esquerda para a direita", "Comece pelo lado esquerdo. Ex.: 川 — esquerdo, central, direito."],
  ["3. Horizontais antes de verticais", "Quando se cruzam, a horizontal vem primeiro. Ex.: 十 e 土."],
  ["4. Traço que desce à esquerda antes do que desce à direita", "Quando se cruzam: o 撇 (piě) vem antes do 捺 (nà). Ex.: 人 e 文."],
  ["5. De fora para dentro", "Faça a moldura primeiro, depois o interior. Ex.: 月 e 同."],
  ["6. Feche a caixa por último", "Em caracteres fechados, o traço de baixo fecha por último. Ex.: 日 e 国."],
  ["7. Traço central antes dos laterais", "Quando o centro é simétrico, ele vem antes. Ex.: 小 e 水."],
  ["8. Pontos por último", "Pontos pequenos costumam ser os últimos. Ex.: 玉 e 求."],
];
const TIPOS = [
  ["一", "héng", "horizontal, da esquerda para a direita"], ["丨", "shù", "vertical, de cima para baixo"], ["丿", "piě", "diagonal que desce para a esquerda"],
  ["乀", "nà", "diagonal que desce para a direita"], ["丶", "diǎn", "ponto curto"], ["𠄌", "tí", "subida curta, da esquerda baixa para a direita alta"],
  ["乚", "gōu", "gancho no fim do traço"], ["𠃍", "zhé", "dobra: o traço muda de direção"],
];

function infoDaPalavra(h) {
  const w = MAPA_PALAVRAS.get(h);
  if (w) return w;
  const cont = TODAS_PALAVRAS.find((x) => x.h.includes(h));
  return cont ? { h, p: "", t: "", e: "", parte: cont } : { h, p: "", t: "", e: "" };
}
const silabas = (w) => { const s = (w.p || "").split(" ").filter(Boolean); return s.length === [...w.h].length ? s : null; };

export default function Escrever({ aprendidas }) {
  const [palavra, setPalavra] = useState(() => (aprendidas[0] ? aprendidas[0].h : "你好"));
  const [i, setI] = useState(0);                 // índice do caractere dentro da palavra
  const [busca, setBusca] = useState("");
  const [msg, setMsg] = useState("Escolha um modo abaixo e toque no quadro.");
  const [modo, setModo] = useState("ver");       // ver | passo | guia | desafio
  const [passo, setPasso] = useState(0);
  const [total, setTotal] = useState(0);
  const [pronto, setPronto] = useState(false);
  const alvo = useRef(null), escritor = useRef(null), feitos = useRef(new Set());
  const chars = useMemo(() => [...palavra].filter(ehHanzi), [palavra]);
  const c = chars[Math.min(i, chars.length - 1)] || "你";
  const info = infoDaPalavra(palavra), infoC = infoDaPalavra(c);
  const sil = silabas(info);
  const resultados = useMemo(() => {
    const q = busca.trim().toLowerCase(); if (!q) return [];
    return TODAS_PALAVRAS.filter((w) => w.h.includes(q) || w.p.toLowerCase().includes(q) || (w.t || "").toLowerCase().includes(q)).slice(0, 24);
  }, [busca]);
  const comEsteChar = useMemo(() => TODAS_PALAVRAS.filter((w) => w.h.includes(c) && w.h !== palavra).slice(0, 8), [c, palavra]);

  useEffect(() => { carregarTracos().then(() => setPronto(true)); }, []);

  // (re)cria o escritor quando o caractere muda
  useEffect(() => {
    if (!pronto || !alvo.current) return;
    alvo.current.innerHTML = "";
    const L = Math.min(320, alvo.current.clientWidth || 300);
    const w = HanziWriter.create(alvo.current, c, {
      width: L, height: L, padding: 14, showCharacter: false, showOutline: true,
      strokeAnimationSpeed: 1.1, delayBetweenStrokes: 250, drawingWidth: 14, leniency: 1.25, showHintAfterMisses: 2, highlightOnComplete: true,
      strokeColor: "#5b3b5e", outlineColor: "#d3bcc8", highlightColor: "#e0678a", drawingColor: "#7d617f", radStrokeColor: "#e0678a",
      charDataLoader: (ch, ok, erro) => (tracos && tracos[ch] ? ok({ strokes: tracos[ch].s, medians: tracos[ch].m }) : erro()),
      onLoadCharDataError: () => setMsg("Não tenho os traços deste caractere."),
    });
    escritor.current = w; setPasso(0); setModo("ver");
    w.getCharacterData?.().then?.((d) => setTotal(d.strokes.length)).catch?.(() => {});
    if (tracos[c]) setTotal(tracos[c].s.length);
    w.showCharacter(); setMsg("Veja o caractere. Toque em “Animação” para ver a ordem dos traços.");
    return () => { try { w.cancelQuiz(); } catch { /* ok */ } };
  }, [pronto, c]);

  const W = () => escritor.current;
  function animacao() { const w = W(); if (!w) return; w.cancelQuiz(); setModo("ver"); w.hideCharacter(); w.animateCharacter({ onComplete: () => setMsg("Pronto! Repita quantas vezes quiser.") }); setMsg(`Observe a ordem dos ${total} traços…`); }
  function proximoTraco() {
    const w = W(); if (!w) return; w.cancelQuiz(); setModo("passo");
    const n = modo === "passo" ? passo : 0;
    if (n === 0) { w.hideCharacter(); }
    if (n >= total) { setPasso(0); w.hideCharacter(); setMsg("De novo desde o início."); return; }
    w.animateStroke(n, { onComplete: () => {} }); setPasso(n + 1); setMsg(`Traço ${n + 1} de ${total}`);
  }
  function praticar(guia) {
    const w = W(); if (!w) return; w.cancelQuiz(); setModo(guia ? "guia" : "desafio");
    w.hideCharacter(); guia ? w.showOutline() : w.hideOutline(); setMsg(guia ? "Desenhe cada traço com o dedo, seguindo o contorno." : "Desafio: escreva de memória, sem guia!");
    w.quiz({
      showOutline: guia,
      onCorrectStroke: (d) => { vibrar(10); setMsg(`✔ Traço ${d.strokeNum + 1} de ${total}`); },
      onMistake: (d) => { vibrar(40); setMsg(`Quase! Tente o traço ${d.strokeNum + 1} de novo${d.mistakesOnStroke >= 2 ? " (veja a dica)" : ""}.`); },
      onComplete: (r) => {
        const ok = r.totalMistakes === 0; setMsg(ok ? "🌟 Perfeito! Sem erros." : `Muito bem! ${r.totalMistakes} erro(s).`);
        if (!feitos.current.has(c + modo)) { feitos.current.add(c + modo); ganharXP(ok ? 4 : 2); }
        definir({ escritos: (JSON.parse(localStorage.getItem("mandarim_v2") || "{}").escritos || 0) + 1 });
      },
    });
  }
  function limpar() { const w = W(); if (!w) return; w.cancelQuiz(); w.showCharacter(); w.showOutline(); setModo("ver"); setPasso(0); setMsg("Quadro limpo."); }
  function escolher(h) { const p = [...h].filter(ehHanzi).join(""); if (!p) return; setPalavra(p); setI(0); setBusca(""); }

  return (
    <div>
      <h2 className="titulo-pg">Escrever 写字</h2>
      <input className="input" type="search" aria-label="Buscar ou digitar um caractere" placeholder="Digite um caractere, pinyin ou português" value={busca}
        onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && [...busca].some(ehHanzi)) escolher(busca); }} />
      {busca && (
        <div className="resultados">
          {[...busca].some(ehHanzi) && <button className="chip on" onClick={() => escolher(busca)}>Escrever “{[...busca].filter(ehHanzi).join("")}”</button>}
          {resultados.map((w) => <button key={w.h} className="chip" onClick={() => escolher(w.h)}><span lang="zh">{w.h}</span> {w.t.split(";")[0]}</button>)}
        </div>
      )}
      {!busca && aprendidas.length > 0 && (
        <div className="rolagem" aria-label="Palavras que você aprendeu">
          {aprendidas.slice(-30).reverse().map((w) => <button key={w.h} className={"chip" + (w.h === palavra ? " on" : "")} onClick={() => escolher(w.h)}><span lang="zh">{w.h}</span></button>)}
        </div>
      )}

      <section className="cartao quadro-cartao">
        <div className="cab-char">
          <div className="chars-sel" role="tablist" aria-label="Caracteres da palavra">
            {chars.map((ch, k) => <button key={k} role="tab" aria-selected={k === i} className={"char-tab" + (k === i ? " on" : "")} onClick={() => setI(k)} lang="zh">{ch}{sil && <small>{sil[k]}</small>}</button>)}
          </div>
          <button className="btn-som" onClick={() => falar(palavra)}>🔊 Ouvir</button>
        </div>
        <div className="quadro" role="img" aria-label={`Quadro para escrever ${c}`}>
          <div className="grade-guia" aria-hidden="true" />
          <div ref={alvo} className="alvo" />
          {!pronto && <div className="carregando-q">Carregando traços…</div>}
        </div>
        <p className="msg-q" role="status" aria-live="polite">{msg}</p>
        <div className="botoes-q">
          <button className={"btn-q" + (modo === "ver" ? " on" : "")} onClick={animacao}>▶ Animação</button>
          <button className={"btn-q" + (modo === "passo" ? " on" : "")} onClick={proximoTraco}>⏭ Traço a traço{modo === "passo" && passo ? ` (${passo}/${total})` : ""}</button>
          <button className={"btn-q" + (modo === "guia" ? " on" : "")} onClick={() => praticar(true)}>✍ Praticar</button>
          <button className={"btn-q" + (modo === "desafio" ? " on" : "")} onClick={() => praticar(false)}>🎯 Desafio</button>
          <button className="btn-q" onClick={limpar}>↺ Limpar</button>
        </div>
      </section>

      <section className="cartao info-char">
        <div className="info-topo"><span className="hanzi-gg" lang="zh">{c}</span>
          <div><div className="pinyin">{(sil ? sil[Math.min(i, sil.length - 1)] : "") || infoC.p || info.p}</div><b>{infoC.t || info.t || (infoC.parte ? `usado em ${infoC.parte.h}: ${infoC.parte.t}` : "—")}</b>
            <div className="mini">{total} traços{infoC.n ? ` · HSK ${infoC.n >= 7 ? "7–9" : infoC.n}` : ""}</div></div></div>
        {[...palavra].length > 1 && <div className="palavra-completa"><span lang="zh" className="hz">{palavra}</span><span className="pinyin">{info.p}</span><span>{info.t}</span></div>}
        {info.e && <p className="mini">EN: {info.e}</p>}
      </section>

      {comEsteChar.length > 0 && (
        <section className="cartao"><h3>Palavras com {c}</h3>
          <div className="lista-cc">{comEsteChar.map((w) => <button key={w.h} className="linha-palavra" onClick={() => escolher(w.h)}><b className="hz" lang="zh">{w.h}</b><span className="pinyin">{w.p}</span><span className="sig">{w.t.split(";")[0]}</span></button>)}</div></section>
      )}

      <section className="cartao">
        <h3>Como escrever — tutorial</h3>
        <ol className="passos">
          <li><b>Observe.</b> Toque em <i>Animação</i> e veja a ordem e a direção de cada traço.</li>
          <li><b>Siga.</b> Use <i>Traço a traço</i> para ver um traço por vez, no seu ritmo.</li>
          <li><b>Pratique com guia.</b> Em <i>Praticar</i>, desenhe sobre o contorno. Se errar duas vezes, o app mostra a dica.</li>
          <li><b>Escreva de memória.</b> Em <i>Desafio</i> não há contorno: só você e o quadro. Cada caractere concluído rende XP.</li>
        </ol>
        <details><summary>Regras da ordem dos traços</summary>
          <ul className="regras">{REGRAS.map(([t, d]) => <li key={t}><b>{t}</b><br />{d}</li>)}</ul></details>
        <details><summary>Os 8 traços básicos</summary>
          <ul className="regras">{TIPOS.map(([g, p, d]) => <li key={p}><span className="hz" lang="zh">{g}</span> <b>{p}</b> — {d}</li>)}</ul></details>
      </section>
    </div>
  );
}
