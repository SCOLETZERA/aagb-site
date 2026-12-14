import { useEffect, useMemo, useRef, useState } from "react";
import { falar } from "./tts.js";
import { normPinyin } from "./exercicios.js";

function Cartao({ ex, onNext }) {
  useEffect(() => { falar(ex.h); }, [ex]);
  return (
    <div className="ex">
      <p className="ex-titulo">Palavra nova</p>
      <div className="cartao-novo">
        <div className="hanzi-gg">{ex.h}</div>
        <div className="pinyin">{ex.p}</div>
        <div className="trad">{ex.t}</div>
        <button className="btn-ghost" onClick={() => falar(ex.h)}>🔊 Ouvir</button>
      </div>
      <div className="rodape"><button className="btn" onClick={() => onNext(true, true)}>Continuar</button></div>
    </div>
  );
}

function Rodape({ resposta, onVerificar, onContinuar, desativado }) {
  if (!resposta)
    return <div className="rodape"><button className="btn" disabled={desativado} onClick={onVerificar}>Verificar</button></div>;
  return (
    <div className={"rodape fb " + (resposta.ok ? "ok" : "err")}>
      <div className="fb-msg">{resposta.ok ? "✅ " + resposta.elogio : "❌ Resposta: " + resposta.certa}</div>
      {resposta.dica && <div className="fb-dica">{resposta.dica}</div>}
      <button className={"btn " + (resposta.ok ? "" : "btn-err")} onClick={onContinuar}>Continuar</button>
    </div>
  );
}

function Escolha({ ex, resposta, onResp, onContinuar }) {
  const [sel, setSel] = useState(null);
  useEffect(() => { if (ex.auto) falar(ex.falar); }, [ex]);
  const verificar = () => onResp(sel === ex.certa, ex.certa, ex.dica);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="enunciado" onClick={() => ex.falar && falar(ex.falar)}>
        <div className={ex.destaque === "🔊" ? "som" : ex.grande ? "grande-pt" : "hanzi-g"}>{ex.destaque}</div>
        {ex.sub && <div className="pinyin">{ex.sub}</div>}
      </div>
      <div className="opcoes">
        {ex.opcoes.map((o) => (
          <button key={o} disabled={!!resposta}
            className={"opcao" + (sel === o ? " sel" : "") + (resposta && o === ex.certa ? " certa" : "") + (resposta && sel === o && o !== ex.certa ? " errada" : "")}
            onClick={() => { setSel(o); if (ex.tipo === "escolha" && /[一-鿿]/.test(o) && o.length < 8) falar(o); }}>{o}</button>
        ))}
      </div>
      <Rodape resposta={resposta} desativado={!sel} onVerificar={verificar} onContinuar={onContinuar} />
    </div>
  );
}

function Digitar({ ex, resposta, onResp, onContinuar }) {
  const [v, setV] = useState("");
  const verificar = () => onResp(normPinyin(v) === normPinyin(ex.certa), ex.certa);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="enunciado" onClick={() => falar(ex.falar)}>
        <div className="hanzi-g">{ex.destaque}</div>
        <div className="trad">{ex.sub}</div>
      </div>
      <input className="input" autoCapitalize="off" autoCorrect="off" placeholder="ex.: ni hao" value={v} disabled={!!resposta}
        onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && v && !resposta && verificar()} />
      <Rodape resposta={resposta} desativado={!v.trim()} onVerificar={verificar} onContinuar={onContinuar} />
    </div>
  );
}

function Ordenar({ ex, resposta, onResp, onContinuar }) {
  const [usados, setUsados] = useState([]);
  useEffect(() => { if (ex.auto) falar(ex.falar); }, [ex]);
  const banco = ex.tokens.map((t, i) => ({ t, i }));
  const verificar = () => onResp(usados.map((u) => u.t).join("|") === ex.certa.join("|"), ex.resposta);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="enunciado" onClick={() => ex.falar && falar(ex.falar)}>
        <div className={ex.destaque === "🔊" ? "som" : "grande-pt"}>{ex.destaque}</div>
      </div>
      <div className="linha-resp">
        {usados.map((u) => (
          <button key={u.i} className="ficha" disabled={!!resposta} onClick={() => setUsados(usados.filter((x) => x.i !== u.i))}>{u.t}</button>
        ))}
      </div>
      <div className="banco">
        {banco.map((b) => (
          <button key={b.i} className={"ficha" + (usados.some((u) => u.i === b.i) ? " vazia" : "")} disabled={!!resposta || usados.some((u) => u.i === b.i)}
            onClick={() => { setUsados([...usados, b]); falar(b.t); }}>{b.t}</button>
        ))}
      </div>
      <Rodape resposta={resposta} desativado={usados.length === 0} onVerificar={verificar} onContinuar={onContinuar} />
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
    if (a === b) { setOk((o) => [...o, a]); setA(null); setB(null); }
    else { setErro(true); setTremer(true); setTimeout(() => { setA(null); setB(null); setTremer(false); }, 500); }
  }, [a, b]);
  useEffect(() => { if (ok.length === ex.pares.length) setTimeout(() => onNext(!erro, false), 350); }, [ok]);
  return (
    <div className="ex">
      <p className="ex-titulo">{ex.titulo}</p>
      <div className="pares">
        <div>{esq.map((p) => <button key={p.a} disabled={ok.includes(p.a)} className={"par hz" + (a === p.a ? " sel" : "") + (ok.includes(p.a) ? " feito" : "") + (tremer && a === p.a ? " tremer" : "")} onClick={() => { setA(p.a); falar(p.a); }}>{p.a}</button>)}</div>
        <div>{dir.map((p) => <button key={p.a} disabled={ok.includes(p.a)} className={"par" + (b === p.a ? " sel" : "") + (ok.includes(p.a) ? " feito" : "") + (tremer && b === p.a ? " tremer" : "")} onClick={() => setB(p.a)}>{p.b}</button>)}</div>
      </div>
    </div>
  );
}

// ex: lista de exercícios; modo: "licao" (vidas) | "teste" | "treino"
export default function Licao({ exercicios, modo, vidas, onPerderVida, onAcerto, onSair, onFim }) {
  const [fila, setFila] = useState(exercicios);
  const [i, setI] = useState(0);
  const [resposta, setResposta] = useState(null);
  const [acertos, setAcertos] = useState(0);
  const [erros, setErros] = useState(0);
  const total = useRef(exercicios.filter((e) => e.tipo !== "cartao").length);
  const ex = fila[i];
  const elogios = ["Muito bem!", "太棒了!", "加油!", "Perfeito!", "很好!"];

  useEffect(() => { if (modo === "licao" && vidas <= 0) onFim({ semVidas: true, acertos, erros, total: total.current }); }, [vidas]);

  function registrar(ok, certa, dica) {
    if (ex.h) onAcerto(ex.h, ok);
    if (ok) setAcertos((a) => a + 1); else {
      setErros((e) => e + 1);
      if (modo === "licao") onPerderVida();
      setFila((f) => [...f, { ...ex, opcoes: ex.opcoes && [...ex.opcoes].sort(() => Math.random() - 0.5), repetida: true }]);
    }
    setResposta({ ok, certa, dica, elogio: elogios[Math.floor(Math.random() * elogios.length)] });
  }
  function proximo() {
    setResposta(null);
    if (i + 1 >= fila.length) onFim({ acertos, erros, total: total.current });
    else setI(i + 1);
  }
  const pct = Math.round((i / fila.length) * 100);
  const props = { key: i + "-" + fila.length, ex, resposta, onResp: registrar, onContinuar: proximo };

  return (
    <div className="licao">
      <div className="licao-topo">
        <button className="x" onClick={onSair}>✕</button>
        <div className="barra"><div style={{ width: pct + "%" }} /></div>
        {modo === "licao" ? <div className="vidas">❤️ {vidas}</div> : <div className="vidas">{modo === "teste" ? "📜" : "🌸"}</div>}
      </div>
      {ex.repetida && <div className="aviso">Vamos tentar de novo — a prática leva à perfeição</div>}
      {ex.tipo === "cartao" && <Cartao key={i} ex={ex} onNext={() => { if (i + 1 >= fila.length) onFim({ acertos, erros, total: total.current }); else setI(i + 1); }} />}
      {ex.tipo === "escolha" && <Escolha {...props} />}
      {ex.tipo === "digitar" && <Digitar {...props} />}
      {ex.tipo === "ordenar" && <Ordenar {...props} />}
      {ex.tipo === "pares" && <Pares key={i} ex={ex} onNext={(ok) => { if (!ok) setErros((e) => e + 1); else setAcertos((a) => a + 1); if (!ok && modo === "licao") onPerderVida(); if (i + 1 >= fila.length) onFim({ acertos: acertos + (ok ? 1 : 0), erros: erros + (ok ? 0 : 1), total: total.current }); else setI(i + 1); }} />}
    </div>
  );
}
