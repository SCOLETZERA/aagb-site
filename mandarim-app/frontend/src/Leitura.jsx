// Biblioteca: histórias por nível e textos do livro.
import { useMemo, useState } from "react";
import { useDados } from "./dados.js";
import { useEstado } from "./store.js";
import { Abas, Carregando, Icone, Selo } from "./pecas.jsx";
import Leitor from "./Leitor.jsx";

const NOME_NIVEL = (n) => (n >= 7 ? "HSK 7–9" : `HSK ${n}`);

function Filtro({ niveis, nivel, trocar }) {
  return (
    <div className="rolagem" role="group" aria-label="Nível">
      <button type="button" className={"chip" + (nivel === 0 ? " on" : "")} aria-pressed={nivel === 0} onClick={() => trocar(0)}>Todos</button>
      {niveis.map((n) => <button type="button" key={n} className={"chip" + (nivel === n ? " on" : "")} aria-pressed={nivel === n} onClick={() => trocar(n)}>{NOME_NIVEL(n)}</button>)}
    </div>
  );
}
const caracteres = (x) => x.x.flat().reduce((n, [k]) => n + (k.match(/[\u3400-\u9fff]/g) || []).length, 0);

export default function Leitura({ sub, trocarSub, abrirLicao }) {
  const s = useEstado();
  const hist = useDados("historias.json"), livro = useDados("livro.json");
  const [nivel, setNivel] = useState(0);
  const [aberta, setAberta] = useState(null);
  const lista = useMemo(() => (hist || []).filter((x) => !nivel || x.n === nivel), [hist, nivel]);
  const proxima = (hist || []).find((x) => !s.lidas[x.id]);
  return (
    <div>
      <h1 className="titulo-pg">Leitura</h1>
      <Abas rotulo="Tipo de texto" abas={[["historias", "Histórias"], ["textos", "Textos do livro"]]} atual={sub} trocar={trocarSub} />
      {(sub === "historias" ? !hist : !livro) && <Carregando />}
      {sub === "historias" && hist && (
        <>
          <p className="mini">Leia um pouco todo dia. Toque em qualquer palavra para ver o pinyin e o significado, ou aperte tocar para ouvir o texto.</p>
          <Filtro niveis={[1, 2, 3, 4, 5, 6, 7]} nivel={nivel} trocar={setNivel} />
          {proxima && !nivel && (
            <section className="cartao cta"><div><span className="mini">Próxima leitura</span><h3 lang="zh">{proxima.z}</h3><span className="mini">{proxima.t}</span></div><button type="button" className="btn pequeno" onClick={() => setAberta(proxima)}>Ler</button></section>
          )}
          <div className="lista">
            {lista.map((x) => (
              <button type="button" key={x.id} className="linha historia" onClick={() => setAberta(x)}>
                <span className="historia-t"><b lang="zh">{x.z}</b><span>{x.t}</span><small>{x.s} · {caracteres(x)} caracteres</small></span>
                <span className="historia-d"><Selo n={x.n} />{s.lidas[x.id] ? <span className="lida"><Icone nome="check" t={16} /> lida</span> : null}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {sub === "textos" && livro && (
        <>
          <p className="mini">Os textos curtos das lições, para reler quando quiser.</p>
          <Filtro niveis={[1, 2, 3, 4, 5, 6, 7]} nivel={nivel} trocar={setNivel} />
          <div className="lista">
            {livro.filter((x) => !nivel || x.n === nivel).map((x) => (
              <button type="button" key={x.id} className="linha historia" onClick={() => abrirLicao(x.id)}>
                <span className="historia-t"><b lang="zh">{x.z}</b><span>{x.t}</span></span>
                <span className="historia-d"><Selo n={x.n} />{s.livro[x.id] ? <span className="lida"><Icone nome="check" t={16} /> feita</span> : null}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {aberta && <Leitor key={aberta.id} texto={aberta} aoVoltar={() => setAberta(null)} />}
    </div>
  );
}
