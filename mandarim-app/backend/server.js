const express = require("express");
const cors = require("cors");
const { saudacoes, numeros, tons } = require("./data/licoes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    mensagem: "API de Mandarim",
    endpoints: { saudacoes: "/api/saudacoes", numeros: "/api/numeros", tons: "/api/tons", buscar: "/api/buscar?q=你好", aleatorio: "/api/aleatorio" },
  });
});
app.get("/api/saudacoes", (req, res) => res.json({ total: saudacoes.length, licoes: saudacoes }));
app.get("/api/numeros", (req, res) => res.json({ total: numeros.length, licoes: numeros }));
app.get("/api/tons", (req, res) => res.json({ total: tons.length, licoes: tons }));
app.get("/api/buscar", (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ erro: "Informe ?q=termo" });
  const termo = q.toLowerCase();
  const resultados = [...saudacoes, ...numeros].filter(
    (l) => l.caracteres.includes(q) || l.pinyin.toLowerCase().includes(termo) || l.traducao.toLowerCase().includes(termo)
  );
  res.json({ termo: q, resultados: resultados.length, licoes: resultados });
});
app.get("/api/aleatorio", (req, res) => {
  const todas = [...saudacoes, ...numeros];
  res.json({ dica: "Pratique em voz alta 5 vezes!", licao: todas[Math.floor(Math.random() * todas.length)] });
});

app.listen(PORT, "0.0.0.0", () => console.log(`API rodando na porta ${PORT}`));
