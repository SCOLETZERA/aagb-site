import { useEffect, useMemo, useRef, useState } from "react";
import { falar } from "./tts.js";
import { normPinyin } from "./exercicios.js";
import { ler, vibrar } from "./store.js";

const auto = () => ler().prefs.auto;

function BotoesSom({ texto }) {
  return (
    <div className="sons">
      <button className="btn-som" aria-label="Ouvir" onClick={() => falar(texto)}>🔊 Ouvir</button>
      <button className="btn-som" aria-label="Ouvir devagar" onClick={() => falar(texto, { lento: true })}>🐢 Devagar</button>
    </div>
  );
}

function Cartao({ ex, onNext }) {
  useEffect(() => { if (auto()) falar(ex.h); }, [ex]);
  return (
    <div className="ex">
      <p className="ex-titulo">Palavra nova ✨</p>
      <div className="cartao-novo pop">
        <div className="hanzi-gg" lang="zh">{ex.h}</div>
        <div className="pinyin">{ex.p}</div>
        <div className="trad">{ex.t}</div>
        <BotoesSom texto={ex.h} />
      </div>
      <div className="rodape"><button className="btn" onClick={() => onNext()}>Entendi</button></div>
    </div>
  );
}

function Rodape({ resposta, onVerificar, onContinuar, desativado }) {
  if (!resposta)
    return <div className="rodape"><button className="btn" disabled={desativado} onClick={onVerificar}>Verificar</button></div>;
  return (
    <div className={"rodape fb " + (resposta.ok ? "ok" : "err")} role="status" aria-live="polite">
      <div className="fb-msg">{resposta.ok ? "✅ " + resposta.elogio : "💭 Quase! Resposta: " + resposta.certa}</div>
      {resposta.dica && <div className="fb-dica">{resposta.dica}</div>}
      {!resposta.ok && <div className="fb-dica">Esta pergunta volta no fim — errar faz parte de aprender.</div>}
      <button className="btn" autoFocus onClick={onContinuar}>Continuar</button>
    </div>
  );
}

function Escolha({ ex, resposta, onResp, onContinuar }) {
  const [sel, setSel] = useState(null);
  useEffect(() => { if (ex.auto && auto()) falar(ex.falar); }, [ex]);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="enunciado">
        <div lang="zh" className={ex.destaque === "🔊" ? "som" : ex.grande ? "grande-pt" : "hanzi-g"}>{ex.destaque}</div>
        {ex.sub && <div className="pinyin">{ex.sub}</div>}
        {ex.falar && <BotoesSom texto={ex.falar} />}
      </div>
      <div className="opcoes" role="radiogroup">
        {ex.opcoes.map((o) => (
          <button key={o} role="radio" aria-checked={sel === o} disabled={!!resposta}
            className={"opcao" + (sel === o ? " sel" : "") + (resposta && o === ex.certa ? " certa" : "") + (resposta && sel === o && o !== ex.certa ? " errada" : "")}
            onClick={() => { setSel(o); vibrar(8); if (/[一-鿿]/.test(o) && o.length < 8) falar(o); }}>{o}</button>
        ))}
      </div>
      <Rodape resposta={resposta} desativado={!sel} onVerificar={() => onResp(sel === ex.certa, ex.certa, ex.dica)} onContinuar={onContinuar} />
    </div>
  );
}

function Digitar({ ex, resposta, onResp, onContinuar }) {
  const [v, setV] = useState("");
  const verificar = () => onResp(normPinyin(v) === normPinyin(ex.certa), ex.certa);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="enunciado">
        <div lang="zh" className="hanzi-g">{ex.destaque}</div>
        <div className="trad">{ex.sub}</div>
        <BotoesSom texto={ex.falar} />
      </div>
      <input className="input" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" aria-label="Digite o pinyin" placeholder="ex.: ni hao" value={v} disabled={!!resposta}
        onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && v && !resposta && verificar()} />
      <Rodape resposta={resposta} desativado={!v.trim()} onVerificar={verificar} onContinuar={onContinuar} />
    </div>
  );
}

function Ordenar({ ex, resposta, onResp, onContinuar }) {
  const [usados, setUsados] = useState([]);
  useEffect(() => { if (ex.auto && auto()) falar(ex.falar); }, [ex]);
  const banco = ex.tokens.map((t, i) => ({ t, i }));
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="enunciado">
        <div className={ex.destaque === "🔊" ? "som" : "grande-pt"}>{ex.destaque}</div>
        {ex.falar && <BotoesSom texto={ex.falar} />}
      </div>
      <div className="linha-resp" aria-label="Sua frase">
        {usados.length === 0 && <span className="dica-vazia">Toque nas peças abaixo na ordem certa</span>}
        {usados.map((u) => (
          <button key={u.i} lang="zh" className="ficha" disabled={!!resposta} aria-label={"Remover " + u.t} onClick={() => setUsados(usados.filter((x) => x.i !== u.i))}>{u.t}</button>
        ))}
      </div>
      <div className="banco">
        {banco.map((b) => {
          const usado = usados.some((u) => u.i === b.i);
          return <button key={b.i} lang="zh" className={"ficha" + (usado ? " vazia" : "")} disabled={!!resposta || usado}
            onClick={() => { setUsados([...usados, b]); vibrar(8); falar(b.t); }}>{b.t}</button>;
        })}
      </div>
      <Rodape resposta={resposta} desativado={usados.length === 0} onVerificar={() => onResp(usados.map((u) => u.t).join("|") === ex.certa.join("|"), ex.resposta)} onContinuar={onContinuar} />
    </div>
  );
}

function Pares({ ex, onNext }) {
  const esq = useMemo(() => [...ex.pares].sort(() => Math.random() - 0.5), [ex]);
  const dir = useMemo(() => [...ex.pares].sort(() => Math.random() - 0.5), [ex]);
  const [a, setA] = useState(null), [b, setB] = useState(null);
  const [ok, setOk] = useState([]), [erro, setErro] = useState(false), [tremer, setTremer] = useState(false);
  useEffect(() => {
    if (a === null || b === null) return;
    if (a === b) { setOk((o) => [...o, a]); setA(null); setB(null); vibrar(12); }
    else { setErro(true); setTremer(true); vibrar(40); setTimeout(() => { setA(null); setB(null); setTremer(false); }, 500); }
  }, [a, b]);
  useEffect(() => { if (ok.length === ex.pares.length) setTimeout(() => onNext(!erro), 400); }, [ok]);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <p className="mini centro">Toque em um caractere e depois no significado</p>
      <div className="pares">
        <div>{esq.map((p) => <button key={p.a} lang="zh" disabled={ok.includes(p.a)} className={"par hz" + (a === p.a ? " sel" : "") + (ok.includes(p.a) ? " feito" : "") + (tremer && a === p.a ? " tremer" : "")} onClick={() => { setA(p.a); falar(p.a); }}>{p.a}</button>)}</div>
        <div>{dir.map((p) => <button key={p.a} disabled={ok.includes(p.a)} className={"par" + (b === p.a ? " sel" : "") + (ok.includes(p.a) ? " feito" : "") + (tremer && b === p.a ? " tremer" : "")} onClick={() => setB(p.a)}>{p.b}</button>)}</div>
      </div>
    </div>
  );
}

// modo: "licao" | "teste" | "treino" — vidas infinitas: erros só repetem a pergunta no fim.
export default function Licao({ exercicios, modo, onAcerto, onSair, onFim }) {
  const [fila, setFila] = useState(exercicios);
  const [i, setI] = useState(0);
  const [resposta, setResposta] = useState(null);
  const [acertos, setAcertos] = useState(0);
  const [erros, setErros] = useState(0);
  const total = useRef(exercicios.filter((e) => e.tipo !== "cartao").length);
  const ex = fila[i];
  useEffect(() => { window.scrollTo(0, 0); }, [i]);
  const elogios = ["Muito bem!", "太棒了!", "加油!", "Perfeito!", "很好!"];

  const terminar = (a, e) => onFim({ acertos: a, erros: e, total: total.current });
  function registrar(ok, certa, dica) {
    if (ex.h) onAcerto(ex.h, ok);
    vibrar(ok ? 20 : 50);
    if (ok) setAcertos((a) => a + 1); else {
      setErros((e) => e + 1);
      if (!ex.repetida) setFila((f) => [...f, { ...ex, opcoes: ex.opcoes && [...ex.opcoes].sort(() => Math.random() - 0.5), repetida: true }]);
    }
    setResposta({ ok, certa, dica, elogio: elogios[Math.floor(Math.random() * elogios.length)] });
  }
  function proximo() {
    setResposta(null);
    if (i + 1 >= fila.length) terminar(acertos, erros); else setI(i + 1);
  }
  const pct = Math.round((i / fila.length) * 100);
  const props = { ex, resposta, onResp: registrar, onContinuar: proximo };

  return (
    <div className="shell"><div className="janela licao">
      <div className="licao-topo">
        <button className="x" aria-label="Sair da lição" onClick={onSair}>✕</button>
        <div className="barra" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><div style={{ width: pct + "%" }} /></div>
        <div className="vidas">{modo === "teste" ? "📜" : "🌸"}</div>
      </div>
      {ex.repetida && <div className="aviso">Vamos tentar de novo — é assim que a memória se firma 🌱</div>}
      {ex.tipo === "cartao" && <Cartao key={i} ex={ex} onNext={() => { if (i + 1 >= fila.length) terminar(acertos, erros); else setI(i + 1); }} />}
      {ex.tipo === "escolha" && <Escolha key={i + "-" + fila.length} {...props} />}
      {ex.tipo === "digitar" && <Digitar key={i + "-" + fila.length} {...props} />}
      {ex.tipo === "ordenar" && <Ordenar key={i + "-" + fila.length} {...props} />}
      {ex.tipo === "pares" && <Pares key={i} ex={ex} onNext={(ok) => { const a = acertos + (ok ? 1 : 0), e = erros + (ok ? 0 : 1); setAcertos(a); setErros(e); if (i + 1 >= fila.length) terminar(a, e); else setI(i + 1); }} />}
    </div></div>
  );
}
