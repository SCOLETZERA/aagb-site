// Leitor: pinyin sobre as palavras, toque para ver o significado, leitura em voz alta com destaque, tradução e cópia no caderno.
import { useEffect, useMemo, useRef, useState } from "react";
import { lerFrase, PONTO, pinyinDaFrase } from "./dados.js";
import { useDicionario, verbete, resumo } from "./dicionario.js";
import { abrirVerbete } from "./abertos.js";
import { calar, falar, falarLista } from "./tts.js";
import { concluirLicao, cumprir, definir, ganharXP, ler, preferir, useEstado, vibrar } from "./store.js";
import { adicionar, chave, useCartoes } from "./cartoes.js";
import { BotaoCartao } from "./Verbete.jsx";
import { Hz, Icone, Interruptor, Janela, Misto, Ouvir, Py, Selo, Tela } from "./pecas.jsx";
import Caderno from "./Caderno.jsx";

const ABRE = /^[“‘《（(]+$/;
const RITMOS = [0.7, 0.85, 1, 1.15];

/** Junta a pontuação à palavra vizinha, para a linha não começar com vírgula. */
function blocos(f) {
  const out = [];
  let antes = "", pos = 0;
  f.palavras.forEach((w) => {
    if (PONTO.test(w.h)) { if (ABRE.test(w.h) || !out.length) antes += w.h; else out[out.length - 1].depois += w.h; }
    else { out.push({ ...w, antes, depois: "", ini: pos, fim: pos + w.h.length }); antes = ""; }
    pos += w.h.length;
  });
  if (antes && out.length) out[out.length - 1].depois += antes;
  return out;
}

/** Controla o que está sendo lido em voz alta e a palavra escolhida. */
export function useLeitor(frases) {
  const { prefs } = useEstado();
  const [lendo, setLendo] = useState(-1);          // frase que a voz está lendo
  const [palavra, setPalavra] = useState(-1);      // caractere em que a voz está (só com a voz do Android)
  const [sel, setSel] = useState(null);            // { i: frase, k: palavra }
  const vez = useRef(0);
  const parar = () => { vez.current++; calar(); setLendo(-1); setPalavra(-1); };
  useEffect(() => () => { vez.current++; calar(); }, []);
  useEffect(() => { setSel(null); }, [frases]);
  async function tocar(de = 0) {
    const minha = ++vez.current, valendo = () => minha === vez.current;
    const fim = await falarLista(frases.map((f) => f.h), {
      de, ritmo: ler().prefs.ritmo, pausa: 350,
      aoMudar: (i) => { if (valendo() && i >= 0) { setLendo(i); setPalavra(-1); } },
      aoPalavra: (i, a) => { if (valendo()) setPalavra(a); },
    });
    if (valendo()) { setLendo(-1); setPalavra(-1); }
    return fim && valendo();
  }
  return { prefs, lendo, palavra, sel, setSel, tocar, parar };
}

export function Frases({ frases, leitor, nomes = false }) {
  const { prefs, lendo, palavra, sel, setSel } = leitor;
  const pronto = useDicionario();
  const linhas = useMemo(() => frases.map(blocos), [frases]);
  const niveis = useMemo(() => (pronto ? linhas.map((l) => l.map((w) => verbete(w.h, w.p)?.n || 0)) : null), [pronto, linhas]);
  const ativa = useRef(null);
  useEffect(() => { ativa.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [lendo]);
  return linhas.map((l, i) => (
    <div key={i} className={"frase" + (lendo === i ? " lendo" : "")} ref={lendo === i ? ativa : null}>
      {nomes && frases[i].quem && (i === 0 || frases[i - 1].quem !== frases[i].quem) && <span className="quem" lang="zh">{frases[i].quem}</span>}
      <p className={"palavras" + (prefs.pinyin ? "" : " sem-pinyin")}>
        {l.map((w, k) => (
          <span key={k} className="pal-g">
            {w.antes && <span className="ponto" lang="zh">{w.antes}</span>}
            <button type="button" className={"pal" + (sel?.i === i && sel.k === k ? " sel" : "") + (lendo === i && palavra >= w.ini && palavra < w.fim ? " dita" : "")}
              onClick={() => { setSel({ i, k, h: w.h, p: w.p }); falar(w.h, { pinyin: w.p }); }}>
              {prefs.pinyin && <Py p={w.p} className="pal-py" />}
              <span lang="zh" className={"pal-hz nv" + (niveis ? niveis[i][k] : 0)}>{w.h}</span>
            </button>
            {w.depois && <span className="ponto" lang="zh">{w.depois}</span>}
          </span>
        ))}
        <button type="button" className="ouvir-f" aria-label="Ouvir esta frase" onClick={() => leitor.tocarUma(i)}><Icone nome="som" t={18} /></button>
      </p>
      {prefs.traducao && <p className="frase-pt">{frases[i].t}</p>}
    </div>
  ));
}

/** Painel do alto: significado da palavra tocada. */
export function PainelPalavra({ sel }) {
  const pronto = useDicionario();
  const v = sel && pronto ? verbete(sel.h, sel.p) : null;
  if (!sel) return <div className="painel-pal vazio-p">Toque numa palavra para ver o significado.</div>;
  return (
    <div className="painel-pal" aria-live="polite">
      <div className="painel-t">
        <p><Hz h={sel.h} p={sel.p} className="painel-hz" /> <Py p={sel.p} /> <Selo n={v?.n} /></p>
        <p className="painel-pt">{v ? resumo(v) : "…"}</p>
      </div>
      <Ouvir texto={sel.h} pinyin={sel.p} />
      <button type="button" className="btn-i" aria-label={`Abrir ${sel.h} no dicionário`} onClick={() => abrirVerbete(sel.h, sel.p)}><Icone nome="dicionario" /></button>
      <BotaoCartao h={sel.h} p={v?.p || sel.p} t={v ? resumo(v) : ""} />
    </div>
  );
}

/** Botões de baixo: velocidade, tocar, pinyin e tradução. */
export function BarraLeitura({ leitor, tocar, antes, depois }) {
  const { prefs, lendo, parar } = leitor;
  const i = RITMOS.indexOf(prefs.ritmo);
  return (
    <div className="barra-l">
      {antes}
      <button type="button" className="bl" aria-label={`Velocidade ${prefs.ritmo}. Tocar para mudar`} onClick={() => preferir({ ritmo: RITMOS[(i + 1) % RITMOS.length] })}>×{String(prefs.ritmo).replace(".", ",")}</button>
      <button type="button" className="bl tocar" aria-label={lendo >= 0 ? "Parar a leitura" : "Ler em voz alta"} onClick={() => (lendo >= 0 ? parar() : tocar())}><Icone nome={lendo >= 0 ? "pausar" : "tocar"} /></button>
      <button type="button" className={"bl" + (prefs.pinyin ? " on" : "")} aria-pressed={prefs.pinyin} aria-label="Mostrar pinyin" lang="zh" onClick={() => preferir({ pinyin: !prefs.pinyin })}>拼</button>
      <button type="button" className={"bl" + (prefs.traducao ? " on" : "")} aria-pressed={prefs.traducao} aria-label="Mostrar tradução" lang="zh" onClick={() => preferir({ traducao: !prefs.traducao })}>译</button>
      {depois}
    </div>
  );
}

/** Perguntas de múltipla escolha sobre o texto: [[pergunta, [certa, erradas…]], …] */
export function Perguntas({ q, aoFim }) {
  const ordem = useMemo(() => q.map(([, ops]) => [...ops].sort(() => Math.random() - 0.5)), [q]);
  const [r, setR] = useState({});
  const feitas = Object.keys(r).length, certas = q.filter((x, i) => r[i] === x[1][0]).length;
  useEffect(() => { if (feitas === q.length) aoFim?.(certas); }, [feitas]);
  return (
    <div className="perguntas">
      {q.map(([p, ops], i) => (
        <fieldset key={i}>
          <legend>{i + 1}. <Misto texto={p} /></legend>
          {ordem[i].map((o) => (
            <button type="button" key={o} lang={/[\u3400-\u9fff]/.test(o) ? "zh" : undefined} disabled={r[i] !== undefined} className={"opcao" + (r[i] !== undefined && o === ops[0] ? " certa" : "") + (r[i] === o && o !== ops[0] ? " errada" : "")}
              onClick={() => { setR({ ...r, [i]: o }); vibrar(o === ops[0] ? 15 : 40); }}>{o}</button>
          ))}
        </fieldset>
      ))}
      {feitas === q.length && <p className="perg-r" role="status">{certas === q.length ? "Você entendeu tudo!" : `${certas} de ${q.length} certas. Volte ao texto e procure as respostas.`}</p>}
    </div>
  );
}

/** Lista de palavras novas, com botão para guardar todas. v: [[h, p, t], …] */
export function Vocabulario({ v }) {
  const c = useCartoes();
  const faltam = v.filter(([h, p]) => !c.c[chave(h, p)]);
  return (
    <>
      <div className="lista">
        {v.map(([h, p, t]) => (
          <div key={h} className="linha">
            <button type="button" className="linha-abre" onClick={() => abrirVerbete(h, p)}><span className="linha-topo"><Hz h={h} p={p} className="linha-hz" /><Py p={p} /></span><span className="linha-pt">{t}</span></button>
            <Ouvir texto={h} pinyin={p} /><BotaoCartao h={h} p={p} t={t} />
          </div>
        ))}
      </div>
      {v.length > 1 && faltam.length > 0 && <button type="button" className="btn-ghost cheio" onClick={() => adicionar(faltam.map(([h, p, t]) => ({ h, p, t })))}>Guardar todas nos cartões</button>}
    </>
  );
}

const NIVEIS = ["HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "HSK 7–9"];

export default function Leitor({ texto, aoVoltar }) {
  const paginas = useMemo(() => texto.x.map((p) => p.map(lerFrase)), [texto]);
  const total = paginas.length + 1;                        // a última página tem vocabulário e perguntas
  const [pag, setPag] = useState(0);
  const [menu, setMenu] = useState(false), [caderno, setCaderno] = useState(false);
  const frases = paginas[pag] || paginas[paginas.length - 1];
  const leitor = useLeitor(frases);
  const s = useEstado();
  const corpo = useRef(null), seguir = useRef(false);
  const ir = (n) => { seguir.current = false; leitor.parar(); setPag(Math.max(0, Math.min(total - 1, n))); corpo.current?.scrollTo(0, 0); };
  useEffect(() => { corpo.current?.scrollTo(0, 0); if (seguir.current) { seguir.current = false; tocar(); } }, [pag]);

  async function tocar(de = 0) {
    const ate = await leitor.tocar(de);
    if (ate && pag < paginas.length - 1) { seguir.current = true; setPag(pag + 1); }   // continua na página seguinte
  }
  leitor.tocarUma = (i) => { leitor.parar(); falar(frases[i].h, { ritmo: s.prefs.ritmo }); };

  function concluir() {
    const primeira = !s.lidas[texto.id];
    definir({ lidas: { ...s.lidas, [texto.id]: (s.lidas[texto.id] || 0) + 1 } });
    ganharXP(primeira ? 15 : 5); cumprir("leitura");
    aoVoltar();
  }
  const noFim = pag === total - 1;
  return (
    <Tela titulo={<span lang="zh">{texto.z}</span>} aoVoltar={aoVoltar} corpo={corpo} className="tela-leitor"
      acoes={<button type="button" className="btn-i" aria-label="Opções da leitura" onClick={() => setMenu(true)}><Icone nome="mais" /></button>}
      rodape={(
        <BarraLeitura leitor={leitor} tocar={() => (noFim ? ir(0) : tocar())}
          antes={<><button type="button" className="bl" aria-label="Página anterior" disabled={!pag} onClick={() => ir(pag - 1)}><Icone nome="voltar" /></button><span className="pag">{pag + 1}/{total}</span><button type="button" className="bl" aria-label="Próxima página" disabled={noFim} onClick={() => ir(pag + 1)}><Icone nome="ir" /></button></>} />
      )}>
      {!noFim && <PainelPalavra sel={leitor.sel} />}
      {pag === 0 && <div className="leitura-cab"><p className="leitura-t">{texto.t}</p><p className="mini">{texto.r}</p></div>}
      {!noFim ? (
        <>
          <Frases frases={frases} leitor={leitor} />
          <button type="button" className="btn-ghost cheio" onClick={() => ir(pag + 1)}>{pag === paginas.length - 1 ? "Terminar e responder" : "Próxima página"}</button>
        </>
      ) : (
        <>
          {texto.v.length > 0 && <section className="bloco"><h3>Palavras novas</h3><Vocabulario v={texto.v} /></section>}
          <section className="bloco"><h3>Você entendeu?</h3><Perguntas q={texto.q} /></section>
          <section className="bloco"><h3>Copie no caderno</h3><p className="mini">Copiar o texto à mão ajuda a guardar os caracteres e a escrever melhor.</p><button type="button" className="btn-c" onClick={() => setCaderno(true)}><Icone nome="escrever" /><span>Copiar este texto</span></button></section>
          <button type="button" className="btn" onClick={concluir}>Concluir leitura</button>
        </>
      )}
      {menu && (
        <Janela titulo="Leitura" aoFechar={() => setMenu(false)}>
          <div className="chips">{paginas.map((_, i) => <button type="button" key={i} className={"chip" + (i === pag ? " on" : "")} onClick={() => { ir(i); setMenu(false); }}>Página {i + 1}</button>)}<button type="button" className={"chip" + (noFim ? " on" : "")} onClick={() => { ir(total - 1); setMenu(false); }}>Palavras e perguntas</button></div>
          <Interruptor rotulo="Cores dos tons" desc="Cada tom do chinês com uma cor" ligado={s.prefs.cores} onChange={(v) => preferir({ cores: v })} />
          <button type="button" className="btn-ghost cheio" onClick={() => { setMenu(false); leitor.parar(); setCaderno(true); }}>Copiar no caderno</button>
          <p className="mini mt">O traço embaixo de cada palavra mostra o nível:</p>
          <p className="legenda">{NIVEIS.map((n, i) => <span key={n} className={"nv" + (i + 1)}>{n}</span>)}</p>
        </Janela>
      )}
      {caderno && <Caderno id={texto.id} titulo={texto.z} frases={paginas.flat()} aoVoltar={() => setCaderno(false)} />}
    </Tela>
  );
}
