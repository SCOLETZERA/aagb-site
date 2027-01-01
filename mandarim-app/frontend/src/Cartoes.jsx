// Cartões de memória: baralhos, criação de cartões e estudo com repetição espaçada.
import { useEffect, useMemo, useRef, useState } from "react";
import { adicionar, calcular, chave, configurar, criarBaralho, editar, lerCartoes, paraHoje, prazo, remover, removerBaralho, responder, situacao, useCartoes } from "./cartoes.js";
import { baralhosProntos } from "./baralhos.js";
import { useDicionario, verbete } from "./dicionario.js";
import { useDados } from "./dados.js";
import { abrirEscrita, abrirVerbete } from "./abertos.js";
import { cumprir, ganharXP, ler, vibrar } from "./store.js";
import { falar } from "./tts.js";
import { ComoLembrar } from "./Memoria.jsx";
import { ComoSeLe, Ilustra } from "./Som.jsx";
import { Carregando, Hz, Icone, Janela, Modal, Ouvir, Py, Tela, Vazio } from "./pecas.jsx";

const NOTAS = [["Errei", "n0"], ["Difícil", "n1"], ["Bom", "n2"], ["Fácil", "n3"]];

/* ---------- estudo ---------- */
function Exemplo({ h }) {
  const d = useDados("exemplos.json");
  const e = useMemo(() => d && h.length <= 6 && d.filter((x) => !x[5] && x[1].split("|").includes(h)).sort((a, b) => a[4] - b[4] || a[0].length - b[0].length)[0], [d, h]);
  if (!e) return null;
  return <div className="cartao-ex"><p><Hz h={e[0]} p={e[2]} /> <Ouvir texto={e[0]} pinyin={e[2]} /></p><p className="mini">{e[3]}</p></div>;
}

export function Estudo({ baralho, aoVoltar }) {
  const s = useCartoes();
  const [fila, setFila] = useState(() => { const { revisar, novos } = paraHoje(baralho); return [...revisar, ...novos]; });
  const [aberto, setAberto] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const [erros, setErros] = useState(0);
  const total = useRef(fila.length);
  const k = fila[0], c = k && s.c[k], frente = s.frente;
  useEffect(() => { if (c && ((frente === "som" && !aberto) || (frente === "zh" && !aberto && ler().prefs.auto) || (frente === "pt" && aberto && ler().prefs.auto))) falar(c.h, { pinyin: c.p }); }, [k, aberto, fila.length]);
  useEffect(() => { if (k && !c) setFila((f) => f.slice(1)); }, [k, c]);

  function nota(n) {
    responder(k, n); vibrar(n ? 12 : 30);
    setAberto(false);
    if (n === 0) setErros(erros + 1); else setFeitos(feitos + 1);
    const resto = fila.slice(1);
    if (n === 0) resto.splice(Math.min(4, resto.length), 0, k);
    setFila(resto);
    if (!resto.length) { ganharXP(5 + Math.min(40, feitos + 1)); cumprir("cartoes"); }
  }
  if (!k) {
    return (
      <Tela titulo="Cartões" aoVoltar={aoVoltar}>
        <Vazio zh="完成">{total.current ? <>Por hoje é só: {feitos} {feitos === 1 ? "cartão revisado" : "cartões revisados"}{erros ? ` e ${erros} ${erros === 1 ? "erro" : "erros"}` : ", sem errar"}. Cada um volta no dia certo para não ser esquecido.</> : "Nenhum cartão para hoje neste baralho."}</Vazio>
        <button className="btn" onClick={aoVoltar}>Concluir</button>
      </Tela>
    );
  }
  if (!c) return null;
  return (
    <Tela titulo={`${Math.min(total.current, feitos + 1)} de ${total.current}`} aoVoltar={aoVoltar} className="tela-estudo"
      acoes={<button type="button" className="btn-i" aria-label={`Abrir ${c.h} no dicionário`} onClick={() => abrirVerbete(c.h, c.p)}><Icone nome="dicionario" /></button>}
      rodape={aberto ? (
        <div className="notas">{NOTAS.map(([n, cl], i) => <button type="button" key={n} className={cl} onClick={() => nota(i)}><b>{n}</b><small>{prazo(calcular(c, i).i)}</small></button>)}</div>
      ) : <div className="notas uma"><button type="button" className="btn" onClick={() => setAberto(true)}>Mostrar resposta</button></div>}>
      <div className="barra"><div style={{ width: (feitos / total.current) * 100 + "%" }} /></div>
      <div className={"carta" + (aberto ? " aberta" : "")} onClick={() => !aberto && setAberto(true)}>
        {(frente === "zh" || aberto) && <p className={"carta-hz" + (c.h.length > 5 ? " longa" : c.h.length > 2 ? " media" : "")}>{aberto ? <Hz h={c.h} p={c.p} /> : <span lang="zh">{c.h}</span>}</p>}
        {frente === "som" && !aberto && <p className="carta-som"><Icone nome="som" t={64} /></p>}
        {(aberto || frente === "pt") && <Ilustra h={c.h} className="ilu-g" />}
        {aberto && <Py p={c.p} className="carta-py" />}
        {(aberto || frente === "pt") && <p className="carta-t">{c.t}</p>}
        {aberto && (
          <>
            <div className="acoes">
              <Ouvir className="btn-c" rotulo="Ouvir" texto={c.h} pinyin={c.p} />
              <Ouvir className="btn-c" rotulo="Devagar" lento texto={c.h} pinyin={c.p} />
              <button type="button" className="btn-c" onClick={() => abrirEscrita(c.h, c.p)}><Icone nome="escrever" /><span>Escrever</span></button>
            </div>
            <ComoSeLe h={c.h} p={c.p} aberta={false} />
            <ComoLembrar h={c.h} p={c.p} soEscritas mostrar={false} titulo="" />
            <Exemplo h={c.h} />
          </>
        )}
        {!aberto && <p className="mini">{frente === "pt" ? "Como se diz em chinês?" : "O que significa?"}</p>}
      </div>
    </Tela>
  );
}

/* ---------- criar e editar ---------- */
function FormCartao({ k, baralho, aoFechar }) {
  const s = useCartoes(), pronto = useDicionario();
  const c = k ? s.c[k] : null;
  const [h, setH] = useState(c?.h || ""), [p, setP] = useState(c?.p || ""), [t, setT] = useState(c?.t || ""), [b, setB] = useState(c?.b || baralho);
  const sug = !c && pronto && h.trim() ? verbete(h.trim()) : null;
  function guardar() {
    const novo = { h: h.trim(), p: p.trim() || sug?.p || "", t: t.trim() || sug?.pt || "" };
    if (c && chave(novo.h, novo.p) === k) editar(k, { ...novo, b });
    else { if (c) remover(k); adicionar([novo], b); }
    aoFechar();
  }
  return (
    <Janela titulo={c ? "Editar cartão" : "Novo cartão"} aoFechar={aoFechar}>
      <label className="campo">Chinês<input className="input" lang="zh" value={h} onChange={(e) => setH(e.target.value)} autoCapitalize="off" autoCorrect="off" /></label>
      <label className="campo">Pinyin<input className="input" value={p} placeholder={sug?.p || ""} onChange={(e) => setP(e.target.value)} autoCapitalize="off" autoCorrect="off" /></label>
      <label className="campo">Significado<input className="input" value={t} placeholder={sug?.pt || ""} onChange={(e) => setT(e.target.value)} /></label>
      {sug && <p className="mini">O que ficar em branco é preenchido com o dicionário.</p>}
      {s.baralhos.length > 1 && <div className="chips">{s.baralhos.map((x) => <button type="button" key={x.id} className={"chip" + (b === x.id ? " on" : "")} onClick={() => setB(x.id)}>{x.nome}</button>)}</div>}
      <button className="btn" disabled={!h.trim() || !(t.trim() || sug?.pt)} onClick={guardar}>Guardar</button>
      {c && <button className="btn-ghost cheio" onClick={() => { remover(k); aoFechar(); }}>Apagar cartão</button>}
    </Janela>
  );
}
function FormBaralho({ aoFechar }) {
  const [nome, setNome] = useState("");
  return (
    <Janela titulo="Novo baralho" aoFechar={aoFechar}>
      <input className="input" maxLength={40} aria-label="Nome do baralho" placeholder="Ex.: Falas do meu donghua" value={nome} onChange={(e) => setNome(e.target.value)} />
      <button className="btn" disabled={!nome.trim()} onClick={() => { criarBaralho(nome.trim()); aoFechar(); }}>Criar</button>
    </Janela>
  );
}

/* ---------- um baralho ---------- */
function Baralho({ id, nome, aoVoltar, estudar }) {
  const s = useCartoes();
  const [form, setForm] = useState(null);
  const [apagar, setApagar] = useState(false);
  const [lim, setLim] = useState(80);
  const lista = Object.entries(s.c).filter(([, c]) => c.b === id).reverse();
  const h = paraHoje(id, s), n = h.revisar.length + h.novos.length;
  return (
    <Tela titulo={nome} aoVoltar={aoVoltar} acoes={id !== "meus" && <button type="button" className="btn-i" aria-label="Apagar baralho" onClick={() => setApagar(true)}><Icone nome="apagar" /></button>}>
      <div className="acoes">
        <button type="button" className="btn pequeno" disabled={!n} onClick={() => estudar(id)}>{n ? `Estudar ${n}` : "Nada para hoje"}</button>
        <button type="button" className="btn-c" onClick={() => setForm("")}><Icone nome="adicionar" /><span>Novo cartão</span></button>
      </div>
      {!lista.length && <Vazio zh="空">Toque em + numa palavra do dicionário, da leitura ou do livro para guardar aqui. Você também pode criar seus próprios cartões.</Vazio>}
      <div className="lista">
        {lista.slice(0, lim).map(([k, c]) => (
          <div key={k} className="linha">
            <button type="button" className="linha-abre" onClick={() => setForm(k)}>
              <span className="linha-topo"><Hz h={c.h} p={c.p} className="linha-hz" /><Py p={c.p} /></span>
              <span className="linha-pt">{c.t}</span>
            </button>
            <span className={"sit " + situacao(c)}>{situacao(c)}</span>
            <Ouvir texto={c.h} pinyin={c.p} />
          </div>
        ))}
      </div>
      {lista.length > lim && <button type="button" className="btn-ghost cheio" onClick={() => setLim(lim + 100)}>Mostrar mais ({lista.length - lim})</button>}
      {form !== null && <FormCartao k={form} baralho={id} aoFechar={() => setForm(null)} />}
      {apagar && <Modal perigo titulo="Apagar este baralho?" texto={`Os ${lista.length} cartões de “${nome}” e o progresso deles serão apagados.`} confirmar="Apagar" onOk={() => { removerBaralho(id); setApagar(false); aoVoltar(); }} onCancel={() => setApagar(false)} />}
    </Tela>
  );
}

/* ---------- baralho pronto ---------- */
function Pronto({ b, aoVoltar }) {
  const s = useCartoes();
  const palavras = useMemo(() => b.palavras(), [b]);
  const faltam = palavras.filter((w) => !s.c[chave(w.h, w.p)]);
  const [lim, setLim] = useState(60);
  const por = (n) => { adicionar(faltam.slice(0, n), "meus"); vibrar(12); };
  return (
    <Tela titulo={b.nome} aoVoltar={aoVoltar}>
      <p className="mini">{palavras.length} palavras{palavras.length > faltam.length && `, ${palavras.length - faltam.length} já nos seus cartões`}. Adicione aos poucos: entram até {s.porDia} palavras novas por dia.</p>
      {faltam.length > 0 && <div className="acoes">{faltam.length > 20 && <button type="button" className="btn-c" onClick={() => por(20)}><Icone nome="adicionar" /><span>As próximas 20</span></button>}<button type="button" className="btn-c" onClick={() => por(faltam.length)}><Icone nome="adicionar" /><span>Todas ({faltam.length})</span></button></div>}
      <div className="lista">
        {palavras.slice(0, lim).map((w, i) => {
          const tem = !!s.c[chave(w.h, w.p)];
          return (
            <div key={w.h + i} className="linha">
              <button type="button" className="linha-abre" onClick={() => abrirVerbete(w.h, w.p)}><span className="linha-topo"><Hz h={w.h} p={w.p} className="linha-hz" /><Py p={w.p} /></span><span className="linha-pt">{w.t}</span></button>
              <button type="button" className={"btn-i" + (tem ? " on" : "")} aria-pressed={tem} aria-label={tem ? `Tirar ${w.h} dos cartões` : `Guardar ${w.h} nos cartões`} onClick={() => (tem ? remover(chave(w.h, w.p)) : adicionar([w]))}><Icone nome={tem ? "check" : "adicionar"} /></button>
            </div>
          );
        })}
      </div>
      {palavras.length > lim && <button type="button" className="btn-ghost cheio" onClick={() => setLim(lim + 100)}>Mostrar mais ({palavras.length - lim})</button>}
    </Tela>
  );
}

/* ---------- lista de baralhos ---------- */
export default function Cartoes({ estudar }) {
  const s = useCartoes();
  const [aberto, setAberto] = useState(null);
  const [form, setForm] = useState("");
  const prontos = useMemo(baralhosProntos, []);
  const h = paraHoje("", s), n = h.revisar.length + h.novos.length;
  const contar = (id) => Object.values(s.c).filter((c) => c.b === id).length;
  return (
    <div>
      <section className="cartao cta">
        <div><span className="mini">Para hoje</span><h3>{n ? [h.revisar.length && `${h.revisar.length} para revisar`, h.novos.length && `${h.novos.length} ${h.novos.length === 1 ? "novo" : "novos"}`].filter(Boolean).join(" e ") : Object.keys(s.c).length ? "Tudo em dia" : "Você ainda não tem cartões"}</h3></div>
        {n > 0 && <button type="button" className="btn pequeno" onClick={() => estudar("")}>Estudar</button>}
      </section>
      <div className="cab-sec"><h3>Meus baralhos</h3><button type="button" className="ver-mais" onClick={() => setForm("baralho")}>Novo baralho</button></div>
      <div className="lista">
        {s.baralhos.map((b) => { const d = paraHoje(b.id, s); return (
          <button type="button" key={b.id} className="linha baralho" onClick={() => setAberto({ meu: b })}>
            <span className="selo" lang="zh">{b.id === "meus" ? "我" : [...b.nome][0]}</span>
            <span className="baralho-t"><b>{b.nome}</b><small>{contar(b.id)} {contar(b.id) === 1 ? "cartão" : "cartões"}</small></span>
            {d.revisar.length + d.novos.length > 0 && <span className="conta">{d.revisar.length + d.novos.length}</span>}
          </button>
        ); })}
      </div>
      <h3 className="sub">Baralhos prontos</h3>
      <div className="lista">
        {prontos.map((b) => (
          <button type="button" key={b.id} className="linha baralho" onClick={() => setAberto({ pronto: b })}>
            <span className="selo" lang="zh">{b.zh}</span><span className="baralho-t"><b>{b.nome}</b><small>{b.desc}</small></span><Icone nome="ir" t={18} />
          </button>
        ))}
      </div>
      <h3 className="sub">Como estudar</h3>
      <div className="cartao">
        <b>Frente do cartão</b>
        <div className="chips">{[["zh", "Chinês"], ["pt", "Português"], ["som", "Só o som"]].map(([id, nome]) => <button type="button" key={id} className={"chip" + (s.frente === id ? " on" : "")} aria-pressed={s.frente === id} onClick={() => configurar({ frente: id })}>{nome}</button>)}</div>
        <b className="mt">Palavras novas por dia</b>
        <div className="chips">{[5, 10, 15, 25, 40].map((x) => <button type="button" key={x} className={"chip" + (s.porDia === x ? " on" : "")} aria-pressed={s.porDia === x} onClick={() => configurar({ porDia: x })}>{x}</button>)}</div>
      </div>
      {aberto?.meu && <Baralho id={aberto.meu.id} nome={aberto.meu.nome} aoVoltar={() => setAberto(null)} estudar={estudar} />}
      {aberto?.pronto && <Pronto b={aberto.pronto} aoVoltar={() => setAberto(null)} />}
      {form === "baralho" && <FormBaralho aoFechar={() => setForm("")} />}
    </div>
  );
}
