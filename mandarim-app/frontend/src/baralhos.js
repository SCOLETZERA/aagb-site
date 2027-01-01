// Baralhos prontos: as palavras de cada nível do HSK, o vocabulário das lições do livro e o de danmei e donghua.
import { SECOES, UNIDADES } from "./data.js";

const DANMEI = `耽美|dān měi|danmei, romance entre homens (BL)
国漫|guó màn|animação chinesa (donghua)
仙侠|xiān xiá|xianxia (fantasia com imortais e cultivo)
武侠|wǔ xiá|wuxia (heróis de artes marciais)
江湖|jiāng hú|jianghu, o mundo dos errantes
师尊|shī zūn|venerável mestre
师父|shī fu|mestre (tratamento de discípulo)
师兄|shī xiōng|irmão marcial mais velho
师弟|shī dì|irmão marcial mais novo
师姐|shī jiě|irmã marcial mais velha
师妹|shī mèi|irmã marcial mais nova
徒弟|tú dì|discípulo, aprendiz
弟子|dì zǐ|discípulo
掌门|zhǎng mén|líder da seita
宗主|zōng zhǔ|líder do clã ou da seita
门派|mén pài|seita, escola marcial
公子|gōng zǐ|jovem senhor
哥哥|gē ge|irmão mais velho; (carinhoso) gege
殿下|diàn xià|Vossa Alteza
陛下|bì xià|Vossa Majestade
修仙|xiū xiān|cultivar a imortalidade
修炼|xiū liàn|cultivar-se, treinar o qi
灵力|líng lì|poder espiritual
灵气|líng qì|energia espiritual
金丹|jīn dān|núcleo dourado
元婴|yuán yīng|alma nascente (estágio de cultivo)
渡劫|dù jié|passar pela tribulação celestial
天劫|tiān jié|tribulação celestial
飞升|fēi shēng|ascender à imortalidade
走火入魔|zǒu huǒ rù mó|desvio de qi; perder o controle
魔道|mó dào|caminho demoníaco
正道|zhèng dào|caminho correto
剑|jiàn|espada
御剑|yù jiàn|voar montado na espada
剑法|jiàn fǎ|técnica de espada
结界|jié jiè|barreira mágica
阵法|zhèn fǎ|formação mágica
法宝|fǎ bǎo|tesouro mágico
道侣|dào lǚ|parceiro(a) de cultivo
抹额|mò é|faixa de testa
玉佩|yù pèi|pingente de jade
笛子|dí zi|flauta transversal de bambu
古琴|gǔ qín|guqin (cítara de sete cordas)
鬼王|guǐ wáng|rei fantasma
妖怪|yāo guài|monstro, yaoguai
魔尊|mó zūn|venerável demônio
天帝|tiān dì|imperador celestial
仙君|xiān jūn|senhor imortal
前世|qián shì|vida passada
来世|lái shì|próxima vida
重生|chóng shēng|renascer
轮回|lún huí|ciclo de reencarnações
魂魄|hún pò|alma (hun e po)
夺舍|duó shè|possuir o corpo de outro
执念|zhí niàn|obsessão, apego
缘分|yuán fèn|destino que une as pessoas
红线|hóng xiàn|linha vermelha (do destino)
知己|zhī jǐ|quem nos entende de verdade
心上人|xīn shàng rén|a pessoa amada
一见钟情|yí jiàn zhōng qíng|amor à primeira vista
生死与共|shēng sǐ yǔ gòng|juntos na vida e na morte
白月光|bái yuè guāng|amor inesquecível e inalcançável
吃醋|chī cù|ter ciúmes
撒娇|sā jiāo|fazer charminho, fazer manha
番外|fān wài|capítulo extra
主角|zhǔ jué|protagonista
反派|fǎn pài|vilão
本座|běn zuò|este venerável ("eu", dito por um líder)
在下|zài xià|este humilde ("eu", educado)
将军|jiāng jūn|general
客栈|kè zhàn|estalagem
轻功|qīng gōng|técnica de leveza`.split("\n").map((l) => { const [h, p, t] = l.split("|"); return { h, p, t }; });

const NIVEIS = [["v1", "HSK 1"], ["v2", "HSK 2"], ["v3", "HSK 3"], ["v4", "HSK 4"], ["v5", "HSK 5"], ["v6", "HSK 6"], ["v7a", "HSK 7–9 · parte I"], ["v7b", "HSK 7–9 · parte II"], ["v7c", "HSK 7–9 · parte III"]];
const ZH = { base: "始", danmei: "侠", v1: "一", v2: "二", v3: "三", v4: "四", v5: "五", v6: "六", v7a: "七", v7b: "八", v7c: "九" };

/** [{ id, nome, desc, zh, palavras() }] */
export function baralhosProntos() {
  const secoes = (ids) => UNIDADES.filter((u) => ids.includes(u.secao)).flatMap((u) => u.palavras);
  const antigas = SECOES.filter((x) => !x.gerada).map((x) => x.id);
  return [
    { id: "danmei", nome: "Danmei e donghua", desc: `${DANMEI.length} palavras de xianxia, wuxia e romance`, palavras: () => DANMEI },
    { id: "base", nome: "Primeiras palavras", desc: "As unidades do começo da trilha", palavras: () => secoes(antigas) },
    ...NIVEIS.map(([id, nome]) => ({ id, nome, desc: "Vocabulário oficial do nível", palavras: () => secoes([id]) })),
  ].map((b) => ({ ...b, zh: ZH[b.id] }));
}
