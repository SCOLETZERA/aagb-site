import { useEffect, useMemo, useRef, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { UNIDADES, SECOES, TONS, PROVERBIOS, ELOGIOS } from "./data.js";
import { montarLicao, revisaoDePalavras, TODAS_PALAVRAS } from "./exercicios.js";
import { useEstado, ganharXP, concluirLicao, ajustarForca, definir, reiniciar } from "./store.js";
import { configurarLembrete } from "./notif.js";
import { falar } from "./tts.js";
import { Glicinia, Nuvem, Selo, Sol } from "./Arte.jsx";
import Licao from "./Licao.jsx";

const PARTES = [{ n: 1, nome: "Palavras 1" }, { n: 2, nome: "Palavras 2" }, { n: 3, nome: "Frases" }, { n: 4, nome: "Teste" }];

function proverboDoDia() {
  const d = new Date(); const n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return PROVERBIOS[n % PROVERBIOS.length];
}

function Modal({ titulo, texto, confirmar, cancelar = "Cancelar", onOk, onCancel, onFundo, perigo }) {
  return (
    <div className="modal-fundo" role="dialog" aria-modal="true" aria-label={titulo} onClick={onFundo || onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{titulo}</h3><p>{texto}</p>
        <button className={"btn" + (perigo ? " btn-err" : "")} onClick={onOk}>{confirmar}</button>
        <button className="btn-ghost cheio" onClick={onCancel}>{cancelar}</button>
      </div>
    </div>
  );
}

function BoasVindas({ onComeco }) {
  const [meta, setMeta] = useState(30);
  return (
    <div className="boas">
      <Glicinia largura={420} altura={190} semente={5} cachos={11} />
      <Nuvem className="n1" /><Sol />
      <div className="boas-corpo">
        <Selo texto="学" tamanho={72} />
        <h1>欢迎！</h1>
        <p className="el">Bem-vindo(a) ao Mandarim</p>
        <p className="mini centro">Poucos minutos por dia valem mais que horas de vez em quando. Escolha um ritmo que caiba na sua rotina:</p>
        <div className="metas">
          {[[10, "Leve", "≈ 2 min"], [30, "Regular", "≈ 5 min"], [50, "Dedicado", "≈ 10 min"]].map(([m, n, t]) => (
            <button key={m} className={"meta-op" + (meta === m ? " on" : "")} onClick={() => setMeta(m)}><b>{n}</b><span>{m} XP · {t}/dia</span></button>
          ))}
        </div>
        <button className="btn" onClick={() => onComeco(meta)}>Começar a jornada</button>
        <p className="mini centro">Sem limite de erros nem de vidas: aprenda no seu tempo.</p>
      </div>
    </div>
  );
}

function Topo({ s }) {
  return (
    <div className="topo">
      <span title="Dias seguidos" aria-label={`Ofensiva: ${s.streak} dias`}>🔥 {s.streak}</span>
      <span title="Meta do dia" aria-label={`XP de hoje ${s.xpHoje} de ${s.meta}`}>🎯 {s.xpHoje}/{s.meta}</span>
      <span title="XP total" aria-label={`XP total ${s.xp}`}>✨ {s.xp}</span>
    </div>
  );
}

function proximaEtapa(s) {
  for (let ui = 0; ui < UNIDADES.length; ui++) for (const pt of PARTES) if (!s.feitas[`${UNIDADES[ui].id}-${pt.n}`]) return { ui, u: UNIDADES[ui], pt };
  return null;
}

function Trilha({ s, iniciar }) {
  const p = useMemo(proverboDoDia, []);
  const meta = Math.min(100, Math.round((s.xpHoje / s.meta) * 100));
  const prox = proximaEtapa(s);
  const desbloqueada = (ui) => ui === 0 || !!s.feitas[UNIDADES[ui - 1].id + "-4"];
  const [aberta, setAberta] = useState(prox ? prox.ui : 0);
  const refAberta = useRef(null);
  useEffect(() => { if (prox && prox.ui > 1) refAberta.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, []);
  return (
    <div>
      <div className="heroi">
        <Glicinia largura={420} altura={150} cachos={10} />
        <Nuvem className="n1" /><Nuvem className="n2" /><Sol />
        <div className="heroi-txt">
          <h1>学中文 <small>Aprender mandarim</small></h1>
          <p className="proverbio-h" lang="zh">{p.h}</p>
          <p className="pinyin-claro">{p.p}</p>
          <p className="proverbio-t">“{p.t}”</p>
        </div>
      </div>

      {prox ? (
        <div className="card cta">
          <div><span className="mini">Continue de onde parou</span><b>Unidade {prox.ui + 1} · {prox.u.titulo}</b><span className="mini">{prox.pt.nome}</span></div>
          <button className="btn pequeno" onClick={() => iniciar({ id: `${prox.u.id}-${prox.pt.n}`, u: prox.u.id, parte: prox.pt.n })}>Continuar ▶</button>
        </div>
      ) : <div className="card cta"><b>🎉 Você completou todas as unidades!</b></div>}

      <div className="card meta">
        <div className="meta-l"><b>Meta de hoje</b><span>{s.xpHoje}/{s.meta} XP {meta >= 100 && "🎉"}</span></div>
        <div className="barra g" role="progressbar" aria-valuenow={meta} aria-valuemin="0" aria-valuemax="100"><div style={{ width: meta + "%" }} /></div>
        <p className="mini">{s.xpHoje >= s.meta ? "Meta batida! Cada lição extra é um presente para o seu eu do futuro." : s.streak > 0 ? `${s.streak} dia(s) seguidos — falta pouco para manter a chama 🔥` : "Complete uma lição hoje para acender sua ofensiva 🔥"}</p>
      </div>

      {SECOES.map((sec) => (
        <div key={sec.id}>
          <div className="secao" style={{ background: sec.cor }}>{sec.nome}</div>
          {UNIDADES.map((u, ui) => u.secao !== sec.id ? null : (
            <div key={u.id} ref={aberta === ui ? refAberta : null} className={"unidade" + (desbloqueada(ui) ? "" : " trancada")}>
              <button className="unidade-cab" aria-expanded={aberta === ui} disabled={!desbloqueada(ui)} onClick={() => setAberta(aberta === ui ? -1 : ui)}>
                <Selo texto={u.icone} tamanho={46} />
                <div className="un-txt"><b>Unidade {ui + 1} · {u.titulo}</b><span>{desbloqueada(ui) ? u.desc : "Passe no teste da unidade anterior para liberar"}</span></div>
                <span className="un-st">{desbloqueada(ui) ? (s.feitas[u.id + "-4"] ? "✅" : aberta === ui ? "▴" : "▾") : "🔒"}</span>
              </button>
              {aberta === ui && desbloqueada(ui) && (
                <div className="nos">
                  {PARTES.map((pt) => {
                    const id = `${u.id}-${pt.n}`;
                    const lib = pt.n === 1 || !!s.feitas[`${u.id}-${pt.n - 1}`];
                    const est = s.feitas[id] || 0;
                    const atual = prox && prox.u.id === u.id && prox.pt.n === pt.n;
                    return (
                      <button key={id} disabled={!lib} className={"no" + (est ? " feito" : "") + (pt.n === 4 ? " teste" : "") + (atual ? " atual" : "")} onClick={() => iniciar({ id, u: u.id, parte: pt.n })}>
                        <span className="no-c">{pt.n === 4 ? "📜" : est ? "★" : pt.n}</span>
                        <span className="no-n">{pt.nome}<small>{!lib ? "🔒 bloqueado" : est ? "refazer" : atual ? "próxima" : ""}</small></span>
                        <span className="est">{"★".repeat(est)}{"☆".repeat(Math.max(0, 3 - est))}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function palavrasAprendidas(s) {
  const out = [];
  UNIDADES.forEach((u) => {
    if (s.feitas[u.id + "-1"]) out.push(...u.palavras.slice(0, 5));
    if (s.feitas[u.id + "-2"]) out.push(...u.palavras.slice(5));
  });
  return out;
}

function Revisar({ s, treinar }) {
  const ap = palavrasAprendidas(s);
  const fracas = [...ap].sort((a, b) => (s.forca[a.h] || 0) - (s.forca[b.h] || 0));
  return (
    <div className="pad">
      <h2>Revisão 复习</h2>
      <p className="mini">Repetir é o segredo da memória. Treine as palavras mais fracas, sem pressão.</p>
      {ap.length < 5 ? <div className="card vazio">🌸<br />Complete a primeira lição para liberar a revisão.</div> : (
        <>
          <button className="btn" onClick={() => treinar(fracas)}>🌸 Treinar palavras mais fracas</button>
          <h3>Suas palavras ({ap.length})</h3>
          {fracas.map((w) => (
            <button key={w.h} className="linha-palavra" onClick={() => falar(w.h)} aria-label={`${w.h}, ${w.p}, ${w.t}. Tocar para ouvir`}>
              <b className="hz" lang="zh">{w.h}</b><span className="pinyin">{w.p}</span><span className="sig">{w.t}</span>
              <span className="forca" aria-label={`Força ${s.forca[w.h] || 0} de 5`}>{"●".repeat(s.forca[w.h] || 0)}{"○".repeat(5 - (s.forca[w.h] || 0))}</span>
            </button>
          ))}
        </>
      )}
    </div>
  );
}

function Dicionario({ s }) {
  const [q, setQ] = useState("");
  const aprendidas = new Set(palavrasAprendidas(s).map((w) => w.h));
  const lista = TODAS_PALAVRAS.filter((w) => aprendidas.has(w.h) && (!q || w.h.includes(q) || w.p.toLowerCase().includes(q.toLowerCase()) || w.t.toLowerCase().includes(q.toLowerCase())));
  const som = { mā: "妈", má: "麻", mǎ: "马", mà: "骂", ma: "吗" };
  return (
    <div className="pad">
      <h2>Tons 声调</h2>
      {TONS.map((t) => (
        <button key={t.nome} className="card tom" onClick={() => falar(som[t.simbolo])}>
          <div className="tom-s">{t.simbolo}</div><div><b>{t.nome}</b><div className="mini">{t.desc}</div></div>
        </button>
      ))}
      <h2>Dicionário 词典</h2>
      <input className="input" type="search" aria-label="Buscar palavra" placeholder="Buscar em chinês, pinyin ou português" value={q} onChange={(e) => setQ(e.target.value)} />
      {lista.length === 0 && <div className="card vazio">📖<br />{q ? "Nada encontrado." : "As palavras que você aprender aparecem aqui."}</div>}
      {lista.map((w) => (
        <button key={w.h} className="linha-palavra" onClick={() => falar(w.h)}><b className="hz" lang="zh">{w.h}</b><span className="pinyin">{w.p}</span><span className="sig">{w.t}</span></button>
      ))}
    </div>
  );
}

function Interruptor({ rotulo, desc, ligado, onChange }) {
  return (
    <button className="interruptor" role="switch" aria-checked={ligado} onClick={() => onChange(!ligado)}>
      <span><b>{rotulo}</b><small>{desc}</small></span><i className={ligado ? "on" : ""}><em /></i>
    </button>
  );
}

function Perfil({ s, pedirReset }) {
  const feitas = Object.keys(s.feitas).length;
  const total = UNIDADES.length * 4;
  const nPal = palavrasAprendidas(s).length;
  const [aviso, setAviso] = useState("");
  async function lembrete(ativo, hora) {
    const ok = await configurarLembrete(ativo, hora);
    definir({ lembrete: { ativo: ativo && ok, hora } });
    setAviso(ativo && !ok ? "Não foi possível ativar: permita notificações nas configurações do Android." : "");
  }
  return (
    <div className="pad">
      <div className="card perfil-cab"><Selo texto="我" tamanho={64} /><div><h2>Aprendiz</h2><span className="mini">Nível: {nPal < 30 ? "入门 Iniciante" : nPal < 100 ? "基础 Básico" : nPal < 220 ? "进步 Intermediário" : "二级 HSK 2"}</span></div></div>
      <div className="stats">
        <div className="card"><b>🔥 {s.streak}</b><span>ofensiva</span></div>
        <div className="card"><b>🏆 {s.melhor}</b><span>melhor</span></div>
        <div className="card"><b>✨ {s.xp}</b><span>XP total</span></div>
        <div className="card"><b>📖 {nPal}</b><span>palavras</span></div>
      </div>
      <div className="card"><b>Progresso do curso</b><div className="barra g"><div style={{ width: Math.round((feitas / total) * 100) + "%" }} /></div><span className="mini">{feitas} de {total} etapas</span></div>
      <div className="card">
        <b>Meta diária</b>
        <div className="chips">{[10, 30, 50, 100].map((m) => <button key={m} className={"chip" + (s.meta === m ? " on" : "")} onClick={() => definir({ meta: m })}>{m} XP</button>)}</div>
      </div>
      <div className="card">
        <Interruptor rotulo="Tocar áudio automaticamente" desc="Ouvir as palavras ao aparecerem" ligado={s.prefs.auto} onChange={(v) => definir({ prefs: { ...s.prefs, auto: v } })} />
        <Interruptor rotulo="Vibração" desc="Retorno tátil ao acertar e errar" ligado={s.prefs.vibrar} onChange={(v) => definir({ prefs: { ...s.prefs, vibrar: v } })} />
      </div>
      <div className="card">
        <b>Lembrete diário 🔔</b>
        <p className="mini">Uma notificação por dia com um provérbio para te manter no caminho.</p>
        <div className="chips">
          <button className={"chip" + (s.lembrete.ativo ? " on" : "")} onClick={() => lembrete(!s.lembrete.ativo, s.lembrete.hora)}>{s.lembrete.ativo ? "Ativado" : "Desativado"}</button>
          {[8, 12, 19, 21].map((h) => <button key={h} className={"chip" + (s.lembrete.hora === h ? " on" : "")} onClick={() => lembrete(s.lembrete.ativo, h)}>{h}h</button>)}
        </div>
        {aviso && <p className="mini erro-t" role="alert">{aviso}</p>}
      </div>
      <button className="btn-ghost cheio" onClick={pedirReset}>Reiniciar progresso</button>
    </div>
  );
}

function Petalas() {
  const ps = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ l: Math.random() * 100, d: Math.random() * 2.5, t: 3 + Math.random() * 3, c: ["#e8a0b4", "#b9a4dc", "#f3c6a8"][i % 3] })), []);
  return <div className="petalas" aria-hidden="true">{ps.map((p, i) => <i key={i} style={{ left: p.l + "%", animationDelay: p.d + "s", animationDuration: p.t + "s", background: p.c }} />)}</div>;
}

function Resultado({ r, voltar, repetir }) {
  const p = useMemo(() => PROVERBIOS[Math.floor(Math.random() * PROVERBIOS.length)], []);
  const el = useMemo(() => ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)], []);
  const falhou = r.teste && !r.passou;
  return (
    <div className="resultado">
      <Glicinia largura={420} altura={170} semente={3} cachos={11} />
      {!falhou && <Petalas />}
      <div className="res-corpo">
        {falhou ? (
          <>
            <div className="res-icone">📜</div><h1>Quase lá!</h1>
            <p>Você precisa de 80% para passar e fez {Math.max(0, Math.round((1 - r.erros / Math.max(1, r.total)) * 100))}%. Revise as palavras da unidade e tente de novo — sem limite de tentativas.</p>
          </>
        ) : (
          <>
            <div className="res-icone pop">{r.estrelas === 3 ? "🌟" : "🌸"}</div>
            <h1>{r.teste ? "Unidade concluída!" : r.treino ? "Revisão concluída!" : "Lição concluída!"}</h1>
            <div className="estrelas" aria-label={`${r.estrelas} de 3 estrelas`}>{"★".repeat(r.estrelas || 0)}{"☆".repeat(3 - (r.estrelas || 0))}</div>
            <p className="el">{el}</p>
            <div className="res-xp">+{r.xp} XP</div>
            <p className="mini centro">{r.acertos} acertos · {r.erros} {r.erros === 1 ? "erro" : "erros"}</p>
          </>
        )}
        <div className="card citacao"><div className="proverbio-h" lang="zh">{p.h}</div><div className="pinyin">{p.p}</div><div className="mini">“{p.t}”</div></div>
        <button className="btn" onClick={voltar}>Continuar</button>
        {falhou && repetir && <button className="btn-ghost cheio" onClick={repetir}>Tentar o teste de novo</button>}
      </div>
    </div>
  );
}

export default function App() {
  const s = useEstado();
  const [aba, setAba] = useState("trilha");
  const [ativa, setAtiva] = useState(null);
  const [res, setRes] = useState(null);
  const [modal, setModal] = useState(null); // "sair" | "reset" | "fechar"

  function iniciar({ id, u, parte }) { setRes(null); setAtiva({ id, u, parte, modo: parte === 4 ? "teste" : "licao", exercicios: montarLicao(u, parte) }); }
  function treinar(palavras) { setAtiva({ id: null, modo: "treino", exercicios: revisaoDePalavras(palavras) }); }

  function fim(r) {
    const a = ativa; setAtiva(null);
    const total = Math.max(1, r.total);
    if (a.modo === "treino") { const xp = 5 + r.acertos; ganharXP(xp); return setRes({ ...r, treino: true, xp, estrelas: r.erros === 0 ? 3 : 2 }); }
    if (a.modo === "teste") {
      const passou = r.erros <= Math.floor(total * 0.2);
      const estrelas = r.erros === 0 ? 3 : r.erros <= 1 ? 2 : 1;
      const xp = 25 + r.acertos;
      if (passou) { concluirLicao(a.id, estrelas); ganharXP(xp); }
      return setRes({ ...r, teste: true, passou, estrelas, xp, refazer: a });
    }
    const estrelas = r.erros === 0 ? 3 : r.erros <= 2 ? 2 : 1;
    const xp = 8 + r.acertos + (estrelas === 3 ? 5 : 0);
    concluirLicao(a.id, estrelas); ganharXP(xp);
    setRes({ ...r, estrelas, xp });
  }

  // Botão "voltar" do Android: nunca fecha o app por engano no meio de uma lição
  const estadoRef = useRef({});
  estadoRef.current = { ativa, res, aba, modal };
  useEffect(() => {
    const h = CapApp.addListener("backButton", () => {
      const { ativa, res, aba, modal } = estadoRef.current;
      if (modal) setModal(null);
      else if (ativa) setModal("sair");
      else if (res) setRes(null);
      else if (aba !== "trilha") setAba("trilha");
      else CapApp.exitApp();
    });
    return () => { h.then((x) => x.remove()); };
  }, []);

  let tela;
  if (!s.boasVindas) tela = <BoasVindas onComeco={(meta) => definir({ meta, boasVindas: true })} />;
  else if (ativa) tela = <Licao key={ativa.id + ativa.modo} exercicios={ativa.exercicios} modo={ativa.modo} onAcerto={ajustarForca} onSair={() => setModal("sair")} onFim={fim} />;
  else if (res) tela = <Resultado r={res} voltar={() => setRes(null)} repetir={res.refazer ? () => iniciar(res.refazer) : null} />;
  else tela = (
    <div className="app">
      <Topo s={s} />
      <main>
        {aba === "trilha" && <Trilha s={s} iniciar={iniciar} />}
        {aba === "revisar" && <Revisar s={s} treinar={treinar} />}
        {aba === "dic" && <Dicionario s={s} />}
        {aba === "perfil" && <Perfil s={s} pedirReset={() => setModal("reset")} />}
      </main>
      <nav className="nav" aria-label="Navegação principal">
        {[["trilha", "🏮", "Trilha"], ["revisar", "🌸", "Revisar"], ["dic", "📖", "Dicionário"], ["perfil", "🧑", "Perfil"]].map(([k, i, n]) => (
          <button key={k} aria-current={aba === k ? "page" : undefined} className={aba === k ? "active" : ""} onClick={() => setAba(k)}><span>{i}</span>{n}</button>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      {tela}
      {modal === "sair" && <Modal titulo="Sair da lição?" texto="O progresso desta lição será perdido, mas você pode recomeçar quando quiser." confirmar="Continuar estudando" cancelar="Sair" onOk={() => setModal(null)} onFundo={() => setModal(null)} onCancel={() => { setModal(null); setAtiva(null); }} />}
      {modal === "reset" && <Modal perigo titulo="Apagar todo o progresso?" texto="XP, ofensiva e etapas concluídas serão apagados. Isso não pode ser desfeito." confirmar="Apagar tudo" onOk={() => { reiniciar(); setModal(null); }} onCancel={() => setModal(null)} />}
    </>
  );
}
