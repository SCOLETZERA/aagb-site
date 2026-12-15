import { useEffect, useMemo, useRef, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { UNIDADES, SECOES, TONS, PROVERBIOS, ELOGIOS } from "./data.js";
import { montarLicao, montarTesteNivel, revisaoDePalavras, TODAS_PALAVRAS } from "./exercicios.js";
import { useEstado, ganharXP, concluirLicao, ajustarForca, definir, reiniciar, ler } from "./store.js";
import { configurarLembrete } from "./notif.js";
import { falar } from "./tts.js";
import { useMusica, FAIXAS, todas, tocar, alternar, proxima, volume, aleatorio, adicionarMusicas, removerMusica } from "./musica.js";
import Licao from "./Licao.jsx";
import Escrever from "./Escrever.jsx";
import { carregarHSK } from "./hsk.js";

const PARTES = [{ n: 1, nome: "Palavras 1" }, { n: 2, nome: "Palavras 2" }, { n: 3, nome: "Frases" }, { n: 4, nome: "Teste" }];
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const chaveDia = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

function proverboDoDia() {
  const d = new Date(); const n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return PROVERBIOS[n % PROVERBIOS.length];
}
function palavrasAprendidas(s) {
  const out = [];
  UNIDADES.forEach((u) => {
    if (s.feitas[u.id + "-1"]) out.push(...u.palavras.slice(0, 5));
    if (s.feitas[u.id + "-2"]) out.push(...u.palavras.slice(5));
  });
  return out;
}
// unidade liberada: a primeira, ou teste da anterior feito, ou início de seção pulado por teste de nível
function liberada(s, ui) {
  if (ui === 0) return true;
  const u = UNIDADES[ui], ant = UNIDADES[ui - 1];
  if (s.feitas[ant.id + "-4"]) return true;
  return ant.secao !== u.secao && !!(s.pulos && s.pulos[u.secao]);
}
function ultimaLiberada(s) {
  let lo = 0;
  for (let ui = 0; ui < UNIDADES.length; ui++) if (liberada(s, ui)) lo = ui;
  return lo;
}
function proximasEtapas(s, n) {
  const out = [];
  for (let ui = ultimaLiberada(s); ui < UNIDADES.length && out.length < n; ui++) {
    if (!liberada(s, ui)) break;
    for (const pt of PARTES) if (!s.feitas[`${UNIDADES[ui].id}-${pt.n}`] && out.length < n) out.push({ ui, u: UNIDADES[ui], pt });
  }
  return out;
}

/* ---------- foto de perfil ---------- */
async function prepararFoto(arquivo) {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (arquivo.size > 25 * 1024 * 1024) throw new Error("Imagem muito grande (máx. 25 MB).");
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("Não consegui abrir essa imagem. Tente JPG ou PNG.")); i.src = url; });
    const L = 320, c = document.createElement("canvas"); c.width = c.height = L;
    const lado = Math.min(img.naturalWidth, img.naturalHeight);
    c.getContext("2d").drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, L, L);
    return c.toDataURL("image/jpeg", 0.85);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- peças de interface ---------- */
const Icone = ({ nome }) => {
  const d = {
    painel: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    aulas: "M3 10l9-6 9 6v2H3zM5 13h14v7H5z",
    revisar: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z",
    musica: "M9 18V6l11-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zm11-2a3 3 0 11-6 0 3 3 0 016 0z",
    escrever: "M3 17.2V21h3.8L18 9.8 14.2 6zM20.7 7.1a1 1 0 000-1.4l-2.4-2.4a1 1 0 00-1.4 0l-1.9 1.9 3.8 3.8z",
    perfil: "M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM4 21a8 8 0 0116 0z",
  }[nome];
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;
};

function Avatar({ tamanho = 52, foto }) {
  if (foto) return <img className="avatar foto" src={foto} width={tamanho} height={tamanho} alt="Sua foto de perfil" />;
  return (
    <svg className="avatar" width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="av" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6a6b8" /><stop offset="1" stop-color="#8a6a9a" /></linearGradient></defs>
      <circle cx="32" cy="32" r="32" fill="url(#av)" />
      <circle cx="32" cy="26" r="10" fill="#f5e3d6" /><path d="M10 60c2-14 12-20 22-20s20 6 22 20z" fill="#f5e3d6" />
      <path d="M21 25c0-9 6-13 12-12 6 0 10 5 9 12-3-5-7-7-11-7s-8 2-10 7z" fill="#4a3050" />
      <circle cx="32" cy="9" r="4" fill="#b3262d" />
    </svg>
  );
}

function Anel({ pct, cor, titulo, sub }) {
  const r = 30, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return (
    <div className="stat-escuro" role="img" aria-label={`${titulo}: ${v}%`}>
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
  const set = new Set(dias); const hoje = chaveDia(new Date());
  const primeiro = ref.getDay(), total = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  const cel = [...Array(primeiro).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  return (
    <div className="cal">
      <div className="cal-cab">
        <button aria-label="Mês anterior" onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))}>‹</button>
        <b>{MESES[ref.getMonth()]} {ref.getFullYear()}</b>
        <button aria-label="Próximo mês" onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))}>›</button>
      </div>
      <div className="cal-grade">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <span key={i} className="cal-sem">{d}</span>)}
        {cel.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = `${ref.getFullYear()}-${ref.getMonth() + 1}-${d}`;
          return <span key={i} className={"cal-dia" + (set.has(k) ? " estudou" : "") + (k === hoje ? " hoje" : "")} aria-label={set.has(k) ? `Dia ${d}: estudou` : undefined}>{d}</span>;
        })}
      </div>
    </div>
  );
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
  const [nome, setNome] = useState("");
  return (
    <div className="shell"><div className="janela boas">
      <div className="boas-corpo">
        <Avatar tamanho={84} />
        <h1>欢迎！</h1>
        <p className="saudacao">Bem-vindo(a) ao Mandarim</p>
        <input className="input" maxLength={20} aria-label="Seu nome" placeholder="Como podemos te chamar?" value={nome} onChange={(e) => setNome(e.target.value)} />
        <p className="mini centro">Poucos minutos por dia valem mais que horas de vez em quando. Escolha seu ritmo:</p>
        <div className="metas">
          {[[10, "Leve", "≈ 2 min"], [30, "Regular", "≈ 5 min"], [50, "Dedicado", "≈ 10 min"]].map(([m, n, t]) => (
            <button key={m} className={"meta-op" + (meta === m ? " on" : "")} onClick={() => setMeta(m)}><b>{n}</b><span>{m} XP · {t}/dia</span></button>
          ))}
        </div>
        <button className="btn" onClick={() => onComeco(meta, nome.trim())}>Começar a jornada</button>
        <p className="mini centro">Sem limite de erros nem de vidas: aprenda no seu tempo.</p>
      </div>
    </div></div>
  );
}

/* ---------- abas ---------- */
function Painel({ s, iniciar, irAulas, irMusica }) {
  const p = useMemo(proverboDoDia, []);
  const meta = Math.min(100, Math.round((s.xpHoje / s.meta) * 100));
  const nPal = palavrasAprendidas(s).length;
  const etapas = Object.keys(s.feitas).length;
  const prox = proximasEtapas(s, 3);
  return (
    <div className="grade">
      {prox[0] ? (
        <section className="cartao cta area-cta">
          <div><span className="mini">Continue de onde parou</span><h3>Unidade {prox[0].ui + 1} · {prox[0].u.titulo}</h3><span className="mini">{prox[0].pt.nome}</span></div>
          <button className="btn pequeno" onClick={() => iniciar({ id: `${prox[0].u.id}-${prox[0].pt.n}`, u: prox[0].u.id, parte: prox[0].pt.n })}>Continuar ▶</button>
        </section>
      ) : <section className="cartao cta area-cta"><h3>🎉 Você completou todas as unidades!</h3></section>}

      <section className="area-aneis">
        <Anel pct={meta} cor="#e0678a" titulo="Meta de hoje" sub={`${s.xpHoje}/${s.meta} XP`} />
        <Anel pct={Math.round((nPal / Math.max(1, TODAS_PALAVRAS.length)) * 100)} cor="#8fc7c4" titulo="Palavras" sub={`${nPal}/${TODAS_PALAVRAS.length}`} />
        <Anel pct={Math.round((etapas / (UNIDADES.length * 4)) * 100)} cor="#f4b650" titulo="Curso" sub={`${etapas}/${UNIDADES.length * 4}`} />
      </section>

      <section className="cartao area-agenda">
        <h3>Minha agenda</h3>
        <Calendario dias={s.dias} />
        <div className="lista-prox">
          {prox.map((e, i) => (
            <button key={i} className="prox" onClick={() => iniciar({ id: `${e.u.id}-${e.pt.n}`, u: e.u.id, parte: e.pt.n })}>
              <span className="prox-n">{e.ui + 1}</span><span className="prox-t"><b>{e.u.titulo}</b><small>{e.pt.nome}</small></span><span aria-hidden="true">▶</span>
            </button>
          ))}
        </div>
      </section>

      <section className="cartao area-prov">
        <h3>Provérbio do dia</h3>
        <p className="prov-h" lang="zh">{p.h}</p><p className="pinyin">{p.p}</p><p className="mini">“{p.t}”</p>
        <button className="btn-som" onClick={() => falar(p.h)}>🔊 Ouvir</button>
      </section>

      <section className="cartao area-musica">
        <h3>Música para estudar</h3>
        <p className="mini">Escolha uma trilha instrumental para ouvir enquanto aprende.</p>
        <button className="btn-ghost cheio" onClick={irMusica}>🎵 Abrir músicas</button>
      </section>

      <section className="area-unid">
        <div className="cab-sec"><h3>Minhas unidades</h3><button className="ver-mais" onClick={irAulas}>Ver todas ›</button></div>
        <div className="carrossel">
          {UNIDADES.map((u, ui) => ({ u, ui })).slice(Math.max(0, (prox[0] ? prox[0].ui : 0) - 2), (prox[0] ? prox[0].ui : 0) + 12).map(({ u, ui }) => {
            const feitas = PARTES.filter((pt) => s.feitas[`${u.id}-${pt.n}`]).length;
            const liberadaU = liberada(s, ui);
            return (
              <button key={u.id} disabled={!liberadaU} className="proj" style={{ "--h": (ui * 37) % 360 }} onClick={irAulas}>
                <span className="proj-selo" lang="zh">{u.icone}</span>
                <b>{u.titulo}</b>
                <span className="barra mini-b"><span style={{ width: (feitas / 4) * 100 + "%" }} /></span>
                <small>{liberadaU ? `${feitas}/4 etapas` : "🔒 bloqueada"}</small>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Aulas({ s, iniciar, testarNivel }) {
  const prox = proximasEtapas(s, 1)[0];
  const [secAberta, setSecAberta] = useState(prox ? prox.u.secao : SECOES[0].id);
  const [aberta, setAberta] = useState(prox ? prox.ui : 0);
  const refAberta = useRef(null);
  useEffect(() => { if (prox && prox.ui > 1) refAberta.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, []);
  return (
    <div>
      <h2 className="titulo-pg">Minhas aulas</h2>
      {SECOES.map((sec) => {
        const us = UNIDADES.map((u, ui) => ({ u, ui })).filter((x) => x.u.secao === sec.id);
        if (!us.length) return null;
        const feitas = us.filter((x) => s.feitas[x.u.id + "-4"]).length;
        const aberto = secAberta === sec.id;
        const livre = liberada(s, us[0].ui);
        return (
          <div key={sec.id}>
            <button className="secao secao-btn" style={{ "--cor": sec.cor }} aria-expanded={aberto} onClick={() => setSecAberta(aberto ? "" : sec.id)}>
              <span>{sec.nome}</span><small>{feitas}/{us.length} {aberto ? "▴" : "▾"}</small>
            </button>
            {aberto && sec.gerada && !livre && (
              <div className="cartao pular">
                <b>Já sabe este nível?</b>
                <span className="mini">Faça um teste com 20 perguntas. Com no máximo 3 erros você pula direto para cá.</span>
                <button className="btn pequeno" onClick={() => testarNivel(sec.id)}>⏩ Teste de nível</button>
              </div>
            )}
            {aberto && us.map(({ u, ui }) => {
              const lib = liberada(s, ui);
              return (
                <div key={u.id} ref={aberta === ui ? refAberta : null} className={"unidade" + (lib ? "" : " trancada")}>
                  <button className="unidade-cab" aria-expanded={aberta === ui} disabled={!lib} onClick={() => setAberta(aberta === ui ? -1 : ui)}>
                    <span className="selo" lang="zh">{u.icone}</span>
                    <span className="un-txt"><b>Unidade {ui + 1} · {u.titulo}</b><span lang={lib ? undefined : "pt"}>{lib ? u.desc : "Passe no teste da unidade anterior"}</span></span>
                    <span className="un-st">{lib ? (s.feitas[u.id + "-4"] ? "✅" : aberta === ui ? "▴" : "▾") : "🔒"}</span>
                  </button>
                  {aberta === ui && lib && (
                    <div className="nos">
                      {PARTES.map((pt) => {
                        const id = `${u.id}-${pt.n}`;
                        const lb = pt.n === 1 || !!s.feitas[`${u.id}-${pt.n - 1}`];
                        const est = s.feitas[id] || 0;
                        const atual = prox && prox.u.id === u.id && prox.pt.n === pt.n;
                        const nome = u.gerada && pt.n === 3 ? "Revisão" : pt.nome;
                        return (
                          <button key={id} disabled={!lb} className={"no" + (est ? " feito" : "") + (pt.n === 4 ? " teste" : "") + (atual ? " atual" : "")} onClick={() => iniciar({ id, u: u.id, parte: pt.n })}>
                            <span className="no-c">{pt.n === 4 ? "📜" : est ? "★" : pt.n}</span>
                            <span className="no-n">{nome}<small>{!lb ? "🔒 bloqueado" : est ? "refazer" : atual ? "próxima" : ""}</small></span>
                            <span className="est">{"★".repeat(est)}{"☆".repeat(Math.max(0, 3 - est))}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function Revisar({ s, treinar }) {
  const ap = palavrasAprendidas(s);
  const fracas = [...ap].sort((a, b) => (s.forca[a.h] || 0) - (s.forca[b.h] || 0));
  const [q, setQ] = useState("");
  const [lim, setLim] = useState(60);
  const todas = fracas.filter((w) => !q || w.h.includes(q) || w.p.toLowerCase().includes(q.toLowerCase()) || w.t.toLowerCase().includes(q.toLowerCase()));
  const lista = todas.slice(0, lim);
  const som = { mā: "妈", má: "麻", mǎ: "马", mà: "骂", ma: "吗" };
  return (
    <div>
      <h2 className="titulo-pg">Revisão e dicionário</h2>
      {ap.length >= 5 && <button className="btn" onClick={() => treinar(fracas)}>🌸 Treinar palavras mais fracas</button>}
      <h3 className="sub">Tons 声调</h3>
      <div className="tons">
        {TONS.map((t) => <button key={t.nome} className="tom" onClick={() => falar(som[t.simbolo])} aria-label={`${t.nome}. ${t.desc}`}><span className="tom-s">{t.simbolo}</span><small>{t.nome.split(" · ")[0]}</small></button>)}
      </div>
      <h3 className="sub">Minhas palavras ({ap.length})</h3>
      <input className="input" type="search" aria-label="Buscar palavra" placeholder="Buscar em chinês, pinyin ou português" value={q} onChange={(e) => setQ(e.target.value)} />
      {lista.length === 0 && <div className="cartao vazio">📖<br />{q ? "Nada encontrado." : "Complete a primeira lição: as palavras aprendidas aparecem aqui."}</div>}
      {lista.map((w) => (
        <button key={w.h} className="linha-palavra" onClick={() => falar(w.h)} aria-label={`${w.h}, ${w.p}, ${w.t}. Tocar para ouvir`}>
          <b className="hz" lang="zh">{w.h}</b><span className="pinyin">{w.p}</span><span className="sig">{w.t}</span>
          <span className="forca" aria-label={`Força ${s.forca[w.h] || 0} de 5`}>{"●".repeat(s.forca[w.h] || 0)}{"○".repeat(5 - (s.forca[w.h] || 0))}</span>
        </button>
      ))}
      {todas.length > lim && <button className="btn-ghost cheio" onClick={() => setLim(lim + 100)}>Mostrar mais ({todas.length - lim})</button>}
    </div>
  );
}

function Musicas() {
  const m = useMusica();
  const fileRef = useRef(null);
  const lista = todas();
  const atual = lista.find((x) => x.id === m.atual);
  return (
    <div>
      <h2 className="titulo-pg">Músicas 音乐</h2>
      <p className="mini">Trilhas instrumentais originais, inspiradas na música tradicional chinesa (guzheng, dizi e guqin). A música continua durante as lições e abaixa sozinha quando a voz fala.</p>
      <section className="cartao player-grande">
        <div className="disco" aria-hidden="true"><span lang="zh">{atual ? [...atual.zh][0] : "音"}</span></div>
        <div className="player-info"><b>{atual ? atual.nome : "Nenhuma faixa"}</b><small>{atual ? atual.desc : "Escolha uma abaixo"}</small></div>
        <div className="player-ctrl">
          <button className="redondo" aria-label={m.tocando ? "Pausar" : "Tocar"} onClick={alternar}>{m.tocando ? "❚❚" : "▶"}</button>
          <button className="redondo claro" aria-label="Próxima faixa" onClick={proxima}>⏭</button>
        </div>
        <label className="vol"><span aria-hidden="true">🔈</span>
          <input type="range" min="0" max="100" value={Math.round(m.vol * 100)} aria-label="Volume da música" onChange={(e) => volume(e.target.value / 100)} />
          <span aria-hidden="true">🔊</span></label>
        <button className="interruptor" role="switch" aria-checked={m.aleatorio} onClick={() => aleatorio(!m.aleatorio)}><span><b>Ordem aleatória</b><small>Ao terminar, toca outra faixa sorteada</small></span><i className={m.aleatorio ? "on" : ""}><em /></i></button>
      </section>
      <h3 className="sub">Faixas</h3>
      {lista.map((f) => (
        <div key={f.id} className={"faixa" + (m.atual === f.id ? " ativa" : "")}>
          <button className="faixa-play" aria-label={`Tocar ${f.nome}`} onClick={() => (m.atual === f.id && m.tocando ? alternar() : tocar(f.id))}>{m.atual === f.id && m.tocando ? "❚❚" : "▶"}</button>
          <span className="faixa-txt"><b>{f.nome} <span lang="zh" className="zh-s">{f.zh}</span></b><small>{f.desc}</small></span>
          {f.usuario && <button className="faixa-rm" aria-label={`Remover ${f.nome}`} onClick={() => removerMusica(Number(f.id.slice(1)))}>🗑</button>}
        </div>
      ))}
      <div className="cartao">
        <h3>Minhas músicas</h3>
        <p className="mini">Quer ouvir uma música chinesa que você já tem (como trilhas de séries e dramas)? Adicione os arquivos de áudio do seu celular. Eles ficam só no seu aparelho; o app não inclui músicas com direitos autorais.</p>
        <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={async (e) => { if (e.target.files.length) await adicionarMusicas([...e.target.files]); e.target.value = ""; }} />
        <button className="btn-ghost cheio" onClick={() => fileRef.current?.click()}>＋ Adicionar do meu celular</button>
      </div>
    </div>
  );
}

function MiniPlayer({ onAbrir }) {
  const m = useMusica();
  const atual = todas().find((x) => x.id === m.atual);
  if (!atual) return null;
  return (
    <div className="mini-player">
      <button className="mp-info" onClick={onAbrir} aria-label="Abrir músicas"><span lang="zh" className="mp-zh">{atual.zh}</span><span className="mp-nome">{atual.nome}</span></button>
      <button className="redondo peq" aria-label={m.tocando ? "Pausar" : "Tocar"} onClick={alternar}>{m.tocando ? "❚❚" : "▶"}</button>
      <button className="redondo peq claro" aria-label="Próxima" onClick={proxima}>⏭</button>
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
  const [erroFoto, setErroFoto] = useState("");
  const fotoRef = useRef(null);
  async function escolherFoto(e) {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try { definir({ foto: await prepararFoto(f) }); setErroFoto(""); } catch (x) { setErroFoto(x.message); }
  }
  async function lembrete(ativo, hora) {
    const ok = await configurarLembrete(ativo, hora);
    definir({ lembrete: { ativo: ativo && ok, hora } });
    setAviso(ativo && !ok ? "Não foi possível ativar: permita notificações nas configurações do Android." : "");
  }
  return (
    <div>
      <h2 className="titulo-pg">Perfil</h2>
      <div className="cartao perfil-cab"><button className="avatar-btn" aria-label="Trocar foto de perfil" onClick={() => fotoRef.current?.click()}><Avatar tamanho={72} foto={s.foto} /><span className="avatar-cam" aria-hidden="true">📷</span></button><input ref={fotoRef} type="file" accept="image/*" hidden onChange={escolherFoto} /><div><input className="nome-in" maxLength={20} aria-label="Seu nome" placeholder="Seu nome" value={s.nome} onChange={(e) => definir({ nome: e.target.value })} /><span className="mini">Nível: {nPal < 30 ? "入门 Iniciante" : nPal < 100 ? "基础 Básico" : nPal < 220 ? "进步 Intermediário" : "二级 HSK 2"}</span>
        <div className="foto-acoes"><button className="chip" onClick={() => fotoRef.current?.click()}>{s.foto ? "Trocar foto" : "Adicionar foto"}</button>{s.foto && <button className="chip" onClick={() => definir({ foto: "" })}>Remover</button>}</div>
        {erroFoto && <p className="mini erro-t" role="alert">{erroFoto}</p>}</div></div>
      <div className="stats">
        <div className="cartao"><b>🔥 {s.streak}</b><span>ofensiva</span></div>
        <div className="cartao"><b>🏆 {s.melhor}</b><span>melhor</span></div>
        <div className="cartao"><b>✨ {s.xp}</b><span>XP total</span></div>
        <div className="cartao"><b>📖 {nPal}</b><span>palavras</span></div>
      </div>
      <div className="cartao"><b>Progresso do curso</b><div className="barra g"><div style={{ width: Math.round((feitas / total) * 100) + "%" }} /></div><span className="mini">{feitas} de {total} etapas</span></div>
      <div className="cartao">
        <b>Meta diária</b>
        <div className="chips">{[10, 30, 50, 100].map((m) => <button key={m} className={"chip" + (s.meta === m ? " on" : "")} onClick={() => definir({ meta: m })}>{m} XP</button>)}</div>
      </div>
      <div className="cartao">
        <Interruptor rotulo="Tocar áudio automaticamente" desc="Ouvir as palavras ao aparecerem" ligado={s.prefs.auto} onChange={(v) => definir({ prefs: { ...s.prefs, auto: v } })} />
        <Interruptor rotulo="Vibração" desc="Retorno tátil ao acertar e errar" ligado={s.prefs.vibrar} onChange={(v) => definir({ prefs: { ...s.prefs, vibrar: v } })} />
      </div>
      <div className="cartao">
        <b>Lembrete diário 🔔</b>
        <p className="mini">Uma notificação por dia com um provérbio para te manter no caminho.</p>
        <div className="chips">
          <button className={"chip" + (s.lembrete.ativo ? " on" : "")} onClick={() => lembrete(!s.lembrete.ativo, s.lembrete.hora)}>{s.lembrete.ativo ? "Ativado" : "Desativado"}</button>
          {[8, 12, 19, 21].map((h) => <button key={h} className={"chip" + (s.lembrete.hora === h ? " on" : "")} onClick={() => lembrete(s.lembrete.ativo, h)}>{h}h</button>)}
        </div>
        {aviso && <p className="mini erro-t" role="alert">{aviso}</p>}
      </div>
      <details className="cartao creditos">
        <summary><b>Sobre e créditos</b></summary>
        <ul className="mini">
          <li>Vocabulário: listas HSK 3.0 (níveis 1–6 e 7–9) do projeto complete-hsk-vocabulary (licença MIT). Os níveis 7–9 formam uma lista única e aqui estão divididos em três etapas (Avançado I, II e III) por frequência.</li>
          <li>Significados em português das palavras HSK 3–9 foram traduzidos automaticamente (Bergamot / Firefox Translations) e podem ter imperfeições; o inglês original aparece na aba Escrever.</li>
          <li>Traços dos caracteres: hanzi-writer-data / Make Me a Hanzi (Arphic Public License) e hanzi-writer (MIT).</li>
          <li>Voz: modelo Baker (matcha-icefall-zh-baker, sherpa-onnx; uso não comercial), gerada previamente e guardada no app. Fontes: Source Sans 3 e Playfair Display (OFL). Músicas: composições originais.</li>
        </ul>
      </details>
      <button className="btn-ghost cheio" onClick={pedirReset}>Reiniciar progresso</button>
    </div>
  );
}

function Petalas() {
  const ps = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ l: Math.random() * 100, d: Math.random() * 2.5, t: 3 + Math.random() * 3, c: ["#e0678a", "#b497c4", "#f4b650"][i % 3] })), []);
  return <div className="petalas" aria-hidden="true">{ps.map((p, i) => <i key={i} style={{ left: p.l + "%", animationDelay: p.d + "s", animationDuration: p.t + "s", background: p.c }} />)}</div>;
}

function Resultado({ r, voltar, repetir }) {
  const p = useMemo(() => PROVERBIOS[Math.floor(Math.random() * PROVERBIOS.length)], []);
  const el = useMemo(() => ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)], []);
  const falhou = r.teste && !r.passou;
  return (
    <div className="shell"><div className="janela resultado">
      {!falhou && <Petalas />}
      <div className="res-corpo">
        {falhou ? (
          <>
            <div className="res-icone">📜</div><h1>Quase lá!</h1>
            <p>{r.nivel ? "Para pular este nível são permitidos até 3 erros. Estude as unidades em ordem ou tente de novo — sem limite. Você fez " : "Você precisa de 80% para passar e fez "} {Math.max(0, Math.round((1 - r.erros / Math.max(1, r.total)) * 100))}%.{r.nivel ? "" : " Revise as palavras da unidade e tente de novo — sem limite de tentativas."}</p>
          </>
        ) : (
          <>
            <div className="res-icone pop">{r.estrelas === 3 ? "🌟" : "🌸"}</div>
            <h1>{r.nivel ? "Nível liberado!" : r.teste ? "Unidade concluída!" : r.treino ? "Revisão concluída!" : "Lição concluída!"}</h1>
            <div className="estrelas" aria-label={`${r.estrelas} de 3 estrelas`}>{"★".repeat(r.estrelas || 0)}{"☆".repeat(3 - (r.estrelas || 0))}</div>
            <p className="el">{el}</p>
            <div className="res-xp">+{r.xp} XP</div>
            <p className="mini centro">{r.acertos} acertos · {r.erros} {r.erros === 1 ? "erro" : "erros"}</p>
          </>
        )}
        <div className="cartao citacao"><div className="prov-h" lang="zh">{p.h}</div><div className="pinyin">{p.p}</div><div className="mini">“{p.t}”</div></div>
        <button className="btn" onClick={voltar}>Continuar</button>
        {falhou && repetir && <button className="btn-ghost cheio" onClick={repetir}>Tentar o teste de novo</button>}
      </div>
    </div></div>
  );
}

const ABAS = [["painel", "Painel", "painel"], ["aulas", "Aulas", "aulas"], ["escrever", "Escrever", "escrever"], ["revisar", "Revisar", "revisar"], ["musica", "Músicas", "musica"], ["perfil", "Perfil", "perfil"]];

export default function App() {
  const s = useEstado();
  const [pronto, setPronto] = useState(false);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => { carregarHSK().then(() => setPronto(true)).catch(() => { setFalhou(true); setPronto(true); }); }, []);
  const [aba, setAba] = useState("painel");
  const [ativa, setAtiva] = useState(null);
  const [res, setRes] = useState(null);
  const [modal, setModal] = useState(null);

  function iniciar({ id, u, parte }) { setRes(null); setAtiva({ id, u, parte, modo: parte === 4 ? "teste" : "licao", exercicios: montarLicao(u, parte) }); }
  function testarNivel(secao) { setRes(null); setAtiva({ id: "nivel-" + secao, secao, modo: "nivel", exercicios: montarTesteNivel(secao) }); }
  function treinar(palavras) { setAtiva({ id: null, modo: "treino", exercicios: revisaoDePalavras(palavras) }); }

  function fim(r) {
    const a = ativa; setAtiva(null);
    const total = Math.max(1, r.total);
    if (a.modo === "treino") { const xp = 5 + r.acertos; ganharXP(xp); return setRes({ ...r, treino: true, xp, estrelas: r.erros === 0 ? 3 : 2 }); }
    if (a.modo === "nivel") {
      const passou = r.erros <= 3, xp = passou ? 40 + r.acertos : 5;
      if (passou) { definir({ pulos: { ...ler().pulos, [a.secao]: true } }); ganharXP(xp); }
      return setRes({ ...r, teste: true, nivel: true, passou, estrelas: passou ? (r.erros === 0 ? 3 : 2) : 1, xp, refazer: a });
    }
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

  const estadoRef = useRef({});
  estadoRef.current = { ativa, res, aba, modal };
  useEffect(() => {
    const h = CapApp.addListener("backButton", () => {
      const { ativa, res, aba, modal } = estadoRef.current;
      if (modal) setModal(null);
      else if (ativa) setModal("sair");
      else if (res) setRes(null);
      else if (aba !== "painel") setAba("painel");
      else CapApp.exitApp();
    });
    return () => { h.then((x) => x.remove()); };
  }, []);

  let tela;
  if (!pronto) tela = <div className="carregando" role="status">汉 <span>Carregando o vocabulário…</span></div>;
  else if (!s.boasVindas) tela = <BoasVindas onComeco={(meta, nome) => definir({ meta, nome, boasVindas: true })} />;
  else if (ativa) tela = <Licao key={ativa.id + ativa.modo} exercicios={ativa.exercicios} modo={ativa.modo} onAcerto={ajustarForca} onSair={() => setModal("sair")} onFim={fim} />;
  else if (res) tela = <Resultado r={res} voltar={() => setRes(null)} repetir={res.refazer ? () => (res.nivel ? testarNivel(res.refazer.secao) : iniciar(res.refazer)) : null} />;
  else tela = (
    <div className="shell">
      <div className="janela">
        <nav className="nav" aria-label="Navegação principal">
          <div className="nav-logo"><Avatar tamanho={46} foto={s.foto} /><span className="nav-nome">{s.nome || "Aprendiz"}</span></div>
          {ABAS.map(([k, n, ic]) => (
            <button key={k} aria-current={aba === k ? "page" : undefined} className={aba === k ? "active" : ""} onClick={() => setAba(k)}><Icone nome={ic} /><span>{n}</span></button>
          ))}
        </nav>
        <div className="conteudo">
          <header className="cab">
            <h1 className="ola">Olá, {s.nome || "Aprendiz"}!</h1>
            <div className="pilulas">
              <span className="pilula" aria-label={`Ofensiva: ${s.streak} dias`}>🔥 {s.streak}</span>
              <span className="pilula" aria-label={`XP total ${s.xp}`}>✨ {s.xp}</span>
            </div>
          </header>
          <main>
            {aba === "painel" && <Painel s={s} iniciar={iniciar} irAulas={() => setAba("aulas")} irMusica={() => setAba("musica")} />}
            {aba === "aulas" && <Aulas s={s} iniciar={iniciar} testarNivel={testarNivel} />}
            {aba === "escrever" && <Escrever aprendidas={palavrasAprendidas(s)} />}
            {aba === "revisar" && <Revisar s={s} treinar={treinar} />}
            {aba === "musica" && <Musicas />}
            {aba === "perfil" && <Perfil s={s} pedirReset={() => setModal("reset")} />}
          </main>
        </div>
        {aba !== "musica" && <MiniPlayer onAbrir={() => setAba("musica")} />}
      </div>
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
