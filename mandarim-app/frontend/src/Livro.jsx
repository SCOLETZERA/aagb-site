// Livro: lições por nível, cada uma com texto, guia de estudo, vocabulário e exercícios (leitura, gramática e audição).
import { useEffect, useMemo, useState } from "react";
import { lerFrase, useDados } from "./dados.js";
import { useEstado } from "./store.js";
import { falar } from "./tts.js";
import { exerciciosDaLicao, palavrasDaLicao } from "./exercicios.js";
import { BarraLeitura, Frases, PainelPalavra, useLeitor, Vocabulario } from "./Leitor.jsx";
import Caderno from "./Caderno.jsx";
import { Abas, Carregando, Estrelas, Icone, Misto, Tela } from "./pecas.jsx";

const PARTES_EX = [["leitura", "Leitura", "Perguntas sobre o texto", "读"], ["gramatica", "Gramática", "Complete e monte frases", "文"], ["audicao", "Audição", "Ouça e escolha", "听"]];

export function TelaLicao({ id, aoVoltar, exercitar, abrirGramatica, trocar }) {
  const d = useDados("livro.json"), gr = useDados("gramatica.json"), s = useEstado();
  const i = d ? d.findIndex((x) => x.id === id) : -1, l = d?.[i];
  const frases = useMemo(() => (l ? l.x.map(lerFrase) : []), [l]);
  const palavras = useMemo(() => (l ? palavrasDaLicao(d, i) : []), [l]);
  const leitor = useLeitor(frases);
  leitor.tocarUma = (k) => { leitor.parar(); falar(frases[k].h, { ritmo: s.prefs.ritmo }); };
  const [aba, setAba] = useState("texto");
  const [caderno, setCaderno] = useState(false);
  useEffect(() => { setAba("texto"); }, [id]);
  if (!l) return <Tela titulo="Livro" aoVoltar={aoVoltar}><Carregando /></Tela>;
  const seg = d[i + 1];
  const fazer = (parte) => exercitar({ onde: "livro", id: l.id, parte, frases, exercicios: exerciciosDaLicao(l, parte) });
  return (
    <Tela titulo={<span lang="zh">{l.z}</span>} aoVoltar={aoVoltar} acoes={<Estrelas n={s.livro[l.id]} />} className="tela-leitor" rodape={aba === "texto" ? <BarraLeitura leitor={leitor} tocar={() => leitor.tocar()} /> : null}>
      <div className="leitura-cab"><p className="leitura-t">{l.t}</p><p className="mini">{l.o}</p></div>
      <Abas rotulo="Partes da lição" abas={[["texto", "Texto"], ["guia", "Guia"], ["vocab", "Palavras"], ["ex", "Exercícios"]]} atual={aba} trocar={(x) => { leitor.parar(); setAba(x); }} />
      {aba === "texto" && (
        <>
          <PainelPalavra sel={leitor.sel} />
          <p className="cena">{l.c}</p>
          <Frases frases={frases} leitor={leitor} nomes />
          <div className="acoes"><button type="button" className="btn-c" onClick={() => { leitor.parar(); setCaderno(true); }}><Icone nome="escrever" /><span>Copiar no caderno</span></button><button type="button" className="btn-c" onClick={() => { leitor.parar(); setAba("guia"); }}><Icone nome="ir" /><span>Ver o guia</span></button></div>
        </>
      )}
      {aba === "guia" && (
        <>
          <section className="cartao"><h3>Notas da lição</h3><ul className="notas-l">{l.e.map((x, k) => <li key={k}><Misto texto={x} /></li>)}</ul></section>
          {l.g.length > 0 && <section className="bloco"><h3>Gramática desta lição</h3><div className="lista">{l.g.map((g) => { const p = gr?.find((x) => x.id === g); return p && <button type="button" key={g} className="linha ponto" onClick={() => abrirGramatica(g)}><span className="baralho-t"><b>{p.t}</b><small><Misto texto={p.e} /></small></span><Icone nome="ir" t={18} /></button>; })}</div></section>}
          <section className="cartao">
            <h3>Como estudar esta lição</h3>
            <ol className="passos"><li>Ouça o texto sem ler. Tente pegar palavras soltas.</li><li>Leia com o pinyin e toque no que não conhece.</li><li>Esconda o pinyin (拼) e leia em voz alta junto com a voz.</li><li>Copie o texto no caderno.</li><li>Faça os exercícios e guarde as palavras nos cartões.</li></ol>
          </section>
        </>
      )}
      {aba === "vocab" && (palavras.length ? <><p className="mini">{palavras.length} {palavras.length === 1 ? "palavra nova" : "palavras novas"} nesta lição</p><Vocabulario v={palavras} /></> : <p className="mini">Esta lição não traz palavras novas do nível. Toque em qualquer palavra do texto para ver o significado.</p>)}
      {aba === "ex" && (
        <>
          <div className="lista">{PARTES_EX.map(([p, nome, desc, zh]) => <button type="button" key={p} className="linha baralho" onClick={() => fazer(p)}><span className="selo" lang="zh">{zh}</span><span className="baralho-t"><b>{nome}</b><small>{desc}</small></span>{s.livro[`${l.id}/${p}`] ? <Estrelas n={s.livro[`${l.id}/${p}`]} /> : <Icone nome="ir" t={18} />}</button>)}</div>
          <p className="mini">Faça os três, um de cada vez ou todos juntos, para concluir a lição.</p>
          <button type="button" className="btn" onClick={() => fazer("tudo")}>Fazer todos juntos</button>
          {s.livro[l.id] && seg && <button type="button" className="btn-ghost cheio" onClick={() => trocar(seg.id)}>Próxima lição: {seg.t}</button>}
        </>
      )}
      {caderno && <Caderno id={"livro-" + l.id} titulo={l.z} frases={frases} aoVoltar={() => setCaderno(false)} />}
    </Tela>
  );
}

export default function Livro({ abrir }) {
  const d = useDados("livro.json"), s = useEstado();
  const [nivel, setNivel] = useState(0);
  const prox = d?.find((l) => !s.livro[l.id]);
  useEffect(() => { if (d && !nivel) setNivel((prox || d[0]).n); }, [d]);
  if (!d) return <Carregando />;
  const lista = d.filter((l) => l.n === nivel), feitas = lista.filter((l) => s.livro[l.id]).length;
  return (
    <div>
      <p className="mini">Uma lição por vez, na ordem: texto curto com áudio, guia de estudo e exercícios de leitura, gramática e audição.</p>
      <div className="rolagem" role="group" aria-label="Nível">{[1, 2, 3, 4, 5, 6, 7].map((n) => <button type="button" key={n} className={"chip" + (nivel === n ? " on" : "")} aria-pressed={nivel === n} onClick={() => setNivel(n)}>HSK {n === 7 ? "7–9" : n}</button>)}</div>
      <div className="barra-n"><div className="barra"><div style={{ width: (feitas / Math.max(1, lista.length)) * 100 + "%" }} /></div><span className="mini">{feitas}/{lista.length}</span></div>
      <div className="lista">
        {lista.map((l, i) => (
          <button type="button" key={l.id} className={"linha licao-l" + (prox?.id === l.id ? " proxima" : "")} onClick={() => abrir(l.id)}>
            <span className="num">{i + 1}</span>
            <span className="baralho-t"><b lang="zh">{l.z}</b><span>{l.t}</span><small>{l.o}</small></span>
            <Estrelas n={s.livro[l.id]} />
          </button>
        ))}
      </div>
    </div>
  );
}
