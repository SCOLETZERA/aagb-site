// Página de uma palavra do dicionário.
import { useEffect, useMemo, useState } from "react";
import { verbetes, verbete, sentidos, resumo, palavrasCom, separar, useDicionario, useCaracteres } from "./dicionario.js";
import { formaDoRadical, radical } from "./radicais.js";
import { useDados } from "./dados.js";
import { ehHanzi, soLetras } from "./pinyin.js";
import { adicionar, chave, remover, useCartoes } from "./cartoes.js";
import { abrirEscrita, abrirVerbete } from "./abertos.js";
import { cumprir, definir, ler, vibrar } from "./store.js";
import { escutar, falar, temMicrofone } from "./tts.js";
import { Carregando, Hz, Icone, Janela, Ouvir, Py, Selo, Tela, Vazio } from "./pecas.jsx";
import { ComoLembrar } from "./Memoria.jsx";
import { ComoSeLe, Ilustra } from "./Som.jsx";

const CLASSES = { v: "verbo", s: "substantivo", adj: "adjetivo", adv: "advérbio", pron: "pronome", num: "numeral", cl: "classificador", prep: "preposição", conj: "conjunção", part: "partícula", interj: "interjeição", onom: "onomatopeia", pref: "prefixo", suf: "sufixo", expr: "expressão" };
export const nomeDaClasse = (c) => (c || "").split("/").map((x) => CLASSES[x]).filter(Boolean).join(", ");

/** Botão de guardar nos cartões. Com mais de um baralho, pergunta em qual. */
export function BotaoCartao({ h, p, t, className = "btn-i", rotulo }) {
  const s = useCartoes();
  const [escolher, setEscolher] = useState(false);
  const k = chave(h, p), tem = !!s.c[k];
  function tocar(e) {
    e.stopPropagation();
    if (tem) return remover(k);
    if (s.baralhos.length > 1) return setEscolher(true);
    adicionar([{ h, p, t }]); vibrar(12);
  }
  return (
    <>
      <button type="button" className={className + (tem ? " on" : "")} aria-pressed={tem} aria-label={rotulo ? undefined : tem ? `Tirar ${h} dos cartões` : `Guardar ${h} nos cartões`} onClick={tocar}>
        <Icone nome={tem ? "check" : "adicionar"} />{rotulo && <span>{tem ? "Nos cartões" : rotulo}</span>}
      </button>
      {escolher && (
        <Janela titulo="Guardar em qual baralho?" aoFechar={() => setEscolher(false)}>
          <div className="lista">{s.baralhos.map((b) => <button key={b.id} className="linha" onClick={() => { adicionar([{ h, p, t }], b.id); setEscolher(false); }}><b>{b.nome}</b></button>)}</div>
        </Janela>
      )}
    </>
  );
}

/** Linha de palavra em listas: toca para abrir, botão de som ao lado. */
export function LinhaVerbete({ v, direita, aoAbrir }) {
  return (
    <div className="linha">
      <button type="button" className="linha-abre" onClick={() => (aoAbrir || abrirVerbete)(v.h, v.p)}>
        <span className="linha-topo"><Hz h={v.h} p={v.p} className="linha-hz" />{v.trad?.length > 0 && <span lang="zh" className="trad-c">〔{v.trad[0]}〕</span>}<Py p={v.p} /><Selo n={v.n} /></span>
        <span className="linha-pt">{v.pt ? resumo(v) : <i>{resumo(v)}</i>}</span>
      </button>
      {direita || <Ouvir texto={v.h} pinyin={v.p} />}
    </div>
  );
}

/** Pede para a pessoa falar e compara com a palavra (usa a digitação por voz do Android). */
function Falar({ h, p }) {
  const [r, setR] = useState(null);
  async function ouvir() {
    setR(null);
    try {
      const textos = await escutar(`Diga: ${h}`);
      if (!textos.length) return;
      const som = (t) => separar(t).map((x) => soLetras(verbete(x)?.p || "")).join("");
      const alvo = soLetras(p);
      const certo = textos.some((t) => t.includes(h)), perto = !certo && textos.some((t) => som(t).includes(alvo));
      vibrar(certo ? 20 : 40); cumprir("som");
      setR({ certo, perto, texto: textos[0] });
    } catch (e) { setR({ erro: e?.code === "SEM_RECONHECIMENTO" ? "Este celular não tem a digitação por voz do Google. Instale ou ative o app Google para usar." : "Não consegui ouvir agora. Confira a internet e a permissão do microfone." }); }
  }
  return (
    <>
      <button type="button" className="btn-c" onClick={ouvir}><Icone nome="mic" /><span>Falar</span></button>
      {r && <p className={"fala-r " + (r.certo ? "bom" : r.erro ? "" : "quase")} role="status">{r.erro || (r.certo ? <>Entendi <b lang="zh">{r.texto}</b>. Pronúncia certa!</> : r.perto ? <>Entendi <b lang="zh">{r.texto}</b>: o som está certo, confira os tons.</> : <>Entendi <b lang="zh">{r.texto}</b>. Ouça de novo e tente outra vez.</>)}</p>}
    </>
  );
}

function Significados({ v }) {
  const s = sentidos(v);
  return (
    <>
      {s.length > 1 ? <ol className="sentidos">{s.map((x, i) => <li key={i}>{x}</li>)}</ol> : s.length === 1 ? <p className="sentido">{s[0]}</p> : <p className="sentido" lang="en">{v.en}</p>}
      {!v.pt && <p className="mini">Ainda sem tradução para o português: este é o significado em inglês.</p>}
      {v.auto && v.pt && <p className="mini">Tradução automática. Em inglês: <span lang="en">{v.en}</span></p>}
      {!v.auto && v.en && <details className="ingles"><summary>Definição completa em inglês</summary><p lang="en">{v.en}</p></details>}
      {v.cl.length > 0 && <p className="mini">{v.cl.length > 1 ? "Classificadores" : "Classificador"}: {v.cl.map((c, i) => <span key={c}>{i > 0 && ", "}<button type="button" className="zh-toque" lang="zh" onClick={() => abrirVerbete(c)}>{c}</button></span>)}</p>}
    </>
  );
}

function Exemplos({ h }) {
  const d = useDados("exemplos.json");
  const [quantos, setQuantos] = useState(4);
  const lista = useMemo(() => {
    if (!d) return null;
    const exatos = [], outros = [];
    for (const e of d) if (e[0].includes(h)) (e[1].split("|").includes(h) ? exatos : outros).push(e);
    const ordem = (a, b) => (a[5] || 0) - (b[5] || 0) || a[4] - b[4] || a[0].length - b[0].length;
    return [...exatos.sort(ordem), ...outros.sort(ordem)];
  }, [d, h]);
  if (!lista?.length) return null;
  return (
    <section className="bloco">
      <h3>Exemplos</h3>
      {lista.slice(0, quantos).map((e) => (
        <div key={e[0]} className="exemplo">
          <div>
            <Hz h={e[0]} p={e[2]} className="exemplo-hz" />
            <Py p={e[2]} />
            <p>{e[3]}{e[5] ? <> <small>(tradução automática)</small></> : null}</p>
          </div>
          <div className="exemplo-b"><Ouvir texto={e[0]} pinyin={e[2]} /><BotaoCartao h={e[0]} p={e[2]} t={e[3]} /></div>
        </div>
      ))}
      {lista.length > quantos && <button type="button" className="btn-ghost cheio" onClick={() => setQuantos(quantos + 10)}>Mais exemplos ({lista.length - quantos})</button>}
    </section>
  );
}

function Caracteres({ h }) {
  const m = useCaracteres(), memoria = useDados("memoria.json");
  const cs = [...new Set([...h].filter(ehHanzi))];
  if (!m || !cs.some((c) => m.has(c))) return null;
  return (
    <section className="bloco">
      <h3>{cs.length > 1 ? "Os caracteres" : "O caractere"}</h3>
      {cs.map((c) => {
        const d = m.get(c), v = verbetes(c)[0];
        if (!d) return null;
        const r = radical(d.r);
        return (
          <div key={c} className="carac-g"><div className="carac">
            <button type="button" className="carac-c" aria-label={`Abrir ${c}`} onClick={() => abrirVerbete(c)} disabled={h === c}><Hz h={c} p={cs.length > 1 ? v?.p : ""} /></button>
            <div>
              {cs.length > 1 && v && <p><Py p={v.p} /> {resumo(v)}</p>}
              <p className="mini">{d.total} {d.total === 1 ? "traço" : "traços"} · radical <b lang="zh">{formaDoRadical(d.r)}</b> ({r.nome})</p>
              {!memoria?.[c] && d.partes.length > 0 && <p className="mini">Partes: {d.partes.map((x, i) => <span key={i}>{i > 0 && " + "}{verbetes(x).length ? <button type="button" className="zh-toque" lang="zh" onClick={() => abrirVerbete(x)}>{x}</button> : <span lang="zh">{x}</span>}</span>)}</p>}
            </div>
            <button type="button" className="btn-i" aria-label={`Escrever ${c}`} onClick={() => abrirEscrita(c, v?.p)}><Icone nome="escrever" /></button>
          </div><ComoLembrar h={c} titulo="" soEscritas /></div>
        );
      })}
    </section>
  );
}

function Compostas({ h }) {
  const [quantas, setQuantas] = useState(8);
  const lista = useMemo(() => palavrasCom(h, 120), [h]);
  if (!lista.length) return null;
  return (
    <section className="bloco">
      <h3>Palavras com <span lang="zh">{h}</span></h3>
      <div className="lista">{lista.slice(0, quantas).map((v) => <LinhaVerbete key={v.i} v={v} />)}</div>
      {lista.length > quantas && <button type="button" className="btn-ghost cheio" onClick={() => setQuantas(quantas + 20)}>Mostrar mais ({lista.length - quantas})</button>}
    </section>
  );
}

export default function Verbete({ h, p, aoVoltar }) {
  const pronto = useDicionario();
  const vs = useMemo(() => {
    if (!pronto) return null;
    const todos = verbetes(h), alvo = verbete(h, p);
    return alvo ? [alvo, ...todos.filter((v) => v.i !== alvo.i)] : [];
  }, [pronto, h, p]);
  useEffect(() => {
    if (!vs?.length) return;
    const k = vs[0].h;
    definir({ buscas: [k, ...ler().buscas.filter((x) => x !== k)].slice(0, 24) });
    if (ler().prefs.auto) falar(k, { pinyin: vs[0].p });
  }, [vs]);
  const v = vs?.[0];
  return (
    <Tela titulo="Dicionário" aoVoltar={aoVoltar} className="tela-verbete" acoes={v && <BotaoCartao h={v.h} p={v.p} t={v.pt || v.en} />}>
      {!vs && <Carregando />}
      {vs && !v && (
        <Vazio zh={h.slice(0, 4)}>Esta palavra inteira não está no dicionário.{h.length > 1 && " Veja as partes:"}</Vazio>
      )}
      {vs && !v && h.length > 1 && <div className="lista">{separar(h).map((x) => verbete(x)).filter(Boolean).map((x) => <LinhaVerbete key={x.i} v={x} />)}</div>}
      {v && (
        <>
          <div className={"verbete-cab" + (v.h.length > 4 ? " longa" : "")}>
            <Ilustra h={v.h} className="ilu-v" />
            <p className="verbete-hz"><Hz h={v.h} p={v.p} />{v.trad.length > 0 && <span lang="zh" className="trad-c">〔{v.trad.join("/")}〕</span>}</p>
            <p className="verbete-py"><Py p={v.p} /><Selo n={v.n} /></p>
            {nomeDaClasse(v.c) && <p className="mini">{nomeDaClasse(v.c)}</p>}
          </div>
          <div className="acoes">
            <Ouvir className="btn-c" rotulo="Ouvir" texto={v.h} pinyin={v.p} />
            <Ouvir className="btn-c" rotulo="Devagar" lento texto={v.h} pinyin={v.p} />
            {[...v.h].some(ehHanzi) && <button type="button" className="btn-c" onClick={() => abrirEscrita(v.h, v.p)}><Icone nome="escrever" /><span>Escrever</span></button>}
            {temMicrofone && <Falar key={v.i} h={v.h} p={v.p} />}
          </div>
          <Significados v={v} />
          <ComoSeLe h={v.h} p={v.p} aberta={v.h.length === 1} />
          {vs.length > 1 && (
            <section className="bloco">
              <h3>{vs.length > 2 ? "Outras leituras" : "Outra leitura"}</h3>
              {vs.slice(1).map((o) => <div key={o.i} className="leitura-o"><p><Hz h={o.h} p={o.p} className="linha-hz" /> <Py p={o.p} /> <Selo n={o.n} /><Ouvir texto={o.h} pinyin={o.p} /></p><Significados v={o} /></div>)}
            </section>
          )}
          <Exemplos h={v.h} />
          <Caracteres h={v.h} />
          <Compostas h={v.h} />
        </>
      )}
    </Tela>
  );
}
