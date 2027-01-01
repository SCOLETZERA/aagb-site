// "Como lembrar": o desenho, as peças pintadas, a origem e o truque de cada caractere.
import { useEffect, useMemo, useState } from "react";
import { FIGURAS } from "./figuras.js";
import { tracosDe } from "./Quadro.jsx";
import { useDados } from "./dados.js";
import { resumo, useCaracteres, useDicionario, verbete } from "./dicionario.js";
import { RADICAIS } from "./radicais.js";
import { ehHanzi, soLetras } from "./pinyin.js";
import { ComZh, Icone } from "./pecas.jsx";

/** Os traços de um caractere, cada peça de uma cor. pecas: [[peça, nome, [traços]], ...] */
export function Tracos({ c, pecas = [] }) {
  const [d, setD] = useState(null);
  useEffect(() => { let vivo = true; setD(null); tracosDe(c).then((x) => vivo && setD(x.strokes)).catch(() => vivo && setD([])); return () => { vivo = false; }; }, [c]);
  const cor = (i) => pecas.findIndex((p) => p[2].includes(i));
  if (d && !d.length) return <text x="512" y="800" textAnchor="middle" fontSize="820" lang="zh" fill="currentColor">{c}</text>;
  return <g transform="scale(1,-1) translate(0,-900)">{(d || []).map((x, i) => <path key={i} d={x} fill={cor(i) < 0 ? "currentColor" : `var(--p${(cor(i) % 4) + 1})`} />)}</g>;
}
export const Pintado = ({ c, pecas, className = "pintado" }) => <svg viewBox="0 0 1024 1024" className={className} role="img" aria-label={c}><Tracos c={c} pecas={pecas} /></svg>;

export const temFigura = (c) => !!FIGURAS[c];
/** O desenho atrás do caractere. fase: desenho | ambos | caractere. */
export function Figura({ c, fase = "ambos", nome = "", className = "" }) {
  const dentro = useMemo(() => ({ __html: FIGURAS[c] || "" }), [c]);
  return (
    <svg viewBox="0 0 1024 1024" className={`fig-q f-${fase} ${className}`} role="img" aria-label={fase === "desenho" ? `Desenho: ${nome}` : `${c}: ${nome}`}>
      <g className="fig-d" dangerouslySetInnerHTML={dentro} />
      {fase !== "desenho" && <g className="fig-c"><Tracos c={c} /></g>}
    </svg>
  );
}

/** Mostra o desenho, depois o caractere por cima. O botão volta ao desenho. */
export function DesenhoVira({ c, nome }) {
  const [fase, setFase] = useState("desenho");
  useEffect(() => { if (fase !== "desenho") return; const t = setTimeout(() => setFase("ambos"), 1500); return () => clearTimeout(t); }, [fase]);
  return (
    <div className="vira">
      <Figura c={c} nome={nome} fase={fase} />
      <div className="vira-b" role="group" aria-label="O que mostrar">
        {[["desenho", "Desenho"], ["ambos", "Juntos"], ["caractere", "Caractere"]].map(([f, n]) => <button type="button" key={f} aria-pressed={fase === f} className={"chip" + (fase === f ? " on" : "")} onClick={() => setFase(f)}>{n}</button>)}
      </div>
    </div>
  );
}

const Pecas = ({ pecas, cores }) => (
  <p className="pecas">{pecas.map(([g, nome], i) => <span key={i} className="peca"><b lang="zh" style={cores ? { color: `var(--p${(i % 4) + 1})` } : undefined}>{g}</b> {nome}</span>)}</p>
);

/** Para os caracteres sem explicação escrita: as peças, com o nome de cada uma, e a que tem o mesmo som. */
function PecasDoDicionario({ c, p }) {
  const m = useCaracteres(), pronto = useDicionario();
  const d = m?.get(c);
  if (!d || d.partes.length < 2 || !pronto) return null;
  const lista = d.partes.map((x) => {
    const r = RADICAIS.find((y) => y.formas.some((f) => f.c === x)), v = verbete(x);
    return { x, nome: r ? r.nome : v?.pt ? resumo(v).split(/[;(]/)[0].trim() : "", som: !!p && !!v && soLetras(v.p) === soLetras(p) ? v.p : "" };
  });
  if (!lista.some((y) => y.nome)) return null;
  const som = lista.find((y) => y.som);
  return (
    <>
      <Pecas pecas={lista.map((y) => [y.x, y.nome])} />
      {som && <p className="mem-t"><ComZh texto={`${som.x} se lê ${som.som}: a peça ajuda a lembrar do som.`} /></p>}
    </>
  );
}

/** mostrar: também desenha o caractere grande, com as peças pintadas. */
function DoCaractere({ c, p, dados, mostrar }) {
  const x = dados[c];
  if (!x) return <div className="mem"><div>{mostrar && <b className="mem-so" lang="zh">{c}</b>}<PecasDoDicionario c={c} p={p} /></div></div>;
  const [pecas, origem, truque] = x;
  return (
    <div className="mem">
      {mostrar && (temFigura(c) ? <Figura c={c} className="mini-f" /> : <Pintado c={c} pecas={pecas} />)}
      <div>
        {pecas.length > 0 && <Pecas pecas={pecas} cores />}
        {origem && <p className="mem-t"><b>Origem:</b> <ComZh texto={origem} /></p>}
        {truque && <p className="mem-t"><b>Dica:</b> <ComZh texto={truque} /></p>}
      </div>
    </div>
  );
}

/** As explicações de todos os caracteres de uma palavra. titulo="" tira o título. */
export function ComoLembrar({ h, p = "", titulo = "Como lembrar", mostrar = true, soEscritas = false }) {
  const dados = useDados("memoria.json");
  const cs = [...new Set([...h].filter(ehHanzi))], silabas = p.trim().split(/\s+/);
  if (!dados || !cs.length || (soEscritas && !cs.some((c) => dados[c]))) return null;
  return (
    <section className="como">
      {titulo && <h3><Icone nome="brilho" t={18} /> {titulo}</h3>}
      {cs.filter((c) => !soEscritas || dados[c]).map((c) => <DoCaractere key={c} c={c} p={silabas.length === [...h].length ? silabas[[...h].indexOf(c)] : ""} dados={dados} mostrar={mostrar} />)}
    </section>
  );
}

/** Ajuda curta depois de um erro. */
export function Lembrete({ h }) {
  const dados = useDados("memoria.json");
  const c = h && [...h].filter(ehHanzi);
  if (!dados || !c || c.length > 2) return null;
  const l = [...new Set(c)].filter((x) => dados[x]).map((x) => [x, dados[x][2] || dados[x][1]]);
  return l.map(([x, t]) => <p key={x} className="fb-dica"><b lang="zh">{x}</b> <ComZh texto={t} /></p>);
}
