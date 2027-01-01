import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { App as CapApp } from "@capacitor/app";
import { UNIDADES, PROVERBIOS, ELOGIOS } from "./data.js";
import { embaralhar, montarLicao, montarTesteNivel, revisaoDePalavras } from "./exercicios.js";
import { ajustarForca, concluirLicao, cumprir, definir, ganharXP, ler, reiniciar, useEstado } from "./store.js";
import { carregarHSK } from "./hsk.js";
import { palavrasAprendidas, proximasEtapas } from "./progresso.js";
import { montarPasso, novosDe, PASSOS, proximoPasso } from "./passos.js";
import { temFigura } from "./Memoria.jsx";
import { adicionar, chave, useCartoes } from "./cartoes.js";
import { fecharUltimo, useAbertos } from "./abertos.js";
import { useVoltar, voltar } from "./voltar.js";
import { calar, falar } from "./tts.js";
import { carregar } from "./dados.js";
import { ComCores, Estrelas, Icone, Misto, Modal, Py } from "./pecas.jsx";
import Licao from "./Licao.jsx";
import Painel from "./Painel.jsx";
import Aulas from "./Aulas.jsx";
import Leitura from "./Leitura.jsx";
import Escrever, { TelaEscrita } from "./Escrever.jsx";
import Dicionario from "./Dicionario.jsx";
import Verbete from "./Verbete.jsx";
import { Estudo } from "./Cartoes.jsx";
import { TelaLicao } from "./Livro.jsx";
import { PontoGramatica } from "./Gramatica.jsx";
import Pinyin from "./Pinyin.jsx";
import { AULAS_DE_SOM, montarSom, palavrasDaAula, proximoSom } from "./sons.js";
import { Ilustra } from "./Som.jsx";
import Palavras from "./Palavras.jsx";
import Musicas, { MiniPlayer } from "./Musicas.jsx";
import Perfil, { Avatar } from "./Perfil.jsx";
import Mais, { Recursos, Sobre } from "./Mais.jsx";

/* ---------- primeira vez ---------- */
function BoasVindas({ aoComecar }) {
  const [passo, setPasso] = useState(1), [nivel, setNivel] = useState("zero");
  const [meta, setMeta] = useState(10), [nome, setNome] = useState("");
  const escolha = (valor, atual, mudar, b, t) => <button type="button" key={valor} role="radio" aria-checked={atual === valor} className={"meta-op" + (atual === valor ? " on" : "")} onClick={() => mudar(valor)}><b>{b}</b><span>{t}</span></button>;
  return (
    <div className="shell sem-nav"><main className="janela boas">
      <div className="boas-corpo">
        <Avatar tamanho={84} />
        <h1 lang="zh">欢迎</h1>
        <p className="saudacao">Boas-vindas ao Mandarim</p>
        {passo === 1 ? (
          <>
            <input className="input" maxLength={20} aria-label="Seu nome" placeholder="Como podemos te chamar?" value={nome} onChange={(e) => setNome(e.target.value)} />
            <p className="centro"><b>Você já estudou chinês?</b></p>
            <div className="metas" role="radiogroup" aria-label="Você já estudou chinês?">
              {escolha("zero", nivel, setNivel, "Nunca", "Quero começar do zero, sem saber nenhum caractere")}
              {escolha("pouco", nivel, setNivel, "Já sei um pouco", "Conheço o pinyin e alguns caracteres")}
            </div>
            <button type="button" className="btn" onClick={() => setPasso(2)}>Continuar</button>
          </>
        ) : (
          <>
            <p className="centro"><b>Quanto tempo por dia?</b></p>
            <p className="mini centro">Poucos minutos por dia valem mais que horas de vez em quando. Dá para mudar depois.</p>
            <div className="metas" role="radiogroup" aria-label="Meta diária">
              {[[10, "Leve", "uma aula curta"], [30, "Regular", "uma ou duas aulas"], [50, "Dedicado", "umas três aulas"]].map(([m, n, t]) => escolha(m, meta, setMeta, n, `${m} XP por dia, ${t}`))}
            </div>
            <button type="button" className="btn" onClick={() => aoComecar({ meta, nome: nome.trim(), iniciante: nivel === "zero", passosVisto: true })}>Começar</button>
            <button type="button" className="ver-mais" onClick={() => setPasso(1)}>Voltar</button>
          </>
        )}
        <p className="mini centro">Sem limite de erros: aprenda no seu tempo.</p>
      </div>
    </main></div>
  );
}

/* ---------- fim de uma lição ---------- */
function Petalas() {
  const ps = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ l: Math.random() * 100, d: Math.random() * 2.5, t: 3 + Math.random() * 3, c: ["#e0678a", "#b497c4", "#f4b650"][i % 3] })), []);
  return <div className="petalas" aria-hidden="true">{ps.map((p, i) => <i key={i} style={{ left: p.l + "%", animationDelay: p.d + "s", animationDuration: p.t + "s", background: p.c }} />)}</div>;
}
function FimDoPasso({ id }) {
  const p = PASSOS.find((x) => x.id === id), ultimo = !proximoPasso(ler());
  return (
    <div className="cartao citacao">
      {p.c && <p className="prov-h" lang="zh">{[...p.c].join(" ")}</p>}
      <p>{ultimo ? "Você terminou os Primeiros passos. Agora a trilha continua com palavras e frases, e o Painel completo está aberto." : p.c ? "Estes caracteres voltam amanhã nos seus cartões. Rever no dia seguinte é o que fixa na memória." : "Repita esta revisão quando quiser: as perguntas mudam."}</p>
    </div>
  );
}
function FimDoSom({ id }) {
  const a = AULAS_DE_SOM.find((x) => x.id === id), prox = proximoSom(ler());
  return (
    <div className="cartao citacao">
      <div className="ilu-l">{embaralhar(palavrasDaAula(a)).slice(0, 4).map((w) => <button type="button" key={w.h} onClick={() => falar(w.h, { pinyin: w.p })} aria-label={`Ouvir ${w.p}, ${w.t}`}><Ilustra h={w.h} className="ilu-m" /><small>{w.p}</small></button>)}</div>
      <p>{prox ? `Toque e repita mais uma vez em voz alta. Depois vem: ${prox.titulo}.` : "Você passou por todos os sons do pinyin. Agora treine o ouvido em Mais, Pinyin e tons."}</p>
    </div>
  );
}
function Resultado({ r, aoFechar, repetir }) {
  useVoltar(true, aoFechar);
  const c = useCartoes();
  const p = useMemo(() => PROVERBIOS[Math.floor(Math.random() * PROVERBIOS.length)], []);
  const elogio = useMemo(() => ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)], []);
  const nota = Math.max(0, Math.round((1 - r.erros / Math.max(1, r.total)) * 100));
  const novas = (r.palavras || []).filter((w) => !c.c[chave(w.h, w.p)]);
  return createPortal(
    <div className="tela resultado" role="dialog" aria-modal="true" aria-label="Resultado">
      {!r.falhou && <Petalas />}
      <div className="tela-in"><div className="tela-corpo"><div className="res-corpo">
        {r.falhou ? (
          <>
            <p className="res-zh" lang="zh">加油</p><h1>Quase lá!</h1>
            <p>{r.modo === "nivel" ? `Para pular este nível são aceitos até 3 erros, e você teve ${r.erros}. Estude as unidades em ordem ou tente de novo quando quiser.` : `Você acertou ${nota}% e precisa de 80% para passar. Reveja as palavras da unidade e tente de novo, sem limite de vezes.`}</p>
          </>
        ) : (
          <>
            <p className="res-zh pop" lang="zh">{r.estrelas === 3 ? "完美" : "很好"}</p>
            <h1>{r.titulo}</h1>
            <p className="estrelas"><Estrelas n={r.estrelas} /></p>
            <p className="el"><Misto texto={elogio[0]} /> <Py p={elogio[1]} /><br />{elogio[2]}</p>
            <p className="res-xp">+{r.xp} XP</p>
            <p className="mini centro">{r.acertos} {r.acertos === 1 ? "acerto" : "acertos"} e {r.erros} {r.erros === 1 ? "erro" : "erros"}</p>
          </>
        )}
        {novas.length > 0 && <button type="button" className="btn-ghost cheio" onClick={() => adicionar(novas)}>Guardar as palavras nos cartões ({novas.length})</button>}
        {r.passo && <FimDoPasso id={r.passo} />}
        {r.som && <FimDoSom id={r.som} />}
        {r.palavras && !novas.length && <p className="mini">As palavras desta lição já estão nos seus cartões.</p>}
        {!r.passo && !r.som && <div className="cartao citacao"><p className="prov-h" lang="zh">{p.h}</p><p className="prov-p"><Py p={p.p} /></p><p className="mini">{p.t}</p></div>}
        <button type="button" className="btn" onClick={aoFechar}>Continuar</button>
        {r.falhou && repetir && <button type="button" className="btn-ghost cheio" onClick={repetir}>Tentar o teste de novo</button>}
      </div></div></div>
    </div>, document.body);
}

const ABAS = [["painel", "Painel"], ["aulas", "Aulas"], ["leitura", "Leitura"], ["escrever", "Escrever"], ["dicionario", "Dicionário"], ["mais", "Mais"]];
const TITULOS = { som: "Aula concluída!", passo: "Aula concluída!", teste: "Unidade concluída!", nivel: "Nível liberado!", treino: "Treino concluído!", livro: "Lição concluída!", gramatica: "Ponto praticado!", licao: "Etapa concluída!" };

/* ---------- telas abertas por cima das abas ---------- */
function Abertos() {
  return useAbertos().map((x) => (x.tipo === "verbete" ? <Verbete key={x.id} h={x.h} p={x.p} aoVoltar={fecharUltimo} /> : <TelaEscrita key={x.id} h={x.h} p={x.p} aoVoltar={fecharUltimo} />));
}

export default function App() {
  const s = useEstado();
  const [pronto, setPronto] = useState(false);
  const [aba, setAba] = useState("painel");
  const [subs, setSubs] = useState({ aulas: ler().iniciante ? "passos" : "trilha", leitura: "historias", dicionario: "buscar" });
  const [parte, setParte] = useState("caracteres");                             // lista aberta em Aulas > Começo
  const [licao, setLicao] = useState(""), [ponto, setPonto] = useState("");     // lição do livro e ponto de gramática abertos
  const [pagina, setPagina] = useState(""), [treino, setTreino] = useState("tabela");
  const [estudo, setEstudo] = useState(null);                                   // baralho em estudo ("" = todos)
  const [ativa, setAtiva] = useState(null), [res, setRes] = useState(null);     // exercícios em andamento e resultado
  const [modal, setModal] = useState("");
  const vez = useRef(0);

  useEffect(() => { carregarHSK().catch(() => {}).then(() => setPronto(true)); }, []);
  useEffect(() => {
    const h = CapApp.addListener("backButton", () => { if (!voltar()) abaRef.current === "painel" ? CapApp.minimizeApp() : setAba("painel"); });
    return () => { h.then((x) => x.remove()); };
  }, []);
  const abaRef = useRef(aba);
  abaRef.current = aba;
  useEffect(() => { window.scrollTo(0, 0); }, [aba, subs[aba]]);

  const sub = (nome, valor) => { setSubs((x) => ({ ...x, [nome]: valor })); };
  const irPara = (nome, valor) => { if (valor) sub(nome, valor); setAba(nome); };
  function comecar(a) { calar(); setRes(null); setAtiva({ ...a, n: ++vez.current }); }

  function iniciar(u, parte) {
    const un = UNIDADES.find((x) => x.id === u);
    const palavras = parte === 1 ? un.palavras.slice(0, 5) : parte === 2 ? un.palavras.slice(5) : null;
    comecar({ modo: parte === 4 ? "teste" : "licao", u, parte, palavras, exercicios: montarLicao(u, parte) });
  }
  const iniciarPasso = (id) => comecar({ modo: "passo", id, exercicios: montarPasso(id, temFigura) });
  const iniciarSom = (id) => Promise.all([carregar("pinyin.json"), carregar("ilustra.json")]).then(([d, f]) => comecar({ modo: "som", id, exercicios: montarSom(id, d, f) })).catch(() => {});
  const testarNivel = (secao) => comecar({ modo: "nivel", secao, exercicios: montarTesteNivel(secao) });
  const treinar = (palavras) => comecar({ modo: "treino", exercicios: revisaoDePalavras(palavras) });
  /** Exercícios do livro e da gramática. */
  const exercitar = ({ onde, ...a }) => comecar({ modo: onde, ...a });

  function fim(r) {
    const a = ativa, total = Math.max(1, r.total);
    setAtiva(null); calar();
    const pct = r.erros / total;
    let estrelas = r.erros === 0 ? 3 : pct <= 0.2 ? 2 : 1, falhou = false, xp = 8 + r.acertos + (estrelas === 3 ? 5 : 0);
    if (a.modo === "treino") xp = 5 + r.acertos;
    if (a.modo === "nivel") {
      falhou = r.erros > 3; xp = falhou ? 5 : 40 + r.acertos;
      if (!falhou) definir({ pulos: { ...ler().pulos, [a.secao]: true } });
    }
    if (a.modo === "teste") { falhou = pct > 0.2; xp = falhou ? 5 : 25 + r.acertos; if (!falhou) concluirLicao(`${a.u}-4`, estrelas); }
    if (a.modo === "passo") {
      const p = PASSOS.find((x) => x.id === a.id);
      concluirLicao(a.id, estrelas, "passos");
      adicionar([...novosDe(p), ...(p.w || [])], "passos", { vistos: true, nome: "Primeiros passos" });
    }
    if (a.modo === "som") { concluirLicao(a.id, estrelas, "sons"); cumprir("som"); }
    if (a.modo === "licao") concluirLicao(`${a.u}-${a.parte}`, estrelas);
    if (a.modo === "gramatica") concluirLicao(a.id, estrelas, "gramatica");
    if (a.modo === "livro") {
      // A lição se completa com todos os exercícios juntos ou com as três partes, uma de cada vez.
      if (a.parte === "tudo") concluirLicao(a.id, estrelas, "livro");
      else {
        concluirLicao(`${a.id}/${a.parte}`, estrelas, "livro");
        const partes = ["leitura", "gramatica", "audicao"].map((p) => ler().livro[`${a.id}/${p}`] || 0);
        if (partes.every(Boolean)) concluirLicao(a.id, Math.min(...partes), "livro");
      }
    }
    ganharXP(xp);
    if (["passo", "som", "licao", "teste", "livro", "gramatica"].includes(a.modo) && !falhou) cumprir("aula");
    const titulo = a.modo === "livro" && a.parte !== "tudo" ? "Exercícios concluídos!" : TITULOS[a.modo];
    setRes({ ...r, modo: a.modo, passo: a.modo === "passo" ? a.id : "", som: a.modo === "som" ? a.id : "", titulo, estrelas, xp, falhou, palavras: a.palavras, refazer: a });
  }
  const refazer = (a) => (a.modo === "nivel" ? testarNivel(a.secao) : iniciar(a.u, a.parte));

  /** Atalhos do Painel. */
  function abrir(o) {
    if (o === "aula") { const e = proximasEtapas(ler(), 1)[0]; if (e) iniciar(e.u.id, e.pt.n); }
    else if (o === "estudo") setEstudo("");
    else if (o === "som") { setTreino("treino"); setPagina("pinyin"); }
    else if (o === "cartoes") irPara("dicionario", "cartoes");
    else if (o === "sons" || o === "passos") { setParte(o === "sons" ? "sons" : "caracteres"); irPara("aulas", "passos"); }
    else if (["trilha", "livro"].includes(o)) irPara("aulas", o);
    else if (o === "leitura") irPara("leitura", "historias");
    else irPara(o);
  }
  const aprendidas = useMemo(() => (pronto ? palavrasAprendidas(s) : []), [pronto, s.feitas, s.sabidas, s.passos]);

  if (!pronto) return <div className="carregando" role="status"><b lang="zh">汉</b><span>Abrindo o app…</span></div>;
  if (!s.boasVindas) return <BoasVindas aoComecar={(x) => definir({ ...x, boasVindas: true })} />;
  const fechar = () => setPagina("");
  return (
    <ComCores>
      <div className="shell">
        <div className="janela">
          <nav className="nav" aria-label="Navegação principal">
            <div className="nav-logo"><Avatar tamanho={46} foto={s.foto} /><span className="nav-nome">{s.nome || "Aprendiz"}</span></div>
            {ABAS.map(([k, n]) => <button type="button" key={k} aria-current={aba === k ? "page" : undefined} className={aba === k ? "active" : ""} onClick={() => { calar(); setAba(k); }}><Icone nome={k} /><span>{n}</span></button>)}
          </nav>
          <main className="conteudo">
            {aba === "painel" && (
              <>
                <header className="cab">
                  <button type="button" className="cab-perfil" aria-label="Abrir o perfil" onClick={() => setPagina("perfil")}><Avatar tamanho={42} foto={s.foto} /></button>
                  <h1 className="ola">Olá, {s.nome || "Aprendiz"}!</h1>
                  <div className="pilulas">
                    <span className="pilula" role="img" aria-label={`${s.streak} ${s.streak === 1 ? "dia seguido" : "dias seguidos"} de estudo`}><Icone nome="fogo" t={18} />{s.streak}</span>
                    <span className="pilula" role="img" aria-label={`${s.xp} XP no total`}><Icone nome="brilho" t={18} />{s.xp}</span>
                  </div>
                </header>
                <Painel s={s} abrir={abrir} iniciar={iniciar} iniciarPasso={iniciarPasso} iniciarSom={iniciarSom} />
              </>
            )}
            {aba === "aulas" && <Aulas s={s} sub={subs.aulas} trocarSub={(x) => sub("aulas", x)} iniciar={iniciar} iniciarPasso={iniciarPasso} iniciarSom={iniciarSom} parte={parte} trocarParte={setParte} testarNivel={testarNivel} abrirLicao={setLicao} abrirPonto={setPonto} />}
            {aba === "leitura" && <Leitura sub={subs.leitura} trocarSub={(x) => sub("leitura", x)} abrirLicao={setLicao} />}
            {aba === "escrever" && <Escrever aprendidas={aprendidas} />}
            {aba === "dicionario" && <Dicionario sub={subs.dicionario} trocarSub={(x) => sub("dicionario", x)} estudar={setEstudo} />}
            {aba === "mais" && <Mais abrir={(x) => { setTreino("tabela"); setPagina(x); }} />}
          </main>
          <MiniPlayer aoAbrir={() => setPagina("musicas")} />
        </div>
      </div>

      {licao && <TelaLicao id={licao} aoVoltar={() => setLicao("")} exercitar={exercitar} abrirGramatica={setPonto} trocar={setLicao} />}
      {ponto && <PontoGramatica key={ponto} id={ponto} aoVoltar={() => setPonto("")} exercitar={exercitar} trocar={setPonto} />}
      {pagina === "pinyin" && <Pinyin inicio={treino} aoVoltar={fechar} aoAulas={() => { fechar(); abrir("sons"); }} />}
      {pagina === "palavras" && <Palavras aoVoltar={fechar} treinar={treinar} />}
      {pagina === "musicas" && <Musicas aoVoltar={fechar} />}
      {pagina === "perfil" && <Perfil aoVoltar={fechar} pedirReset={() => setModal("reset")} />}
      {pagina === "recursos" && <Recursos aoVoltar={fechar} />}
      {pagina === "sobre" && <Sobre aoVoltar={fechar} />}
      {estudo !== null && <Estudo baralho={estudo} aoVoltar={() => setEstudo(null)} />}
      {ativa && <Licao key={ativa.n} exercicios={ativa.exercicios} frases={ativa.frases} aoAcertar={ajustarForca} aoSair={() => setModal("sair")} aoFim={fim} />}
      {res && <Resultado r={res} aoFechar={() => setRes(null)} repetir={["teste", "nivel"].includes(res.modo) ? () => refazer(res.refazer) : null} />}
      <Abertos />
      {modal === "sair" && <Modal titulo="Sair da lição?" texto="O que você fez nesta lição será perdido, mas dá para recomeçar quando quiser." confirmar="Continuar estudando" cancelar="Sair" onOk={() => setModal("")} onFundo={() => setModal("")} onCancel={() => { setModal(""); setAtiva(null); calar(); }} />}
      {modal === "reset" && <Modal perigo titulo="Apagar todo o progresso?" texto="XP, sequência, etapas, leituras e lições concluídas serão apagados e não dá para desfazer. Seus cartões, nome, foto e preferências continuam." confirmar="Apagar tudo" onOk={() => { reiniciar(); setModal(""); setPagina(""); }} onCancel={() => setModal("")} />}
    </ComCores>
  );
}
