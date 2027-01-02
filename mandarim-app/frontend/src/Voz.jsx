// Voz do app: a do celular em mandarim (padrão) ou a gravada, com velocidade, tom e instalação.
import { useEffect, useState } from "react";
import { preferir, useEstado } from "./store.js";
import { abrirAjustesDeVoz, conferirVoz, falar, instalarVoz, useVoz } from "./tts.js";
import { noIPhone, SISTEMA } from "./ponte.js";
import { Deslizador, Icone } from "./pecas.jsx";

const TEXTOS = {
  verificando: [`Conferindo a voz do ${SISTEMA}…`, ""],
  instalada: [`Voz do ${SISTEMA} em mandarim pronta`, "Funciona sem internet."],
  internet: [`Voz do ${SISTEMA} em mandarim, só com internet`, "Para usar sem internet, instale o pacote de voz. Sem conexão, o app usa a voz gravada."],
  baixar: ["Falta baixar a voz em mandarim", "Ligue a internet do celular e toque em Instalar. Até lá, o app usa a voz gravada."],
  ausente: ["Este celular ainda não tem voz em mandarim", noIPhone ? "Até baixar uma nos Ajustes, o app usa a voz gravada." : "Toque em Instalar e baixe Chinês (China). Até lá, o app usa a voz gravada."],
  "sem-celular": ["Usando a voz gravada", "A voz do celular só existe no aplicativo instalado no celular."],
};
export const faltaVoz = (v) => v.situacao === "ausente" || v.situacao === "baixar";
const TESTE = "你好！很高兴认识你。我们一起学中文吧！";

/** Uma opção por pessoa: o Google oferece cada voz em versão local e pela internet. */
function pessoas(vozes) {
  const nota = (v) => (v.instalada && !v.internet ? 0 : v.instalada ? 1 : 2), m = new Map();
  const nomeadas = vozes.filter((v) => !/-language$/.test(v.id));
  for (const v of nomeadas.length ? nomeadas : vozes) {
    const k = v.id.replace(/-(local|network)$/, "");
    if (!m.has(k) || nota(v) < nota(m.get(k))) m.set(k, v);
  }
  return [...m.values()].filter((v) => v.instalada);
}

const CaminhoNoIPhone = () => <p className="mini">No iPhone, abra <b>Ajustes, Acessibilidade, Conteúdo Falado, Vozes, Chinês</b> e baixe uma voz da China continental marcada como Aprimorada ou Premium. O nome do menu muda um pouco conforme a versão do iOS.</p>;

export function BotoesInstalar() {
  const [erro, setErro] = useState("");
  const abrir = (f) => f().then(() => setErro("")).catch(() => setErro("Não achei essa tela neste celular. Abra as configurações do Android e procure por “conversão de texto em voz”."));
  if (noIPhone) return <CaminhoNoIPhone />;
  return (
    <>
      <div className="acoes">
        <button type="button" className="btn pequeno" onClick={() => abrir(instalarVoz)}>Instalar voz</button>
        <button type="button" className="btn-c" onClick={() => abrir(abrirAjustesDeVoz)}><Icone nome="ajustes" /><span>Ajustes de voz</span></button>
      </div>
      {erro && <p className="mini erro-t" role="alert">{erro}</p>}
    </>
  );
}

function Controle({ rotulo, min, max, valor, aoMudar, de, ate }) {
  return (
    <label className="controle"><span>{rotulo}</span>
      <Deslizador min={min} max={max} step="0.05" value={valor} onChange={(e) => aoMudar(Number(e.target.value))} />
      <small><span>{de}</span><span>{ate}</span></small>
    </label>
  );
}

export default function Voz() {
  const v = useVoz(), { prefs } = useEstado();
  const [titulo, desc] = TEXTOS[v.situacao] || TEXTOS.ausente;
  const doCelular = prefs.voz !== "gravada" && v.situacao !== "sem-celular";
  const opcoes = pessoas(v.vozes);
  const escolhida = opcoes.some((x) => x.id === prefs.vozId) ? prefs.vozId : "";
  useEffect(() => { conferirVoz(); }, []);
  const mudar = (x) => { preferir(x); setTimeout(() => falar(TESTE), 50); };
  return (
    <section className="cartao voz">
      <h3>Voz em mandarim</h3>
      <div className={"voz-st " + v.situacao}><Icone nome={v.situacao === "instalada" ? "check" : "som"} /><div><b>{titulo}</b>{desc && <small>{desc}</small>}{v.situacao === "instalada" && v.motorNome && <small>Motor: {v.motorNome}</small>}</div></div>
      {(faltaVoz(v) || v.situacao === "internet") && (
        <>
          <BotoesInstalar />
          {!noIPhone && <details><summary>Passo a passo</summary>
            <ol className="passos">
              <li>Conecte o celular à internet e toque em <b>Instalar voz</b>.</li>
              <li>Na lista de idiomas, toque em <b>Chinês (China)</b> ou <b lang="zh">中文（中国）</b> e baixe.</li>
              <li>Volte para o app: ele reconhece a voz sozinho.</li>
              <li>Se a lista não tiver chinês, toque em <b>Ajustes de voz</b> e escolha o motor do Google (Reconhecimento e síntese de voz do Google).</li>
            </ol>
          </details>}
        </>
      )}
      {noIPhone && v.situacao === "instalada" && <details><summary>Quer uma voz mais natural?</summary><CaminhoNoIPhone /></details>}
      {v.situacao !== "sem-celular" && (
        <div className="chips" role="radiogroup" aria-label="Qual voz usar">
          {[["android", `Voz do ${SISTEMA}`], ["gravada", "Voz gravada"]].map(([id, n]) => <button type="button" key={id} role="radio" aria-checked={(prefs.voz === "gravada") === (id === "gravada")} className={"chip" + ((prefs.voz === "gravada") === (id === "gravada") ? " on" : "")} onClick={() => mudar({ voz: id })}>{n}</button>)}
        </div>
      )}
      {doCelular && opcoes.length > 1 && (
        <>
          <b className="mt">Quem fala</b>
          <div className="chips" role="radiogroup" aria-label="Quem fala">
            {[{ id: "" }, ...opcoes].map((x, i) => <button type="button" key={x.id} role="radio" aria-checked={escolhida === x.id} className={"chip" + (escolhida === x.id ? " on" : "")} onClick={async () => { preferir({ vozId: x.id }); await conferirVoz(); falar(TESTE); }}>{i ? x.nome || `Voz ${i}` : `Padrão do ${SISTEMA}`}{x.internet ? " (internet)" : ""}</button>)}
          </div>
        </>
      )}
      {doCelular && (
        <>
          <Controle rotulo="Velocidade" min="0.5" max="1.3" valor={prefs.velocidade} aoMudar={(x) => preferir({ velocidade: x })} de="mais devagar" ate="mais rápida" />
          <Controle rotulo="Tom da voz" min="0.7" max="1.3" valor={prefs.tom} aoMudar={(x) => preferir({ tom: x })} de="mais grave" ate="mais aguda" />
        </>
      )}
      <div className="acoes">
        <button type="button" className="btn-c" onClick={() => falar(TESTE)}><Icone nome="som" /><span>Testar a voz</span></button>
        {doCelular && (prefs.velocidade !== 0.9 || prefs.tom !== 1 || prefs.vozId) && <button type="button" className="btn-c" onClick={async () => { preferir({ velocidade: 0.9, tom: 1, vozId: "" }); await conferirVoz(); }}><Icone nome="repetir" /><span>Voltar ao padrão</span></button>}
      </div>
    </section>
  );
}
