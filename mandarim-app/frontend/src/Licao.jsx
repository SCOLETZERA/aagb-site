// Tela de exercícios: sem limite de erros; o que a pessoa erra volta no fim.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { emChines, mesmaFrase, pinyinCerto } from "./exercicios.js";
import { falar, falarLista } from "./tts.js";
import { cumprir, definir, ler, vibrar } from "./store.js";
import { useVoltar } from "./voltar.js";
import { BotaoCartao } from "./Verbete.jsx";
import { ComoLembrar, DesenhoVira, Figura, Lembrete, Pintado, temFigura } from "./Memoria.jsx";
import { ComoSeLe, Curva, Ilustra, Partido } from "./Som.jsx";
import { PALAVRAS, lerSom } from "./sons.js";
import { separarSilaba } from "./silabas.js";
import Quadro from "./Quadro.jsx";
import { useDados } from "./dados.js";
import { Hz, Icone, Misto, Ouvir, Py } from "./pecas.jsx";

const auto = () => ler().prefs.auto;
const Sons = ({ texto, pinyin }) => <div className="sons"><Ouvir className="btn-c" rotulo="Ouvir" texto={texto} pinyin={pinyin} /><Ouvir className="btn-c" rotulo="Devagar" lento texto={texto} pinyin={pinyin} /></div>;

function Cartao({ ex, aoSeguir }) {
  useEffect(() => { if (auto()) falar(ex.h, { pinyin: ex.p }); }, [ex]);
  return (
    <div className="ex">
      <p className="ex-titulo">Palavra nova</p>
      <div className="cartao-novo pop">
        <Ilustra h={ex.h} className="ilu-g" alt={ex.t} />
        <p className={"carta-hz" + (ex.h.length > 4 ? " longa" : ex.h.length > 2 ? " media" : "")}><Hz h={ex.h} p={ex.p} /></p>
        <Py p={ex.p} className="carta-py" />
        <p className="carta-t">{ex.t}</p>
        <div className="sons"><Ouvir className="btn-c" rotulo="Ouvir" texto={ex.h} pinyin={ex.p} /><Ouvir className="btn-c" rotulo="Devagar" lento texto={ex.h} pinyin={ex.p} /><BotaoCartao className="btn-c" rotulo="Cartão" h={ex.h} p={ex.p} t={ex.t} /></div>
      </div>
      <ComoSeLe h={ex.h} p={ex.p} />
      <ComoLembrar h={ex.h} p={ex.p} />
      <div className="rodape"><button type="button" className="btn" onClick={aoSeguir}>Entendi</button></div>
    </div>
  );
}

const MAS = [["妈", "mā", "mãe", "alto e reto, como uma nota cantada"], ["麻", "má", "cânhamo", "sobe, como em “hã?”"], ["马", "mǎ", "cavalo", "desce e fica grave, como um “ahh…” desanimado"], ["骂", "mà", "xingar", "cai de uma vez, como em “não!”"]];
/** As três partes de uma sílaba, lado a lado. */
function Partes({ w }) {
  const x = separarSilaba(w.p);
  return (
    <div className="partes-s">
      <button type="button" className="partes-p" onClick={() => falar(w.h, { pinyin: w.p })}><Ilustra h={w.h} className="ilu-m" alt={w.t} /><b><Partido p={w.p} /></b><small>{w.t}</small><Icone nome="som" t={20} /></button>
      <div><b className="p-ini">{x.comeco}</b><small>consoante</small></div><div><b className={"t" + x.tom}>{x.fin}</b><small>final</small></div><div><Curva tom={x.tom} t={44} /><small>tom</small></div>
    </div>
  );
}

/** Um som novo: a dica e as figuras de palavras que o têm. */
function SomNovo({ ex, aoSeguir }) {
  const d = useDados("pinyin.json"), { nome, campo, chave } = lerSom(ex.som);
  const tocar = () => falarLista(ex.ws.map((w) => ({ texto: w.h, pinyin: w.p })), { pausa: 600 });
  useEffect(() => { if (auto()) tocar(); }, [ex]);
  const par = campo !== "t" && d?.[campo][chave]?.[1].split(" ").filter(Boolean)[0];
  return (
    <div className="ex">
      <p className="ex-titulo">{campo === "t" ? "Melodia nova" : "Som novo"}</p>
      <div className="cartao-novo som-n pop">
        {campo === "t" ? <p className="som-l"><Curva tom={Number(chave)} t={84} /><b className={"t" + chave}>{nome}</b></p> : <p className={"som-l" + (campo === "i" ? " p-ini" : " final")}><b lang="zh-Latn">{nome}</b></p>}
        {d && <p className="som-dica">{campo === "t" ? `${d.t[chave][0]}. ${d.t[chave][1]}` : d[campo][chave][0]}</p>}
      </div>
      <div className={"som-exs" + (ex.ws.length === 1 ? " so" : "")}>{ex.ws.map((w) => (
        <button type="button" key={w.h} className="som-ex" aria-label={`Ouvir ${w.p}, ${w.t}`} onClick={() => falar(w.h, { pinyin: w.p })}>
          <Ilustra h={w.h} className="ilu-m" /><b><Partido p={w.p} /></b><span lang="zh">{w.h}</span><small>{w.t}</small>
        </button>))}</div>
      <p className="mini centro">Toque na figura e repita em voz alta.</p>
      {par && chave !== "-i" && <p className="mini centro">É diferente de <b lang="zh-Latn">{par.replace("-", "")}</b>.</p>}
      <div className="rodape"><button type="button" className="btn" onClick={aoSeguir}>Entendi</button></div>
    </div>
  );
}

/** Uma ideia por vez, em português simples. */
function Explica({ ex, aoSeguir }) {
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="cartao explica-c">
        {ex.figura && <DesenhoVira c={ex.figura} nome={ex.nome} />}
        {ex.texto.map((t) => <p key={t}><Misto texto={t} /></p>)}
        {ex.partes && <Partes w={PALAVRAS.get(ex.partes)} />}
        {ex.passos && <ol className="passos">{ex.passos.map((t) => <li key={t}>{t}</li>)}</ol>}
        {ex.tons && <div className="lista">{MAS.map(([h, p, t, como], i) => (
          <button type="button" key={p} className="linha tom-l" onClick={() => falar(h, { pinyin: p })}>
            <Curva tom={i + 1} t={50} /><span className="baralho-t"><b><span className={"t" + (i + 1)}>{p}</span> {t}</b><small>{i + 1}º tom: {como}</small></span><Icone nome="som" t={20} />
          </button>))}</div>}
        {ex.depois && <p>{ex.depois}</p>}
      </div>
      <div className="rodape"><button type="button" className="btn" onClick={aoSeguir}>Entendi</button></div>
    </div>
  );
}

/** Caractere novo, com desenho ou peças pintadas e a história. */
function Hanzi({ ex, aoSeguir }) {
  const dados = useDados("memoria.json");
  useEffect(() => { if (auto()) falar(ex.h, { pinyin: ex.p }); }, [ex]);
  return (
    <div className="ex">
      <p className="ex-titulo">Caractere novo</p>
      <div className="cartao-novo hanzi-c pop">
        {temFigura(ex.h) ? <DesenhoVira c={ex.h} nome={ex.t} /> : <div className="lado-a"><Pintado c={ex.h} pecas={dados?.[ex.h]?.[0]} className="pintado g" /><Ilustra h={ex.h} className="ilu-g" /></div>}
        <p className="hanzi-l"><Hz h={ex.h} p={ex.p} className="hanzi-m" /><Py p={ex.p} className="carta-py" /><Ouvir texto={ex.h} pinyin={ex.p} /><Ouvir lento texto={ex.h} pinyin={ex.p} /></p>
        <p className="carta-t"><b>{ex.t}</b></p>
      </div>
      <ComoLembrar h={ex.h} p={ex.p} mostrar={false} />
      <ComoSeLe h={ex.h} p={ex.p} />
      <div className="rodape"><button type="button" className="btn" onClick={aoSeguir}>Entendi</button></div>
    </div>
  );
}

/** Escrever: primeiro o app mostra os traços, depois é a vez da pessoa. */
function Tracar({ ex, aoSeguir }) {
  const memoria = ex.modo === "memoria";
  const [modo, setModo] = useState("ver"), [versao, setVersao] = useState(0), [feito, setFeito] = useState(false), [msg, setMsg] = useState("Carregando os traços…");
  const quadro = useRef(null);
  async function mostrar() {
    setModo("ver"); setMsg("Veja a ordem dos traços.");
    await new Promise((r) => setTimeout(r, 60));
    if (await quadro.current?.animar()) tentar("guia");
  }
  const tentar = (m) => { setModo(m); setVersao((v) => v + 1); };
  function carregou(n) { if (!n) { setMsg("Siga para o próximo."); setFeito(true); } else if (memoria) tentar("memoria"); else mostrar(); }
  function completou() { setFeito(true); falar(ex.h, { pinyin: ex.p }); definir({ escritos: (ler().escritos || 0) + 1 }); cumprir("escrita"); }
  return (
    <div className="ex">
      <p className="ex-titulo">{memoria ? <>Escreva de memória: {ex.t}</> : <>Escreva <span lang="zh">{ex.h}</span> com o dedo</>}</p>
      <Quadro ref={quadro} c={ex.h} modo={modo} versao={versao} aoAvisar={setMsg} aoCompletar={completou} aoCarregar={carregou} />
      <p className="msg-q" role="status" aria-live="polite">{msg}</p>
      <div className="sons">
        <button type="button" className="btn-c" onClick={mostrar}><Icone nome="tocar" t={18} /><span>{memoria ? "Esqueci: mostrar" : "Ver de novo"}</span></button>
        {feito && <button type="button" className="btn-c" onClick={() => tentar(memoria ? "memoria" : "guia")}><Icone nome="repetir" t={18} /><span>Escrever de novo</span></button>}
      </div>
      <div className="rodape">{feito ? <Continuar onClick={aoSeguir} /> : <button type="button" className="btn-ghost cheio" onClick={aoSeguir}>Pular a escrita</button>}</div>
    </div>
  );
}

/** Recebe o foco (teclado e leitor de tela) sem mexer na rolagem. */
function Continuar({ onClick }) {
  const b = useRef(null);
  useEffect(() => { b.current?.focus({ preventScroll: true }); }, []);
  return <button ref={b} type="button" className="btn" onClick={onClick}>Continuar</button>;
}

function Rodape({ resposta, verificar, continuar, pode, h, comparar, fig }) {
  if (!resposta) return <div className="rodape"><button type="button" className="btn" disabled={!pode} onClick={verificar}>Verificar</button></div>;
  return (
    <div className={"rodape fb " + (resposta.ok ? "ok" : "err")} role="status" aria-live="polite">
      <p className="fb-msg">{resposta.ok ? <><Icone nome="check" t={20} /> <Misto texto={resposta.elogio} /></> : <>Quase! Resposta: <Misto texto={resposta.certa} /></>}</p>
      {resposta.dica && <p className={"fb-dica" + (fig ? " fb-fig" : "")}>{fig && <Ilustra h={fig} className="ilu-p" />}<Misto texto={resposta.dica} /></p>}
      {!resposta.ok && <Lembrete h={h} />}
      {comparar && <button type="button" className="btn-c" onClick={() => falarLista(comparar, { pausa: 500 })}><Icone nome="som" t={18} /><span>Comparar os dois</span></button>}
      {!resposta.ok && !resposta.repetida && <p className="fb-dica">Esta pergunta volta no fim.</p>}
      <Continuar onClick={continuar} />
    </div>
  );
}

/** O alto da pergunta: a palavra ou frase, o pinyin e os botões de som. */
function Enunciado({ ex }) {
  const zh = emChines(ex.destaque), tam = !zh ? "grande-pt" : ex.destaque.length > 9 ? "frase-g" : ex.destaque.length > 4 ? "hanzi-g longa" : "hanzi-g";
  if (!ex.destaque && !ex.falar) return null;
  return (
    <div className="enunciado">
      {ex.destaque ? <p lang={zh ? "zh" : undefined} className={tam}>{ex.destaque}</p> : <button type="button" className="som-g" aria-label="Ouvir" onClick={() => falar(ex.falar, { pinyin: ex.pinyin })}><Icone nome="som" t={44} /></button>}
      {ex.sub && (zh && ex.tipo === "escolha" ? <Py p={ex.sub} /> : <p className="trad">{ex.sub}</p>)}
      {ex.falar && !ex.mudo && ex.destaque && <Sons texto={ex.falar} pinyin={ex.pinyin} />}
      {ex.falar && !ex.destaque && <Ouvir className="btn-c" rotulo="Devagar" lento texto={ex.falar} pinyin={ex.pinyin} />}
    </div>
  );
}

function Opcoes({ ex, sel, resposta, escolher }) {
  const maior = Math.max(...ex.opcoes.map((o) => o.length));
  const jeito = maior > 26 ? " compridas" : maior > 7 ? "" : ex.opcoes.length === 3 && maior < 5 ? " curtas tres" : " curtas";
  return (
    <div className={"opcoes" + (ex.figs ? " curtas figs" : jeito)} role="radiogroup" aria-label="Alternativas">
      {ex.opcoes.map((o) => {
        const zh = !ex.figs && emChines(o);
        return <button key={o} type="button" role="radio" aria-checked={sel === o} lang={zh ? "zh" : undefined} disabled={!!resposta}
          className={"opcao" + (sel === o ? " sel" : "") + (resposta && o === ex.certa ? " certa" : "") + (resposta && sel === o && o !== ex.certa ? " errada" : "")}
          aria-label={ex.figs ? ex.figs[o] : undefined} onClick={() => { escolher(o); vibrar(8); }}>{ex.figs ? <><Ilustra h={o} className="ilu-m" /><small lang="pt-BR">{ex.figs[o]}</small></> : o}</button>;
      })}
    </div>
  );
}

function TextoDaLicao({ frases }) {
  return (
    <details className="texto-l" open>
      <summary>Texto da lição</summary>
      <div>{frases.map((f, i) => <p key={i}>{f.quem && <b lang="zh">{f.quem}：</b>}<button type="button" className="zh-toque" lang="zh" onClick={() => falar(f.h)}>{f.h}</button></p>)}</div>
      <button type="button" className="btn-c" onClick={() => falarLista(frases.map((f) => f.h))}><Icone nome="tocar" t={18} /><span>Ouvir o texto</span></button>
    </details>
  );
}

function Escolha({ ex, resposta, responder, continuar, frases }) {
  const [sel, setSel] = useState(null);
  useEffect(() => { if (ex.auto) falar(ex.falar, { pinyin: ex.pinyin }); }, [ex]);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      {ex.texto && frases && <TextoDaLicao frases={frases} />}
      {ex.pergunta && <p className="pergunta"><Misto texto={ex.pergunta} /></p>}
      {ex.figura ? <div className="enunciado fig-e"><Figura c={ex.figura} nome={ex.nome} fase="desenho" /><p className="trad">{ex.nome}</p></div>
        : ex.ilustra ? <div className="enunciado ilu-e"><Ilustra h={ex.ilustra} className="ilu-g" /><p className="trad">{ex.nome}</p><Sons texto={ex.falar} pinyin={ex.pinyin} /></div> : <Enunciado ex={ex} />}
      <Opcoes ex={ex} sel={sel} resposta={resposta} escolher={setSel} />
      <Rodape h={ex.h} comparar={ex.comparar} fig={ex.figs ? ex.certa : ""} resposta={resposta} pode={!!sel} verificar={() => { const ok = sel === ex.certa; if (ex.h && ex.mudo && auto()) falar(ex.falar, { pinyin: ex.pinyin }); responder(ok, ex.mostra || ex.certa, ex.dica); }} continuar={continuar} />
    </div>
  );
}

function Lacuna({ ex, resposta, responder, continuar }) {
  const [sel, setSel] = useState(null);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="enunciado">
        <p className="lacuna-f" lang="zh">
          {ex.palavras.map((w, i) => {
            if (i > ex.pos && i < ex.pos + ex.n) return null;
            if (i === ex.pos) return <span key={i} className={"lacuna" + (resposta ? (resposta.ok ? " certa" : " errada") : sel ? " cheia" : "")}>{resposta ? ex.certa : sel || "　　"}</span>;
            return <span key={i} className="lacuna-p">{w.p && ler().prefs.pinyin && <small className="py" lang="zh-Latn">{w.p}</small>}<span>{w.h}</span></span>;
          })}
        </p>
        <p className="trad">{ex.t}{ex.auto && <small> (tradução automática)</small>}</p>
      </div>
      <Opcoes ex={ex} sel={sel} resposta={resposta} escolher={setSel} />
      <Rodape resposta={resposta} pode={!!sel} verificar={() => { const ok = sel === ex.certa; if (auto()) falar(ex.falar, { pinyin: ex.pinyin }); responder(ok, ex.certa, ex.dica); }} continuar={continuar} />
    </div>
  );
}

function Digitar({ ex, resposta, responder, continuar }) {
  const [v, setV] = useState("");
  const verificar = () => responder(pinyinCerto(v, ex.certa), ex.certa);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <Enunciado ex={ex} />
      <input className="input" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" aria-label="Digite o pinyin" placeholder="ex.: ni hao" value={v} disabled={!!resposta}
        onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && v.trim() && !resposta && verificar()} />
      <Rodape h={ex.h} resposta={resposta} pode={!!v.trim()} verificar={verificar} continuar={continuar} />
    </div>
  );
}

function Ordenar({ ex, resposta, responder, continuar }) {
  const [usados, setUsados] = useState([]);
  useEffect(() => { if (ex.auto) falar(ex.falar, { pinyin: ex.pinyin }); }, [ex]);
  const pecas = ex.tokens.map((t, i) => ({ t, i }));
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <Enunciado ex={ex} />
      <div className="linha-resp" aria-label="Sua frase">
        {!usados.length && <span className="dica-vazia">Toque nas peças na ordem certa</span>}
        {usados.map((u) => <button key={u.i} type="button" lang="zh" className="ficha" disabled={!!resposta} aria-label={"Tirar " + u.t} onClick={() => setUsados(usados.filter((x) => x.i !== u.i))}>{u.t}</button>)}
      </div>
      <div className="banco">
        {pecas.map((b) => {
          const usado = usados.some((u) => u.i === b.i);
          return <button key={b.i} type="button" lang="zh" className={"ficha" + (usado ? " vazia" : "")} disabled={!!resposta || usado} onClick={() => { setUsados([...usados, b]); vibrar(8); if (!ex.auto) falar(b.t); }}>{b.t}</button>;
        })}
      </div>
      <Rodape resposta={resposta} pode={usados.length > 0} verificar={() => { if (!ex.auto && auto()) falar(ex.falar, { pinyin: ex.pinyin }); responder(mesmaFrase(usados.map((u) => u.t), ex.certa), ex.resposta, ex.dica); }} continuar={continuar} />
    </div>
  );
}

function Pares({ ex, aoSeguir }) {
  const esq = useMemo(() => [...ex.pares].sort(() => Math.random() - 0.5), [ex]);
  const dir = useMemo(() => [...ex.pares].sort(() => Math.random() - 0.5), [ex]);
  const [a, setA] = useState(null), [b, setB] = useState(null);
  const [feitos, setFeitos] = useState([]), [errou, setErrou] = useState(false), [tremer, setTremer] = useState(false);
  useEffect(() => {
    if (a === null || b === null) return;
    if (a === b) { setFeitos((o) => [...o, a]); setA(null); setB(null); vibrar(12); return; }
    setErrou(true); setTremer(true); vibrar(40);
    const t = setTimeout(() => { setA(null); setB(null); setTremer(false); }, 500);
    return () => clearTimeout(t);
  }, [a, b]);
  useEffect(() => { if (feitos.length === ex.pares.length) { const t = setTimeout(() => aoSeguir(!errou), 400); return () => clearTimeout(t); } }, [feitos]);
  const classe = (base, k, sel) => base + (sel === k ? " sel" : "") + (feitos.includes(k) ? " feito" : "") + (tremer && sel === k ? " tremer" : "");
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <p className="mini centro">{ex.figs ? "Toque num som e depois na figura dele" : "Toque numa palavra e depois no significado dela"}</p>
      <div className={"pares" + (ex.figs ? " figs" : "")}>
        <div>{esq.map((p) => <button key={p.a} type="button" lang={ex.figs ? "zh-Latn" : "zh"} disabled={feitos.includes(p.a) || tremer} className={classe(ex.figs ? "par" : "par hz", p.a, a)} onClick={() => { setA(p.a); falar(p.fala || p.a, { pinyin: p.p }); }}>{p.a}</button>)}</div>
        <div>{dir.map((p) => <button key={p.a} type="button" disabled={feitos.includes(p.a) || tremer} className={classe("par", p.a, b)} onClick={() => setB(p.a)}>{p.fig ? <><Ilustra h={p.fig} className="ilu-p" /><small>{p.b}</small></> : p.b}</button>)}</div>
      </div>
    </div>
  );
}

const ELOGIOS = ["Muito bem!", "太棒了！ Excelente!", "对了！ Isso mesmo!", "Perfeito!", "很好！ Muito bom!"];
/** Telas que ensinam e não valem nota. */
const ENSINAM = { cartao: Cartao, explica: Explica, hanzi: Hanzi, tracar: Tracar, som: SomNovo };
const TELAS = { escolha: Escolha, lacuna: Lacuna, digitar: Digitar, ordenar: Ordenar };

/** frases: texto da lição do livro, para as perguntas de leitura. */
export default function Licao({ exercicios, frases, aoAcertar, aoSair, aoFim }) {
  useVoltar(true, aoSair);
  const [fila, setFila] = useState(exercicios);
  const [i, setI] = useState(0);
  const [resposta, setResposta] = useState(null);
  const conta = useRef({ acertos: 0, erros: 0 });
  const total = exercicios.filter((e) => !ENSINAM[e.tipo]).length;
  const corpo = useRef(null);
  const ex = fila[i];
  useEffect(() => { corpo.current?.scrollTo(0, 0); }, [i]);

  const seguir = () => { setResposta(null); if (i + 1 >= fila.length) aoFim({ ...conta.current, total }); else setI(i + 1); };
  function responder(ok, certa, dica) {
    if (ex.h) aoAcertar(ex.h, ok);
    vibrar(ok ? 20 : 50);
    // Errou de novo na repetição: não conta outra vez, só mostra a resposta.
    if (ok) conta.current.acertos += ex.repetida ? 0 : 1;
    else if (!ex.repetida) { conta.current.erros++; setFila([...fila, { ...ex, opcoes: ex.opcoes && [...ex.opcoes].sort(() => Math.random() - 0.5), repetida: true }]); }
    setResposta({ ok, certa, dica, repetida: ex.repetida, elogio: ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)] });
  }
  const pct = Math.round((i / fila.length) * 100);
  const Exercicio = TELAS[ex.tipo], Ensina = ENSINAM[ex.tipo];
  return createPortal(
    <div className="tela licao" role="dialog" aria-modal="true" aria-label="Exercícios">
      <div className="tela-in">
        <div className="licao-topo">
          <button type="button" className="btn-i" aria-label="Sair da lição" onClick={aoSair}><Icone nome="fechar" /></button>
          <div className="barra" role="progressbar" aria-label="Progresso da lição" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><div style={{ width: pct + "%" }} /></div>
          <span className="licao-n">{i + 1}/{fila.length}</span>
        </div>
        <div className="tela-corpo" ref={corpo}>
          {ex.repetida && <p className="aviso">Vamos tentar esta de novo</p>}
          {Ensina && <Ensina key={i} ex={ex} aoSeguir={seguir} />}
          {ex.tipo === "pares" && <Pares key={i} ex={ex} aoSeguir={(ok) => { conta.current[ok ? "acertos" : "erros"]++; seguir(); }} />}
          {Exercicio && <Exercicio key={i} ex={ex} frases={frases} resposta={resposta} responder={responder} continuar={seguir} />}
        </div>
      </div>
    </div>, document.body);
}
