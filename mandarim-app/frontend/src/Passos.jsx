// Primeiros passos: a lista das aulas e o Painel simples de quem está começando do zero.
import { CARACTERES, PASSOS, passosFeitos, proximoPasso } from "./passos.js";
import { AULAS_DE_SOM, proximoSom, sonsFeitos } from "./sons.js";
import { paraHoje, useCartoes } from "./cartoes.js";
import { abrirVerbete } from "./abertos.js";
import { definir } from "./store.js";
import { Estrelas, Hz, Icone } from "./pecas.jsx";

export function ListaPassos({ s, iniciarPasso }) {
  const prox = proximoPasso(s);
  return (
    <div className="lista">
      {PASSOS.map((p, i) => {
        const est = s.passos[p.id] || 0, aqui = prox?.id === p.id;
        return (
          <button type="button" key={p.id} className={"linha licao-l passo-l" + (aqui ? " proxima" : "")} onClick={() => iniciarPasso(p.id)}>
            <span className={"num" + (est ? " ok" : "")}>{est ? <Icone nome="check" t={18} /> : i + 1}</span>
            <span className="baralho-t"><b>{p.titulo}</b><small lang={p.c ? "zh" : undefined}>{p.c ? [...p.c].join(" ") : "Revisão de todas as aulas"}</small></span>
            {est ? <Estrelas n={est} /> : aqui && <span className="mini">próxima</span>}
          </button>
        );
      })}
    </div>
  );
}

export function ListaSons({ s, iniciarSom }) {
  const prox = proximoSom(s);
  return (
    <div className="lista">
      {AULAS_DE_SOM.map((a, i) => {
        const est = s.sons[a.id] || 0, aqui = prox?.id === a.id;
        return (
          <button type="button" key={a.id} className={"linha licao-l passo-l" + (aqui ? " proxima" : "")} onClick={() => iniciarSom(a.id)}>
            <span className={"num" + (est ? " ok" : "")}>{est ? <Icone nome="check" t={18} /> : i + 1}</span>
            <span className="baralho-t"><b>{a.titulo}</b><small lang="zh-Latn">{a.resumo}</small></span>
            {est ? <Estrelas n={est} /> : aqui && <span className="mini">próxima</span>}
          </button>
        );
      })}
    </div>
  );
}

/** parte: caracteres | sons */
export function AbaPassos({ s, iniciarPasso, iniciarSom, parte, trocarParte }) {
  const sons = parte === "sons";
  return (
    <>
      <div className="partes-b" role="group" aria-label="O que aprender">
        {[["caracteres", "Caracteres", passosFeitos(s), PASSOS.length], ["sons", "Sons", sonsFeitos(s), AULAS_DE_SOM.length]].map(([id, n, a, b]) => <button type="button" key={id} aria-pressed={parte === id} className={"chip" + (parte === id ? " on" : "")} onClick={() => trocarParte(id)}>{n} <small>{a}/{b}</small></button>)}
      </div>
      <p className="mini">{sons ? "O pinyin, um som de cada vez: cada um vem com a figura do que a palavra significa e a dica de como mexer a boca." : "Para quem nunca viu um caractere: cada aula ensina poucos, com desenho, história e escrita, e leva uns 5 minutos."}</p>
      {sons ? <ListaSons s={s} iniciarSom={iniciarSom} /> : <ListaPassos s={s} iniciarPasso={iniciarPasso} />}
    </>
  );
}

/** Painel de quem está começando: uma coisa por vez. */
export default function Comeco({ s, abrir, iniciarPasso, iniciarSom }) {
  const som = proximoSom(s);
  const c = useCartoes(), n = paraHoje("", c).revisar.length;
  const p = proximoPasso(s), feitos = passosFeitos(s);
  const sei = PASSOS.filter((x) => s.passos[x.id]).flatMap((x) => [...x.c]);
  return (
    <>
      {n > 0 && (
        <section className="cartao cta">
          <div><span className="mini">Antes da aula</span><h3>Rever {n} {n === 1 ? "cartão" : "cartões"}</h3><span className="mini">Rever no dia seguinte é o que faz a memória guardar.</span></div>
          <button type="button" className="btn-ghost" onClick={() => abrir("estudo")}>Rever</button>
        </section>
      )}
      <section className="cartao comeco">
        <span className="mini">Primeiros passos · aula {PASSOS.indexOf(p) + 1} de {PASSOS.length}</span>
        <h2>{p.titulo}</h2>
        {p.c && <p className="comeco-c" lang="zh" aria-label={`Caracteres novos: ${[...p.c].map((x) => CARACTERES.get(x).t).join(", ")}`}>{p.c}</p>}
        {feitos === 0 && <p>Você não precisa saber nada antes. Comece por aqui.</p>}
        <button type="button" className="btn" onClick={() => iniciarPasso(p.id)}>{feitos ? "Continuar" : "Começar a primeira aula"}</button>
        <div className="barra g"><div style={{ width: `${(feitos / PASSOS.length) * 100}%` }} /></div>
      </section>
      {som && feitos > 0 && (
        <section className="cartao cta">
          <div><span className="mini">Sons com figuras · aula {AULAS_DE_SOM.indexOf(som) + 1} de {AULAS_DE_SOM.length}</span><h3>{som.titulo}</h3><span className="mini" lang="zh-Latn">{som.resumo}</span></div>
          <button type="button" className="btn-ghost" onClick={() => iniciarSom(som.id)}>Abrir</button>
        </section>
      )}
      {sei.length > 0 && (
        <section className="bloco">
          <h3>Você já conhece {sei.length} caracteres</h3>
          <p className="mini">Toque em um para rever o desenho e a história.</p>
          <div className="sei">{sei.map((h) => <button type="button" key={h} onClick={() => abrirVerbete(h, CARACTERES.get(h).p)}><Hz h={h} p={CARACTERES.get(h).p} /><small>{CARACTERES.get(h).t.split(/[;,]/)[0]}</small></button>)}</div>
        </section>
      )}
      <section className="bloco"><h3>O caminho</h3><ListaPassos s={s} iniciarPasso={iniciarPasso} /></section>
      <button type="button" className="btn-ghost cheio" onClick={() => definir({ iniciante: false, passosVisto: true })}>Já sei o básico: mostrar o painel completo</button>
    </>
  );
}
