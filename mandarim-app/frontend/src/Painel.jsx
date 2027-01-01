// Painel: rotina do dia, próxima aula, metas, calendário e provérbio.
import { useEffect, useMemo, useState } from "react";
import { UNIDADES } from "./data.js";
import { TODAS_PALAVRAS } from "./exercicios.js";
import { etapasFeitas, liberada, palavrasAprendidas, PARTES, proverboDoDia, proximasEtapas } from "./progresso.js";
import { useCartoes, paraHoje } from "./cartoes.js";
import { useDados } from "./dados.js";
import { useVoz } from "./tts.js";
import { BotoesInstalar, faltaVoz } from "./Voz.jsx";
import { sonsFeitos } from "./sons.js";
import { comecandoDoZero, passosFeitos } from "./passos.js";
import { definir } from "./store.js";
import Comeco from "./Passos.jsx";
import { Icone, Ouvir, Py } from "./pecas.jsx";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const chaveDia = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

function Anel({ pct, cor, titulo, sub }) {
  const r = 30, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return (
    <div className="stat-escuro" role="img" aria-label={`${titulo}: ${v}%, ${sub}`}>
      <span className="stat-t">{titulo}</span>
      <svg viewBox="0 0 80 80" className="anel">
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="9" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={cor} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} transform="rotate(-90 40 40)" />
        <text x="40" y="45" textAnchor="middle" className="anel-txt">{v}%</text>
      </svg>
      <span className="stat-s">{sub}</span>
    </div>
  );
}

function Calendario({ dias }) {
  const [ref, setRef] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const set = new Set(dias), hoje = chaveDia(new Date());
  const total = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  const cel = [...Array(ref.getDay()).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const mudar = (n) => setRef(new Date(ref.getFullYear(), ref.getMonth() + n, 1));
  return (
    <div className="cal">
      <div className="cal-cab">
        <button type="button" aria-label="Mês anterior" onClick={() => mudar(-1)}><Icone nome="voltar" t={20} /></button>
        <b>{MESES[ref.getMonth()]} {ref.getFullYear()}</b>
        <button type="button" aria-label="Próximo mês" onClick={() => mudar(1)}><Icone nome="ir" t={20} /></button>
      </div>
      <div className="cal-grade">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <span key={i} className="cal-sem" aria-hidden="true">{d}</span>)}
        {cel.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = `${ref.getFullYear()}-${ref.getMonth() + 1}-${d}`;
          return <span key={i} className={"cal-dia" + (set.has(k) ? " estudou" : "") + (k === hoje ? " hoje" : "")} aria-label={set.has(k) ? `Dia ${d}: estudou` : undefined}>{d}</span>;
        })}
      </div>
    </div>
  );
}

/** As cinco tarefas do dia, marcadas sozinhas conforme a pessoa estuda. */
function useRotina(s, prox, abrir) {
  const c = useCartoes(), hist = useDados("historias.json");
  const hoje = paraHoje("", c), n = hoje.revisar.length + hoje.novos.length, tem = Object.keys(c.c).length > 0;
  const historia = hist?.find((h) => !s.lidas[h.id]) || hist?.[0];
  const r = s.rotina, escritas = Math.min(3, r.escrita || 0);
  return [
    { id: "aula", zh: "学", nome: "Aula", desc: prox ? `${prox.u.titulo} · ${prox.pt.nome}` : "Uma lição do livro", feito: r.aula > 0, abrir: () => abrir(prox ? "aula" : "livro") },
    { id: "cartoes", zh: "记", nome: "Cartões", desc: n ? `${n} para hoje` : tem ? "Nenhum para hoje" : "Monte seu primeiro baralho", feito: r.cartoes > 0 || (tem && !n), abrir: () => abrir(n ? "estudo" : "cartoes") },
    { id: "leitura", zh: "读", nome: "Leitura", desc: historia ? historia.t : "Um texto curto", feito: r.leitura > 0, abrir: () => abrir("leitura") },
    { id: "escrita", zh: "写", nome: "Escrita", desc: escritas && escritas < 3 ? `${escritas} de 3 caracteres` : "Escreva 3 caracteres", feito: escritas >= 3, abrir: () => abrir("escrever") },
    { id: "som", zh: "听", nome: "Ouvido", desc: "Uma rodada de tons", feito: r.som > 0, abrir: () => abrir("som") },
  ];
}

function AvisoVoz({ s }) {
  const voz = useVoz();
  const [adiar, setAdiar] = useState(false);
  if (!faltaVoz(voz) || adiar || s.prefs.voz === "gravada") return null;
  return (
    <section className="cartao aviso-voz area-voz">
      <h3>{voz.situacao === "baixar" ? "Falta baixar a voz em mandarim" : "Falta a voz em mandarim"}</h3>
      <p>Com internet, toque em Instalar e escolha <b>Chinês (China)</b>. Até lá, você ouve a voz gravada.</p>
      <BotoesInstalar />
      <button type="button" className="ver-mais" onClick={() => setAdiar(true)}>Agora não</button>
    </section>
  );
}

export default function Painel(props) {
  return comecandoDoZero(props.s) ? <><Comeco {...props} /><AvisoVoz s={props.s} /></> : <Completo {...props} />;
}

function Completo({ s, abrir, iniciar }) {
  const p = useMemo(proverboDoDia, []);
  const prox = proximasEtapas(s, 3), atual = prox[0];
  const nPal = palavrasAprendidas(s).length, etapas = etapasFeitas(s), total = UNIDADES.length * 4;
  const rotina = useRotina(s, atual, abrir), feitas = rotina.filter((x) => x.feito).length;
  const meta = Math.min(100, Math.round((s.xpHoje / s.meta) * 100));
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const pct = (a, b) => { const x = (a / Math.max(1, b)) * 100; return x > 0 && x < 1 ? 1 : Math.round(x); };
  return (
    <div className="grade">
      <AvisoVoz s={s} />
      {!s.passosVisto && !passosFeitos(s) && (
        <section className="cartao cta area-passos">
          <div><span className="mini">Novo para quem está começando</span><h3>Primeiros passos</h3><span className="mini">Caracteres com desenho e sons com figuras, do zero.</span></div>
          <div className="cta-b"><button type="button" className="btn pequeno" onClick={() => abrir("passos")}>Conhecer</button><button type="button" className="ver-mais" onClick={() => definir({ passosVisto: true })}>Dispensar</button></div>
        </section>
      )}
      {(s.passosVisto || passosFeitos(s) > 0) && !s.sonsVisto && !sonsFeitos(s) && (
        <section className="cartao cta area-passos">
          <div><span className="mini">Novo</span><h3>Sons com figuras</h3><span className="mini">O pinyin explicado um som de cada vez, com a figura de cada palavra.</span></div>
          <div className="cta-b"><button type="button" className="btn pequeno" onClick={() => abrir("sons")}>Conhecer</button><button type="button" className="ver-mais" onClick={() => definir({ sonsVisto: true })}>Dispensar</button></div>
        </section>
      )}
      {atual ? (
        <section className="cartao cta area-cta">
          <div><span className="mini">Continue de onde parou</span><h3>{atual.u.titulo}</h3><span className="mini">Unidade {atual.ui + 1} · {atual.pt.nome}</span></div>
          <button type="button" className="btn pequeno" onClick={() => iniciar(atual.u.id, atual.pt.n)}>Continuar</button>
        </section>
      ) : <section className="cartao cta area-cta"><div><h3>Você completou a trilha inteira!</h3><span className="mini">Continue com a leitura, os cartões e o livro.</span></div></section>}

      <section className="cartao area-rotina">
        <div className="cab-sec"><h3>Rotina de hoje</h3><span className="mini">{feitas === rotina.length ? "completa" : `${feitas} de ${rotina.length}`}</span></div>
        <div className="rotina">
          {rotina.map((t) => (
            <button type="button" key={t.id} className={"tarefa" + (t.feito ? " feita" : "")} onClick={t.abrir}>
              <span className="selo" lang="zh">{t.zh}</span><span className="baralho-t"><b>{t.nome}</b><small>{t.desc}</small></span>
              <span className="marca" role="img" aria-label={t.feito ? "feito" : "por fazer"}>{t.feito && <Icone nome="check" t={18} />}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="area-aneis">
        <Anel pct={meta} cor="#ff9db8" titulo="Meta de hoje" sub={`${s.xpHoje}/${s.meta} XP`} />
        <Anel pct={pct(nPal, TODAS_PALAVRAS.length)} cor="#a9e0dc" titulo="Palavras" sub={`${nPal}`} />
        <Anel pct={pct(etapas, total)} cor="#ffcd78" titulo="Trilha" sub={`${etapas} etapas`} />
      </section>

      <section className="cartao area-prov">
        <h3>Provérbio do dia</h3>
        <p className="prov-h" lang="zh">{p.h}</p><p className="prov-p"><Py p={p.p} /></p><p className="mini">{p.t}</p>
        <Ouvir className="btn-c" rotulo="Ouvir" texto={p.h} />
      </section>

      <section className="cartao area-agenda"><h3>Dias de estudo</h3><Calendario dias={s.dias} /></section>

      <section className="area-unid">
        <div className="cab-sec"><h3>Minhas unidades</h3><button type="button" className="ver-mais" onClick={() => abrir("trilha")}>Ver todas</button></div>
        <div className="carrossel">
          {UNIDADES.map((u, ui) => ({ u, ui })).slice(Math.max(0, (atual ? atual.ui : 0) - 2), (atual ? atual.ui : 0) + 10).map(({ u, ui }) => {
            const n = PARTES.filter((pt) => s.feitas[`${u.id}-${pt.n}`]).length, lib = liberada(s, ui);
            return (
              <button type="button" key={u.id} disabled={!lib} className="proj" style={{ "--h": (ui * 37) % 360 }} onClick={() => abrir("trilha")}>
                <span className="proj-selo" lang="zh">{u.icone}</span><b>{u.titulo}</b>
                <span className="barra mini-b"><span style={{ width: (n / 4) * 100 + "%" }} /></span>
                <small>{lib ? `${n} de 4 etapas` : "bloqueada"}</small>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
