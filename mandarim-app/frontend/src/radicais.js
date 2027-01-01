// Os 214 radicais: número | formas com o nº de traços de cada uma | significado
const LISTA = `1|一1|um
2|丨1|traço vertical
3|丶1|ponto
4|丿1|traço que desce à esquerda
5|乙1 乚1|gancho
6|亅1|gancho vertical
7|二2|dois
8|亠2|tampa
9|人2 亻2|pessoa
10|儿2|pernas
11|入2|entrar
12|八2 丷2|oito, dividir
13|冂2|moldura aberta embaixo
14|冖2|cobertura
15|冫2|gelo
16|几2|mesinha
17|凵2|caixa aberta em cima
18|刀2 刂2|faca
19|力2|força
20|勹2|embrulhar
21|匕2|colher, punhal
22|匚2|caixa aberta ao lado
23|匸2|esconder
24|十2|dez
25|卜2|adivinhar
26|卩2 㔾2|selo
27|厂2|encosta
28|厶2|privado
29|又2|mão direita, de novo
30|口3|boca
31|囗3|cercado
32|土3|terra
33|士3|letrado
34|夂3|pé que vem atrás
35|夊3|ir devagar
36|夕3|anoitecer
37|大3|grande
38|女3|mulher
39|子3|criança
40|宀3|telhado
41|寸3|polegada
42|小3 ⺌3|pequeno
43|尢3|manco
44|尸3|corpo
45|屮3|broto
46|山3|montanha
47|川3 巛3|rio
48|工3|trabalho
49|己3|si mesmo
50|巾3|pano
51|干3|escudo, seco
52|幺3|miúdo
53|广3|abrigo
54|廴2|passo longo
55|廾3|duas mãos
56|弋3|flecha com corda
57|弓3|arco
58|彐3 彑3|focinho
59|彡3|pelos, enfeite
60|彳3|passo
61|心4 忄3|coração
62|戈4|alabarda
63|户4|porta simples
64|手4 扌3|mão
65|支4|ramo
66|攴4 攵4|bater
67|文4|escrita
68|斗4|concha de medir
69|斤4|machado
70|方4|quadrado, direção
71|无4|não ter
72|日4|sol, dia
73|曰4|dizer
74|月4|lua
75|木4|árvore, madeira
76|欠4|bocejar, dever
77|止4|parar
78|歹4|morte
79|殳4|bastão, lança
80|毋4 母5|não; mãe
81|比4|comparar
82|毛4|pelo
83|氏4|clã
84|气4|ar, vapor
85|水4 氵3|água
86|火4 灬4|fogo
87|爪4 爫4|garra
88|父4|pai
89|爻4|linhas do oráculo
90|爿4 丬3|tábua de cama
91|片4|fatia
92|牙4|dente
93|牛4 牜4|boi
94|犬4 犭3|cachorro, bicho
95|玄5|escuro, misterioso
96|玉5 王4|jade
97|瓜5|melão
98|瓦4|telha
99|甘5|doce
100|生5|vida
101|用5|usar
102|田5|campo
103|疋5|pé, peça de tecido
104|疒5|doença
105|癶5|pés afastados
106|白5|branco
107|皮5|pele
108|皿5|prato, tigela
109|目5|olho
110|矛5|lança
111|矢5|flecha
112|石5|pedra
113|示5 礻4|altar, espírito
114|禸4|pegada
115|禾5|cereal
116|穴5|caverna
117|立5|de pé
118|竹6 ⺮6|bambu
119|米6|arroz
120|糸6 纟3|seda, fio
121|缶6|jarro
122|网6 罒5|rede
123|羊6|ovelha
124|羽6|pena
125|老6 耂4|velho
126|而6|e, mas
127|耒6|arado
128|耳6|orelha
129|聿6|pincel
130|肉6 月4|carne, corpo
131|臣6|ministro
132|自6|si próprio, nariz
133|至6|chegar
134|臼6|pilão
135|舌6|língua
136|舛6|contrariar
137|舟6|barco
138|艮6|firme, parar
139|色6|cor
140|艸6 艹3|planta, grama
141|虍6|listras de tigre
142|虫6|inseto
143|血6|sangue
144|行6|andar
145|衣6 衤5|roupa
146|西6 覀6|oeste, cobrir
147|見7 见4|ver
148|角7|chifre
149|言7 讠2|fala
150|谷7|vale
151|豆7|feijão
152|豕7|porco
153|豸7|felino
154|貝7 贝4|concha, dinheiro
155|赤7|vermelho
156|走7|andar, ir
157|足7|pé
158|身7|corpo
159|車7 车4|carro
160|辛7|picante, penoso
161|辰7|manhã
162|辵7 辶3|caminhar
163|邑7 阝2|cidade (阝 à direita)
164|酉7|jarro de vinho
165|釆7|distinguir
166|里7|aldeia, milha
167|金8 钅5|metal, ouro
168|長8 长4|comprido, crescer
169|門8 门3|portão
170|阜8 阝2|colina (阝 à esquerda)
171|隶8|alcançar
172|隹8|ave de cauda curta
173|雨8|chuva
174|青8|verde-azulado
175|非8|não ser, errado
176|面9|rosto
177|革9|couro
178|韋9 韦4|couro curtido
179|韭9|cebolinha
180|音9|som
181|頁9 页6|cabeça, página
182|風9 风4|vento
183|飛9 飞3|voar
184|食9 饣3|comida
185|首9|cabeça, chefe
186|香9|perfume
187|馬10 马3|cavalo
188|骨9|osso
189|高10|alto
190|髟10|cabelo comprido
191|鬥10|luta
192|鬯10|vinho ritual
193|鬲10|caldeirão
194|鬼9|fantasma
195|魚11 鱼8|peixe
196|鳥11 鸟5|pássaro
197|鹵11 卤7|sal
198|鹿11|veado
199|麥11 麦7|trigo
200|麻11|cânhamo
201|黄11|amarelo
202|黍12|painço
203|黑12|preto
204|黹12|bordado
205|黽13 黾8|rã
206|鼎12|caldeirão de três pés
207|鼓13|tambor
208|鼠13|rato
209|鼻14|nariz
210|齊14 齐6|alinhado
211|齒15 齿8|dente
212|龍16 龙5|dragão
213|龜16 龟7|tartaruga
214|龠17|flauta`;

export const RADICAIS = LISTA.split("\n").map((l) => {
  const [n, formas, nome] = l.split("|");
  return { n: Number(n), nome, formas: formas.split(" ").map((f) => { const [, c, t] = /^(\D+)(\d+)$/.exec(f); return { c, t: Number(t) }; }) };
});
export const radical = (n) => RADICAIS[n - 1];
/** A forma mais comum hoje (讠 em vez de 言). */
export const formaDoRadical = (n) => { const f = radical(n).formas; return f[f.length - 1].t < f[0].t ? f[f.length - 1].c : f[0].c; };
