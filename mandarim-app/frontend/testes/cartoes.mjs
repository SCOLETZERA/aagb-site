// Cartões: intervalos, limite de novos por dia, erros e baralhos.
import { carregarApp, confere, fim } from "./apoio.mjs";

const { lerCartoes, adicionar, paraHoje, responder, calcular, prazo, chave, remover, editar, criarBaralho, removerBaralho, situacao, diaDeHoje, configurar } = await carregarApp({ "cartoes.js": ["lerCartoes", "adicionar", "paraHoje", "responder", "calcular", "prazo", "chave", "remover", "editar", "criarBaralho", "removerBaralho", "situacao", "diaDeHoje", "configurar"] });
const itens = Array.from({ length: 20 }, (_, i) => ({ h: "字" + i, p: "zì", t: "t" + i }));
confere("guarda 20 e não repete", adicionar(itens) === 20 && adicionar(itens) === 0);
confere("15 novos por dia", paraHoje().novos.length === 15 && paraHoje().novosTotal === 20);
const k = chave("字0", "zì");
responder(k, 2);
confere("bom: volta amanhã", lerCartoes().c[k].v === diaDeHoje() + 1 && situacao(lerCartoes().c[k]) === "aprendendo");
confere("responder gasta um dos novos do dia", paraHoje().novos.length === 14);
const k1 = chave("字1", "zì");
responder(k1, 0);
confere("errei: volta hoje", paraHoje().revisar.includes(k1) && lerCartoes().c[k1].e === 1);
{ // sequência de acertos: os intervalos só crescem e o cartão fica firme
  let c = { i: 0, f: 2.5 }; const seq = [];
  for (let n = 0; n < 9; n++) { c = calcular(c, 2); seq.push(c.i); }
  confere("intervalos crescem: " + seq.join(", "), seq.every((x, i) => !i || x > seq[i - 1] || x === 730) && seq[0] === 1 && seq[3] >= 15 && seq.at(-1) <= 730);
  const notas = [0, 1, 2, 3].map((n) => calcular({ i: 10, f: 2.5 }, n).i);
  confere("errei < difícil < bom < fácil: " + notas.join(", "), notas.every((x, i) => !i || x > notas[i - 1]));
  confere("depois de errar recomeça", calcular({ i: 60, f: 2.5 }, 0).i === 0);
  let d = { i: 5, f: 1.3 }; for (let n = 0; n < 50; n++) d = calcular(d, 0);
  confere("facilidade nunca passa do mínimo", d.f === 1.3);
}
confere("prazos escritos certo", ["já já", "1 dia", "4 dias", "1 mês", "2 meses", "1 ano", "1,5 ano", "2 anos"].join() === [0, 1, 4, 30, 60, 365, 545, 730].map(prazo).join(), [0, 1, 4, 30, 60, 365, 545, 730].map(prazo).join());
const b = criarBaralho("Donghua");
adicionar([{ h: "剑", p: "jiàn", t: "espada" }], b);
confere("baralho separado", paraHoje(b).novos.length === 1);
editar(chave("剑", "jiàn"), { t: "espada reta" });
confere("editar", lerCartoes().c[chave("剑", "jiàn")].t === "espada reta");
removerBaralho(b);
confere("apagar o baralho apaga só os cartões dele", !lerCartoes().c[chave("剑", "jiàn")] && Object.keys(lerCartoes().c).length === 20);
remover(k); confere("remover", !lerCartoes().c[k]);
configurar({ porDia: 5 }); confere("limite por dia ajustável", paraHoje().novos.length === 3, String(paraHoje().novos.length));
fim();
