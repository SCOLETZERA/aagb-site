// Músicas para estudar: trilhas originais do app e arquivos da própria pessoa.
import { useRef } from "react";
import { adicionarMusicas, aleatorio, alternar, fecharMusica, proxima, removerMusica, todas, tocar, useMusica, volume } from "./musica.js";
import { Deslizador, Icone, Interruptor, Tela } from "./pecas.jsx";

export function MiniPlayer({ aoAbrir }) {
  const m = useMusica(), atual = todas().find((x) => x.id === m.atual);
  if (!atual || m.escondida) return null;
  return (
    <div className="mini-player">
      <button type="button" className="mp-info" onClick={aoAbrir} aria-label="Abrir músicas"><span lang="zh" className="mp-zh">{atual.zh}</span><span className="mp-nome">{atual.nome}</span></button>
      <button type="button" className="redondo peq" aria-label={m.tocando ? "Pausar" : "Tocar"} onClick={alternar}><Icone nome={m.tocando ? "pausar" : "tocar"} t={20} /></button>
      <button type="button" className="redondo peq claro" aria-label="Fechar o tocador" onClick={fecharMusica}><Icone nome="fechar" t={20} /></button>
    </div>
  );
}

export default function Musicas({ aoVoltar }) {
  const m = useMusica(), arquivo = useRef(null);
  const lista = todas(), atual = lista.find((x) => x.id === m.atual);
  return (
    <Tela titulo="Músicas" aoVoltar={aoVoltar}>
      <p className="mini">Trilhas instrumentais originais, inspiradas na música tradicional chinesa (guzheng, dizi e guqin). A música continua durante as lições e abaixa sozinha quando a voz fala.</p>
      <section className="cartao player-grande">
        <div className="disco" aria-hidden="true"><span lang="zh">{atual ? [...atual.zh][0] : "音"}</span></div>
        <div className="player-info"><b>{atual ? atual.nome : "Nenhuma faixa"}</b><small>{atual ? atual.desc : "Escolha uma abaixo"}</small></div>
        <div className="player-ctrl">
          <button type="button" className="redondo" aria-label={m.tocando ? "Pausar" : "Tocar"} onClick={alternar}><Icone nome={m.tocando ? "pausar" : "tocar"} t={26} /></button>
          <button type="button" className="redondo claro" aria-label="Próxima faixa" onClick={proxima}><Icone nome="ir" t={26} /></button>
        </div>
        <label className="vol"><Icone nome="lento" t={20} /><Deslizador min="0" max="100" value={Math.round(m.vol * 100)} aria-label="Volume da música" onChange={(e) => volume(e.target.value / 100)} /><Icone nome="som" t={20} /></label>
        <Interruptor rotulo="Ordem aleatória" desc="Ao terminar, toca outra faixa sorteada" ligado={m.aleatorio} onChange={aleatorio} />
      </section>
      <h3 className="sub">Faixas</h3>
      {lista.map((f) => (
        <div key={f.id} className={"faixa" + (m.atual === f.id ? " ativa" : "")}>
          <button type="button" className="faixa-play" aria-label={`${m.atual === f.id && m.tocando ? "Pausar" : "Tocar"} ${f.nome}`} onClick={() => (m.atual === f.id && m.tocando ? alternar() : tocar(f.id))}><Icone nome={m.atual === f.id && m.tocando ? "pausar" : "tocar"} t={20} /></button>
          <span className="faixa-txt"><b>{f.nome} <span lang="zh" className="zh-s">{f.zh}</span></b><small>{f.desc}</small></span>
          {f.usuario && <button type="button" className="btn-i" aria-label={`Remover ${f.nome}`} onClick={() => removerMusica(Number(f.id.slice(1)))}><Icone nome="apagar" t={20} /></button>}
        </div>
      ))}
      <div className="cartao">
        <h3>Minhas músicas</h3>
        <p className="mini">Tem trilhas de séries e dramas no celular? Adicione os arquivos de áudio. Eles ficam só no seu aparelho; o app não inclui músicas com direitos autorais.</p>
        <input ref={arquivo} type="file" accept="audio/*" multiple hidden onChange={async (e) => { if (e.target.files.length) await adicionarMusicas([...e.target.files]); e.target.value = ""; }} />
        <button type="button" className="btn-ghost cheio" onClick={() => arquivo.current?.click()}>Adicionar do meu celular</button>
      </div>
    </Tela>
  );
}
