// Gramática explicada em português: lista por nível, página de cada ponto e exercícios.
import { useEffect, useMemo, useState } from "react";
import { lerFrase, useDados } from "./dados.js";
import { useEstado } from "./store.js";
import { falar } from "./tts.js";
import { exerciciosDeGramatica } from "./exercicios.js";
import { BotaoCartao } from "./Verbete.jsx";
import { Frases, PainelPalavra, useLeitor } from "./Leitor.jsx";
import { Carregando, Estrelas, Icone, Misto, Ouvir, Tela } from "./pecas.jsx";

export function PontoGramatica({ id, aoVoltar, exercitar, trocar }) {
  const d = useDados("gramatica.json"), s = useEstado();
  const i = d ? d.findIndex((x) => x.id === id) : -1, g = d?.[i];
  const frases = useMemo(() => (g ? g.f.map(lerFrase) : []), [g]);
  const leitor = useLeitor(frases);
  leitor.tocarUma = (k) => { leitor.parar(); falar(frases[k].h); };
  // Nos exemplos de gramática a tradução fica sempre à vista.
  const comTraducao = { ...leitor, prefs: { ...leitor.prefs, traducao: true } };
  if (!g) return <Tela titulo="Gramática" aoVoltar={aoVoltar}><Carregando /></Tela>;
  const seg = d[i + 1];
  return (
    <Tela titulo={`Gramática ${g.id}`} aoVoltar={aoVoltar} acoes={<Estrelas n={s.gramatica[g.id]} />}
      rodape={<div className="barra-l"><button type="button" className="btn" onClick={() => exercitar({ onde: "gramatica", id: g.id, exercicios: exerciciosDeGramatica(g) })}>Praticar</button></div>}>
      <PainelPalavra sel={leitor.sel} />
      <h3 className="ponto-t">{g.t}</h3>
      <p className="ponto-z" lang="zh">{g.z}</p>
      <p className="estrutura"><Misto texto={g.e} /></p>
      <div className="explica">{g.x.map((x, k) => <p key={k}><Misto texto={x} /></p>)}</div>
      <section className="bloco"><h3>Exemplos</h3><Frases frases={frases} leitor={comTraducao} /></section>
      {g.a.length > 0 && <section className="atencao"><h3>Atenção</h3>{g.a.map((x, k) => <p key={k}><Misto texto={x} /></p>)}</section>}
      {seg && <button type="button" className="linha baralho" onClick={() => trocar(seg.id)}><span className="baralho-t"><small>Próximo ponto</small><b>{seg.t}</b></span><Icone nome="ir" t={18} /></button>}
    </Tela>
  );
}

const semAcento = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function Gramatica({ abrir }) {
  const d = useDados("gramatica.json"), s = useEstado();
  const [q, setQ] = useState("");
  const [nivel, setNivel] = useState(0);
  useEffect(() => { if (d && !nivel) setNivel((d.find((g) => !s.gramatica[g.id]) || d[0]).n); }, [d]);
  if (!d) return <Carregando />;
  const alvo = semAcento(q.trim());
  const lista = alvo ? d.filter((g) => semAcento([g.t, g.z, g.e, ...g.x].join(" ")).includes(alvo)) : d.filter((g) => g.n === nivel);
  const feitos = d.filter((g) => s.gramatica[g.id]).length;
  return (
    <div>
      <p className="mini">{d.length} pontos explicados em português, do básico ao avançado. {feitos > 0 && `Você já praticou ${feitos}.`}</p>
      <div className="busca"><span aria-hidden="true"><Icone nome="dicionario" t={20} /></span><input type="search" aria-label="Buscar na gramática" placeholder="了, comparação, passado…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {!alvo && <div className="rolagem" role="group" aria-label="Nível">{[1, 2, 3, 4, 5, 6, 7].map((n) => <button type="button" key={n} className={"chip" + (nivel === n ? " on" : "")} aria-pressed={nivel === n} onClick={() => setNivel(n)}>HSK {n === 7 ? "7–9" : n}</button>)}</div>}
      <div className="lista">
        {lista.map((g) => (
          <button type="button" key={g.id} className="linha ponto" onClick={() => abrir(g.id)}>
            <span className="baralho-t"><b>{g.t}</b><small><Estrutura e={g.e} /></small></span><Estrelas n={s.gramatica[g.id]} />
          </button>
        ))}
        {!lista.length && <p className="mini centro">Nada encontrado. Tente a palavra em chinês ou outro termo.</p>}
      </div>
    </div>
  );
}
const Estrutura = ({ e }) => e.split(/([\u3400-\u9fff]+)/).map((x, i) => (i % 2 ? <span key={i} lang="zh">{x}</span> : x));
