// Pinyin e tons: tabela de sílabas com som, os quatro tons, treino de ouvido e regras.
import { useEffect, useMemo, useRef, useState } from "react";
import { useDados } from "./dados.js";
import { UNIDADES } from "./data.js";
import { ehHanzi, marcar, tomDe } from "./pinyin.js";
import { embaralhar } from "./exercicios.js";
import { calar, falar, falarLista } from "./tts.js";
import { abrirVerbete } from "./abertos.js";
import { cumprir, ganharXP, vibrar } from "./store.js";
import { Abas, Carregando, Hz, Icone, Misto, Py, Tela } from "./pecas.jsx";

const INICIAIS = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "0"];
const GRUPOS = [
  ["Vogais", ["a", "o", "e", "-i", "i", "u", "ü"]],
  ["Ditongos", ["ai", "ei", "ao", "ou", "er"]],
  ["Com n e ng", ["an", "en", "ang", "eng", "ong"]],
  ["Com i", ["ia", "ie", "iao", "iu", "ian", "in", "iang", "ing", "iong"]],
  ["Com u", ["ua", "uo", "uai", "ui", "uan", "un", "uang", "ueng"]],
  ["Com ü", ["üe", "üan", "ün"]],
];
const FINAIS = GRUPOS.flatMap((g) => g[1]);
const SEM_INICIAL = { i: "yi", ia: "ya", ie: "ye", iao: "yao", iu: "you", ian: "yan", in: "yin", iang: "yang", ing: "ying", iong: "yong", u: "wu", ua: "wa", uo: "wo", uai: "wai", ui: "wei", uan: "wan", un: "wen", uang: "wang", ueng: "weng", ü: "yu", üe: "yue", üan: "yuan", ün: "yun", "-i": "" };

/** Como se escreve a sílaba, ou "" se ela não existe em mandarim. */
function silaba(ini, fin, existe) {
  let s;
  if (ini === "0") s = SEM_INICIAL[fin] ?? fin;
  else if (fin === "-i") s = ["zh", "ch", "sh", "r", "z", "c", "s"].includes(ini) ? ini + "i" : "";
  else if (["zh", "ch", "sh", "r", "z", "c", "s"].includes(ini) && /^i/.test(fin)) s = "";
  else if (["j", "q", "x"].includes(ini)) s = /^ü/.test(fin) ? ini + "u" + fin.slice(1) : /^u/.test(fin) ? "" : ini + fin;
  else s = ini + fin;
  return s && existe[s] ? s : "";
}

const CURVAS = { 1: "M8 10H52", 2: "M8 26C22 25 38 18 52 8", 3: "M8 24C16 34 26 36 32 33C40 29 47 21 52 15", 4: "M8 8C24 11 40 21 52 36", 0: "M26 22H34" };
export function Curva({ tom, t = 60 }) {
  return (
    <svg viewBox="0 0 60 44" width={t} height={(t * 44) / 60} aria-hidden="true" className={"curva t" + tom}>
      <path d="M6 8H54M6 22H54M6 36H54" className="curva-l" /><path d={CURVAS[tom]} className="curva-c" />
    </svg>
  );
}
const ORDINAL = { 1: "1º tom", 2: "2º tom", 3: "3º tom", 4: "4º tom", 0: "Tom neutro" };
/** "爸|pai" -> { c: "爸", t: "pai" } */
const exemplo = (x) => { if (!x) return null; const [c, t] = x.split("|"); return { c, t }; };

/* ---------- tabela ---------- */
function Detalhe({ d, sel, escolher, fechar }) {
  const { ini, fin, s } = sel, ex = d.s[s].map(exemplo);
  const [ativo, setAtivo] = useState(0);
  const tocarTodos = () => { const l = ex.map((x, i) => x && { texto: x.c, pinyin: marcar(s, i + 1), i }).filter(Boolean); falarLista(l, { pausa: 450, aoMudar: (k) => setAtivo(k < 0 ? 0 : l[k].i + 1) }); };
  useEffect(() => { setAtivo(0); tocarTodos(); return calar; }, [s]);
  const parecidos = [
    ...(d.i[ini][1] ? d.i[ini][1].split(" ").map((i) => [i, fin]) : []),
    ...(d.f[fin]?.[1] ? d.f[fin][1].split(" ").map((f) => [ini, f]) : []),
  ].map(([i, f]) => ({ ini: i, fin: f, s: silaba(i, f, d.s) })).filter((x) => x.s && x.s !== s);
  return (
    <div className="pin-det" role="region" aria-label={`Sílaba ${s}`}>
      <div className="pin-det-cab"><h3>{s}</h3><button type="button" className="btn-c" onClick={tocarTodos}><Icone nome="som" t={18} /><span>Ouvir os quatro</span></button><button type="button" className="btn-i" aria-label="Fechar" onClick={fechar}><Icone nome="fechar" t={20} /></button></div>
      <div className="pin-tons">
        {ex.map((x, i) => (
          <button type="button" key={i} disabled={!x} className={"pin-tom" + (ativo === i + 1 ? " on" : "")} aria-label={x ? `Ouvir ${marcar(s, i + 1)}, ${x.c}, ${x.t}` : `${marcar(s, i + 1)} não é usada`} onClick={() => falar(x.c, { pinyin: marcar(s, i + 1) })}>
            <Curva tom={i + 1} t={48} /><b className={"t" + (i + 1)}>{marcar(s, i + 1)}</b>{x ? <><span lang="zh">{x.c}</span><small>{x.t}</small></> : <small>não é usada</small>}
          </button>
        ))}
      </div>
      <dl className="pin-dicas">
        {ini !== "0" && <><dt>{ini}</dt><dd>{d.i[ini][0]}</dd></>}
        <dt>{fin === "-i" ? "i" : fin}</dt><dd>{d.f[fin][0]}</dd>
        {ini === "0" && /^[iuü]/.test(fin) && <><dt>y, w</dt><dd>{d.i["0"][0]}</dd></>}
      </dl>
      {parecidos.length > 0 && <p className="pin-par">Fácil de confundir com {parecidos.map((x) => <button type="button" key={x.s} className="chip" onClick={() => escolher(x)}>{x.s}</button>)}</p>}
    </div>
  );
}

function Tabela({ d, sel, setSel }) {
  const rol = useRef(null);
  const ir = (f) => { const c = rol.current, th = c.querySelector(`[data-f="${f}"]`); c.scrollTo({ left: th.offsetLeft - c.querySelector("th").offsetWidth, behavior: "smooth" }); };
  const linhas = useMemo(() => INICIAIS.map((i) => [i, FINAIS.map((f) => [f, silaba(i, f, d.s)])]), [d]);
  // O painel com os quatro tons encolhe a tabela: mantém a sílaba tocada à vista.
  useEffect(() => { rol.current?.querySelector("td button.on")?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [sel]);
  return (
    <>
      {!sel && <p className="mini">Cada sílaba do chinês é uma consoante (à esquerda) mais uma final (no alto). Toque para ouvir os quatro tons e ver como se pronuncia.</p>}
      <div className="rolagem">{GRUPOS.map(([n, fs]) => <button type="button" key={n} className="chip" onClick={() => ir(fs[0])}>{n}</button>)}</div>
      <div className="pin-rol" ref={rol} tabIndex={0} aria-label="Tabela de pinyin">
        <table className="pin-tab">
          <thead><tr><th aria-label="Consoante" />{FINAIS.map((f) => <th key={f} scope="col" data-f={f}>{f}</th>)}</tr></thead>
          <tbody>
            {linhas.map(([i, cs]) => (
              <tr key={i}><th scope="row">{i === "0" ? "–" : i}</th>
                {cs.map(([f, s]) => <td key={f}>{s && <button type="button" className={sel?.s === s ? "on" : ""} onClick={() => { vibrar(8); setSel({ ini: i, fin: f, s }); }}>{s}</button>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- tons ---------- */
const DUPLAS = [1, 2, 3, 4].flatMap((a) => [1, 2, 3, 4, 0].map((b) => [a, b]));
/** Uma palavra conhecida para cada combinação de tons. */
function exemplosDeDuplas() {
  const out = {};
  for (const u of UNIDADES) for (const w of u.palavras) {
    const p = w.p.split(" ");
    if (w.h.length !== 2 || p.length !== 2 || ![...w.h].every(ehHanzi) || /[不一]/.test(w.h)) continue;
    const k = p.map(tomDe).join("");
    (out[k] ||= []).length < 12 && out[k].push(w);
  }
  return out;
}
function Tons({ d }) {
  const ma = { 1: "妈", 2: "麻", 3: "马", 4: "骂", 0: "吗" }, nomes = { 1: "mãe", 2: "cânhamo", 3: "cavalo", 4: "xingar", 0: "(pergunta)" };
  const duplas = useMemo(exemplosDeDuplas, []);
  const [vez, setVez] = useState({});
  return (
    <>
      <p className="mini">Em chinês, a melodia faz parte da palavra: <i>mā</i> é mãe e <i>mǎ</i> é cavalo. Toque e imite em voz alta.</p>
      <div className="lista">
        {[1, 2, 3, 4, 0].map((t) => (
          <button type="button" key={t} className="linha tom-l" onClick={() => falar(ma[t], { pinyin: marcar("ma", t) })}>
            <Curva tom={t} /><span className="baralho-t"><b>{ORDINAL[t]}{t ? ": " + d.t[t][0].toLowerCase() : ""}</b><small>{d.t[t][1]}</small></span><span className="tom-ex"><b className={"t" + t} lang="zh">{ma[t]}</b><small>{marcar("ma", t)}<br />{nomes[t]}</small></span>
          </button>
        ))}
      </div>
      <h3 className="sub">Dois tons juntos</h3>
      <p className="mini">A maior parte das palavras tem duas sílabas. Treine as combinações: cada toque traz outro exemplo.</p>
      <div className="duplas">
        {DUPLAS.map(([a, b]) => {
          const k = `${a}${b}`, l = duplas[k] || [], w = l[(vez[k] || 0) % Math.max(1, l.length)];
          return (
            <button type="button" key={k} disabled={!w} onClick={() => { const n = vez[k] === undefined ? 0 : vez[k] + 1; setVez({ ...vez, [k]: n }); const x = l[n % l.length]; falar(x.h, { pinyin: x.p }); }}>
              <span className="dupla-c"><Curva tom={a} t={34} /><Curva tom={b} t={34} /></span>{w && <><Hz h={w.h} p={w.p} className="dupla-h" /><small>{w.p}</small></>}
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ---------- treino ---------- */
const MODOS = [["tom", "Qual é o tom?", "Ouça uma sílaba e diga a melodia", "调"], ["par", "Sons parecidos", "zh ou ch, an ou ang, u ou ü…", "音"], ["dupla", "Dois tons", "Ouça uma palavra e diga os dois tons", "双"]];
const um = (l) => l[Math.floor(Math.random() * l.length)];

function perguntas(modo, d) {
  const out = [], silabas = Object.entries(d.s);
  const usados = new Set();
  const por = (q) => { if (q && !usados.has(q.pinyin)) { usados.add(q.pinyin); out.push(q); } };
  const duplas = modo === "dupla" ? exemplosDeDuplas() : null;
  for (let volta = 0; out.length < 10 && volta < 600; volta++) {
    if (modo === "tom") {
      const [s, ex] = um(silabas);
      if (ex.filter(Boolean).length < 3) continue;
      const t = um([0, 1, 2, 3].filter((i) => ex[i])), x = exemplo(ex[t]);
      por({ texto: x.c, pinyin: marcar(s, t + 1), sig: x.t, certa: String(t + 1), opcoes: ["1", "2", "3", "4"], comparar: ex.map((y, i) => y && { texto: exemplo(y).c, pinyin: marcar(s, i + 1) }).filter(Boolean) });
    } else if (modo === "par") {
      const ini = um(INICIAIS.slice(0, -1)), fin = um(FINAIS), trocaInicial = Math.random() < 0.5;
      const outras = (trocaInicial ? d.i[ini][1].split(" ").map((i) => [i, fin]) : d.f[fin][1].split(" ").map((f) => [ini, f])).filter((x) => x[0] && x[1]);
      const s = silaba(ini, fin, d.s), lista = [s, ...outras.map(([i, f]) => silaba(i, f, d.s))].filter(Boolean);
      if (!s || new Set(lista).size < 2) continue;
      const t = um([0, 1, 2, 3].filter((i) => lista.slice(0, 2).every((y) => d.s[y][i])));
      if (t === undefined) continue;
      const ops = [...new Set(lista)].filter((y) => d.s[y][t]).slice(0, 3);
      const x = exemplo(d.s[s][t]);
      por({ texto: x.c, pinyin: marcar(s, t + 1), sig: x.t, certa: marcar(s, t + 1), opcoes: embaralhar(ops.map((y) => marcar(y, t + 1))), comparar: ops.map((y) => ({ texto: exemplo(d.s[y][t]).c, pinyin: marcar(y, t + 1) })) });
    } else {
      const k = um(Object.keys(duplas).filter((x) => x[0] !== "0")), w = um(duplas[k]);
      const outras = embaralhar(Object.keys(duplas).filter((x) => x !== k && x[0] !== "0" && !(k === "33" && x === "23") && !(k === "23" && x === "33"))).slice(0, 3);
      por({ texto: w.h, pinyin: w.p, sig: w.t, certa: k, opcoes: embaralhar([k, ...outras]), comparar: [] });
    }
  }
  return out;
}

function Opcao({ modo, o }) {
  if (modo === "par") return <b className="op-py">{o}</b>;
  return <><span className="dupla-c">{[...o].map((t, i) => <Curva key={i} tom={Number(t)} t={modo === "tom" ? 64 : 46} />)}</span><small>{[...o].map((t) => (t === "0" ? "neutro" : t + "º")).join(" + ")}</small></>;
}

function Rodada({ modo, d, aoSair }) {
  const [qs, setQs] = useState(() => perguntas(modo, d));
  const [i, setI] = useState(0), [r, setR] = useState(""), [certas, setCertas] = useState(0);
  const q = qs[i];
  useEffect(() => { if (q) falar(q.texto, { pinyin: q.pinyin }); return calar; }, [q]);
  if (!q) {
    return (
      <div className="treino-fim">
        <p className="fim-zh" lang="zh">{certas >= 9 ? "太棒了" : certas >= 6 ? "很好" : "加油"}</p>
        <p>{certas} de {qs.length} certas. {certas >= 9 ? "Seu ouvido está afiado!" : certas >= 6 ? "Bom! Mais algumas rodadas e fica natural." : "No começo parece tudo igual. Poucos minutos por dia já mudam isso."}</p>
        <button type="button" className="btn" onClick={() => { setQs(perguntas(modo, d)); setI(0); setR(""); setCertas(0); }}>Mais uma rodada</button>
        <button type="button" className="btn-ghost cheio" onClick={aoSair}>Escolher outro treino</button>
      </div>
    );
  }
  function responder(o) {
    if (r) return;
    setR(o);
    const ok = o === q.certa;
    vibrar(ok ? 15 : 45);
    if (ok) setCertas(certas + 1);
    if (i === qs.length - 1) { ganharXP(5 + certas + (ok ? 1 : 0)); cumprir("som"); }
  }
  return (
    <div className="treino">
      <div className="barra-n"><div className="barra"><div style={{ width: (i / qs.length) * 100 + "%" }} /></div><span className="mini">{i + 1}/{qs.length}</span></div>
      <button type="button" className="som-g" aria-label="Ouvir de novo" onClick={() => falar(q.texto, { pinyin: q.pinyin })}><Icone nome="som" t={44} /></button>
      <button type="button" className="btn-c centro-b" onClick={() => falar(q.texto, { pinyin: q.pinyin, lento: true })}><Icone nome="lento" t={18} /><span>Devagar</span></button>
      <div className={"treino-ops q" + q.opcoes.length}>
        {q.opcoes.map((o) => <button type="button" key={o} disabled={!!r} className={"opcao" + (r && o === q.certa ? " certa" : "") + (r === o && o !== q.certa ? " errada" : "")} onClick={() => responder(o)}><Opcao modo={modo} o={o} /></button>)}
      </div>
      <div className="treino-r" role="status" aria-live="polite">
        {r && (
          <>
            <p><b>{r === q.certa ? "Isso!" : "Quase."}</b> Era <Hz h={q.texto} p={q.pinyin} className="linha-hz" /> <Py p={q.pinyin} />, {q.sig}.</p>
            <div className="acoes">
              {q.comparar.length > 1 && <button type="button" className="btn-c" onClick={() => falarLista(q.comparar, { pausa: 450 })}><Icone nome="som" t={18} /><span>Comparar</span></button>}
              <button type="button" className="btn pequeno" onClick={() => { setR(""); setI(i + 1); }}>{i + 1 < qs.length ? "Próxima" : "Ver resultado"}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
function Treino({ d }) {
  const [modo, setModo] = useState("");
  if (modo) return <Rodada key={modo} modo={modo} d={d} aoSair={() => setModo("")} />;
  return (
    <>
      <p className="mini">Dez perguntas por rodada. Use fones se puder: a diferença fica mais clara.</p>
      <div className="lista">{MODOS.map(([id, n, desc, zh]) => <button type="button" key={id} className="linha baralho" onClick={() => setModo(id)}><span className="selo" lang="zh">{zh}</span><span className="baralho-t"><b>{n}</b><small>{desc}</small></span><Icone nome="ir" t={18} /></button>)}</div>
    </>
  );
}

/* ---------- regras ---------- */
const REGRAS = [
  ["Dois terceiros tons seguidos", "O primeiro vira segundo tom. Escreve-se nǐ hǎo, mas se fala “ní hǎo”.", ["你好", "可以", "水果"]],
  ["Terceiro tom antes dos outros", "No meio da frase ele fica grave e curto, sem subir no fim.", ["老师", "很大", "美国"]],
  ["不 muda antes de quarto tom", "Sozinho é bù. Antes de quarto tom vira bú. Aqui no app o pinyin já mostra o tom falado.", ["不好", "不是", "不客气"]],
  ["一 também muda", "Contando ou em ordem, é yī (第一, 一月). Antes de quarto tom vira yí; antes dos outros, yì.", ["一样", "一天", "一起"]],
  ["Tom neutro", "Curto e leve, sem acento no pinyin. Aparece em sílabas repetidas e em partículas.", ["妈妈", "谢谢", "我们"]],
  ["Onde vai o acento", "No a ou no e, se houver. Em ou, no o. Nos outros casos, na última vogal: guó, xiè, liù, guì.", ["国", "谢", "六"]],
  ["j, q, x e y com u", "Nessas sílabas o u é na verdade ü: qù, xué, yuè. Depois de n e l os pontinhos ficam: nǚ, lǜ.", ["去", "学", "女"]],
  ["zi, ci, si, zhi, chi, shi, ri", "Esse i não tem som de i: segure a consoante e deixe a voz vibrar.", ["四", "吃", "是"]],
  ["Apóstrofo", "Separa sílabas que se confundiriam: Xī'ān é 西安, duas sílabas; xiān é 先, uma só.", ["西安", "先"]],
  ["儿 no fim", "Enrola a língua no fim da sílaba anterior: wánr, yì diǎnr. É típico de Pequim; em outras regiões quase não se usa.", ["玩儿", "一点儿"]],
];
const Regras = () => <div>{REGRAS.map(([t, x, exs]) => <section key={t} className="cartao"><h3><Misto texto={t} /></h3><p><Misto texto={x} /></p><div className="chips">{exs.map((h) => <button type="button" key={h} className="chip" onClick={() => falar(h)}><Icone nome="som" t={16} /> <span lang="zh">{h}</span></button>)}</div></section>)}</div>;

export default function Pinyin({ aoVoltar, inicio = "tabela" }) {
  const d = useDados("pinyin.json");
  const [aba, setAba] = useState(inicio);
  const [sel, setSel] = useState(null);
  return (
    <Tela titulo="Pinyin e tons" aoVoltar={aoVoltar} className="tela-pinyin" rodape={aba === "tabela" && sel && d ? <Detalhe key={sel.s} d={d} sel={sel} escolher={setSel} fechar={() => setSel(null)} /> : null}>
      <Abas rotulo="Partes" abas={[["tabela", "Tabela"], ["tons", "Tons"], ["treino", "Treino"], ["regras", "Regras"]]} atual={aba} trocar={(x) => { calar(); setAba(x); }} />
      {!d && <Carregando />}
      {d && aba === "tabela" && <Tabela d={d} sel={sel} setSel={setSel} />}
      {d && aba === "tons" && <Tons d={d} />}
      {d && aba === "treino" && <Treino d={d} />}
      {d && aba === "regras" && <Regras />}
    </Tela>
  );
}
