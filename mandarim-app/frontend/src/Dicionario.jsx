// Busca no dicionário: teclado, desenho, radical ou voz.
import { useEffect, useMemo, useState } from "react";
import { buscar, resumo, useCaracteres, useDicionario, verbete, verbetes } from "./dicionario.js";
import { RADICAIS, radical } from "./radicais.js";
import { abrirVerbete } from "./abertos.js";
import { definir, useEstado } from "./store.js";
import { escutar, temMicrofone } from "./tts.js";
import { LinhaVerbete } from "./Verbete.jsx";
import Desenho from "./Desenho.jsx";
import { Abas, Carregando, Hz, Icone, Py, Tela, Vazio } from "./pecas.jsx";
import Cartoes from "./Cartoes.jsx";

function Grupos({ q }) {
  const pronto = useDicionario();
  const grupos = useMemo(() => (pronto ? buscar(q) : null), [pronto, q]);
  const [quantos, setQuantos] = useState({});
  useEffect(() => setQuantos({}), [q]);
  if (!grupos) return <Carregando texto="Abrindo o dicionário…" />;
  if (!grupos.length) return <Vazio zh="查无">Nada encontrado para “{q.trim()}”. Confira a escrita ou desenhe o caractere.</Vazio>;
  return grupos.map((g, i) => {
    const n = quantos[i] || (grupos.length > 1 ? 6 : 25);
    return (
      <section key={g.titulo + i} className="bloco">
        {g.titulo && <h3 lang={/[\u3400-\u9fff]/.test(g.titulo) ? "zh" : undefined}>{g.titulo}</h3>}
        <div className="lista">{g.itens.slice(0, n).map((v) => <LinhaVerbete key={v.i} v={v} />)}</div>
        {g.itens.length > n && <button type="button" className="btn-ghost cheio" onClick={() => setQuantos({ ...quantos, [i]: n + 25 })}>Mostrar mais ({g.itens.length - n})</button>}
      </section>
    );
  });
}

/* ---------- desenho ---------- */
function PorDesenho({ inicial, aoVoltar, aoTrocar }) {
  const [texto, setTexto] = useState(inicial);
  const [cands, setCands] = useState([]);
  const [versao, setVersao] = useState(0);
  const q = texto + (cands[0] || "");
  const escolher = (c) => { setTexto(texto + c); setCands([]); setVersao(versao + 1); };
  return (
    <Tela titulo="Desenhar" aoVoltar={() => aoVoltar(q)} className="tela-desenho"
      acoes={<button type="button" className="btn-i" aria-label="Apagar o último caractere" disabled={!texto} onClick={() => setTexto([...texto].slice(0, -1).join(""))}><Icone nome="fechar" /></button>}
      rodape={(
        <div className="painel-desenho">
          <div className="cands" role="list" aria-label="Caracteres parecidos">
            {cands.map((c, i) => <button type="button" role="listitem" key={c} lang="zh" className={i === 0 ? "on" : ""} onClick={() => escolher(c)}>{c}</button>)}
            {!cands.length && <span className="mini">A ordem e a direção certas dos traços ajudam, mas não são obrigatórias.</span>}
          </div>
          <Desenho aoReconhecer={setCands} versao={versao} />
          <div className="modos"><button type="button" className="chip" onClick={() => aoTrocar("teclado", q)}><Icone nome="teclado" t={18} /> Teclado</button><button type="button" className="chip" onClick={() => aoTrocar("radical", q)}><Icone nome="radical" t={18} /> Radical</button></div>
        </div>
      )}>
      <p className="escrito" lang="zh" aria-live="polite">{texto}<span>{cands[0] || ""}</span>{!q && <em lang="pt-BR">O que você desenhar aparece aqui</em>}</p>
      {q && <Grupos q={q} />}
    </Tela>
  );
}

/* ---------- radicais ---------- */
function PorRadical({ aoVoltar, aoEscolher }) {
  const [n, setN] = useState(0);
  const m = useCaracteres(), pronto = useDicionario();
  const porTracos = useMemo(() => {
    const g = {};
    for (const r of RADICAIS) for (const f of r.formas) (g[f.t] ||= []).push({ ...f, n: r.n, nome: r.nome });
    return Object.entries(g);
  }, []);
  const grupos = useMemo(() => {
    const g = {};
    if (n && m) for (const d of m.values()) if (d.r === n) (g[d.resto] ||= []).push(d.c);
    return Object.entries(g);
  }, [n, m]);
  const r = n ? radical(n) : null;
  return (
    <Tela titulo={r ? <><span lang="zh">{r.formas.map((f) => f.c).join(" ")}</span> {r.nome}</> : "Radicais"} aoVoltar={() => (n ? setN(0) : aoVoltar())} key={n}>
      {!r && (
        <>
          <p className="mini">O radical é a parte que costuma dar a ideia do caractere: <span lang="zh">氵</span> (água) aparece em <span lang="zh">河</span>, <span lang="zh">海</span> e <span lang="zh">洗</span>. Conte os traços e toque no radical.</p>
          {porTracos.map(([t, fs]) => (
            <section key={t} className="bloco"><h3>{t} {t === "1" ? "traço" : "traços"}</h3>
              <div className="rads">{fs.map((f) => <button type="button" key={f.c + f.n} onClick={() => setN(f.n)}><b lang="zh">{f.c}</b><small>{f.nome}</small></button>)}</div>
            </section>
          ))}
        </>
      )}
      {r && (!m || !pronto) && <Carregando />}
      {r && m && pronto && grupos.map(([t, cs]) => (
        <section key={t} className="bloco"><h3>{t === "0" ? "O próprio radical" : `mais ${t} ${t === "1" ? "traço" : "traços"}`}</h3>
          <div className="chars-r">{cs.map((c) => { const v = verbetes(c)[0]; return <button type="button" key={c} onClick={() => aoEscolher(c)}><Hz h={c} p={v?.p} /><Py p={v?.p || ""} /></button>; })}</div>
        </section>
      ))}
    </Tela>
  );
}

/* ---------- tela principal ---------- */
function Busca() {
  const s = useEstado(), pronto = useDicionario();
  const [campo, setCampo] = useState("");
  const [q, setQ] = useState("");
  const [modo, setModo] = useState("teclado");
  const [aviso, setAviso] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(campo), campo ? 220 : 0); return () => clearTimeout(t); }, [campo]);
  async function porVoz() {
    setAviso("");
    try { const t = await escutar("Fale em chinês"); if (t.length) { setCampo(t[0]); setQ(t[0]); } }
    catch (e) { setAviso(e?.code === "SEM_RECONHECIMENTO" ? "Este celular não tem a digitação por voz do Google. Instale ou ative o app Google para usar." : "Não consegui ouvir agora. Confira a internet e a permissão do microfone."); }
  }
  const recentes = pronto ? s.buscas.slice(0, 8).map((h) => verbete(h)).filter(Boolean) : [];
  return (
    <div>
      <div className="busca">
        <span aria-hidden="true"><Icone nome="dicionario" t={20} /></span>
        <input type="search" enterKeyHint="search" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" aria-label="Buscar no dicionário" placeholder="中文, pinyin ou português" value={campo} onChange={(e) => setCampo(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setQ(campo); e.target.blur(); } }} />
        {campo && <button type="button" className="btn-i" aria-label="Limpar a busca" onClick={() => { setCampo(""); setQ(""); }}><Icone nome="fechar" t={20} /></button>}
      </div>
      <div className="modos">
        <button type="button" className="chip" onClick={() => setModo("desenho")}><Icone nome="desenho" t={18} /> Desenhar</button>
        <button type="button" className="chip" onClick={() => setModo("radical")}><Icone nome="radical" t={18} /> Radical</button>
        {temMicrofone && <button type="button" className="chip" onClick={porVoz}><Icone nome="mic" t={18} /> Falar</button>}
      </div>
      {aviso && <p className="mini erro-t" role="alert">{aviso}</p>}
      {q.trim() ? <Grupos q={q} /> : (
        <>
          {recentes.length > 0 && (
            <section className="bloco">
              <div className="cab-sec"><h3>Vistas há pouco</h3><button type="button" className="ver-mais" onClick={() => definir({ buscas: [] })}>Limpar</button></div>
              <div className="lista">{recentes.map((v) => <LinhaVerbete key={v.i} v={v} />)}</div>
            </section>
          )}
          <section className="bloco dicas">
            <h3>Como procurar</h3>
            <ul>
              <li><b>Português:</b> saudade, por favor, espada</li>
              <li><b>Pinyin</b>, com ou sem tom: bangmang, bang1mang2, bāngmáng</li>
              <li><b>Chinês:</b> uma palavra, ou cole uma frase inteira para ver cada parte</li>
              <li><b>Desenhar:</b> viu um caractere e não sabe ler? Copie com o dedo.</li>
            </ul>
          </section>
        </>
      )}
      {modo === "desenho" && <PorDesenho inicial={/[\u3400-\u9fff]/.test(campo) ? campo : ""} aoVoltar={(t) => { if (t) { setCampo(t); setQ(t); } setModo("teclado"); }} aoTrocar={(m, t) => { if (t) { setCampo(t); setQ(t); } setModo(m); }} />}
      {modo === "radical" && <PorRadical aoVoltar={() => setModo("teclado")} aoEscolher={(c) => abrirVerbete(c)} />}
    </div>
  );
}

export default function Dicionario({ sub, trocarSub, estudar }) {
  return (
    <div>
      <h1 className="titulo-pg">Dicionário</h1>
      <Abas rotulo="Dicionário e cartões" abas={[["buscar", "Buscar"], ["cartoes", "Cartões"]]} atual={sub} trocar={trocarSub} />
      {sub === "buscar" ? <Busca /> : <Cartoes estudar={estudar} />}
    </div>
  );
}
