// Aulas: primeiros passos, trilha de unidades, livro e gramática.
import { useEffect, useRef, useState } from "react";
import { UNIDADES, SECOES } from "./data.js";
import { liberada, PARTES, proximasEtapas } from "./progresso.js";
import { Abas, Estrelas, Icone } from "./pecas.jsx";
import { AbaPassos } from "./Passos.jsx";
import Livro from "./Livro.jsx";
import Gramatica from "./Gramatica.jsx";

function Unidade({ s, u, ui, aberta, trocar, atual, iniciar, refAberta }) {
  const lib = liberada(s, ui), feita = !!s.feitas[u.id + "-4"];
  return (
    <div ref={aberta ? refAberta : null} className={"unidade" + (lib ? "" : " trancada")}>
      <button type="button" className="unidade-cab" aria-expanded={aberta} disabled={!lib} onClick={trocar}>
        <span className="selo" lang="zh">{u.icone}</span>
        <span className="un-txt"><b>{u.titulo}</b><span>{lib ? u.desc : "Passe no teste da unidade anterior"}</span></span>
        <span className={"un-st" + (feita ? " ok" : "")}><Icone nome={!lib ? "cadeado" : feita ? "check" : aberta ? "recolher" : "abrir"} t={20} /></span>
      </button>
      {aberta && lib && (
        <div className="nos">
          {PARTES.map((pt) => {
            const id = `${u.id}-${pt.n}`, est = s.feitas[id] || 0, pode = pt.n === 1 || est > 0 || !!s.feitas[`${u.id}-${pt.n - 1}`];
            const aqui = atual && atual.u.id === u.id && atual.pt.n === pt.n;
            return (
              <button type="button" key={id} disabled={!pode} className={"no" + (est ? " feito" : "") + (pt.n === 4 ? " teste" : "") + (aqui ? " atual" : "")} onClick={() => iniciar(u.id, pt.n)}>
                <span className="no-c">{est ? <Icone nome="check" t={18} /> : pt.n === 4 ? <span lang="zh">试</span> : pt.n}</span>
                <span className="no-n">{pt.nome}{est ? <Estrelas n={est} /> : <small>{!pode ? "bloqueada" : aqui ? "próxima" : ""}</small>}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Trilha({ s, iniciar, testarNivel }) {
  const prox = proximasEtapas(s, 1)[0];
  const [secao, setSecao] = useState(prox ? prox.u.secao : SECOES[0].id);
  const [aberta, setAberta] = useState(prox ? prox.ui : 0);
  const refAberta = useRef(null);
  useEffect(() => { if (prox && prox.ui > 1) refAberta.current?.scrollIntoView({ block: "center" }); }, []);
  return SECOES.map((sec) => {
    const us = UNIDADES.map((u, ui) => ({ u, ui })).filter((x) => x.u.secao === sec.id);
    if (!us.length) return null;
    const feitas = us.filter((x) => s.feitas[x.u.id + "-4"]).length, aberto = secao === sec.id;
    return (
      <div key={sec.id}>
        <button type="button" className="secao secao-btn" style={{ "--cor": sec.cor }} aria-expanded={aberto} onClick={() => setSecao(aberto ? "" : sec.id)}>
          <span>{sec.nome}</span><small>{feitas}/{us.length} <Icone nome={aberto ? "recolher" : "abrir"} t={16} /></small>
        </button>
        {aberto && !liberada(s, us[0].ui) && (
          <div className="cartao pular">
            <b>Já sabe este nível?</b>
            <span className="mini">Faça um teste com 20 perguntas. Com até 3 erros, você pula direto para cá.</span>
            <button type="button" className="btn pequeno" onClick={() => testarNivel(sec.id)}>Fazer o teste de nível</button>
          </div>
        )}
        {aberto && us.map(({ u, ui }) => <Unidade key={u.id} {...{ s, u, ui, iniciar, refAberta }} aberta={aberta === ui} atual={prox} trocar={() => setAberta(aberta === ui ? -1 : ui)} />)}
      </div>
    );
  });
}

export default function Aulas({ s, sub, trocarSub, iniciar, iniciarPasso, iniciarSom, parte, trocarParte, testarNivel, abrirLicao, abrirPonto }) {
  return (
    <div>
      <h1 className="titulo-pg">Aulas</h1>
      <Abas rotulo="Tipo de aula" abas={[["passos", "Começo"], ["trilha", "Trilha"], ["livro", "Livro"], ["gramatica", "Gramática"]]} atual={sub} trocar={trocarSub} />
      {sub === "passos" && <AbaPassos {...{ s, iniciarPasso, iniciarSom, parte, trocarParte }} />}
      {sub === "trilha" && <Trilha s={s} iniciar={iniciar} testarNivel={testarNivel} />}
      {sub === "livro" && <Livro abrir={abrirLicao} />}
      {sub === "gramatica" && <Gramatica abrir={abrirPonto} />}
    </div>
  );
}
