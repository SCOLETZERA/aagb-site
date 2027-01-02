// Mais: as outras partes do app, recursos recomendados e créditos.
import { SISTEMA } from "./ponte.js";
import { ComZh, Icone, Tela } from "./pecas.jsx";

const ITENS = [
  ["pinyin", "音", "Pinyin e tons", "Tabela com som, os quatro tons e treino de ouvido"],
  ["palavras", "词", "Minhas palavras", "O que você já aprendeu e o treino das mais fracas"],
  ["musicas", "乐", "Músicas", "Trilhas para estudar e as suas músicas"],
  ["perfil", "我", "Perfil e voz", "Voz em mandarim, meta, lembrete e preferências"],
  ["recursos", "荐", "Livros e sites", "Dicionários, livros, leituras e vídeos recomendados"],
  ["sobre", "注", "Sobre e créditos", "De onde vem cada conteúdo"],
];
export default function Mais({ abrir }) {
  return (
    <div>
      <h1 className="titulo-pg">Mais</h1>
      <div className="lista">{ITENS.map(([id, zh, nome, desc]) => <button type="button" key={id} className="linha baralho" onClick={() => abrir(id)}><span className="selo" lang="zh">{zh}</span><span className="baralho-t"><b>{nome}</b><small>{desc}</small></span><Icone nome="ir" t={18} /></button>)}</div>
    </div>
  );
}

const RECURSOS = [
  ["Dicionários", [
    ["Pleco", "Busca por desenho e boa visualização da ordem dos traços. Só para celular.", "https://www.pleco.com/"],
    ["TrainChinese", "Cria cartões de memória dentro do próprio dicionário. Para celular e computador.", "https://www.trainchinese.com/"],
  ]],
  ["Livros do HSK 3.0", [
    ["新HSK教程 (New HSK Course)", "Seguir o planejamento das aulas ajuda na rotina. O textbook traz textos curtos, guia de estudo e áudios; o workbook, exercícios de gramática, leitura e audição. É material básico: não pare nele.", ""],
  ]],
  ["Gramática", [
    ["Basic Chinese: A Grammar and Workbook", "Yip Po-Ching e Don Rimmington. Explicações em inglês com exercícios.", ""],
    ["Gramática de língua chinesa para falantes de português", "Ran Mai, Carlos Morais e Urbana Pereira. Explicada em português.", ""],
    ["Chinese Grammar Wiki", "Pontos de gramática separados por nível, em inglês.", "https://resources.allsetlearning.com/chinese/grammar/"],
  ]],
  ["Leitura", [
    ["HSK Storybooks, de B.Y. Leong", "Histórias para todos os níveis do HSK.", ""],
    ["Du Chinese", "Textos por nível com áudio.", "https://duchinese.net/lessons"],
    ["HSK Story", "Histórias online separadas por nível do HSK.", "https://hskstory.com/"],
  ]],
  ["Pronúncia, escrita e vídeos", [
    ["Pinyin chart da StudyCLI", "Tabela de pinyin com áudio, para melhorar a pronúncia.", "https://studycli.org/pinyin-chart/"],
    ["Stroke Order", "Ordem dos traços, para melhorar a escrita.", "https://www.strokeorder.com/"],
    ["Mifi Chinese", "Videoaulas no YouTube.", "https://www.youtube.com/@mifichinese"],
  ]],
];
export function Recursos({ aoVoltar }) {
  return (
    <Tela titulo="Livros e sites" aoVoltar={aoVoltar}>
      <p className="mini">Para ir além do app. A lista vem da thread de @bluebandit888 no X. Os links abrem no navegador do celular.</p>
      {RECURSOS.map(([grupo, itens]) => (
        <section key={grupo} className="bloco"><h3>{grupo}</h3>
          <div className="lista">
            {itens.map(([nome, desc, url]) => {
              const corpo = <span className="baralho-t"><b><ComZh texto={nome} /></b><small>{desc}</small></span>;
              return url ? <a key={nome} className="linha recurso" href={url} target="_blank" rel="noreferrer">{corpo}<Icone nome="link" t={18} /></a> : <div key={nome} className="linha recurso">{corpo}</div>;
            })}
          </div>
        </section>
      ))}
      <section className="cartao"><h3>Uma dica de quem indicou</h3><p>Leia bastante e copie os textos no caderno: ajuda a decorar os caracteres e a escrever melhor. Aqui no app, toda leitura tem o botão <b>Copiar no caderno</b>.</p></section>
    </Tela>
  );
}

export function Sobre({ aoVoltar }) {
  return (
    <Tela titulo="Sobre e créditos" aoVoltar={aoVoltar}>
      <section className="cartao creditos">
        <p>Mandarim 2.6. Funciona sem internet, sem anúncios e sem conta: tudo o que você faz fica só neste celular.</p>
        <h3>Conteúdo</h3>
        <ul>
          <li><b>Primeiros passos e “Como lembrar”:</b> desenhos e textos feitos para este app com ajuda de inteligência artificial. “Origem” conta o que se sabe da história do caractere; “Dica” é só uma ajuda de memória inventada. Nenhum professor revisou.</li>
          <li><b>Figuras dos significados:</b> Noto Emoji, do Google (licença Apache 2.0). As bandeiras foram desenhadas para o app. <b>Aulas de sons e dicas de pronúncia:</b> escritas com ajuda de inteligência artificial, sem revisão de um professor.</li>
          <li><b>Níveis:</b> lista oficial de palavras do HSK 3.0 (programa de 2025), organizada a partir do projeto hsk31 (licença MIT). Os níveis 7 a 9 formam uma lista única.</li>
          <li><b>Livro, histórias, gramática e significados das palavras do HSK:</b> textos originais, escritos para este app com ajuda de inteligência artificial. Não foram revisados por um professor: se algo parecer estranho, confira em outra fonte.</li>
          <li><b>Dicionário:</b> CC-CEDICT (CC BY-SA 4.0). Os significados em português foram lidos um a um e escritos ou revisados com ajuda de inteligência artificial, sem revisão de um professor ou falante nativo. Parte dos textos vem de tradução automática (modelos do Firefox), do Wikcionário (CC BY-SA 4.0) e do OpenWordnet-PT (CC BY-SA).</li>
          <li><b>Frases de exemplo:</b> hsk-sentences-audio (CC BY-SA 4.0). Mais de 200 foram reescritas aqui para soar mais naturais. As marcadas como tradução automática podem ter falhas.</li>
          <li><b>Frequência das palavras:</b> langle. <b>Radicais e traços:</b> Unihan, hanzi e cjk-decomp (MIT).</li>
          <li><b>Ordem dos traços:</b> Make Me a Hanzi e hanzi-writer-data (Arphic Public License) e hanzi-writer (MIT).</li>
          <li><b>Voz:</b> a do próprio {SISTEMA}. A voz gravada de reserva usa o modelo Baker (matcha-icefall-zh-baker, sherpa-onnx), só para uso não comercial.</li>
          <li><b>Letras:</b> Source Sans 3 e Playfair Display (OFL). <b>Músicas:</b> composições originais.</li>
        </ul>
      </section>
    </Tela>
  );
}
