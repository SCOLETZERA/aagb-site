// Caderno: copiar um texto à mão, frase por frase, em quadradinhos.
import { useEffect, useMemo, useState } from "react";
import { alinhar, ehHanzi } from "./pinyin.js";
import { pinyinDaFrase } from "./dados.js";
import { cumprir, definir, ganharXP, useEstado } from "./store.js";
import { falar } from "./tts.js";
import Quadro from "./Quadro.jsx";
import { Abas, Icone, Ouvir, Py, Tela, Vazio } from "./pecas.jsx";

/** Caracteres de uma frase com a sílaba de cada um. */
const casas = (f) => f.palavras.flatMap((w) => (alinhar(w.h, w.p) || [...w.h].map((c) => [c, ""])).map(([c, s]) => ({ c, s })));

export default function Caderno({ id, titulo, frases, aoVoltar }) {
  const s = useEstado();
  const [n, setN] = useState(() => Math.min(s.copiadas[id] || 0, frases.length) % frases.length);
  const [modo, setModo] = useState("guia");
  const [pos, setPos] = useState(0), [versao, setVersao] = useState(0);
  const [msg, setMsg] = useState("");
  const [fim, setFim] = useState(false);
  const f = frases[n];
  const cs = useMemo(() => casas(f), [f]);
  const atual = cs[pos];
  const proximo = (de) => { let k = de; while (k < cs.length && !ehHanzi(cs[k].c)) k++; return k; };
  useEffect(() => { setPos(proximo(0)); setMsg(""); falar(f.h); }, [f]);

  function pronto() {
    setTimeout(() => {
      const k = proximo(pos + 1);
      setPos(k);
      if (k >= cs.length) { ganharXP(3); cumprir("escrita"); definir({ copiadas: { ...s.copiadas, [id]: Math.max(s.copiadas[id] || 0, n + 1) } }); setMsg("Frase copiada!"); }
    }, 650);
  }
  const feita = pos >= cs.length;
  return (
    <Tela titulo={<>Caderno · <span lang="zh">{titulo}</span></>} aoVoltar={aoVoltar} className="tela-caderno">
      {fim ? (
        <><Vazio zh="写完">Você copiou o texto inteiro. Leia mais uma vez em voz alta para fixar.</Vazio><button type="button" className="btn" onClick={aoVoltar}>Concluir</button></>
      ) : (
        <>
          <div className="caderno-topo"><span className="mini">Frase {n + 1} de {frases.length}</span><Ouvir texto={f.h} /></div>
          <div className="casas" lang="zh">
            {cs.map((x, i) => (ehHanzi(x.c)
              ? <button type="button" key={i} className={"casa" + (i === pos ? " atual" : "") + (i < pos ? " feita" : "")} onClick={() => setPos(i)} aria-label={`Escrever ${x.c}`}><Py p={x.s} /><span>{i < pos || modo === "guia" ? x.c : ""}</span></button>
              : <span key={i} className="casa solta">{x.c}</span>))}
          </div>
          <p className="caderno-pt">{f.t}</p>
          {!feita && atual ? <Quadro key={pos} c={atual.c} modo={modo} versao={versao} aoAvisar={setMsg} aoCompletar={pronto} aoCarregar={(t) => { if (!t) setMsg("Copie este no papel e siga em frente."); }} /> : <p className="caderno-ok"><Icone nome="check" t={40} /></p>}
          <p className="msg-q" role="status" aria-live="polite">{msg}</p>
          {feita ? <button type="button" className="btn" onClick={() => (n + 1 < frases.length ? setN(n + 1) : setFim(true))}>{n + 1 < frases.length ? "Próxima frase" : "Terminar"}</button> : (
            <>
              <Abas rotulo="Modo de cópia" abas={[["guia", "Com contorno"], ["memoria", "De memória"]]} atual={modo} trocar={(m) => { setModo(m); setVersao(versao + 1); }} />
              <div className="chips centro-c"><button type="button" className="chip" onClick={() => setVersao(versao + 1)}>Recomeçar</button><button type="button" className="chip" onClick={() => setPos(proximo(pos + 1))}>Pular</button></div>
            </>
          )}
          <p className="mini centro">{pinyinDaFrase(f)}</p>
        </>
      )}
    </Tela>
  );
}
