// Perfil: foto, nome, números, meta, voz, preferências e lembrete.
import { useRef, useState } from "react";
import { UNIDADES } from "./data.js";
import { definir, preferir, useEstado } from "./store.js";
import { configurarLembrete } from "./notif.js";
import { etapasFeitas, palavrasAprendidas } from "./progresso.js";
import Voz from "./Voz.jsx";
import { SISTEMA } from "./ponte.js";
import { Icone, Interruptor, Tela } from "./pecas.jsx";

async function prepararFoto(arquivo) {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (arquivo.size > 25 * 1024 * 1024) throw new Error("Imagem muito grande (máximo de 25 MB).");
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("Não consegui abrir essa imagem. Tente JPG ou PNG.")); i.src = url; });
    const L = 320, c = document.createElement("canvas"); c.width = c.height = L;
    const lado = Math.min(img.naturalWidth, img.naturalHeight);
    c.getContext("2d").drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, L, L);
    return c.toDataURL("image/jpeg", 0.85);
  } finally { URL.revokeObjectURL(url); }
}

export function Avatar({ tamanho = 52, foto }) {
  if (foto) return <img className="avatar foto" src={foto} width={tamanho} height={tamanho} alt="" />;
  return (
    <svg className="avatar" width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id={"av" + tamanho} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e6a6b8" /><stop offset="1" stopColor="#8a6a9a" /></linearGradient></defs>
      <circle cx="32" cy="32" r="32" fill={`url(#av${tamanho})`} />
      <circle cx="32" cy="26" r="10" fill="#f5e3d6" /><path d="M10 60c2-14 12-20 22-20s20 6 22 20z" fill="#f5e3d6" />
      <path d="M21 25c0-9 6-13 12-12 6 0 10 5 9 12-3-5-7-7-11-7s-8 2-10 7z" fill="#4a3050" /><circle cx="32" cy="9" r="4" fill="#b3262d" />
    </svg>
  );
}

/** Nível aproximado, pela quantidade de palavras de cada etapa do HSK 3.0. */
const NIVEIS = [[0, "Começando"], [150, "HSK 1"], [450, "HSK 2"], [950, "HSK 3"], [1900, "HSK 4"], [3500, "HSK 5"], [5300, "HSK 6"], [9000, "HSK 7–9"]];
const nivelDe = (n) => NIVEIS.filter(([m]) => n >= m).pop()[1];

export default function Perfil({ aoVoltar, pedirReset }) {
  const s = useEstado();
  const nPal = palavrasAprendidas(s).length, feitas = etapasFeitas(s), total = UNIDADES.length * 4;
  const [aviso, setAviso] = useState(""), [erroFoto, setErroFoto] = useState("");
  const fotoRef = useRef(null);
  async function escolherFoto(e) {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try { definir({ foto: await prepararFoto(f) }); setErroFoto(""); } catch (x) { setErroFoto(x.message); }
  }
  async function lembrete(ativo, hora) {
    const ok = await configurarLembrete(ativo, hora);
    definir({ lembrete: { ativo: ativo && ok, hora } });
    setAviso(ativo && !ok ? `Não foi possível ativar: permita as notificações do app nas configurações do ${SISTEMA}.` : "");
  }
  return (
    <Tela titulo="Perfil e voz" aoVoltar={aoVoltar}>
      <div className="cartao perfil-cab">
        <button type="button" className="avatar-btn" aria-label="Trocar foto de perfil" onClick={() => fotoRef.current?.click()}><Avatar tamanho={72} foto={s.foto} /><span className="avatar-cam"><Icone nome="editar" t={16} /></span></button>
        <input ref={fotoRef} type="file" accept="image/*" hidden onChange={escolherFoto} />
        <div>
          <input className="nome-in" maxLength={20} aria-label="Seu nome" placeholder="Seu nome" value={s.nome} onChange={(e) => definir({ nome: e.target.value })} />
          <p className="mini">Vocabulário: {nivelDe(nPal)}</p>
          {s.foto && <button type="button" className="ver-mais" onClick={() => definir({ foto: "" })}>Tirar a foto</button>}
          {erroFoto && <p className="mini erro-t" role="alert">{erroFoto}</p>}
        </div>
      </div>
      <div className="stats">
        {[[s.streak, s.streak === 1 ? "dia seguido" : "dias seguidos"], [s.melhor, "melhor sequência"], [s.xp, "XP no total"], [nPal, "palavras"]].map(([n, t]) => <div key={t} className="cartao"><b>{n}</b><span>{t}</span></div>)}
      </div>
      <Voz />
      <div className="cartao">
        <h3>Meta diária</h3>
        <div className="chips">{[10, 30, 50, 100].map((m) => <button type="button" key={m} aria-pressed={s.meta === m} className={"chip" + (s.meta === m ? " on" : "")} onClick={() => definir({ meta: m })}>{m} XP</button>)}</div>
      </div>
      <div className="cartao">
        <h3>Preferências</h3>
        <Interruptor rotulo="Tocar o som sozinho" desc="Ouvir as palavras quando aparecem" ligado={s.prefs.auto} onChange={(v) => preferir({ auto: v })} />
        <Interruptor rotulo="Cores dos tons" desc="Cada tom do chinês com uma cor" ligado={s.prefs.cores} onChange={(v) => preferir({ cores: v })} />
        <Interruptor rotulo="Vibração" desc="Um toque ao acertar e ao errar" ligado={s.prefs.vibrar} onChange={(v) => preferir({ vibrar: v })} />
      </div>
      <div className="cartao">
        <h3>Lembrete diário</h3>
        <p className="mini">Uma notificação por dia, com um provérbio.</p>
        <Interruptor rotulo={s.lembrete.ativo ? `Todo dia às ${s.lembrete.hora}h` : "Desligado"} ligado={s.lembrete.ativo} onChange={(v) => lembrete(v, s.lembrete.hora)} />
        <div className="chips">{[8, 12, 19, 21].map((h) => <button type="button" key={h} aria-pressed={s.lembrete.hora === h} className={"chip" + (s.lembrete.hora === h ? " on" : "")} onClick={() => lembrete(s.lembrete.ativo, h)}>{h}h</button>)}</div>
        {aviso && <p className="mini erro-t" role="alert">{aviso}</p>}
      </div>
      <div className="cartao"><h3>Trilha</h3><div className="barra g"><div style={{ width: (feitas / total) * 100 + "%" }} /></div><p className="mini">{feitas} de {total} etapas</p></div>
      <button type="button" className="btn-ghost cheio" onClick={pedirReset}>Apagar o progresso</button>
    </Tela>
  );
}
