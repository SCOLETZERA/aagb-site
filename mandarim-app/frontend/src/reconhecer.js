// Reconhece um caractere desenhado com o dedo, comparando com os traços de ~9.500 caracteres (hanzi/formas.bin).
// Não precisa de internet. Aceita traços ligados, traços partidos e ordem um pouco trocada.
const P = 8;              // pontos por traço
const D = P * 2;

/** Lê formas.bin: [código uint16][nº de traços uint8][traços × 8 pontos × (x, y)] para cada caractere. */
export function lerFormas(buffer) {
  const b = new Uint8Array(buffer), formas = [];
  for (let i = 0; i < b.length;) {
    const c = String.fromCharCode(b[i] | (b[i + 1] << 8)), n = b[i + 2];
    formas.push({ c, n, i: i + 3 });
    i += 3 + n * D;
  }
  const mapa = new Float32Array(formas.length * M);
  formas.forEach((f, k) => resumir(b, f.i, f.n, mapa, k * M));
  return { b, formas, mapa };
}

// Resumo do desenho inteiro: quanto traço passa em cada canto do quadro e em que direção.
// Não depende da ordem nem de onde um traço termina e o outro começa.
const G = 5, M = G * G * 4;
function resumir(v, i0, n, out, o0) {
  let soma = 0;
  for (let t = 0; t < n; t++) for (let k = 0; k < P - 1; k++) {
    const q = i0 + t * D + k * 2;
    const dx = v[q + 2] - v[q], dy = v[q + 3] - v[q + 1], comp = Math.sqrt(dx * dx + dy * dy);
    if (comp < 0.5) continue;
    const gx = Math.min(G - 1.001, Math.max(0, ((v[q] + v[q + 2]) / 510) * G - 0.5)), gy = Math.min(G - 1.001, Math.max(0, ((v[q + 1] + v[q + 3]) / 510) * G - 0.5));
    const ang = ((Math.atan2(dy, dx) / Math.PI + 1) * 4) % 4;      // 0 a 4, sem sentido (ida = volta)
    const a0 = Math.floor(ang) % 4, fa = ang - Math.floor(ang), x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    for (let m = 0; m < 8; m++) {
      const w = (m & 1 ? fx : 1 - fx) * (m & 2 ? fy : 1 - fy) * (m & 4 ? fa : 1 - fa) * comp;
      if (w) out[o0 + ((y0 + (m >> 1 & 1)) * G + x0 + (m & 1)) * 4 + ((a0 + (m >> 2)) % 4)] += w;
    }
    soma += comp;
  }
  if (soma) for (let k = 0; k < M; k++) out[o0 + k] /= soma;
}

function reamostrar(pts, n = P) {
  const ac = [0];
  for (let i = 1; i < pts.length; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = ac[ac.length - 1], out = [];
  for (let i = 0, k = 0; i < n; i++) {
    const alvo = (total * i) / (n - 1);
    while (k < pts.length - 2 && ac[k + 1] < alvo) k++;
    const a = pts[k], b = pts[Math.min(k + 1, pts.length - 1)], s = ac[Math.min(k + 1, pts.length - 1)] - ac[k];
    const f = s ? Math.min(1, Math.max(0, (alvo - ac[k]) / s)) : 0;
    out.push(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
  }
  return out;
}

/** Traços [[[x, y], …], …] -> vetor no mesmo formato de formas.bin (lado maior = 255, centralizado). */
export function preparar(tracos) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const t of tracos) for (const [x, y] of t) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const lado = Math.max(x1 - x0, y1 - y0, 1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const v = new Float32Array(tracos.length * D);
  tracos.forEach((t, i) => reamostrar(t).forEach((q, k) => { v[i * D + k] = 127.5 + ((q - (k % 2 ? cy : cx)) / lado) * 255; }));
  return v;
}

// Distância entre dois traços: posição dos pontos + direção de cada pedaço.
const DIRECAO = 0.9;
function distancia(a, i, b, j) {
  let s = 0;
  let px = a[i] - b[j], py = a[i + 1] - b[j + 1];
  s += Math.sqrt(px * px + py * py);
  for (let k = 2; k < D; k += 2) {
    const x = a[i + k] - b[j + k], y = a[i + k + 1] - b[j + k + 1];
    const dx = x - px, dy = y - py;
    s += Math.sqrt(x * x + y * y) + DIRECAO * Math.sqrt(dx * dx + dy * dy);
    px = x; py = y;
  }
  return s / P;
}

// Junta dois traços seguidos num só (para quem escreve sem levantar o dedo).
const MEIOS = [0, 2, 5, 7];
function ligados(v, n) {
  const out = new Float32Array(Math.max(0, n - 1) * D);
  for (let t = 0; t + 1 < n; t++) for (let m = 0; m < 2; m++) for (let k = 0; k < 4; k++) {
    const de = (t + m) * D + MEIOS[k] * 2, para = t * D + (m * 4 + k) * 2;
    out[para] = v[de]; out[para + 1] = v[de + 1];
  }
  return out;
}

const PULO = 62, LIGA = 9;      // custo de um traço sem par e de traços ligados
const linhas = [0, 1, 2].map(() => new Float32Array(64));
const junto = new Float32Array(D);

// Alinha os traços na ordem (com folga) e devolve o custo médio.
function alinhar(a, la, n, b, j0, m) {
  let ante = linhas[0], ant = linhas[1], cur = linhas[2];
  const folga = Math.abs(n - m) + 2;
  for (let j = 0; j <= m; j++) ant[j] = j * PULO;
  for (let i = 1; i <= n; i++) {
    const ia = (i - 1) * D;
    cur[0] = i * PULO;
    const de = Math.max(1, i - folga), ate = Math.min(m, i + folga);
    if (de > 1) cur[de - 1] = Infinity;
    for (let j = de; j <= ate; j++) {
      const jb = j0 + (j - 1) * D;
      let c = ant[j - 1] + distancia(a, ia, b, jb);
      const p1 = (j <= i - 1 + folga ? ant[j] : Infinity) + PULO, p2 = cur[j - 1] + PULO;
      if (p1 < c) c = p1;
      if (p2 < c) c = p2;
      if (j > 1 && ant[j - 2] + LIGA < c) {
        for (let m2 = 0; m2 < 2; m2++) for (let k = 0; k < 4; k++) { const de2 = jb - D + m2 * D + MEIOS[k] * 2, q = (m2 * 4 + k) * 2; junto[q] = b[de2]; junto[q + 1] = b[de2 + 1]; }
        const d = ant[j - 2] + LIGA + distancia(a, ia, junto, 0);
        if (d < c) c = d;
      }
      if (i > 1 && ante[j - 1] + LIGA < c) {
        const d = ante[j - 1] + LIGA + distancia(la, (i - 2) * D, b, jb);
        if (d < c) c = d;
      }
      cur[j] = c;
    }
    for (let j = ate + 1; j <= m; j++) cur[j] = Infinity;
    const t = ante; ante = ant; ant = cur; cur = t;
  }
  return ant[m] / Math.max(n, m);
}

// Cada traço desenhado com o traço livre mais parecido, em qualquer ordem.
function semOrdem(a, n, b, j0, m) {
  const pares = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) pares.push([distancia(a, i * D, b, j0 + j * D), i, j]);
  pares.sort((x, y) => x[0] - y[0]);
  const ui = new Uint8Array(n), uj = new Uint8Array(m);
  let soma = 0, feitos = 0;
  for (const [d, i, j] of pares) {
    if (ui[i] || uj[j] || d > PULO * 2) continue;
    ui[i] = uj[j] = 1; soma += d; feitos++;
  }
  return (soma + (n + m - 2 * feitos) * PULO) / Math.max(n, m) + 5;
}

const SELECAO = 260, PESO_MAPA = 26;
/** Devolve os caracteres mais parecidos com o desenho, do melhor para o pior. */
export function reconhecer(base, tracos, quantos = 12) {
  const validos = tracos.filter((t) => t.length);
  const n = validos.length;
  if (!n || n > 40) return [];
  const a = preparar(validos), la = ligados(a, n);
  const { b, formas, mapa } = base;
  const meu = new Float32Array(M);
  resumir(a, 0, n, meu, 0);
  const mais = Math.max(2, Math.ceil(n * 0.7)), menos = Math.max(1, Math.floor(n * 0.25));
  // 1) pré-seleção pelo resumo
  const pre = [];
  for (let k = 0, o = 0; k < formas.length; k++, o += M) {
    const nk = formas[k].n;
    if (nk > n + mais || nk < n - menos) continue;
    let d = 0;
    for (let i = 0; i < M; i++) { const x = meu[i] - mapa[o + i]; d += x < 0 ? -x : x; }
    pre.push({ k, d, r: d + 0.035 * Math.abs(nk - n) });
  }
  pre.sort((x, y) => x.r - y.r);
  // 2) traço a traço
  const achados = pre.slice(0, SELECAO).map(({ k, d }) => {
    const f = formas[k];
    const c = Math.min(alinhar(a, la, n, b, f.i, f.n), semOrdem(a, n, b, f.i, f.n));
    // Entre dois parecidos, prefere o caractere mais comum (formas.bin vem por frequência).
    return { c: f.c, custo: c + PESO_MAPA * d + 0.9 * Math.log2(2 + k / 100) };
  });
  return achados.sort((x, y) => x.custo - y.custo).slice(0, quantos).map((x) => x.c);
}
