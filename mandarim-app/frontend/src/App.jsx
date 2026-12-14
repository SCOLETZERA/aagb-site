import { useMemo, useState } from "react";
import { UNIDADES, SECOES, TONS, PROVERBIOS, ELOGIOS } from "./data.js";
import { montarLicao, revisaoDePalavras, TODAS_PALAVRAS } from "./exercicios.js";
import { useEstado, perderVida, ganharXP, concluirLicao, ajustarForca, definir, reiniciar, minutosParaVida, MAX_VIDAS } from "./store.js";
import { configurarLembrete } from "./notif.js";
import { falar } from "./tts.js";
import { Glicinia, Nuvem, Selo, Sol } from "./Arte.jsx";
import Licao from "./Licao.jsx";

const PARTES = [{ n: 1, nome: "Palavras 1" }, { n: 2, nome: "Palavras 2" }, { n: 3, nome: "Frases" }, { n: 4, nome: "Teste" }];

function proverboDoDia() {
  const d = new Date(); const n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return PROVERBIOS[n % PROVERBIOS.length];
}

function Topo({ s }) {
  return (
    <div className="topo">
      <span title="Ofensiva">🔥 {s.streak}</span>
      <span title="XP">✨ {s.xp}</span>
      <span title="Vidas">❤️ {s.vidas}/{MAX_VIDAS}</span>
    </div>
  );
}

function Trilha({ s, iniciar }) {
  const p = useMemo(proverboDoDia, []);
  const meta = Math.min(100, Math.round((s.xpHoje / s.meta) * 100));
  const desbloqueada = (ui) => ui === 0 || !!s.feitas[UNIDADES[ui - 1].id + "-4"];
  const [aberta, setAberta] = useState(() => {
    const i = UNIDADES.findIndex((u) => !s.feitas[u.id + "-4"]);
    return i < 0 ? 0 : i;
  });
  return (
    <div>
      <div className="heroi">
        <Glicinia largura={420} altura={150} cachos={10} />
        <Nuvem className="n1" /><Nuvem className="n2" /><Sol />
        <div className="heroi-txt">
          <h1>学中文 <small>Aprender mandarim</small></h1>
          <p className="proverbio-h">{p.h}</p>
          <p className="pinyin-claro">{p.p}</p>
          <p className="proverbio-t">“{p.t}”</p>
        </div>
      </div>
      <div className="card meta">
        <div className="meta-l"><b>Meta de hoje</b><span>{s.xpHoje}/{s.meta} XP {meta >= 100 && "🎉"}</span></div>
        <div className="barra g"><div style={{ width: meta + "%" }} /></div>
        <p className="mini">{s.streak > 0 ? `Você está há ${s.streak} dia(s) seguidos. Não quebre a corrente!` : "Complete uma lição hoje para iniciar sua ofensiva 🔥"}</p>
      </div>
      {SECOES.map((sec) => (
        <div key={sec.id}>
          <div className="secao" style={{ background: sec.cor }}>{sec.nome}</div>
          {UNIDADES.map((u, ui) => u.secao !== sec.id ? null : (
            <div key={u.id} className={"unidade" + (desbloqueada(ui) ? "" : " trancada")}>
              <button className="unidade-cab" onClick={() => desbloqueada(ui) && setAberta(aberta === ui ? -1 : ui)}>
                <Selo texto={u.icone} tamanho={46} />
                <div className="un-txt"><b>Unidade {ui + 1} · {u.titulo}</b><span>{u.desc}</span></div>
                <span className="un-st">{desbloqueada(ui) ? (s.feitas[u.id + "-4"] ? "✅" : "▾") : "🔒"}</span>
              </button>
              {aberta === ui && desbloqueada(ui) && (
                <div className="nos">
                  {PARTES.map((pt) => {
                    const id = `${u.id}-${pt.n}`;
                    const lib = pt.n === 1 || !!s.feitas[`${u.id}-${pt.n - 1}`];
                    const est = s.feitas[id] || 0;
                    return (
                      <button key={id} disabled={!lib} className={"no" + (est ? " feito" : "") + (pt.n === 4 ? " teste" : "")} onClick={() => iniciar({ id, u: u.id, parte: pt.n })}>
                        <span className="no-c">{pt.n === 4 ? "📜" : est ? "★" : pt.n}</span>
                        <span>{pt.nome}</span>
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
      <p className="mini">Repetir é o segredo da memória. Treine as palavras mais fracas — sem gastar vidas.</p>
      {ap.length < 5 ? <div className="card">Complete a primeira lição para liberar a revisão 🌸</div> : (
        <>
          <button className="btn" onClick={() => treinar(fracas)}>🌸 Treinar palavras fracas</button>
          <h3>Suas palavras ({ap.length})</h3>
          {fracas.map((w) => (
            <div key={w.h} className="linha-palavra" onClick={() => falar(w.h)}>
              <b className="hz">{w.h}</b><span className="pinyin">{w.p}</span><span>{w.t}</span>
              <span className="forca">{"●".repeat(s.forca[w.h] || 0)}{"○".repeat(5 - (s.forca[w.h] || 0))}</span>
            </div>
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
  return (
    <div className="pad">
      <h2>Tons 声调</h2>
      {TONS.map((t) => (
        <div key={t.nome} className="card tom" onClick={() => falar({ mā: "妈", má: "麻", mǎ: "马", mà: "骂", ma: "吗" }[t.simbolo])}>
          <div className="tom-s">{t.simbolo}</div><div><b>{t.nome}</b><div className="mini">{t.desc}</div></div>
        </div>
      ))}
      <h2>Dicionário 词典</h2>
      <input className="input" placeholder="Buscar palavra..." value={q} onChange={(e) => setQ(e.target.value)} />
      {lista.length === 0 && <p className="mini">As palavras que você aprender aparecem aqui.</p>}
      {lista.map((w) => (
        <div key={w.h} className="linha-palavra" onClick={() => falar(w.h)}><b className="hz">{w.h}</b><span className="pinyin">{w.p}</span><span>{w.t}</span></div>
      ))}
    </div>
  );
}

function Perfil({ s }) {
  const feitas = Object.keys(s.feitas).length;
  const total = UNIDADES.length * 4;
  const nPal = palavrasAprendidas(s).length;
  async function lembrete(ativo, hora) {
    const ok = await configurarLembrete(ativo, hora);
    definir({ lembrete: { ativo: ativo && ok, hora } });
    if (ativo && !ok) alert("Não foi possível ativar os lembretes (permissão negada).");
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
        <b>Lembrete diário 🔔</b>
        <p className="mini">Uma notificação por dia com um provérbio para te manter no caminho.</p>
        <div className="chips">
          <button className={"chip" + (s.lembrete.ativo ? " on" : "")} onClick={() => lembrete(!s.lembrete.ativo, s.lembrete.hora)}>{s.lembrete.ativo ? "Ativado" : "Desativado"}</button>
          {[8, 12, 19, 21].map((h) => <button key={h} className={"chip" + (s.lembrete.hora === h ? " on" : "")} onClick={() => lembrete(s.lembrete.ativo, h)}>{h}h</button>)}
        </div>
      </div>
      <button className="btn-ghost" onClick={() => { if (confirm("Apagar todo o progresso?")) reiniciar(); }}>Reiniciar progresso</button>
    </div>
  );
}

function Resultado({ r, voltar }) {
  const p = useMemo(() => PROVERBIOS[Math.floor(Math.random() * PROVERBIOS.length)], []);
  const el = useMemo(() => ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)], []);
  return (
    <div className="resultado">
      <Glicinia largura={420} altura={170} semente={3} cachos={11} />
      <div className="res-corpo">
        {r.semVidas ? (
          <>
            <div className="res-icone">💔</div><h1>Sem vidas</h1>
            <p>Uma nova vida volta em ~{minutosParaVida()} min. Que tal revisar palavras enquanto isso? 复习 não gasta vidas.</p>
          </>
        ) : r.teste && !r.passou ? (
          <>
            <div className="res-icone">📜</div><h1>Quase lá!</h1>
            <p>Você precisa de 80% para passar. Revise a unidade e tente de novo — {Math.max(0, Math.round((1 - r.erros / Math.max(1, r.total)) * 100))}% desta vez.</p>
          </>
        ) : (
          <>
            <div className="res-icone">{r.estrelas === 3 ? "🌟" : "🌸"}</div>
            <h1>{r.teste ? "Unidade concluída!" : "Lição concluída!"}</h1>
            <div className="estrelas">{"★".repeat(r.estrelas || 0)}{"☆".repeat(3 - (r.estrelas || 0))}</div>
            <p className="el">{el}</p>
            <div className="res-xp">+{r.xp} XP</div>
          </>
        )}
        <div className="card citacao"><div className="proverbio-h">{p.h}</div><div className="pinyin">{p.p}</div><div className="mini">“{p.t}”</div></div>
        <button className="btn" onClick={voltar}>Continuar</button>
      </div>
    </div>
  );
}

export default function App() {
  const s = useEstado();
  const [aba, setAba] = useState("trilha");
  const [ativa, setAtiva] = useState(null);   // { exercicios, modo, id }
  const [res, setRes] = useState(null);

  function iniciar({ id, u, parte }) {
    if (s.vidas <= 0) { setRes({ semVidas: true, erros: 0, total: 1 }); return; }
    setAtiva({ id, modo: parte === 4 ? "teste" : "licao", exercicios: montarLicao(u, parte) });
  }
  function treinar(palavras) { setAtiva({ id: null, modo: "treino", exercicios: revisaoDePalavras(palavras) }); }

  function fim(r) {
    const a = ativa; setAtiva(null);
    if (r.semVidas) return setRes({ ...r, semVidas: true });
    const total = Math.max(1, r.total);
    if (a.modo === "treino") { ganharXP(5 + r.acertos); return setRes({ ...r, xp: 5 + r.acertos, estrelas: 3 }); }
    if (a.modo === "teste") {
      const passou = r.erros <= Math.floor(total * 0.2);
      const estrelas = r.erros === 0 ? 3 : r.erros <= 1 ? 2 : 1;
      if (passou) { concluirLicao(a.id, estrelas); ganharXP(25 + r.acertos); }
      return setRes({ ...r, teste: true, passou, estrelas, xp: 25 + r.acertos });
    }
    const estrelas = r.erros === 0 ? 3 : r.erros <= 2 ? 2 : 1;
    const xp = 8 + r.acertos + (estrelas === 3 ? 5 : 0);
    concluirLicao(a.id, estrelas); ganharXP(xp);
    setRes({ ...r, estrelas, xp });
  }

  if (ativa) return <Licao exercicios={ativa.exercicios} modo={ativa.modo} vidas={s.vidas} onPerderVida={perderVida} onAcerto={ajustarForca} onSair={() => confirm("Sair da lição? O progresso desta lição será perdido.") && setAtiva(null)} onFim={fim} />;
  if (res) return <Resultado r={res} voltar={() => setRes(null)} />;

  return (
    <div className="app">
      <Topo s={s} />
      <main>
        {aba === "trilha" && <Trilha s={s} iniciar={iniciar} />}
        {aba === "revisar" && <Revisar s={s} treinar={treinar} />}
        {aba === "dic" && <Dicionario s={s} />}
        {aba === "perfil" && <Perfil s={s} />}
      </main>
      <nav className="nav">
        {[["trilha", "🏮", "Trilha"], ["revisar", "🌸", "Revisar"], ["dic", "📖", "Dicionário"], ["perfil", "🧑", "Perfil"]].map(([k, i, n]) => (
          <button key={k} className={aba === k ? "active" : ""} onClick={() => setAba(k)}><span>{i}</span>{n}</button>
        ))}
      </nav>
    </div>
  );
}
