import React from "react";
import ReactDOM from "react-dom/client";
import { prepararCopia } from "./copia.js";
import "./style.css";
import "./telas.css";
import "./antigos.css";

// O progresso é lido assim que o App carrega: por isso ele só é importado depois da cópia conferida.
prepararCopia().then(() => import("./App.jsx")).then(({ default: App }) => ReactDOM.createRoot(document.getElementById("root")).render(<App />));
