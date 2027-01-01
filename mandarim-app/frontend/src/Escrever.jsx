// Aba Escrever e tela de escrita de uma palavra: ordem dos traços, prática com e sem contorno, significado e pronúncia.
import { useEffect, useMemo, useRef, useState } from "react";
import { buscar, palavrasCom, resumo, separar, useCaracteres, useDicionario, verbete, verbetes } from "./dicionario.js";
import { formaDoRadical, radical } from "./radicais.js";
import { alinhar, ehHanzi } from "./pinyin.js";
import { abrirEscrita, abrirVerbete } from "./abertos.js";
import { cumprir, definir, ganharXP, ler } from "./store.js";
import { falar } from "./tts.js";
import Quadro from "./Quadro.jsx";
import { LinhaVerbete } from "./Verbete.jsx";
import { Hz, Icone, Ouvir, Py, Selo, Tela } from "./pecas.jsx";

const REGRAS = [
  ["De cima para baixo", "三: o traço do alto, o do meio, o de baixo."],
  ["Da esquerda para a direita", "川: esquerdo, central, direito."],
  ["Horizontal antes da vertical", "Quando se cruzam, como em 十 e 土."],
  ["丿 antes de 乀", "O traço que desce à esquerda vem antes do que desce à direita: 人 e 文."],
  ["De fora para dentro", "Primeiro a moldura, depois o interior: 月 e 同."],
  ["Feche a caixa por último", "O traço de baixo fecha 日 e 国 no fim."],
  ["O centro antes dos lados", "Quando o meio é o eixo, ele vem primeiro: 小 e 水."],
  ["Pontos por último", "Os pontinhos do alto à direita e de dentro fecham o caractere: 玉 e 求."],
];
const TIPOS = [
  ["一", "héng", "horizontal, da esquerda para a direita"], ["丨", "shù", "vertical, de cima para baixo"], ["丿", "piě", "desce para a esquerda"],
  ["㇏", "nà", "desce para a direita e engrossa no fim"], ["丶", "diǎn", "ponto curto"], ["㇀", "tí", "sobe curto, da esquerda para a direita"],
  ["亅", "gōu", "gancho no fim do traço"], ["𠃍", "zhé", "dobra: o traço muda de direção"],
];
const treinados = new Set();

export function Escrita({ h, p = "" }) {
  const pronto = useDicionario(), m = useCaracteres();
  const chars = useMemo(() => [...h].filter(ehHanzi), [h]);
  const [i, setI] = useState(0);
  const [modo, setModo] = useState("ver"), [versao, setVersao] = useState(0);
  const [passo, setPasso] = useState(0), [total, setTotal] = useState(0);
  const [msg, setMsg] = useState("");
  const quadro = useRef(null);
  const v = pronto ? verbete(h, p) : null;
  const silabas = useMemo(() => { const a = alinhar(chars.join(""), (v?.p || p).replace(/[^\p{L}\s']/gu, "")); return a ? a.map((x) => x[1]) : null; }, [chars, v, p]);
  const c = chars[Math.min(i, chars.length - 1)];
  const sil = silabas?.[Math.min(i, chars.length - 1)] || "";
  const vc = pronto && c ? verbete(c, sil) : null;
  const d = m?.get(c);
  const outras = useMemo(() => (pronto && c ? palavrasCom(c, 9).filter((x) => x.h !== h).slice(0, 6) : []), [pronto, c, h]);

  useEffect(() => { setI(0); }, [h]);
  useEffect(() => { setModo("ver"); setPasso(0); setMsg("Veja a ordem dos traços e depois desenhe com o dedo."); }, [c, h]);
  if (!c) return <p className="mini">Esta palavra não tem caracteres chineses para escrever.</p>;

  const depois = (f) => { setModo("ver"); setTimeout(f, 40); };
  const animar = () => { setPasso(0); setMsg(`Observe a ordem dos ${total} traços.`); depois(async () => { if (await quadro.current?.animar()) setMsg("Agora é a sua vez: toque em Praticar."); }); };
  const passar = () => { const n = passo >= total ? 0 : passo; setPasso(n + 1); setMsg(`Traço ${n + 1} de ${total}.`); depois(() => quadro.current?.traco(n)); };
  const praticar = (mo) => { setPasso(0); setModo(mo); setVersao(versao + 1); };
  function completar(erros) {
    const k = c + modo;
    if (!treinados.has(k)) { treinados.add(k); ganharXP(erros ? 2 : 4); }
    definir({ escritos: (ler().escritos || 0) + 1 }); cumprir("escrita");
    if (i + 1 < chars.length) setTimeout(() => setI(i + 1), 1100);
  }
  return (
    <>
      <section className="cartao quadro-cartao">
        <div className="cab-char">
          <div className="chars-sel" role="tablist" aria-label="Caracteres da palavra">
            {chars.map((ch, k) => <button type="button" key={k} role="tab" aria-selected={k === i} className={"char-tab" + (k === i ? " on" : "")} onClick={() => setI(k)}><Hz h={ch} p={silabas?.[k] || ""} />{silabas?.[k] && <small>{silabas[k]}</small>}</button>)}
          </div>
          <Ouvir texto={h} pinyin={p || v?.p} />
        </div>
        <Quadro ref={quadro} key={c} c={c} modo={modo} versao={versao} aoAvisar={setMsg} aoCompletar={completar} aoCarregar={setTotal} />
        <p className="msg-q" role="status" aria-live="polite">{msg}</p>
        <div className="botoes-q">
          <button type="button" className="btn-c" disabled={!total} onClick={animar}><Icone nome="tocar" t={18} /><span>Animação</span></button>
          <button type="button" className="btn-c" disabled={!total} onClick={passar}><Icone nome="ir" t={18} /><span>Traço a traço</span></button>
          <button type="button" className={"btn-c" + (modo === "guia" ? " on" : "")} disabled={!total} onClick={() => praticar("guia")}><Icone nome="escrever" t={18} /><span>Praticar</span></button>
          <button type="button" className={"btn-c" + (modo === "memoria" ? " on" : "")} disabled={!total} onClick={() => praticar("memoria")}><Icone nome="brilho" t={18} /><span>De memória</span></button>
        </div>
      </section>
      <section className="cartao info-char">
        <div className="info-topo">
          <Hz h={c} p={sil || vc?.p} className="info-hz" />
          <div>
            <p><Py p={sil || vc?.p || ""} /> <Ouvir texto={c} pinyin={sil || vc?.p} /></p>
            <p><b>{vc ? resumo(vc) : ""}</b></p>
            {d && <p className="mini">{d.total} {d.total === 1 ? "traço" : "traços"} · radical <b lang="zh">{formaDoRadical(d.r)}</b> ({radical(d.r).nome})</p>}
          </div>
        </div>
        {chars.length > 1 && v && <button type="button" className="palavra-completa" onClick={() => abrirVerbete(v.h, v.p)}><Hz h={v.h} p={v.p} className="linha-hz" /><Py p={v.p} /><Selo n={v.n} /><span>{resumo(v)}</span></button>}
      </section>
      {outras.length > 0 && <section className="bloco"><h3>Palavras com <span lang="zh">{c}</span></h3><div className="lista">{outras.map((x) => <LinhaVerbete key={x.i} v={x} aoAbrir={abrirEscrita} />)}</div></section>}
    </>
  );
}

export function TelaEscrita({ h, p, aoVoltar }) {
  return <Tela titulo="Escrever" aoVoltar={aoVoltar}><Escrita h={h} p={p} /></Tela>;
}

export default function Escrever({ aprendidas }) {
  const [alvo, setAlvo] = useState(() => { const w = aprendidas[aprendidas.length - 1]; return w ? { h: w.h, p: w.p } : { h: "你好", p: "nǐ hǎo" }; });
  const [campo, setCampo] = useState(""), [q, setQ] = useState("");
  const pronto = useDicionario();
  useEffect(() => { const t = setTimeout(() => setQ(campo), 220); return () => clearTimeout(t); }, [campo]);
  const achados = useMemo(() => (pronto && q.trim() ? buscar(q).flatMap((g) => g.itens.slice(0, 8)).filter((v, i, l) => l.findIndex((x) => x.h === v.h) === i).slice(0, 14) : []), [pronto, q]);
  const escolher = (h, p = "") => { setAlvo({ h, p }); setCampo(""); setQ(""); falar(h, { pinyin: p }); window.scrollTo(0, 0); };
  const digitado = [...campo].filter(ehHanzi).join("");
  return (
    <div>
      <h1 className="titulo-pg">Escrever</h1>
      <div className="busca">
        <span aria-hidden="true"><Icone nome="dicionario" t={20} /></span>
        <input type="search" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" aria-label="Escolher o que escrever" placeholder="O que você quer escrever?" value={campo} onChange={(e) => setCampo(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && digitado) escolher(digitado); }} />
        {campo && <button type="button" className="btn-i" aria-label="Limpar" onClick={() => setCampo("")}><Icone nome="fechar" t={20} /></button>}
      </div>
      {campo.trim() ? (
        <div className="lista">
          {digitado.length > 1 && pronto && !verbetes(digitado).length && <button type="button" className="linha" onClick={() => escolher(digitado, separar(digitado).map((x) => verbete(x)?.p || "").join(" "))}><span className="linha-abre"><span className="linha-hz" lang="zh">{digitado}</span><span className="linha-pt">Escrever exatamente isto</span></span></button>}
          {achados.map((v) => <LinhaVerbete key={v.i} v={v} aoAbrir={escolher} />)}
        </div>
      ) : (
        <>
          {aprendidas.length > 0 && <div className="rolagem" aria-label="Palavras que você aprendeu">{aprendidas.slice(-30).reverse().map((w) => <button type="button" key={w.h} className={"chip" + (w.h === alvo.h ? " on" : "")} onClick={() => escolher(w.h, w.p)}><span lang="zh">{w.h}</span></button>)}</div>}
          <Escrita h={alvo.h} p={alvo.p} />
          <section className="cartao">
            <h3>Regras da ordem dos traços</h3>
            <ol className="regras">{REGRAS.map(([t, x]) => <li key={t}><b>{t}</b><br />{x}</li>)}</ol>
            <details><summary>Os 8 traços básicos</summary>
              <ul className="tipos">{TIPOS.map(([g, n, x]) => <li key={n}><span lang="zh">{g}</span><div><b>{n}</b><br />{x}</div></li>)}</ul></details>
          </section>
        </>
      )}
    </div>
  );
}
