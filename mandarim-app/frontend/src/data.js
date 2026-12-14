// Currículo: cada unidade tem 10 palavras e frases. Para ampliar, basta adicionar unidades aqui.
const W = (h, p, t) => ({ h, p, t });
const S = (tokens, p, t, punct = "。") => ({ tokens, h: tokens.join("") + punct, p, t });

export const SECOES = [
  { id: "inicio", nome: "入门 · Início", cor: "#b3262d" },
  { id: "base", nome: "基础 · Base", cor: "#7b5ea7" },
  { id: "jornada", nome: "旅程 · Jornada", cor: "#6b7f4e" },
];

export const UNIDADES = [
  { id: "u1", secao: "inicio", icone: "声", titulo: "Primeiros sons", desc: "Pronomes e tons",
    palavras: [W("我","wǒ","eu"),W("你","nǐ","você"),W("他","tā","ele"),W("她","tā","ela"),W("好","hǎo","bom"),W("很","hěn","muito"),W("吗","ma","(partícula de pergunta)"),W("妈","mā","mãe"),W("马","mǎ","cavalo"),W("不","bù","não")],
    frases: [S(["你","好","吗"],"nǐ hǎo ma?","Você está bem?","？"),S(["我","很","好"],"wǒ hěn hǎo.","Eu estou muito bem."),S(["他","不","好"],"tā bù hǎo.","Ele não está bem.")] },
  { id: "u2", secao: "inicio", icone: "礼", titulo: "Saudações", desc: "Cumprimentos e boas maneiras",
    palavras: [W("你好","nǐ hǎo","olá"),W("谢谢","xiè xie","obrigado(a)"),W("再见","zài jiàn","tchau"),W("对不起","duì bu qǐ","desculpe"),W("请","qǐng","por favor"),W("没关系","méi guān xi","sem problema"),W("不客气","bú kè qi","de nada"),W("早上好","zǎo shang hǎo","bom dia"),W("晚安","wǎn ān","boa noite"),W("欢迎","huān yíng","bem-vindo(a)")],
    frases: [S(["谢谢","你"],"xiè xie nǐ.","Obrigado a você."),S(["请","坐"],"qǐng zuò.","Por favor, sente-se."),S(["对不起","没关系"],"duì bu qǐ, méi guān xi.","Desculpe. / Sem problema.")] },
  { id: "u3", secao: "inicio", icone: "数", titulo: "Números", desc: "De 1 a 10",
    palavras: [W("一","yī","1"),W("二","èr","2"),W("三","sān","3"),W("四","sì","4"),W("五","wǔ","5"),W("六","liù","6"),W("七","qī","7"),W("八","bā","8"),W("九","jiǔ","9"),W("十","shí","10")],
    frases: [S(["我","有","五","个"],"wǒ yǒu wǔ gè.","Eu tenho cinco."),S(["他","有","三","个","朋友"],"tā yǒu sān gè péng you.","Ele tem três amigos."),S(["十","个","人"],"shí gè rén.","Dez pessoas.")] },
  { id: "u4", secao: "inicio", icone: "家", titulo: "Família", desc: "Quem é quem",
    palavras: [W("爸爸","bà ba","pai"),W("妈妈","mā ma","mãe"),W("哥哥","gē ge","irmão mais velho"),W("姐姐","jiě jie","irmã mais velha"),W("弟弟","dì di","irmão mais novo"),W("妹妹","mèi mei","irmã mais nova"),W("朋友","péng you","amigo(a)"),W("家","jiā","casa / família"),W("有","yǒu","ter"),W("个","gè","(classificador geral)")],
    frases: [S(["我","有","一","个","朋友"],"wǒ yǒu yí gè péng you.","Eu tenho um amigo."),S(["这","是","我","的","家"],"zhè shì wǒ de jiā.","Esta é a minha casa."),S(["我","有","一","个","姐姐"],"wǒ yǒu yí gè jiě jie.","Eu tenho uma irmã mais velha.")] },
  { id: "u5", secao: "inicio", icone: "是", titulo: "Palavras-chave", desc: "Ser, isto, aquilo, perguntar",
    palavras: [W("这","zhè","isto / este"),W("那","nà","aquilo / aquele"),W("是","shì","ser"),W("的","de","(partícula de posse)"),W("什么","shén me","o quê"),W("谁","shéi","quem"),W("哪","nǎ","qual"),W("都","dōu","todos"),W("也","yě","também"),W("和","hé","e / com")],
    frases: [S(["这","是","什么"],"zhè shì shén me?","O que é isto?","？"),S(["他","也","是","我","的","朋友"],"tā yě shì wǒ de péng you.","Ele também é meu amigo."),S(["那","是","谁"],"nà shì shéi?","Quem é aquele?","？")] },
  { id: "u6", secao: "inicio", icone: "食", titulo: "Comida e bebida", desc: "À mesa",
    palavras: [W("水","shuǐ","água"),W("茶","chá","chá"),W("米饭","mǐ fàn","arroz"),W("面条","miàn tiáo","macarrão"),W("肉","ròu","carne"),W("鱼","yú","peixe"),W("苹果","píng guǒ","maçã"),W("吃","chī","comer"),W("喝","hē","beber"),W("想","xiǎng","querer / pensar")],
    frases: [S(["我","想","喝","水"],"wǒ xiǎng hē shuǐ.","Eu quero beber água."),S(["你","想","吃","什么"],"nǐ xiǎng chī shén me?","O que você quer comer?","？"),S(["他","喝","茶"],"tā hē chá.","Ele bebe chá.")] },
  { id: "u7", secao: "base", icone: "时", titulo: "Tempo", desc: "Dias, horas e datas",
    palavras: [W("今天","jīn tiān","hoje"),W("明天","míng tiān","amanhã"),W("昨天","zuó tiān","ontem"),W("现在","xiàn zài","agora"),W("点","diǎn","hora (em ponto)"),W("年","nián","ano"),W("月","yuè","mês / lua"),W("号","hào","dia do mês"),W("星期","xīng qī","semana"),W("早上","zǎo shang","manhã")],
    frases: [S(["现在","几","点"],"xiàn zài jǐ diǎn?","Que horas são agora?","？"),S(["明天","见"],"míng tiān jiàn.","Até amanhã."),S(["今天","星期","五"],"jīn tiān xīng qī wǔ.","Hoje é sexta-feira.")] },
  { id: "u8", secao: "base", icone: "地", titulo: "Lugares", desc: "Onde estou, para onde vou",
    palavras: [W("中国","Zhōng guó","China"),W("巴西","Bā xī","Brasil"),W("学校","xué xiào","escola"),W("医院","yī yuàn","hospital"),W("商店","shāng diàn","loja"),W("餐厅","cān tīng","restaurante"),W("在","zài","estar em"),W("去","qù","ir"),W("来","lái","vir"),W("这里","zhè lǐ","aqui")],
    frases: [S(["我","是","巴西","人"],"wǒ shì Bā xī rén.","Eu sou brasileiro(a)."),S(["我","想","去","中国"],"wǒ xiǎng qù Zhōng guó.","Eu quero ir à China."),S(["他","在","学校"],"tā zài xué xiào.","Ele está na escola.")] },
  { id: "u9", secao: "base", icone: "动", titulo: "Verbos do dia a dia", desc: "Ações essenciais",
    palavras: [W("看","kàn","ver / olhar"),W("听","tīng","ouvir"),W("说","shuō","falar"),W("读","dú","ler"),W("写","xiě","escrever"),W("学","xué","estudar"),W("买","mǎi","comprar"),W("做","zuò","fazer"),W("睡觉","shuì jiào","dormir"),W("工作","gōng zuò","trabalhar")],
    frases: [S(["我","每天","学","中文"],"wǒ měi tiān xué Zhōng wén.","Eu estudo chinês todos os dias."),S(["他","在","工作"],"tā zài gōng zuò.","Ele está trabalhando."),S(["我","想","听","中文","歌"],"wǒ xiǎng tīng Zhōng wén gē.","Quero ouvir músicas em chinês.")] },
  { id: "u10", secao: "base", icone: "形", titulo: "Adjetivos", desc: "Descrever o mundo",
    palavras: [W("大","dà","grande"),W("小","xiǎo","pequeno"),W("多","duō","muito / muitos"),W("少","shǎo","pouco"),W("新","xīn","novo"),W("好吃","hǎo chī","gostoso"),W("贵","guì","caro"),W("便宜","pián yi","barato"),W("快","kuài","rápido"),W("漂亮","piào liang","bonito")],
    frases: [S(["这个","很","贵"],"zhè ge hěn guì.","Este é muito caro."),S(["苹果","很","便宜"],"píng guǒ hěn pián yi.","As maçãs são baratas."),S(["这","个","茶","很","好","喝"],"zhè ge chá hěn hǎo hē.","Este chá é muito bom.")] },
  { id: "u11", secao: "base", icone: "钱", titulo: "Compras", desc: "Preços e pedidos",
    palavras: [W("钱","qián","dinheiro"),W("块","kuài","yuan (kuai)"),W("多少","duō shao","quanto"),W("一共","yí gòng","no total"),W("可以","kě yǐ","poder / pode"),W("要","yào","querer / precisar"),W("给","gěi","dar"),W("卖","mài","vender"),W("颜色","yán sè","cor"),W("衣服","yī fu","roupa")],
    frases: [S(["这个","多少","钱"],"zhè ge duō shao qián?","Quanto custa este?","？"),S(["我","要","这个"],"wǒ yào zhè ge.","Eu quero este."),S(["可以","便宜","一点","吗"],"kě yǐ pián yi yì diǎn ma?","Pode ser um pouco mais barato?","？")] },
  { id: "u12", secao: "jornada", icone: "行", titulo: "Viagem", desc: "Transporte e direções",
    palavras: [W("地铁","dì tiě","metrô"),W("公共汽车","gōng gòng qì chē","ônibus"),W("出租车","chū zū chē","táxi"),W("飞机","fēi jī","avião"),W("火车站","huǒ chē zhàn","estação de trem"),W("机场","jī chǎng","aeroporto"),W("酒店","jiǔ diàn","hotel"),W("地图","dì tú","mapa"),W("左","zuǒ","esquerda"),W("右","yòu","direita")],
    frases: [S(["机场","在","哪里"],"jī chǎng zài nǎ li?","Onde fica o aeroporto?","？"),S(["我","要","坐","地铁"],"wǒ yào zuò dì tiě.","Eu vou pegar o metrô."),S(["酒店","在","左边"],"jiǔ diàn zài zuǒ bian.","O hotel fica à esquerda.")] },
  { id: "u13", secao: "jornada", icone: "天", titulo: "Clima e natureza", desc: "Céu, montanha e flor",
    palavras: [W("天气","tiān qì","clima / tempo"),W("下雨","xià yǔ","chover"),W("太阳","tài yáng","sol"),W("风","fēng","vento"),W("雪","xuě","neve"),W("热","rè","quente"),W("冷","lěng","frio"),W("山","shān","montanha"),W("花","huā","flor"),W("月亮","yuè liang","lua")],
    frases: [S(["今天","天气","很","好"],"jīn tiān tiān qì hěn hǎo.","O tempo está ótimo hoje."),S(["明天","会","下雨"],"míng tiān huì xià yǔ.","Amanhã vai chover."),S(["月亮","很","漂亮"],"yuè liang hěn piào liang.","A lua está linda.")] },
  { id: "u14", secao: "jornada", icone: "身", titulo: "Corpo e saúde", desc: "Cuidar de si",
    palavras: [W("头","tóu","cabeça"),W("手","shǒu","mão"),W("眼睛","yǎn jing","olhos"),W("嘴","zuǐ","boca"),W("肚子","dù zi","barriga"),W("生病","shēng bìng","ficar doente"),W("医生","yī shēng","médico(a)"),W("药","yào","remédio"),W("疼","téng","doer"),W("休息","xiū xi","descansar")],
    frases: [S(["我","头","疼"],"wǒ tóu téng.","Minha cabeça dói."),S(["你","要","多","休息"],"nǐ yào duō xiū xi.","Você precisa descansar mais."),S(["他","去","医院","看","医生"],"tā qù yī yuàn kàn yī shēng.","Ele vai ao hospital ver o médico.")] },
  { id: "u15", secao: "jornada", icone: "心", titulo: "Sentimentos e opinião", desc: "Dizer o que sente",
    palavras: [W("喜欢","xǐ huan","gostar"),W("爱","ài","amar"),W("开心","kāi xīn","feliz"),W("难过","nán guò","triste"),W("担心","dān xīn","preocupar-se"),W("希望","xī wàng","esperança / esperar"),W("觉得","jué de","achar / sentir"),W("因为","yīn wèi","porque"),W("所以","suǒ yǐ","portanto"),W("但是","dàn shì","mas")],
    frases: [S(["我","喜欢","学","中文"],"wǒ xǐ huan xué Zhōng wén.","Eu gosto de estudar chinês."),S(["因为","我","喜欢","所以","我","每天","学习"],"yīn wèi wǒ xǐ huan, suǒ yǐ wǒ měi tiān xué xí.","Porque eu gosto, estudo todos os dias."),S(["虽然","很","难","但是","很","有意思"],"suī rán hěn nán, dàn shì hěn yǒu yì si.","Embora seja difícil, é muito interessante.")] },
  { id: "u16", secao: "jornada", icone: "愿", titulo: "Sonhos e perseverança", desc: "Para nunca desistir",
    palavras: [W("一起","yì qǐ","juntos"),W("永远","yǒng yuǎn","para sempre"),W("梦想","mèng xiǎng","sonho"),W("努力","nǔ lì","esforçar-se"),W("坚持","jiān chí","persistir"),W("勇敢","yǒng gǎn","corajoso"),W("相信","xiāng xìn","acreditar"),W("自由","zì yóu","liberdade"),W("心","xīn","coração"),W("加油","jiā yóu","força! / vamos lá!")],
    frases: [S(["我们","一起","加油"],"wǒ men yì qǐ jiā yóu!","Vamos juntos, força!","！"),S(["我","相信","你"],"wǒ xiāng xìn nǐ.","Eu acredito em você."),S(["坚持","就是","胜利"],"jiān chí jiù shì shèng lì.","Persistir é vencer.")] },
  { id: "u17", secao: "jornada", icone: "话", titulo: "Conversação", desc: "Para se virar de verdade",
    palavras: [W("名字","míng zi","nome"),W("叫","jiào","chamar-se"),W("岁","suì","anos (de idade)"),W("会","huì","saber / conseguir"),W("懂","dǒng","entender"),W("慢","màn","devagar"),W("再","zài","de novo"),W("一下","yí xià","um pouquinho"),W("请问","qǐng wèn","com licença (perguntar)"),W("帮助","bāng zhù","ajudar")],
    frases: [S(["你","叫","什么","名字"],"nǐ jiào shén me míng zi?","Qual é o seu nome?","？"),S(["请","说","慢","一点"],"qǐng shuō màn yì diǎn.","Por favor, fale mais devagar."),S(["我","不","懂","请","再","说","一遍"],"wǒ bù dǒng, qǐng zài shuō yí biàn.","Não entendi, por favor repita."),S(["我","会","说","一点","中文"],"wǒ huì shuō yì diǎn Zhōng wén.","Eu sei falar um pouco de chinês.")] },
];

export const TONS = [
  { nome: "1º tom · alto e plano", simbolo: "mā", desc: "Voz alta e constante. 妈 mā = mãe." },
  { nome: "2º tom · ascendente", simbolo: "má", desc: "Sobe, como numa pergunta. 麻 má = cânhamo." },
  { nome: "3º tom · desce e sobe", simbolo: "mǎ", desc: "Afunda e volta. 马 mǎ = cavalo." },
  { nome: "4º tom · descendente", simbolo: "mà", desc: "Cai firme, como uma ordem. 骂 mà = xingar." },
  { nome: "Tom neutro", simbolo: "ma", desc: "Curto e leve. 吗 ma = partícula de pergunta." },
];

// Provérbios clássicos (domínio público) usados como incentivo diário
export const PROVERBIOS = [
  { h: "千里之行，始于足下。", p: "qiān lǐ zhī xíng, shǐ yú zú xià.", t: "A jornada de mil milhas começa com um passo." },
  { h: "学而时习之，不亦说乎？", p: "xué ér shí xí zhī, bú yì yuè hū?", t: "Aprender e praticar com frequência — não é uma alegria?" },
  { h: "有志者，事竟成。", p: "yǒu zhì zhě, shì jìng chéng.", t: "Quem tem vontade, no fim consegue." },
  { h: "活到老，学到老。", p: "huó dào lǎo, xué dào lǎo.", t: "Viva até envelhecer, aprenda até envelhecer." },
  { h: "不怕慢，只怕站。", p: "bú pà màn, zhǐ pà zhàn.", t: "Não tema ir devagar, tema parar." },
  { h: "三人行，必有我师。", p: "sān rén xíng, bì yǒu wǒ shī.", t: "Entre três pessoas, sempre há um mestre para mim." },
  { h: "知之者不如好之者。", p: "zhī zhī zhě bù rú hào zhī zhě.", t: "Quem ama aprender supera quem apenas sabe." },
  { h: "冰冻三尺，非一日之寒。", p: "bīng dòng sān chǐ, fēi yí rì zhī hán.", t: "Gelo grosso não se forma em um dia." },
  { h: "书山有路勤为径。", p: "shū shān yǒu lù qín wéi jìng.", t: "Na montanha dos livros, a diligência é o caminho." },
  { h: "志同道合。", p: "zhì tóng dào hé.", t: "Mesmos ideais, mesmo caminho — andar junto." },
];
export const ELOGIOS = ["太棒了！ Tài bàng le! — Incrível!", "加油！ Jiā yóu! — Força!", "很好！ Hěn hǎo! — Muito bem!", "继续！ Jì xù! — Continue!", "真厉害！ Zhēn lì hai! — Você é demais!"];
