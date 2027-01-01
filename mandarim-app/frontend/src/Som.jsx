// Como se lê: a figura do que a palavra significa e a sílaba separada em consoante, final e tom, com a dica de cada parte.
import { useDados } from "./dados.js";
import { alinhar, ehHanzi, tomDe } from "./pinyin.js";
import { separarSilaba } from "./silabas.js";
import { falar } from "./tts.js";
import { Icone } from "./pecas.jsx";

const CURVAS = { 1: "M8 10H52", 2: "M8 26C22 25 38 18 52 8", 3: "M8 24C16 34 26 36 32 33C40 29 47 21 52 15", 4: "M8 8C24 11 40 21 52 36", 0: "M26 22H34" };
export function Curva({ tom, t = 60 }) {
  return (
    <svg viewBox="0 0 60 44" width={t} height={(t * 44) / 60} aria-hidden="true" className={"curva t" + tom}>
      <path d="M6 8H54M6 22H54M6 36H54" className="curva-l" /><path d={CURVAS[tom]} className="curva-c" />
    </svg>
  );
}
/** A figura do significado. Só existe para o que dá para mostrar; palavra abstrata não mostra nada. */
export function Ilustra({ h, className = "ilu", alt = "" }) {
  const d = useDados("ilustra.json");
  return d?.[h] ? <img src={`figs/${d[h]}.svg`} alt={alt} className={className} draggable="false" /> : null;
}

/** "shuǐ" com a consoante e a final separadas pela cor. */
export function Partido({ p }) {
  const x = separarSilaba(p);
  return <span className="partido" lang="zh-Latn">{x ? <>{x.comeco && <span className="p-ini">{x.comeco}</span>}<span className={"t" + x.tom}>{x.resto}{x.er && "r"}</span></> : p}</span>;
}

const ORDEM = { 1: "1º tom", 2: "2º tom", 3: "3º tom", 4: "4º tom", 0: "Tom neutro" };

/** O que muda na fala quando as sílabas se juntam. */
function ajustes(pares) {
  const t = pares.map(([, s]) => tomDe(s)), out = [];
  if (t.some((x, i) => x === 3 && t[i + 1] === 3)) out.push("Dois 3º tons seguidos: na fala, o primeiro sobe, como um 2º tom.");
  pares.forEach(([c, s]) => {
    if (c === "不" && tomDe(s) === 2) out.push("不 sozinho é bù. Antes de um 4º tom vira bú.");
    if (c === "一" && [2, 4].includes(tomDe(s)) && pares.length > 1) out.push("一 sozinho é yī. Antes de um 4º tom vira yí; antes dos outros, yì.");
  });
  return [...new Set(out)];
}

function Silaba({ c, s, d, aberta }) {
  const x = separarSilaba(s), tom = tomDe(s);
  return (
    <details className="silaba" open={aberta}>
      <summary>
        <span className="sil-c" lang="zh">{c}</span><Partido p={s} /><Curva tom={tom} t={44} />
        <button type="button" className="btn-i" aria-label={`Ouvir ${s}`} onClick={(e) => { e.preventDefault(); falar(c, { pinyin: s }); }}><Icone nome="som" t={20} /></button>
      </summary>
      <dl className="pin-dicas">
        {x && x.ini !== "0" && <><dt className="p-ini">{x.ini}</dt><dd>{d.i[x.ini][0]}</dd></>}
        {x && <><dt className={"t" + tom}>{x.fin === "-i" ? "i" : x.fin}</dt><dd>{d.f[x.fin][0]}{x.ini === "0" && /^[iuü]/.test(x.fin) && ` Aqui se escreve ${x.base}: o ${x.base[0]} só marca o começo.`}</dd></>}
        {x?.er && <><dt>r</dt><dd>Enrole a língua no fim da sílaba.</dd></>}
        <dt><Curva tom={tom} t={30} /></dt><dd><b>{ORDEM[tom]}.</b> {d.t[tom][1]}</dd>
      </dl>
    </details>
  );
}

/** aberta: mostra as dicas de cara (até duas sílabas). */
export function ComoSeLe({ h, p, aberta = true, titulo = "Como se lê" }) {
  const d = useDados("pinyin.json");
  const pares = p ? alinhar(h, p)?.filter(([c, s]) => ehHanzi(c) && s) : null;
  if (!d || !pares?.length || pares.length > 6) return null;
  const vistas = pares.filter((x, i) => pares.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === i), notas = ajustes(pares);
  return (
    <section className="como le">
      <h3><Icone nome="som" t={18} /> {titulo}</h3>
      {vistas.map(([c, s], i) => <Silaba key={i} c={c} s={s} d={d} aberta={aberta && vistas.length <= 2} />)}
      {notas.map((n) => <p key={n} className="mem-t">{n}</p>)}
    </section>
  );
}
