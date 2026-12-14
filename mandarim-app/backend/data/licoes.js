const saudacoes = [
  { id: 1, caracteres: "你好", pinyin: "nǐ hǎo", traducao: "Olá", explicacao: "Literalmente 'você bom'. 你 (nǐ) = você, 好 (hǎo) = bom.", exemplo: { caracteres: "你好吗？", pinyin: "nǐ hǎo ma?", traducao: "Como você está?" } },
  { id: 2, caracteres: "谢谢", pinyin: "xiè xie", traducao: "Obrigado(a)", explicacao: "O segundo xiè é tom neutro, mais curto e leve.", exemplo: { caracteres: "谢谢你！", pinyin: "xiè xie nǐ!", traducao: "Obrigado(a) a você!" } },
  { id: 3, caracteres: "再见", pinyin: "zài jiàn", traducao: "Tchau / Até logo", explicacao: "Literalmente 'de novo ver'.", exemplo: { caracteres: "明天再见！", pinyin: "míng tiān zài jiàn!", traducao: "Até amanhã!" } },
  { id: 4, caracteres: "对不起", pinyin: "duì bu qǐ", traducao: "Desculpe", explicacao: "Para desculpas sérias. Para algo leve use 不好意思.", exemplo: { caracteres: "对不起，我来晚了。", pinyin: "duì bu qǐ, wǒ lái wǎn le.", traducao: "Desculpe, cheguei tarde." } },
  { id: 5, caracteres: "请", pinyin: "qǐng", traducao: "Por favor", explicacao: "Colocado antes do verbo para pedido educado.", exemplo: { caracteres: "请坐。", pinyin: "qǐng zuò.", traducao: "Por favor, sente-se." } },
];

const numeros = [
  { id: 1, caracteres: "一", pinyin: "yī", traducao: "1 (um)", explicacao: "Traço único." },
  { id: 2, caracteres: "二", pinyin: "èr", traducao: "2 (dois)", explicacao: "Dois traços." },
  { id: 3, caracteres: "三", pinyin: "sān", traducao: "3 (três)", explicacao: "Três traços horizontais." },
  { id: 4, caracteres: "四", pinyin: "sì", traducao: "4 (quatro)", explicacao: "Tom caindo." },
  { id: 5, caracteres: "五", pinyin: "wǔ", traducao: "5 (cinco)", explicacao: "Tom descendo e subindo." },
  { id: 6, caracteres: "六", pinyin: "liù", traducao: "6 (seis)", explicacao: "Tom caindo." },
  { id: 7, caracteres: "七", pinyin: "qī", traducao: "7 (sete)", explicacao: "Tom alto." },
  { id: 8, caracteres: "八", pinyin: "bā", traducao: "8 (oito)", explicacao: "Número da sorte!" },
  { id: 9, caracteres: "九", pinyin: "jiǔ", traducao: "9 (nove)", explicacao: "Tom descendo e subindo." },
  { id: 10, caracteres: "十", pinyin: "shí", traducao: "10 (dez)", explicacao: "Tom ascendente." },
];

const tons = [
  { id: 1, nome: "1º Tom (Alto)", simbolo: "ā", descricao: "Som alto e constante. Ex: mā (mãe)." },
  { id: 2, nome: "2º Tom (Ascendente)", simbolo: "á", descricao: "Som que sobe. Ex: má (cânhamo)." },
  { id: 3, nome: "3º Tom (Desc-Asc)", simbolo: "ǎ", descricao: "Som que desce e sobe. Ex: mǎ (cavalo)." },
  { id: 4, nome: "4º Tom (Descendente)", simbolo: "à", descricao: "Som que cai. Ex: mà (xingar)." },
  { id: 5, nome: "Tom Neutro", simbolo: "a", descricao: "Som curto e leve. Ex: ma (partícula)." },
];

module.exports = { saudacoes, numeros, tons };
