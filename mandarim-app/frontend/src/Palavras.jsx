// Minhas palavras: tudo o que já apareceu nas aulas, com a força de cada uma, e o treino das mais fracas.
import { useMemo, useState } from "react";
import { palavrasAprendidas } from "./progresso.js";
import { useEstado } from "./store.js";
import { semTom } from "./pinyin.js";
import { abrirVerbete } from "./abertos.js";
import { Hz, Ouvir, Py, Tela, Vazio } from "./pecas.jsx";

const plano = (x) => semTom(x).normalize("NFD").replace(/[\u0300-\u036f\s]/g, "");

export default function Palavras({ aoVoltar, treinar }) {
  const s = useEstado();
  const [q, setQ] = useState(""), [lim, setLim] = useState(60);
  const ap = useMemo(() => palavrasAprendidas(s), [s.feitas, s.sabidas]);
  const fracas = useMemo(() => [...ap].sort((a, b) => (s.forca[a.h] || 0) - (s.forca[b.h] || 0)), [ap, s.forca]);
  const alvo = plano(q);
  const todas = fracas.filter((w) => !alvo || w.h.includes(q.trim()) || plano(w.p).includes(alvo) || plano(w.t).includes(alvo));
  return (
    <Tela titulo="Minhas palavras" aoVoltar={aoVoltar}>
      {ap.length < 5 ? <Vazio zh="词">Complete a primeira lição da trilha: as palavras que você aprender aparecem aqui.</Vazio> : (
        <>
          <section className="cartao cta"><div><span className="mini">{ap.length} palavras aprendidas</span><h3>Treinar as mais fracas</h3></div><button type="button" className="btn pequeno" onClick={() => treinar(fracas)}>Treinar</button></section>
          <input className="input" type="search" aria-label="Buscar nas minhas palavras" placeholder="Chinês, pinyin ou português" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="lista">
            {todas.slice(0, lim).map((w) => (
              <div key={w.h} className="linha">
                <button type="button" className="linha-abre" onClick={() => abrirVerbete(w.h, w.p)}><span className="linha-topo"><Hz h={w.h} p={w.p} className="linha-hz" /><Py p={w.p} /></span><span className="linha-pt">{w.t}</span></button>
                <span className="forca" role="img" aria-label={`Força ${s.forca[w.h] || 0} de 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= (s.forca[w.h] || 0) ? "on" : ""} />)}</span>
                <Ouvir texto={w.h} pinyin={w.p} />
              </div>
            ))}
          </div>
          {!todas.length && <p className="mini centro">Nada encontrado.</p>}
          {todas.length > lim && <button type="button" className="btn-ghost cheio" onClick={() => setLim(lim + 100)}>Mostrar mais ({todas.length - lim})</button>}
        </>
      )}
    </Tela>
  );
}
