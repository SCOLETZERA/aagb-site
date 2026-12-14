import { useMemo } from "react";

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// Glicínias penduradas (inspiração: tons lilás do pôr do sol / chuva de flores)
export function Glicinia({ largura = 420, altura = 170, semente = 7, cachos = 9 }) {
  const els = useMemo(() => {
    const r = rng(semente), out = [];
    const cores = ["#b9a4dc", "#a58ccf", "#cdbbea", "#9279c0", "#d9cbf0"];
    for (let c = 0; c < cachos; c++) {
      const x = (c + 0.5) * (largura / cachos) + (r() - 0.5) * 18;
      const comp = altura * (0.45 + r() * 0.5);
      out.push(<path key={"h" + c} d={`M${x} 0 Q${x + (r() - 0.5) * 20} ${comp / 2} ${x} ${comp}`} stroke="#7a6a4a" strokeWidth="1" fill="none" opacity=".5" />);
      for (let k = 0; k < comp / 7; k++) {
        const y = k * 7 + 4, w = (1 - k / (comp / 7)) * 9 + 2;
        for (let j = 0; j < 3; j++)
          out.push(<circle key={`${c}-${k}-${j}`} cx={x + (r() - 0.5) * w * 2} cy={y + r() * 5} r={2.2 + r() * 2.6} fill={cores[Math.floor(r() * cores.length)]} opacity={0.75 + r() * 0.25} />);
      }
    }
    return out;
  }, [largura, altura, semente, cachos]);
  return <svg className="glicinia" viewBox={`0 0 ${largura} ${altura}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">{els}</svg>;
}

export function Nuvem({ className = "" }) {
  return (
    <svg className={"nuvem " + className} viewBox="0 0 300 80" aria-hidden="true">
      <path d="M10 60 C 40 20, 90 20, 110 45 C 130 15, 190 10, 215 40 C 245 30, 285 45, 290 62 C 200 75, 90 75, 10 60Z" fill="#fff7ee" opacity=".7" stroke="#e8b89a" strokeWidth="2" />
    </svg>
  );
}

export function Selo({ texto = "学", tamanho = 44 }) {
  return (
    <div className="selo" style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.62 }}>{texto}</div>
  );
}

export function Sol() {
  return (
    <svg className="sol" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="38" fill="#e2574c" opacity=".9" />
      <circle cx="50" cy="50" r="46" fill="none" stroke="#e2574c" strokeWidth="1.5" opacity=".4" />
    </svg>
  );
}
