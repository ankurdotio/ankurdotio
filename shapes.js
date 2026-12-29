/* Every sculpture on the page is the same 14,000 beads (one per person taught) plus one red bead.
   A sculpture is a Float32Array of (N+1) * 4: x, y, z, w
   w packs group * 16 + colour index + shade (shade is baked light and occlusion, 0 to .999). Colour 15 is the red bead. */
const N = 14000, FLOOR = -1.7;
const TILE = 1.15; // the marble floor of the burgundy room; the chess pieces stand on its squares

const Shapes = (() => {
  const TAU = Math.PI * 2, { sin, cos, sqrt, abs, min, max, floor, round, PI } = Math;
  const G = 1.32471795724474602596, A1 = 1 / G, A2 = 1 / (G * G);
  const fr = x => x - floor(x);
  let seed = 7;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  // a canvas to draw on, and which way up the screen is: both also work inside sculptor.js, away from the page
  const paper = (w, h) => { if (typeof document === 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
  const upright = () => typeof innerWidth === 'undefined' ? !!self.UPRIGHT : innerWidth < innerHeight;
  const gauss = () => sqrt(-2 * Math.log(1 - rnd())) * cos(TAU * rnd());

  // ---- surfaces: a = area, f(u, v) = point ----
  // uv: side lengths, so beads can be laid in neat staggered rows; fib: laid in a sunflower spiral
  const sph = (rx, ry = rx, rz = rx) => ({ fib: 1, a: 4 * PI * Math.pow((Math.pow(rx * ry, 1.6) + Math.pow(rx * rz, 1.6) + Math.pow(ry * rz, 1.6)) / 3, 1 / 1.6), f: (u, v) => { const y = 1 - 2 * v, r = sqrt(max(0, 1 - y * y)), t = TAU * u; return [rx * r * cos(t), ry * y, rz * r * sin(t)] } });
  const cyl = (r, h, r2 = r) => ({ uv: [PI * (r + r2), h], a: PI * (r + r2) * h, f: (u, v) => { const t = TAU * u, q = r + (r2 - r) * v; return [q * cos(t), h * (v - .5), q * sin(t)] } });
  const disc = (r, r0 = 0) => ({ fib: 1, a: PI * (r * r - r0 * r0), f: (u, v) => { const q = sqrt(r0 * r0 + (r * r - r0 * r0) * v), t = TAU * u; return [q * cos(t), 0, q * sin(t)] } });
  const tor = (R, r, a0 = 0, a1 = TAU) => ({ uv: [(a1 - a0) * R, TAU * r], a: (a1 - a0) * R * TAU * r, f: (u, v) => { const t = a0 + (a1 - a0) * u, p = TAU * v, q = R + r * cos(p); return [q * cos(t), q * sin(t), r * sin(p)] } });
  const rect = (w, h) => ({ uv: [w, h], a: w * h, f: (u, v) => [(u - .5) * w, (v - .5) * h, 0] });
  const box = (w, h, d) => {
    const S = [[w * h, (u, v) => [(u - .5) * w, (v - .5) * h, d / 2]], [w * h, (u, v) => [(u - .5) * w, (v - .5) * h, -d / 2]], [w * d, (u, v) => [(u - .5) * w, h / 2, (v - .5) * d]], [w * d, (u, v) => [(u - .5) * w, -h / 2, (v - .5) * d]], [h * d, (u, v) => [w / 2, (v - .5) * h, (u - .5) * d]], [h * d, (u, v) => [-w / 2, (v - .5) * h, (u - .5) * d]]];
    const A = S.reduce((s, x) => s + x[0], 0);
    return { parts: S.map(([a, f], i) => ({ a, f, uv: i < 2 ? [w, h] : i < 4 ? [w, d] : [d, h] })), a: A, f: (u, v) => { let k = u * A, i = 0; while (i < 5 && k > S[i][0]) { k -= S[i][0]; i++ } return S[i][1](min(1, k / S[i][0]), v) } };
  };
  // a tube along a smooth curve through the given points; r may be a function of the position along it
  const tube = (pts, r) => {
    const n = pts.length - 1, R = typeof r === 'function' ? r : () => r;
    const at = t => { const x = min(max(t, 0), .99999) * n, i = floor(x), f = x - i, p = k => pts[min(n, max(0, k))], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)) };
    let L = 0, q = at(0); const T = [0];
    for (let i = 1; i <= 60; i++) { const p = at(i / 60); L += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); T.push(L); q = p }
    return { uv: [L, TAU * (R(0) + R(.5) + R(1)) / 3], a: L * TAU * (R(0) + R(.5) + R(1)) / 3, f: (u, v) => {
      const s = u * L; let i = 1; while (i < 60 && T[i] < s) i++;
      const t = (i - 1 + (s - T[i - 1]) / max(1e-6, T[i] - T[i - 1])) / 60, p = at(t), e = at(t + .01), b = at(t - .01);
      let d = [e[0] - b[0], e[1] - b[1], e[2] - b[2]]; const m = Math.hypot(...d) || 1; d = d.map(x => x / m);
      const up = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
      let x = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const xm = Math.hypot(...x) || 1; x = x.map(k => k / xm);
      const y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], c = cos(TAU * v) * R(t), z = sin(TAU * v) * R(t);
      return [p[0] + x[0] * c + y[0] * z, p[1] + x[1] * c + y[1] * z, p[2] + x[2] * c + y[2] * z];
    } };
  };

  // a turned piece (chess): [radius, height] points joined by a smooth curve and covered with rings of beads
  const lathe = pts => {
    const C = [], n = pts.length - 1, k = i => pts[min(n, max(0, i))];
    for (let i = 0; i < n; i++) for (let j = 0; j < 14; j++) { const f = j / 14, a = k(i - 1), b = k(i), c = k(i + 1), d = k(i + 2); C.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f))) }
    C.push(pts[n]); const T = [0]; let A = 0;
    for (let i = 1; i < C.length; i++) { const l = Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]); T.push(T[i - 1] + l); A += PI * (max(0, C[i][0]) + max(0, C[i - 1][0])) * l }
    const L = T[T.length - 1], at = l => { let i = 1; while (i < T.length - 1 && T[i] < l) i++; const f = (l - T[i - 1]) / max(1e-9, T[i] - T[i - 1]); return [max(0, C[i - 1][0] + (C[i][0] - C[i - 1][0]) * f), C[i - 1][1] + (C[i][1] - C[i - 1][1]) * f] };
    return { a: A, gen: m => {
      const rows = s => { const R = [], q = max(2, round(L / (s * .866))); for (let i = 0; i <= q; i++) { const [r, y] = at(L * i / q); R.push([r, y, max(1, floor(TAU * r / s))]) } return R };
      let lo = .004, hi = .4; for (let i = 0; i < 22; i++) { const s = (lo + hi) / 2; if (rows(s).reduce((t, x) => t + x[2], 0) > m) lo = s; else hi = s }
      const R = rows(hi); let left = m - R.reduce((t, x) => t + x[2], 0); const big = R.map((x, i) => i).sort((a, b) => R[b][0] - R[a][0]); for (let i = 0; left > 0; i++, left--)R[big[i % big.length]][2]++;
      const out = []; R.forEach(([r, y, c], j) => { for (let i = 0; i < c; i++) { const t = TAU * (i + .5 * (j % 2)) / c; out.push([r * cos(t), y, r * sin(t)]) } }); return out;
    } };
  };
  const ball = (y, r, a0 = -58) => Array.from({ length: 9 }, (_, i) => { const a = (a0 + (90 - a0) * i / 8) * PI / 180; return [r * cos(a), y + r * sin(a)] });

  // ---- a kit collects surfaces and shares the beads out by area ----
  class Kit {
    constructor() { this.p = [] }
    add(s, o = {}) { if (s.parts) { s.parts.forEach(q => this.add(q, o)); return this } this.p.push({ uv: s.uv, fib: s.fib, gen: s.gen, a: s.a * (o.w || 1), f: s.f, c: o.c || 0, g: o.g || 0, at: o.at || [0, 0, 0], rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0, n: o.n || 0 }); return this }
    points(total = N) {
      const fixed = this.p.reduce((s, x) => s + x.n, 0), A = this.p.reduce((s, x) => s + (x.n ? 0 : x.a), 0), out = [];
      let carry = 0;
      this.p.forEach((s, k) => {
        let n = s.n; if (!n) { const e = (total - fixed) * s.a / A + carry; n = round(e); carry = e - n }
        if (k === this.p.length - 1) n = total - out.length;
        const cx = cos(s.rx), sx = sin(s.rx), cy = cos(s.ry), sy = sin(s.ry), cz = cos(s.rz), sz = sin(s.rz);
        const made = s.gen ? s.gen(n) : null, rows = s.uv ? max(1, round(sqrt(n * s.uv[1] / s.uv[0] * 1.1547))) : 0; let row = 0, c0 = 0, c1 = rows ? floor(n / rows) : 0;
        for (let i = 0; i < n; i++) {
          let u, v, t; if (rows) { while (i >= c1 && row < rows - 1) { row++; c0 = c1; c1 = row === rows - 1 ? n : floor(n * (row + 1) / rows) } u = fr((i - c0 + .25 + .5 * (row % 2)) / max(1, c1 - c0)); v = (row + .5) / rows } else if (s.fib) { u = fr(i * .6180339887); v = (i + .5) / n } else { u = fr(.5 + (i + 1) * A1); v = fr(.5 + (i + 1) * A2) }
          let [x, y, z] = made ? made[i] : s.f(u, v);
          t = y * cx - z * sx; z = y * sx + z * cx; y = t; t = x * cy + z * sy; z = -x * sy + z * cy; x = t; t = x * cz - y * sz; y = x * sz + y * cz; x = t;
          out.push([x + s.at[0], y + s.at[1], z + s.at[2], s.c, s.g]);
        }
      });
      out.sz = min(.05, sqrt(A / (N * 3.46)) * 1.12); return out;
    }
  }

  // ---- flat artwork drawn on a canvas, given thickness and packed with beads on a hexagonal grid ----
  function relief(draw, W, H, depth, count, o = {}) {
    const S = 640 / max(W, H), cv = draw.data ? draw : paper(round(W * S), round(H * S)); if (!draw.data) { const x = cv.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; draw(x, cv.width, cv.height, S) }
    const d = draw.data || cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, inside = (px, py) => { const i = round((px / W + .5) * cv.width), j = round((.5 - py / H) * cv.height); return i >= 0 && j >= 0 && i < cv.width && j < cv.height && d[(j * cv.width + i) * 4 + 3] > 127 };
    const fill = s => {
      const out = [], L = max(1, round(depth / (s * .86))), dy = s * .866;
      for (let l = 0; l <= L; l++) { const z = depth * (.5 - l / L); let r = 0; for (let y = -H / 2; y <= H / 2; y += dy, r++)for (let q = -W / 2 + ((r + l) % 2) * s / 2; q <= W / 2; q += s)if (inside(q, y)) out.push([q, y, z, 0, 0]) }
      return out;
    };
    let lo = .01, hi = .4, best = null; for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2, p = fill(m); if (p.length >= count) { best = p; best.sz = m * .53; lo = m } else hi = m; if (best && best.length < count * 1.012) break }
    if (!best) best = Array.from({ length: count }, () => [(rnd() - .5) * W, (rnd() - .5) * H, (rnd() - .5) * depth, 0, 0]);
    while (best.length > count) best.splice(floor(rnd() * best.length), 1);
    for (const p of best) { if (o.at) { p[0] += o.at[0]; p[1] += o.at[1]; p[2] += o.at[2] } if (o.g) p[4] = o.g; if (o.c) p[3] = o.c }
    return best;
  }

  // ---- bake: light each bead by looking through its neighbours, sort left to right, append the red bead ----
  const LX = -.46, LY = .74, LZ = .49;
  function light(P, o = {}) {
    const cs = o.cell || .13, B = [9e9, 9e9, 9e9], E = [-9e9, -9e9, -9e9];
    for (const p of P) for (let k = 0; k < 3; k++) { if (p[k] < B[k]) B[k] = p[k]; if (p[k] > E[k]) E[k] = p[k] }
    const nx = min(200, floor((E[0] - B[0]) / cs) + 2), ny = min(200, floor((E[1] - B[1]) / cs) + 2), nz = min(200, floor((E[2] - B[2]) / cs) + 2), occ = new Uint8Array(nx * ny * nz);
    const id = (x, y, z) => { const i = floor((x - B[0]) / cs), j = floor((y - B[1]) / cs), k = floor((z - B[2]) / cs); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : (k * ny + j) * nx + i };
    if (!o.flat) for (const p of P) { const i = id(p[0], p[1], p[2]); if (i >= 0 && occ[i] < 250) occ[i]++ }
    const norm = o.dense || 5;
    P.forEach(p => {
      let s = 0, a = 0;
      if (!o.flat) for (let k = 1; k <= 9; k++) {
        const t = cs * (k + .55); let j = id(p[0] + LX * t, p[1] + LY * t, p[2] + LZ * t); if (j >= 0) s += min(1, occ[j] / norm);
        if (k < 6) { j = id(p[0], p[1] + t, p[2]); if (j >= 0) a += min(1, occ[j] / norm); j = id(p[0], p[1], p[2] + t); if (j >= 0) a += .7 * min(1, occ[j] / norm) }
      }
      let sh = o.flat ? .92 : .1 + .9 * (.6 * Math.exp(-s * .5) + .4 * Math.exp(-a * .4));
      if (o.sheen) { const q = Math.atan2(p[0], p[2]); if (p[3] === 0) sh *= .34 + .75 * Math.pow(max(0, cos(q + .75)), 7) + .5 * Math.pow(max(0, cos(q - .55)), 14) + .3 * Math.pow(max(0, cos(q - 1.25)), 10) + (p[4] === 6 ? .4 : 0); if (p[4] === 8) sh = .98 }
      p[5] = sh * (p[5] === undefined ? 1 : p[5]);
    });
    return P;
  }
  function pack(P, red, sz) {
    const out = new Float32Array((N + 1) * 4);
    P.forEach((p, i) => out.set([p[0], p[1], p[2], p[4] * 16 + p[3] + min(.985, max(.02, p[5]))], i * 4));
    out.set([red[0], red[1], red[2], (red[3] || 0) * 16 + 15.95], N * 4); out.sz = sz;
    return out;
  }
  const key = p => p[0] + p[1] * .25;
  function bake(P, red, o = {}) { const sz = o.sz || P.sz, k = o.key || key; light(P, o); P.sort((a, b) => k(a) - k(b)); return pack(P, red, sz) }

  const font = '"Anek Latin","Anek Devanagari","Kohinoor Devanagari","Noto Sans Devanagari",system-ui,sans-serif';
  const word = (t, W, H, k, wt = 800) => (x, w, h) => { let s = h * k; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `${wt} ${s}px ${font}`; const m0 = x.measureText(t); if (m0.width > w * .98) { s *= w * .98 / m0.width; x.font = `${wt} ${s}px ${font}` } const m = x.measureText(t); x.fillText(t, w / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) };

  // the dot under a question mark becomes the red bead: find it, take the beads away from it, and put them back in the word
  const WORDS = { why: ['why?', 5.4, 2.7, .98], kyon: ['क्यों?', 5.4, 2.7, .92, 600] };
  // the page draws a word with its web font; the sculptor, which has no fonts, gets the drawing
  function ink(n) { const [t, W, H, k, wt] = WORDS[n], S = 640 / max(W, H), cv = paper(round(W * S), round(H * S)), x = cv.getContext('2d', { willReadFrequently: true }); word(t, W, H, k, wt)(x, cv.width, cv.height); return x.getImageData(0, 0, cv.width, cv.height) }
  function question(n, img) {
    const [t, W, H, k, wt] = WORDS[n]; let P = relief(img || word(t, W, H, k, wt), W, H, .5, N + 700), X = -9e9; for (const p of P) X = max(X, p[0]);
    const right = P.filter(p => p[0] > X - .8), ys = right.map(p => p[1]).sort((a, b) => a - b); let cut = ys[0];
    for (let i = 1; i < ys.length; i++)if (ys[i] - ys[i - 1] > P.sz * 2.4) { cut = ys[i - 1]; break }
    const dot = right.filter(p => p[1] <= cut + .001), isDot = dot.length > 20 && dot.length < 1400, set = new Set(isDot ? dot : []);
    let c = [X - .35, ys[0] + .2, 0]; if (isDot) { c = [0, 0, 0]; for (const p of dot) for (let q = 0; q < 3; q++)c[q] += p[q] / dot.length }
    const sz = P.sz; P = P.filter(p => !set.has(p)); P.sz = sz; while (P.length > N) P.splice(floor(rnd() * P.length), 1); while (P.length < N) { const p = P[floor(rnd() * P.length)]; P.push([p[0] + (rnd() - .5) * .02, p[1] + (rnd() - .5) * .02, p[2], 0, 0]) }
    let R = 0; for (const p of dot) R = max(R, Math.hypot(p[0] - c[0], p[1] - c[1]));
    const lift = .12; for (const p of P) p[1] += lift; c[1] += lift;
    const out = bake(P, c, { dense: 7 }); out.red = isDot ? R + .03 : .22; return out;
  }

  // ---- India on a table: where a longitude and latitude sit, how high the land is, and the road the bike takes ----
  const MS = .2, LON = 82.7, LAT = 22.1, LAND = FLOOR + .075, gx = lon => (lon - LON) * .92 * MS, gz = lat => (LAT - lat) * MS;
  let HT = null;
  function height(lon, lat) {
    const q = INDIA.heights;
    if (!HT) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; HT = []; for (let i = 0; i < q.d.length; i++) if (q.d[i] === '~') { let n = parseInt(q.d.substr(i + 1, 2), 36); while (n--) HT.push(0); i += 2 } else HT.push(Math.pow(A.indexOf(q.d[i]) / 63, 2));
      const R = HT, at = (x, y) => R[min(q.h - 1, max(0, y)) * q.w + min(q.w - 1, max(0, x))]; HT = R.map((_, i) => { const x = i % q.w, y = floor(i / q.w); let t = 0; for (let a = -1; a < 2; a++)for (let b = -1; b < 2; b++)t += at(x + a, y + b) * (2 - abs(a)) * (2 - abs(b)); return t / 16 }) } // softened once, so ridges read as ridges
    const x = (lon - q.lon) / q.step, y = (q.lat - lat) / q.step, i = floor(x), j = floor(y), a = x - i, b = y - j, g = (u, v) => HT[min(q.h - 1, max(0, v)) * q.w + min(q.w - 1, max(0, u))] || 0;
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
  }
  const rise = e => .66 * Math.pow(max(0, e), .95), ground = (x, z) => LAND + rise(height(x / (.92 * MS) + LON, LAT - z / MS));
  // how far each spot on the table is from the coast (0 at the shore), on a square of side SEA centred on the map
  const SEA = 10.4; let CO = null;
  function coast() {
    if (CO) return CO; const n = 384, cv = paper(n, n); const x = cv.getContext('2d', { willReadFrequently: true }), k = n / SEA; x.fillStyle = '#fff';
    for (const a of [INDIA.main, INDIA.nepal, ...INDIA.islands]) { x.beginPath(); for (let i = 0; i < a.length; i += 2) x.lineTo((gx(a[i] / 100) + SEA / 2) * k, (gz(a[i + 1] / 100) + SEA / 2) * k); x.closePath(); x.fill() }
    const p = x.getImageData(0, 0, n, n).data, D = new Float32Array(n * n), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1), sq = (get, set) => { let q = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9; for (let i = 0; i < n; i++) f[i] = get(i); for (let i = 1; i < n; i++) { let s; do { s = ((f[i] + i * i) - (f[v[q]] + v[q] * v[q])) / (2 * i - 2 * v[q]) } while (s <= z[q] && --q >= 0); q++; v[q] = i; z[q] = s; z[q + 1] = 1e9 } q = 0; for (let i = 0; i < n; i++) { while (z[q + 1] < i) q++; set(i, (i - v[q]) * (i - v[q]) + f[v[q]]) } };
    for (let i = 0; i < n * n; i++) D[i] = p[i * 4 + 3] > 127 ? 0 : 1e6; for (let j = 0; j < n; j++) sq(i => D[j * n + i], (i, d) => { D[j * n + i] = d }); for (let i = 0; i < n; i++) sq(j => D[j * n + i], (j, d) => { D[j * n + i] = d });
    for (let q = 0; q < 2; q++) { const B = D.map((d, i) => q ? d : sqrt(d) / k); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const o = j * n + i; D[o] = (B[o] * 4 + (B[o - 1] + B[o + 1] + B[o - n] + B[o + n]) * 2 + B[o - n - 1] + B[o - n + 1] + B[o + n - 1] + B[o + n + 1]) / 16 } if (!q) for (let i = 0; i < n; i++) for (const o of [i, (n - 1) * n + i, i * n, i * n + n - 1]) D[o] = B[o] }
    return CO = { n, d: D };
  }
  let RD = null;
  function road() {
    if (RD) return RD;
    const K = [], ends = [0]; for (const leg of ROAD) { K.push(...leg.by); ends.push(K.length - 1) }
    const Q = [], n = 24, mark = []; const k = i => K[min(K.length - 1, max(0, i))];
    for (let i = 0; i < K.length; i++) { if (ends.includes(i)) mark.push(Q.length); if (i === K.length - 1) { Q.push(K[i].slice()); break } for (let j = 0; j < n; j++) { const f = j / n, a = k(i - 1), b = k(i), c = k(i + 1), d = k(i + 2); Q.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f))) } }
    const h = Q.map(q => rise(height(q[0], q[1]))), P = Q.map((q, i) => { let t = 0, w = 0; for (let j = -9; j <= 9; j++) { const v = h[min(h.length - 1, max(0, i + j))]; t += v; w++ } return [gx(q[0]), LAND + max(h[i], t / w) + .012, gz(q[1])] });
    const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); const L = T[T.length - 1];
    const e = P.length - 1, dx = P[e][0] - P[e - 6][0], dz = P[e][2] - P[e - 6][2], dm = Math.hypot(dx, dz);
    const at = l => { if (l <= 0) return [P[0][0] + l, P[0][1], P[0][2]]; if (l >= L) return [P[e][0] + dx / dm * (l - L), P[e][1], P[e][2] + dz / dm * (l - L)]; let a = 0, b = e; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= l) a = m; else b = m } const f = (l - T[a]) / max(1e-9, T[b] - T[a]); return P[a].map((v, i) => v + (P[b][i] - v) * f) };
    return RD = { L, at, ground, stops: mark.map((m, i) => i ? T[m] - .2 : 0), pins: [HOME.at, ...ROAD.map(x => x.by[x.by.length - 1])].map(([a, b]) => [gx(a), LAND + rise(height(a, b)), gz(b)]) };
  }

  const memo = {}, get = (n, img) => memo[n] || (n === 'bike' ? memo[n] = make[n]() : make[n](img));
  const make = {
    why: img => question('why', img),
    kyon: img => question('kyon', img),

    // an open-air theatre: one bead for every student, in seven even stands
    crowd() {
      const P = [], count = Array(7).fill(N / 7), total = PI * 1.12, gap = .035, use = total - 6 * gap, // seven even stands
         r0 = 1.25, r1 = 4.1, rows = 62; let a0 = PI / 2 + total / 2;
      count.forEach((n, w) => {
        const arc = use * n / N, R = []; let S = 0; for (let i = 0; i < rows; i++) { const r = r0 + (r1 - r0) * i / (rows - 1); R.push(r); S += r }
        let left = n, carry = 0;
        R.forEach((r, i) => { const e = n * r / S + carry; let k = round(e); carry = e - k; if (i === rows - 1) k = left; left -= k; for (let j = 0; j < k; j++) { const a = a0 - arc * (j + .5 + (rnd() - .5) * .25) / k; P.push([cos(a) * r, FLOOR + .05 + Math.pow(i / rows, 1.35) * 1.75 + rnd() * .012, -sin(a) * r + 1.2, (q => q < .60 ? 0 : q < .82 ? 1 : q < .92 ? 2 : 3)(rnd()), 1 + i]) } });
        a0 -= arc + gap;
      });
      return bake(P, [0, FLOOR + .2, 1.25], { flat: true, sz: .021 });
    },

    // the first class: students on benches, a desk with a laptop and chai, a ceiling fan; the red bead is teaching
    desk() {
      const k = new Kit(), F = FLOOR, W1 = 1, W2 = 2;
      // teacher's desk
      const X = -1.75, Z = -2.05, top = F + 1.12; k.add(box(2.1, .09, .95), { at: [X, top, Z], c: W2, w: 1.5 }); k.add(rect(1.9, .74), { at: [X, F + .68, Z + .40], c: W1, w: 1.9 }); for (const s of [-1, 1]) for (const z of [-.40, .40]) k.add(box(.09, 1.08, .09), { at: [X + s * .96, F + .54, Z + z], c: W1, w: 1.1 }); for (const s of [-.62, 0, .62]) k.add(box(.5, .56, .04), { at: [X + s, F + .70, Z + .43], c: W2, w: .9 });
      // laptop, turned so the class can see the code
      const tilt = -.26, up = (a, b, c = 0) => [X - .30 + a, top + .10 + b * cos(tilt) - c * sin(tilt), Z - .12 + b * sin(tilt) + c * cos(tilt)]; k.add(box(.98, .04, .60), { at: [X - .30, top + .07, Z + .17], c: 4, w: 1.3 }); k.add(box(.98, .64, .03), { at: up(0, .33), rx: tilt, c: 4, w: 1.2 }); k.add(rect(.90, .56), { at: up(0, .33, .025), rx: tilt, c: 3, w: 2.0 });
      [[0, .34, 5], [.08, .26, 6], [.08, .48, 0], [.16, .30, 5], [.16, .2, 6], [0, .16, 5]].forEach(([i, w, c], n) => k.add(rect(w, .034), { at: up(-.40 + i + w / 2, .535 - n * .080, .05), rx: tilt, c, w: 5 }));
      k.add(box(.62, .10, .52), { at: [.42, F + 1.02, -2.05], rx: .22, c: W2, w: 1.5 }).add(box(.46, .98, .36), { at: [.42, F + .49, -2.05], c: W1, w: 1.5 }).add(box(.74, .08, .62), { at: [.42, F + .04, -2.05], c: W2, w: 1.2 }); // lectern
      // cutting chai and notebooks
      k.add(cyl(.095, .24, .125), { at: [X + .52, top + .17, Z + .18], c: 9, w: 2.2 }); k.add(tor(.125, .018), { at: [X + .52, top + .29, Z + .18], rx: PI / 2, c: 0, w: 2 }); k.add(sph(.09, .05, .09), { at: [X + .52, top + .5, Z + .18], c: 0, g: 1, n: 150 });
      [[7, 0], [0, .06], [8, -.05], [7, .03]].forEach(([c, o], i) => k.add(box(.46, .065, .34), { at: [X + .84 + o * .5, top + .085 + i * .070, Z - .16 + o], ry: o * 3, c, w: 1.4 }));
      // benches and the people on them, one bead each
      const seat = []; let g = 40; for (let r = 0; r < 3; r++) for (const s of [-1, 1]) {
        const x = s * 1.30 - .20 + .06 * r * s, z = .10 + r * 1.32, y = F; k.add(box(2.06, .055, .46), { at: [x, y + .74, z - .52], rx: .14, c: W2, w: 1.15 }); k.add(box(2.06, .055, .34), { at: [x, y + .42, z], c: W2, w: 1.15 });
        for (const q of [-1, 1]) { k.add(tube([[x + q * .96, y + .72, z - .60], [x + q * .96, y + .05, z - .56]], .026), { c: 3, w: 1.2 }); k.add(tube([[x + q * .96, y + .05, z - .56], [x + q * .96, y + .04, z + .10], [x + q * .96, y + .40, z + .10]], .026), { c: 3, w: 1.2 }) }
        for (let i = 0; i < 4; i++) { const px = x - .75 + i * .50; if ((r * 7 + i * 3 + (s > 0 ? 1 : 0)) % 9 === 4) continue; seat.push([px + (rnd() - .5) * .05, y + .60, z + .01, (i * 5 + r * 3 + s) % 7 === 0 ? 5 : 0, g++]); k.add(rect(.24, .30), { at: [px, y + .795, z - .52], rx: -PI / 2 + .14, c: 0, w: 1.3 }) }
      }
      // ceiling fan
      const fx = -.55, fz = -1.1, fy = F + 4.05; k.add(tube([[fx, fy + .75, fz], [fx, fy + .1, fz]], .03), { c: 0 }); k.add(sph(.16, .085, .16), { at: [fx, fy, fz], c: 0, w: 1.3 }); for (let i = 0; i < 3; i++) { const a = TAU * i / 3; k.add({ uv: [1.05, .22], a: 1.05 * .22, f: (u, v) => { const r = .14 + u * 1.05, q = (v - .5) * (.17 + .07 * u); return [fx + cos(a) * r - sin(a) * q, fy - .02 + q * .22, fz + sin(a) * r + cos(a) * q] } }, { c: 0, g: 2, w: 1.7 }) }
      return bake([...k.points(N - seat.length), ...seat], [.42, F + 1.44, -2.05], { dense: 5, sz: .0225 });
    },
    // the bike, parked on a high pass beside a milestone, prayer flags and a camera on its tripod
    bike() {
      const k = new Kit(), F = FLOOR, Y = F + .69, RX = -1.28, FX = 1.32, Z = PI / 2, both = f => { f(1); f(-1) };
      const coil = (p, q, R, n, r, o) => k.add(tube(Array.from({ length: n * 8 + 1 }, (_, i) => { const t = i / (n * 8), a = TAU * n * t; return [p[0] + (q[0] - p[0]) * t + cos(a) * R, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t + sin(a) * R] }), r), o);
      for (const [x, g] of [[RX, 1], [FX, 2]]) {
        k.add(tor(.585, .098), { at: [x, Y, 0], c: 1, g, w: 1.1 }).add(tor(.468, .030), { at: [x, Y, 0], g, w: 1.5 }).add(cyl(.082, .25), { at: [x, Y, 0], rx: Z, g, w: 1.2 }).add(disc(.215, .12), { at: [x, Y, .115], rx: Z, g, w: 1.3 });
        for (let i = 0; i < 20; i++) { const a = TAU * i / 20, s = i % 2 ? .06 : -.06; k.add(tube([[cos(a) * .08, sin(a) * .08, s], [cos(a + (i % 4 < 2 ? .16 : -.16)) * .27, sin(a + (i % 4 < 2 ? .16 : -.16)) * .27, s * .6], [cos(a) * .46, sin(a) * .46, 0]], .008), { at: [x, Y, 0], g, w: 2.6 }) }
      }
      const fen = (a0, a1) => ({ uv: [(a1 - a0) * .76, .27], a: (a1 - a0) * .76 * .27, f: (u, v) => { const t = a0 + (a1 - a0) * u, q = (v - .5) * 2, r = .775 - .07 * q * q; return [cos(t) * r, sin(t) * r, q * .135] } });
      k.add(fen(.30, 3.05), { at: [RX, Y, 0], c: 2, w: 1.8 }).add(fen(.50, 2.80), { at: [FX, Y, 0], c: 2, w: 1.8 });
      both(z => {
        k.add(tube([[FX, Y, z * .13], [1.13, -.42, z * .13]], .052), { w: 1.3 }).add(tube([[1.13, -.42, z * .13], [1.02, -.10, z * .13]], t => .056 + .010 * sin(t * 50)), { c: 13, w: 1.2 }).add(tube([[1.02, -.10, z * .13], [.88, .30, z * .13]], .036), { w: 1.3 });
        k.add(tube([[RX, Y, z * .19], [-.7, Y + .02, z * .17], [-.2, Y - .1, z * .14]], .032), { c: 1 }).add(tube([[RX + .04, Y + .08, z * .20], [-.95, -.10, z * .19]], .030), { c: 1 }); coil([RX + .07, Y + .16, z * .20], [-.98, -.20, z * .19], .056, 9, .013, { w: 1.5 });
        k.add(sph(.25, .20, .055), { at: [-.56, -.44, z * .18], c: 2, w: 1.4 }).add(tube([[.52, -.20, z * .10], [.66, -.52, z * .40], [.54, -.98, z * .38], [.30, -1.22, z * .12]], .024), { w: 1.4 });
        k.add(tube([[.62, .655, z * .34], [.62, .80, z * .43], [.66, 1.00, z * .50]], .012), { c: 1, w: 1.5 }).add(sph(.035, .098, .105), { at: [.665, 1.06, z * .52], w: 1.7 }).add(tube([[.60, .65, z * .40], [.44, .67, z * .53]], .048), { c: 1, w: 1.2 }).add(sph(.05, .045, .05), { at: [.98, .20, z * .25], c: 9, w: 1.6 });
        k.add(sph(.085, .085, .02), { at: [.46, .14, z * .20], c: 4, w: 0.001 }); const T = [.56, .235, .215]; k.add({ fib: 1, a: .30, f: (u, v) => { const r = sqrt(v), t = TAU * u, x = -.02 + .31 * r * cos(t), y = -.02 + .125 * r * sin(t), n = sqrt(max(0, 1 - (x / T[0]) ** 2 - (y / T[1]) ** 2)), q = 1 - .35 * max(0, -x / .55); return [.24 + x, .23 + y * q + .02 * x, z * (T[2] * n * q + .012)] } }, { c: 11, w: 1.7 });
        k.add(box(.50, .36, .15), { at: [-1.50, -.30, z * .37], c: 3, w: 1.1 }).add(box(.52, .12, .17), { at: [-1.50, -.15, z * .38], c: 10, w: 1.2 }); coil([-.70, -.04, z * .12], [-.70, .08, z * .12], .050, 3, .012, { w: 1.4 });
      });
      k.add(tube([[.8, .2, 0], [.55, -.35, 0], [.38, -1.2, 0]], .045), { c: 1 }).add(tube([[.8, .16, 0], [.1, .05, 0], [-.6, -.06, 0], [-1.3, -.04, 0]], .045), { c: 1 }).add(tube([[.38, -1.2, 0], [-.2, -1.24, 0], [-.7, -1.1, 0]], .040), { c: 1 });
      const tank = sph(.56, .235, .215); k.add({ a: tank.a, fib: 1, f: (u, v) => { const p = tank.f(u, v), q = 1 - .35 * max(0, -p[0] / .55); return [p[0], p[1] * q + .03, p[2] * q] } }, { at: [.24, .2, 0], c: 2, w: 1.7, rz: .04 }).add(sph(.062, .030, .062), { at: [.30, .465, 0], w: 1.8 });
      k.add(sph(.43, .10, .20), { at: [-.50, .14, 0], c: 3, w: 1.5 }).add(sph(.29, .078, .155), { at: [-1.10, .19, 0], c: 3, w: 1.5 });
      // engine: finned barrel, cases, carburettor
      for (let i = 0; i < 8; i++) k.add(box(.44 - .012 * abs(i - 3.5), .020, .36), { at: [.12, -.70 + i * .058, 0], w: .95 }); k.add(cyl(.15, .46), { at: [.12, -.49, 0], c: 13, w: .7 }).add(box(.36, .10, .30), { at: [.12, -.20, 0], w: 1 }).add(sph(.10, .05, .07), { at: [.02, -.14, .09], w: 1.2 }).add(sph(.10, .05, .07), { at: [.22, -.14, .09], w: 1.2 });
      k.add(sph(.47, .25, .20), { at: [0, -.94, 0], w: 1.2 }).add(sph(.31, .205, .08), { at: [.18, -.95, .185], w: 1.5 }).add(disc(.125), { at: [.24, -.94, .270], rx: Z, c: 4, w: 1.8 }).add(sph(.16, .15, .06), { at: [-.30, -.95, .19], w: 1.3 }).add(sph(.09, .10, .09), { at: [-.24, -.42, .04], c: 13, w: 1.2 });
      k.add(tube([[.32, -.30, .08], [.60, -.56, .20], [.44, -1.05, .29], [-.35, -1.20, .32], [-1.0, -1.17, .33], [-1.6, -1.12, .335], [-2.12, -1.05, .34]], t => t < .45 ? .046 : t < .58 ? .046 + (t - .45) * .33 : t < .92 ? .089 : .089 - (t - .92) * .35), { w: 1.6 });
      // headlamp, bars, clocks
      k.add(sph(.18, .175, .165), { at: [1.02, .33, 0], c: 2, w: 1.5 }).add(tor(.152, .024), { at: [1.165, .33, 0], ry: Z, w: 1.7 }).add(sph(.055, .140, .140), { at: [1.165, .33, 0], c: 14, w: 1.8 }).add(sph(.10, .05, .13), { at: [.92, .52, 0], w: 1.3 });
      k.add(tube([[.52, .66, -.46], [.70, .62, -.28], [.86, .50, -.10], [.86, .50, .10], [.70, .62, .28], [.52, .66, .46]], .030), { w: 1.6 });
      // rack, sleeping bag, tail lamp, plate, stand
      both(z => k.add(tube([[-1.32, .08, z * .14], [-1.72, .24, z * .17], [-2.02, .22, z * .17]], .020), { w: 1.4 })); k.add(cyl(.155, .70), { at: [-1.72, .42, 0], rx: Z, c: 5, w: 1.3 }).add(disc(.155), { at: [-1.72, .42, .35], rx: Z, c: 5, w: 1.3 }); for (const z of [-.20, .20]) k.add(tor(.162, .016), { at: [-1.72, .42, z], c: 10, w: 1.6 });
      k.add(sph(.065, .070, .085), { at: [-2.06, -.14, 0], c: 12, w: 1.8 }).add(box(.025, .15, .27), { at: [-2.10, -.36, 0], c: 6, w: 1.5 }).add(tube([[-.40, -1.18, .16], [-.30, F + .02, .52]], .024), { c: 1, w: 1.3 });
      const bikeN = 11150, B = k.points(bikeN);
      // props
      const R = u => F + 3.55 - .75 * u - 2.1 * u * (1 - u), q = new Kit(); q.add(tube(Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [-3.5 + 7.1 * u, R(u), -1.95 - .25 * u] }), .011), { c: 10, g: 4, n: 210 }); q.add(tube([[-3.5, F, -1.95], [-3.5, F + 3.60, -1.95]], .030), { c: 10, g: 4, n: 130 }).add(tube([[3.6, F, -2.2], [3.6, F + 2.85, -2.2]], .030), { c: 10, g: 4, n: 110 });
      for (let i = 0; i < 27; i++) { const u = (i + .8) / 28.4; q.add({ uv: [.20, .27], a: 1, f: (a, b) => { const x = u + (a - .5) * .20 / 7.1; return [-3.5 + 7.1 * x, R(x) - .015 - b * .27, -1.95 - .25 * x] } }, { c: [8, 6, 5, 7, 9][i % 5], g: 3, n: 48 }) }
      const legs = [-2.42, 1.30], top = F + 1.10; for (let i = 0; i < 3; i++) { const a = TAU * i / 3 + .5; q.add(tube([[legs[0], top, legs[1]], [legs[0] + cos(a) * .36, F + .01, legs[1] + sin(a) * .36]], .017), { c: 1, g: 4, n: 62 }) } q.add(box(.27, .18, .12), { at: [legs[0], top + .12, legs[1]], ry: -.5, c: 1, g: 4, n: 35 }).add(cyl(.066, .17, .058), { at: [legs[0] + .10, top + .13, legs[1] - .14], rx: Z, ry: -.5, c: 13, g: 4, n: 90 }).add(box(.09, .05, .08), { at: [legs[0], top + .23, legs[1]], ry: -.5, c: 1, g: 4, n: 7 });
      const P = q.points(q.p.reduce((s, x) => s + x.n, 0)), left = N - B.length - P.length, S = relief((x, w, h) => { x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * .38); x.arc(w / 2, h * .38, w / 2, PI, 0); x.lineTo(w, h); x.fill() }, .52, .78, .20, left, { g: 4 }); for (const p of S) { p[3] = p[1] > .10 ? 9 : 6; if (abs(p[1] + .06) < .028 && abs(p[0]) < .19 || abs(p[1] + .15) < .022 && abs(p[0]) < .13) p[3] = p[2] > .07 ? 1 : 6; p[0] += 2.52; p[1] += F + .39; p[2] += 1.02 }
      const all = light([...B, ...P, ...S], { dense: 5, cell: .105 }), own = B.filter(p => p[3] <= 4).sort((x, y) => key(x) - key(y)), quarter = N / 4, pick = new Set(Array.from({ length: quarter }, (_, i) => own[floor((i + .5) * own.length / quarter)])), stay = [...pick].sort((x, y) => key(x) - key(y)), rest = all.filter(p => !pick.has(p)).sort((x, y) => key(x) - key(y)), out = []; let m = 0, j = 0; for (let i = 0; i < N; i++) out.push(i % 4 === 0 ? stay[m++] : rest[j++]);
      return pack(out, [-.5, .46, 0], .0215); // every fourth bead goes on to become the small bike on the map
    },
    // India and Nepal as a relief map, five small landmarks, the road, and the bike: every fourth bead of the big bike stays with it
    // groups: 1 to 5 landmarks, 100 to 102 the bike, 1000 to 1999 the road by distance
    map() {
      const R = road(), B = get('bike'), bikes = []; for (let i = 0; i < N; i += 4) { const w = B[i * 4 + 3], q = floor(w), c = q % 16; bikes.push([B[i * 4], B[i * 4 + 1], B[i * 4 + 2], c + 8, 100 + (q - c) / 16, w - q]) }
      // landmarks
      const L = [], put = (kit, n, g, dx, dz) => { const at = R.pins[g - 1], P = light(kit.points(n), { cell: .05, dense: 3 }), x = at[0] + dx, z = at[2] + dz, y = max(at[1], ground(x, z)) - .01; for (const q of P) L.push([q[0] * 1.25 + x, q[1] * 1.25 + y, q[2] * 1.25 + z, q[3], g, max(.35, q[5])]) };
      const open_ = (w, h, d, lid) => ({ parts: box(w, h, d).parts.filter((_, i) => i !== 3 && (lid || i !== 2)) });
      const house = new Kit(); house.add(open_(.24, .16, .2), { at: [0, .08, 0], c: 6 }).add({ a: .118, uv: [.3, .38], f: (u, v) => [(u - .5) * .3, .145 + .14 * (1 - abs(2 * v - 1)), (v - .5) * .29] }, { c: 7 }); put(house, 230, 1, .28, .08);
      const stupa = new Kit(); stupa.add(open_(.3, .08, .3, 1), { at: [0, .04, 0], c: 6 }).add(open_(.21, .06, .21, 1), { at: [0, .11, 0], c: 6 }).add(sph(.095, .085, .095), { at: [0, .19, 0], c: 6 }).add(cyl(.04, .17, .008), { at: [0, .345, 0], c: 12, w: 1.3 }).add(disc(.055), { at: [0, .27, 0], c: 12 }); put(stupa, 310, 2, .36, .06);
      const gompa = new Kit(); [[.36, .12, .22, 0], [.27, .11, .18, .12], [.17, .1, .14, .23]].forEach(([w, h, d, y]) => { gompa.add(open_(w, h, d, 1), { at: [0, y + h / 2, 0], c: 6 }).add(open_(w + .014, .028, d + .014), { at: [0, y + h - .014, 0], c: 7 }) }); put(gompa, 380, 3, .30, -.10);
      // Kashmir: a chinar in autumn, and a shikara on a silver lake
      const chinar = new Kit(); chinar.add(tube([[0, 0, 0], [.012, .12, 0], [-.01, .24, .01]], t => .026 - .012 * t), { c: 11, w: 1.5 }); for (const [x, y, z, r] of [[0, .33, 0, .125], [-.10, .28, .03, .085], [.10, .29, .02, .088], [.02, .27, .09, .08], [-.03, .42, -.01, .078], [.06, .39, .04, .07]]) chinar.add(sph(r, r * .86, r), { at: [x, y, z], c: 7, w: 1 });
      chinar.add(disc(.19), { at: [.20, .012, .17], c: 8, w: .9 }).add({ a: .055, uv: [.30, .14], f: (u, v) => { const x = (u - .5) * 2, w = .05 * Math.pow(max(0, 1 - x * x), .6), a = PI * v; return [.20 + .155 * x, .030 + .045 * x * x + .038 * (1 - sin(a)), .17 + w * cos(a)] } }, { c: 12, w: 2.4 }).add({ a: .016, uv: [.13, .11], f: (u, v) => [.195 + (u - .5) * .13, .118 + .022 * sin(PI * v), .17 + (v - .5) * .10] }, { c: 7, w: 2.6 }); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) chinar.add(tube([[.195 + a * .055, .05, .17 + b * .035], [.195 + a * .055, .118, .17 + b * .04]], .004), { c: 12, n: 4 }); put(chinar, 640, 4, -.24, -.09);
      const pagoda = new Kit(), roof = (a, b, y, h) => pagoda.add({ a: 4 * (a + b) * Math.hypot(h, a - b) * 1.05, uv: [4 * (a + b), Math.hypot(h, a - b)], f: (u, v) => { const t = u * 4, k = floor(t), f = (t - k) * 2 - 1, r = a + (b - a) * v, q = [[f, 1], [1, -f], [-f, -1], [-1, f]][min(3, k)]; return [q[0] * r, y + h * v, q[1] * r] } }, { c: 7 });
      pagoda.add(open_(.3, .05, .3, 1), { at: [0, .025, 0], c: 6 }).add(open_(.2, .1, .2), { at: [0, .1, 0], c: 6 }); roof(.2, .07, .14, .08); pagoda.add(open_(.12, .07, .12), { at: [0, .25, 0], c: 6 }); roof(.145, .05, .27, .07); roof(.09, .01, .36, .08); pagoda.add(cyl(.014, .1, .004), { at: [0, .48, 0], c: 12, w: 1.6 }); put(pagoda, 360, 5, .30, -.02);
      const palm = new Kit(); [[0, 0, .44, .06], [.17, .05, .33, -.05]].forEach(([x, z, h, l]) => { palm.add(tube([[x, 0, z], [x + l * .4, h * .5, z], [x + l, h, z]], .014), { c: 7, w: 1.4 }); for (let i = 0; i < 7; i++) { const a = TAU * i / 7 + x * 9, q = .17; palm.add(tube([[x + l, h, z], [x + l + cos(a) * q * .55, h + .05, z + sin(a) * q * .55], [x + l + cos(a) * q, h - .05, z + sin(a) * q]], .012), { c: 13, w: 1.7 }) } }); put(palm, 300, 6, .3, .1);
      // the road
      const W = [], m = 520; for (let i = 0; i < m; i++) { const f = (i + .5) / m, q = R.at(f * R.L); W.push([q[0], max(q[1], ground(q[0], q[2])) + .02, q[2], 14, 1000 + floor(f * 999), .95]) }
      // the land: one bead per point of a hexagonal grid, more below each wherever the ground drops away
      const PX = 150, x0 = gx(67.6), z0 = gz(37.6), cw = ceilPx(gx(98) - x0), ch = ceilPx(gz(6.2) - z0); function ceilPx(v) { return Math.ceil(v * PX) }
      const cv = paper(cw, ch); const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.globalCompositeOperation = 'lighter';
      const draw = (a, col) => { c2.fillStyle = col; c2.beginPath(); for (let i = 0; i < a.length; i += 2) c2.lineTo((gx(a[i] / 100) - x0) * PX, (gz(a[i + 1] / 100) - z0) * PX); c2.closePath(); c2.fill() };
      draw(INDIA.main, '#f00'); INDIA.islands.forEach(a => draw(a, '#f00')); draw(INDIA.nepal, '#0f0');
      const px = c2.getImageData(0, 0, cw, ch).data, who = (x, z) => { const i = round((x - x0) * PX), j = round((z - z0) * PX); if (i < 0 || j < 0 || i >= cw || j >= ch) return 0; const k = (j * cw + i) * 4, a = px[k], b = px[k + 1]; return a + b < 128 ? 0 : a >= b ? 1 : 2 };
      const M = N - bikes.length - L.length - W.length, lay = s => {
        const out = [], dz = s * .866, near = [[s, 0], [-s, 0], [s / 2, dz], [-s / 2, dz], [s / 2, -dz], [-s / 2, -dz]];
        for (let z = z0, r = 0; z < z0 + ch / PX; z += dz, r++) for (let x = x0 + (r % 2) * s / 2; x < x0 + cw / PX; x += s) {
          const w = who(x, z); if (!w) continue; const y = ground(x, z); let lo = y; for (const [a, b] of near) lo = min(lo, who(x + a, z + b) ? ground(x + a, z + b) : FLOOR + .02);
          const e = height(x / (.92 * MS) + LON, LAT - z / MS), gX = (ground(x + .05, z) - ground(x - .05, z)) / .1, gZ = (ground(x, z + .05) - ground(x, z - .05)) / .1, nl = Math.hypot(gX, 1, gZ), hs = max(0, (-gX * LX + LY - gZ * LZ) / nl) / LY;
          const c = e > (w === 2 ? .50 : .735) + .05 * sin(x * 31) * cos(z * 27) ? 3 : w === 2 ? (e > .2 ? 5 : 4) : e > .46 ? 11 : e > .16 ? 2 : e > .062 + .012 * sin(x * 17 + z * 9) ? 1 : 0, sh = min(.985, .1 + .80 * Math.pow(hs, 1.25)) * (.93 + .07 * sin(x * 91.7) * cos(z * 77.1));
          out.push([x, y, z, c, 0, sh]); for (let q = 1, yy = y - s * .9; yy > lo + s * .35; yy -= s * .9, q++) out.push([x, yy, z, c, 0, sh * max(.35, 1 - q * .09)]);
        }
        return out;
      };
      let lo = .02, hi = .09, G = null, gs = .05; for (let i = 0; i < 12; i++) { const t = (lo + hi) / 2, g = lay(t); if (g.length <= M - INDIA.dots.length) { G = g; gs = t; hi = t } else lo = t }
      for (const [a, b] of INDIA.dots) G.push([gx(a / 100), LAND + .01, gz(b / 100), 0, 0, .8]);
      const hills = G.filter(q => q[1] > LAND + .15); while (G.length < M) { const q = hills[floor(rnd() * hills.length)]; G.push([q[0] + (rnd() - .5) * gs, q[1] - gs * .4, q[2] + (rnd() - .5) * gs, q[3], 0, q[5] * .9]) }
      const rest = [...G, ...L, ...W].sort((a, b) => key(a) - key(b)), out = []; let k = 0, j = 0; for (let i = 0; i < N; i++) out.push(i % 4 === 0 ? bikes[k++] : rest[j++]);
      return pack(out, [-.5, .42, 0, 100], gs * .56);
    },

    // eight pawns on different squares
    pawns() {
      const k = new Kit(), one = lathe([[0, .0], [.35, .0], [.365, .03], [.365, .1], [.31, .15], [.295, .2], [.2, .26], [.14, .37], [.115, .52], [.108, .64], [.112, .66], [.2, .685], [.21, .71], [.19, .735], [.11, .75], ...ball(.905, .175)]);
      const band = tor(.352, .03); [[-2, 0], [-1, -2], [-1, 1], [0, -1], [1, 0], [1, -3], [2, -1], [2, 1]].forEach(([x, z], i) => { k.add(one, { at: [x * TILE, FLOOR, z * TILE], g: 1 + i }); k.add(band, { at: [x * TILE, FLOOR + .13, z * TILE], rx: PI / 2, g: 1 + i, c: 1 }) });
      return bake(k.points(), [0, FLOOR + .15, TILE], { cell: .1, dense: 5 });
    },
    // and what a pawn becomes when it keeps going
    queen() {
      const k = new Kit(), F = FLOOR, h = .54, P = [[0, 0], [1, 0], [1.05, .07], [1.05, .25], [.95, .34], [.92, .4], [.92, .5], [.78, .62], [.6, .8], [.48, 1.06], [.4, 1.4], [.35, 1.9], [.33, 2.35], [.335, 2.58], [.35, 2.62], [.6, 2.67], [.62, 2.73], [.58, 2.79], [.38, 2.83], [.37, 2.87], [.5, 2.91], [.51, 2.96], [.44, 3.01], [.34, 3.05], [.36, 3.2], [.46, 3.5], [.6, 3.78], [.63, 3.84], [.58, 3.88], [.42, 3.9], [.3, 4.0], [.1, 4.08], ...ball(4.17, .11, -30)];
      k.add(lathe(P.map(([r, y]) => [r * h, y * h])), { at: [0, F, 0], g: 1 }); k.add(tor(1.0 * h, .045 * h), { at: [0, F + .3 * h, 0], rx: PI / 2, c: 1, g: 1, w: 1.4 }); k.add(tor(.56 * h, .035 * h), { at: [0, F + 2.85 * h, 0], rx: PI / 2, c: 1, g: 1, w: 1.4 });
      for (let i = 0; i < 9; i++) { const a = TAU * (i + .5) / 9, x = cos(a) * .6 * h, z = sin(a) * .6 * h; k.add(cyl(.1 * h, .24 * h, .03 * h), { at: [x, F + 3.94 * h, z], g: 1, w: 1.2 }); k.add(sph(.062 * h), { at: [x, F + 4.1 * h, z], g: 1, c: 2, w: 1.4 }) }
      return bake(k.points(), [TILE, FLOOR + .15, 0], { cell: .07, dense: 6 });
    },

    // the open-source assistant (ankurdotio/open-agent, 16 to 24 December 2026) as one very big banyan: 36 long branches for 36 contributors, 60 flowers for 60 merged pull requests,
    // 27 gold fruits for its 27 tools, and chess pawns standing under it. Groups: 1 petals, 2 falling petals, 3 fallen ones, 4 pawns, 5 leaves, 6 thick bark, 7 branches, 8 clumps of foliage, 9 roots that hang in the air, 10 to 36 the fruits in the order they appear
    tree() {
      const merged = [2, 1, 4, 1, 1, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 1, 3, 1, 1, 2, 1, 1, 4, 1, 2, 1, 1, 3, 1, 2, 1, 2, 1, 2, 1, 1], F = FLOOR, P = [], V = unit([.10, .05, 1]), limbs = [], ends = [];
      function unit(v) { const m = Math.hypot(...v) || 1; return v.map(x => x / m) } const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
      const along = (A, t) => { const x = min(.9999, max(0, t)) * (A.length - 1), i = floor(x), f = x - i, q = j => A[min(A.length - 1, max(0, j))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return [0, 1, 2].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f * f * f)) };
      // every limb is a smooth ribbon of bark that the page draws (see wood below), with rings of beads laid on the side the camera can see. kinds: 6 trunk, 7 branch, 8 twig, 9 a root hanging in the air; from and to say when it grows
      const limb = (A, r, kind, rough = 0, from = 0, to = 1) => { let L = 0, p = A[0]; for (let i = 1; i <= 24; i++) { const q = along(A, i / 24); L += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q } limbs.push({ A, r, L, kind, rough, from, to, k: limbs.length }) };
      const bark = (l, s, put) => { const m = max(1, round(l.L / (s * .88))); let n = 0; for (let i = 0; i < m; i++) { const t = (i + .5) / m, R = l.r(t), c = along(l.A, t); const d = unit(add(along(l.A, min(1, t + .02)), along(l.A, max(0, t - .02)), -1)), x = unit([d[1] * V[2] - d[2] * V[1], d[2] * V[0] - d[0] * V[2], d[0] * V[1] - d[1] * V[0]]), y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], w = max(3, round(TAU * R / (s * 1.1)));
        for (let j = 0; j < w; j++) { const a = TAU * (j + (i & 1) * .5) / w, ca = cos(a), sa = sin(a), nz = (x[0] * ca + y[0] * sa) * V[0] + (x[1] * ca + y[1] * sa) * V[1] + (x[2] * ca + y[2] * sa) * V[2]; if (nz < -.30) continue; n++; if (put) { const v = sin(a * 7 + t * 5 + l.k), q = R * .84 * (1 + l.rough * v); P.push([c[0] + (x[0] * ca + y[0] * sa) * q, max(F + .012, c[1] + (x[1] * ca + y[1] * sa) * q), c[2] + (x[2] * ca + y[2] * sa) * q, l.rough && v < -.45 ? 4 : 0, R > .062 ? 6 : 7]) } } } return n };
      const LEFT = 7.3, RIGHT = 5.5, NEAR = 3.0, dome = (x, z) => 3.05 + 1.40 * sqrt(max(0, 1 - (x / (x < 0 ? LEFT : RIGHT)) ** 2 - (z / 3.4) ** 2)); // the crown: far wider than it is tall
      // the trunk is a bundle of roots that have grown together
      const trunk = [[0, F - .02, 0], [.05, F + .6, .03], [-.04, F + 1.2, 0], [.02, F + 1.75, 0], [0, F + 2.2, 0]]; limb(trunk, t => .33 * (1 - .15 * t) + .24 * Math.exp(-t * 9), 6, .12, 0, .34);
      for (let i = 0; i < 9; i++) { const a = TAU * i / 9 + .2, c = cos(a), q = sin(a), r = .40 + .16 * fr(i * .618); limb([[c * (r + .34), F - .01, q * (r + .34)], [c * (r + .05), F + .42, q * (r + .05)], [c * r * .92, F + 1.15, q * r * .92], [c * .27, F + 1.95, q * .27]], t => .060 + .035 * fr(i * .37) + .05 * Math.exp(-t * 9), 6, .05, 0, .34) }
      for (let i = 0; i < 10; i++) { const a = TAU * (i + .3) / 10, c = cos(a), q = sin(a), l = 1.35 + .75 * fr(i * .618), k = .26 * sin(i * 1.9); limb([[c * .45, F + .16, q * .45], [c * l * .62 - q * k, F + .05, q * l * .62 + c * k], [c * l, F - .01, q * l]], t => .085 * Math.pow(1 - t, .8) + .012, 7, 0, 0, .25) }
      // 36 long branches: up out of the trunk, then out almost level, dipping at the ends
      for (let i = 0; i < 36; i++) { const a = PI * (-.09 + 1.18 * fr(i * .618034 + .13)), c = cos(a), q = sin(a), l = .60 + .40 * fr(i * .7548777 + .2), x = c * (c < 0 ? LEFT : RIGHT) * l, z = q * NEAR * l - (i % 5 === 0 ? 1.7 : 0), y = F + 2.72 + .80 * (1 - l) + .16 * sin(i * 2.1), w = .16 * sin(i * 3.3), h = .22 * cos(i * 2.7);
        const br = [[c * .20, F + 1.50 + .55 * fr(i * .37), q * .20], [x * .13, F + 2.30 + .16 * fr(i * .21), z * .13], [x * .34, y + .20 + h * .3, z * .34 + w], [x * .58, y + .24 - w * .5, z * .58 - w * .6], [x * .81, y + .10 + h * .35, z * .81 + w * .5], [x, y - .16, z]]; limb(br, t => (.108 * Math.pow(1 - t, .9) + .014) * (.80 + .20 * l), 7, 0, .24, .82);
        const out = unit([c, .12, q * .8]), tips = [br[5]]; for (let k = 0; k < 3; k++) { const v = [.86, .70, .52][k], g = along(br, v), f = [g[0] + (k & 1 ? -.26 : .28) + .1 * c, g[1] + [.34, .42, .38][k], g[2] - .06 - .10 * (k & 1)]; limb([g, add(lerp(g, f, .5), [.04, -.03, .03]), f], t => .016 - .008 * t, 8, 0, .24 + .58 * v, .30 + .58 * v); tips.push(f) } ends.push({ br, out, tips }) }
      // roots come down from the branches: thirteen have reached the floor and hold the crown up, the rest still hang
      const hangers = []; for (let i = 0, j = 2; i < 62; i++, j = (j + 11) % 36) { const { br } = ends[j], v = .30 + .62 * fr(i * .618), o = along(br, v), x = o[0] + .10 * sin(i * 5.1), z = o[2] + .06 * cos(i * 3.7); if (i % 2 === 1 && abs(o[0]) > 1.10 && hangers.reduce((m, g) => min(m, abs(g - x)), 9) > .50 && hangers.length < 13) { hangers.push(x); const k = .10 * sin(i * 2.3); limb([o, [x + k, F + 2.0, z], [x - k * 1.3, F + 1.2, z + k * .5], [x + k * .5, F + .5, z], [x, F - .01, z]], t => .022 + .026 * fr(i * .37) + .034 * Math.exp(-(1 - t) * 12) + .02 * Math.exp(-t * 20), 7, 0, .45, 1); limbs[limbs.length - 1].post = 1 } else limb([o, [x + .03 * sin(i), o[1] - .3 - .5 * fr(i * .41), z], [x, o[1] - .55 - 1.15 * fr(i * .73), z]], t => .0125 - .0065 * t, 9, 0, .55, 1) }
      const bare = limbs.filter(l => l.kind < 8 && !l.post), WOOD = 1700; { let lo = .03, hi = .4; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (bare.reduce((q, l) => q + bark(l, m), 0) > WOOD) lo = m; else hi = m } for (const l of bare) bark(l, hi, true); if (typeof window !== 'undefined' && window.DBG) console.log('bark spacing', hi.toFixed(3)) }
      const wood = []; for (const l of limbs) { const m = min(26, max(3, round(l.L / (l.kind === 6 ? .10 : .17)))), Q = []; for (let i = 0; i <= m; i++) { const t = i / m, p = along(l.A, t), d = unit(add(along(l.A, min(1, t + .02)), along(l.A, max(0, t - .02)), -1)); Q.push([p, l.r(t), d, l.L * t, l.from + (l.to - l.from) * t]) }
        const v = (q, e) => wood.push(q[0][0], q[0][1], q[0][2], q[1], q[2][0], q[2][1], q[2][2], e, q[3], l.k, q[4], l.kind === 9 ? 1 : 0); for (let i = 0; i < m; i++) { const a = Q[i], b = Q[i + 1]; v(a, -1); v(a, 1); v(b, -1); v(b, -1); v(a, 1); v(b, 1) } }
      // flowers, each one facing outwards and a little towards the camera
      const flower = (c, n, R, m) => { const u = unit(abs(n[1]) > .9 ? [n[1], -n[0], 0] : [n[2], 0, -n[0]]), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], put = (a, b, h, col, sh) => P.push([c[0] + u[0] * a + v[0] * b + n[0] * h, c[1] + u[1] * a + v[1] * b + n[1] * h, c[2] + u[2] * a + v[2] * b + n[2] * h, col, 1, sh]), mid = 8, each = floor((m - mid) / 5), spin = rnd() * TAU;
        for (let i = 0; i < mid; i++) { const q = sqrt((i + .5) / mid) * R * .20, t = i * 2.39996; put(q * cos(t), q * sin(t), R * .22, 2, 1) }
        for (let p = 0; p < 5; p++) { const n2 = p === 4 ? m - mid - each * 4 : each, a = spin + TAU * p / 5; for (let i = 0; i < n2; i++) { const q = sqrt((i + .5) / n2), t = i * 2.39996, l = R * (.6 + .4 * q * cos(t)), w = R * .34 * q * sin(t); put(l * cos(a) - w * sin(a), l * sin(a) + w * cos(a), R * .42 * (l / R) * (l / R), 1, .82 + .3 * l / R) } } };
      ends.forEach(({ br, out }, i) => { for (let f = 0; f < merged[i]; f++) { const o = along(br, [.985, .80, .62, .44][f]), n = unit([out[0] * .34 + (f % 2 ? .22 : -.16) * f, .02 + .16 * sin(i * 1.7 + f * 2), 1.05]); const h = fr(i * .618034 + f * .29), x = o[0] * .93 + .16 * sin(i * 2.3 + f), w = x < 0 ? LEFT : RIGHT, face = NEAR * sqrt(max(0, 1 - (x / w) ** 2)) * (.86 - .40 * h); flower([x, F + min(2.98 + 1.06 * h, dome(x, face) - .18 - .55 * max(0, abs(x) / w - .62)), max(o[2] + .30, face)], n, .245 - .010 * f, 74) } }); // they sit on the front of the crown, where they can be seen
      // gold fruits hang under the branches; the first two are the tools it began with
      const hang = [], open = ends.filter(q => q.br[5][2] > -.4); for (let i = 0, j = 4; hang.length < 27; i++, j = (j + 5) % open.length) { const o = along(open[j].br, i < 2 ? .42 : .34 + .60 * fr(i * .618)); hang.push([o[0] + .05, o[1] - F - .33 - .12 * fr(i * .37), o[2] + .10]) } hang.sort((a, b) => abs(a[0]) - abs(b[0])); { const two = hang.splice(3, 2), rest = hang.map((q, i) => [fr(i * .618034), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]); hang.length = 0; hang.push(...two, ...rest) }
      hang.forEach(([x, y, z], i) => { const c = [x, F + y, z]; for (let j = 0; j < 4; j++) P.push([c[0], c[1] + .125 + j * .045, c[2], 0, 10 + i, .8]); for (let j = 0; j < 24; j++) { const v = 1 - 2 * (j + .5) / 24, q = sqrt(1 - v * v), a = j * 2.39996; P.push([c[0] + .098 * q * cos(a), c[1] + .104 * v, c[2] + .098 * q * sin(a), 5, 10 + i, .95]) } });
      // the pawns from the board before, now tiny
      const pawn = (x, z, h) => { const R = [[.135, .02, 11], [.115, .065, 10], [.080, .115, 8], [.056, .170, 6], [.046, .225, 5], [.080, .262, 9], [.058, .305, 7], [.062, .345, 7], [.030, .385, 3]]; R.forEach(([r, y, m], k) => { for (let i = 0; i < m; i++) { const a = TAU * (i + (k & 1) * .5) / m; P.push([x + r * cos(a) * h, F + y * h, z + r * sin(a) * h, k === 1 || k === 5 ? 7 : 6, 4]) } }) };
      for (let i = 0; i < 10; i++) { const near = i > 3, k = near ? i - 4 : i, a = PI * (near ? .07 + .86 * k / 5 : .17 + .66 * k / 3), r = near ? 2.05 : 1.30; pawn(.15 + cos(a) * r * 1.30, .85 + sin(a) * r * .82, 1.0) } // a class sitting under the tree, with the red bead at the foot of the trunk
      // foliage: clumps along the top of every branch and over the dome, each drawn as a cluster of small beads; and single leaves
      const clump = (x, y, z) => P.push([x, y, z, 3, 8, min(.97, .42 + .40 * max(0, min(1, (y - F - 2.7) / 1.5)) + .25 * rnd())]);
      ends.forEach(({ br }) => { for (let v = .40; v < 1.03; v += .092) { const c = along(br, v), k = rnd(); clump(c[0] + (rnd() - .5) * .40, c[1] + .26 + .36 * k, c[2] - .22 + (rnd() - .5) * .30) } });
      for (let i = 0; i < 330; i++) { const a = TAU * fr(i * .618034), r = sqrt((i + .5) / 330) * 1.02, x = cos(a) * r * (cos(a) < 0 ? LEFT : RIGHT) * .97, z = sin(a) * r * 2.9; clump(x, F + 3.10 + (dome(x, z) - 3.05) * (.55 + .5 * rnd()) + .22 * r * r * rnd(), z - .2) }
      const lost = 400, leaves = N - P.length - lost; for (let i = 0; i < leaves;) { const { br, tips } = ends[floor(rnd() * ends.length)], h = floor(rnd() * 4), v = rnd(), c = h ? lerp(along(br, [.86, .70, .52][h - 1]), tips[h], .3 + .8 * v) : along(br, .35 + .7 * v), a = rnd() * TAU, d = unit([cos(a), rnd() * 1.4 - .4, sin(a) * .6 - .15]), n = min(4, leaves - i), side = unit([d[2], .2, -d[0]]), o = .12 + .30 * rnd(), col = rnd() < .78 ? 3 : 8; [[.0, 0], [.044, -.020], [.044, .020], [.088, 0]].slice(0, n).forEach(([l, w]) => P.push([c[0] + d[0] * (o + l) + side[0] * w, c[1] + .22 + d[1] * (o + l) + side[1] * w, c[2] + d[2] * (o + l) + side[2] * w, col, 5])); i += n }
      for (let i = 0; i < lost; i++) { const a = rnd() * TAU, q = sqrt(rnd()), down = i < 210; P.push([cos(a) * q * 5.2, down ? F + .02 : F + rnd() * 5, sin(a) * q * 3 + .3, 1, down ? 3 : 2, 1]) }
      if (typeof window !== 'undefined' && window.DBG) console.log('tree', 'leaves', leaves, 'branches', ends.length, 'standing roots', hangers.length, 'flowers', merged.reduce((a, b) => a + b), 'fruit', hang.length);
      const out = bake(P, [.15, F + .12, 1.05], { cell: .13, dense: 5, sz: .0238, key: q => q[4] === 2 || q[4] === 3 ? 9 : Math.hypot(q[0], (q[1] - F) * .8, q[2]) }); out.wood = new Float32Array(wood); return out;
    },

    // a game controller; the red bead is one of its four buttons
    pad() {
      const path = [[0, 1.02], [.85, 1.02, 1.15, 1.02, 1.2, 1.18, 1.55, 1.15], [2.0, 1.1, 2.1, .55, 2.2, -.1], [2.3, -.75, 2.32, -1.3, 1.95, -1.42], [1.6, -1.5, 1.35, -1.0, 1.12, -.62], [.98, -.42, .8, -.38, .6, -.38], [0, -.38]], O = [], T = .37, R = .44, tilt = -.52, ct = cos(tilt), st = sin(tilt), lean = (x, y, z) => [x, y * ct - z * st, y * st + z * ct];
      let c = path[0]; const line = (a, b) => { for (let i = 1; i <= 24; i++) O.push([a[0] + (b[0] - a[0]) * i / 24, a[1] + (b[1] - a[1]) * i / 24]) }, bez = (a, q) => { for (let i = 1; i <= 24; i++) { const t = i / 24, m = 1 - t; O.push([0, 1].map(k => m * m * m * a[k] + 3 * m * m * t * q[k] + 3 * m * t * t * q[k + 2] + t * t * t * q[k + 4])) } };
      for (const q of path.slice(1)) { if (q.length === 2) line(c, q); else { if (q.length === 8) line(c, q.slice(0, 2)); bez(q.length === 8 ? q.slice(0, 2) : c, q.slice(-6)) } c = q.slice(-2) }
      const E = [...O, ...O.slice().reverse().map(([x, y]) => [-x, y])], n = E.length, inside = (x, y) => { let r = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((E[i][1] > y) !== (E[j][1] > y) && x < (E[j][0] - E[i][0]) * (y - E[i][1]) / (E[j][1] - E[i][1]) + E[i][0]) r = !r; return r }, dist = (x, y) => { let m = 9; for (const [a, b] of E) m = min(m, (a - x) * (a - x) + (b - y) * (b - y)); return sqrt(m) };
      const LEN = [0]; for (let i = 1; i <= n; i++) LEN.push(LEN[i - 1] + Math.hypot(E[i % n][0] - E[i - 1][0], E[i % n][1] - E[i - 1][1]));
      const edge = l => { l = ((l % LEN[n]) + LEN[n]) % LEN[n]; let i = 1; while (i < n && LEN[i] < l) i++; const a = E[i - 1], b = E[i % n], f = (l - LEN[i - 1]) / max(1e-6, LEN[i] - LEN[i - 1]), p = E[(i - 4 + n) % n], q = E[(i + 3) % n], m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (q[1] - p[1]) / m, -(q[0] - p[0]) / m] };
      const parts = new Kit(), dark = 1, stick = lathe([[0, .2], [.16, .19], [.25, .235], [.285, .22], [.28, .16], [.15, .12], [.12, 0]]);
      [-1, 1].forEach((s, i) => { parts.add(tor(.33, .04), { at: [s * .64, -.1, T], c: dark, w: 1.3 }).add(sph(.31, .31, .03), { at: [s * .64, -.1, T], c: dark }).add(stick, { at: [s * .64, -.1, T], rx: PI / 2, c: dark, g: 1 + i, w: 1.5 }).add(sph(.44, .1, .2), { at: [s * 1.42, 1.13, .02], c: dark, w: 1.2 }).add(sph(.34, .16, .26), { at: [s * 1.42, 1.04, -.3], c: dark }).add(sph(.07, .035, .05), { at: [s * .3, .62, T], c: dark, w: 2 }) });
      parts.add(box(.56, .19, .14), { at: [-1.3, .42, T], c: dark, w: 1.3 }).add(box(.19, .56, .14), { at: [-1.3, .42, T], c: dark, w: 1.3 });
      [[0, .25], [-.25, 0], [0, -.25]].forEach(([x, y], i) => parts.add(sph(.115, .115, .085), { at: [1.3 + x, .42 + y, T + .01], c: dark, g: 3 + i, w: 1.7 }));
      const F0 = parts.points(4200), M = N - F0.length, far = .34, a0 = Math.acos(1 - far), skin = s => {
        const P = [], rows = max(2, round(a0 * T / (s * .8))); for (let r = 0; r <= rows; r++) { const a = a0 * r / rows, d = R * (1 - cos(a)), z = T * sin(a), m = floor(LEN[n] / s); for (const k of r ? [1, -1] : [1]) for (let i = 0; i < m; i++) { const [x, y, nx, ny] = edge((i + .5 * (r % 2)) / m * LEN[n]); P.push([x + nx * d, y + ny * d, k * z, 0, 0]) } }
        for (let y = -1.5, r = 0; y < 1.3; y += s * .866, r++) for (let x = -2.4 + (r % 2) * s / 2; x < 2.4; x += s) { if (!inside(x, y)) continue; const d = dist(x, y); if (d < R * far) continue; const q = 1 - min(1, d / R), z = T * sqrt(1 - q * q); P.push([x, y, z, 0, 0], [x, y, -z, 0, 0]) }
        return P;
      };
      let bs = .0508, best = skin(bs); while (best.length > M) best = skin(bs *= 1.006);
      while (best.length < M) { const q = best[floor(rnd() * best.length)]; best.push([q[0] * .985, q[1] * .985, q[2] * .95, 0, 0]) }
      const P = [...best, ...F0].map(q => { const [x, y, z] = lean(q[0], q[1], q[2]); return [x, y + .12, z, q[3], q[4]] }), me = lean(1.55, .42, T + .03);
      return bake(P, [me[0], me[1] + .12, me[2]], { dense: 6, sz: bs * .56 });
    },

    // a staff and a straight sword crossed in a rock, among clouds
    duel() {
      const F = FLOOR, k = new Kit(), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
      // boulders cut by flat planes, each face laid with its own rows of beads
      const h1 = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v) }, rock = [];
      const stones = [[[0, F - .06, 0], [1.34, 1.02, .92], 17, 3], [[-1.42, F, .42], [.60, .52, .50], 12, 11], [[1.38, F, .36], [.66, .60, .52], 12, 5], [[.78, F, .98], [.34, .26, .30], 10, 8]].map(([c, r, m, e]) => ({ c, f: Array.from({ length: m }, (_, i) => { const y = 1 - 1.55 * (i + .3 + .5 * h1(i, e)) / m, t = i * 2.39996 + 1.2 * h1(i, e + 1), q = sqrt(max(0, 1 - y * y)), n = [q * cos(t), y, q * sin(t)]; return { n, h: Math.hypot(n[0] * r[0], n[1] * r[1], n[2] * r[2]) * (.84 + .16 * h1(i, e + 2)) } }) }));
      const deep = (o, p, k) => o.f.every((q, i) => i === k || (p[0] - o.c[0]) * q.n[0] + (p[1] - o.c[1]) * q.n[1] + (p[2] - o.c[2]) * q.n[2] <= q.h + (k < 0 ? -.01 : .014));
      for (const o of stones) o.f.forEach(({ n, h }, i) => { const g = Math.hypot(n[0], n[2]) || 1, u = [n[2] / g, 0, -n[0] / g], v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]], s = n[2] < -.25 ? .066 : .0465, col = n[1] + .5 * h1(i, 9) > .62 ? 2 : 1; for (let y = -1.7, k = 0; y < 1.7; y += s * .866, k++) for (let x = -1.9 + (k % 2) * s / 2; x < 1.9; x += s) { const p = [0, 1, 2].map(j => o.c[j] + n[j] * h + u[j] * x + v[j] * y); if (p[1] > F + .012 && deep(o, p, i) && !stones.some(z => z !== o && deep(z, p, -1))) rock.push([...p, col, 0]) } });
      const A = [-1.0, F + .5, .12], B = [1.25, F + 4.1, -.12], C = [.85, F + .6, -.1], D = [-1.15, F + 3.95, .14];
      k.add(tube([A, B], .078), { c: 3, w: 1.1 }).add(tube([mix(A, B, .865), mix(A, B, 1.0)], .098), { c: 4, w: 1.4 }).add(tube([mix(A, B, .83), mix(A, B, .842)], .098), { c: 4, w: 1.6 }).add(tube([mix(A, B, .17), mix(A, B, .30)], .098), { c: 4, w: 1.4 });
      const len = Math.hypot(D[0] - C[0], D[1] - C[1]), u = [(D[0] - C[0]) / len, (D[1] - C[1]) / len], th = Math.atan2(u[1], u[0]), bl = .70;
      k.add({ a: len * bl * .5, uv: [len * bl, .5], f: (s, t) => { const p = mix(C, D, s * bl), w = .125 * min(1, .35 + s * 5), a = t * 4, q = floor(a), f = a - q, X = [[1 - f, f], [-f, 1 - f], [f - 1, -f], [f, f - 1]][min(3, q)]; return [p[0] - u[1] * X[0] * w, p[1] + u[0] * X[0] * w, p[2] + X[1] * .038] } }, { c: 0, w: 1.5 });
      const G = mix(C, D, bl), Q = mix(C, D, .955); k.add(sph(.30, .062, .10), { at: G, rz: th - PI / 2, c: 4, w: 1.4 }).add(tube([G, mix(C, D, .93)], .056), { c: 3, w: 1.3 }).add(sph(.095), { at: Q, c: 4, w: 1.5 });
      k.add(tube([Q, [Q[0] - .2, Q[1] - .12, Q[2] + .05], [Q[0] - .27, Q[1] - .5, Q[2] + .06], [Q[0] - .25, Q[1] - 1.15, Q[2] + .08]], t => t < .45 ? .016 : .02 + .055 * (t - .45)), { c: 4, g: 1, w: 1.5 });
      const cloud = (x, y, z, s, m, g) => {
        const curl = (cx, cy, r, h) => k.add(tube(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = -PI / 2 + h * t * 4.1 * PI / 1.55, q = r * (1 - .80 * t); return [x + m * s * (cx + cos(a) * q), y + s * (cy + sin(a) * q), z + s * .05 * t] }), t => s * (.078 - .03 * t)), { c: 5, g, w: 1.05 });
        curl(0, .12, .42, 1); curl(.70, -.04, .30, 1); curl(-.62, -.05, .28, -1);
        k.add(sph(s * .98, s * .115, s * .12), { at: [x + m * s * .04, y - s * .32, z], c: 5, g, w: 1.05 }).add(tube([[x + m * s * .5, y - s * .33, z], [x + m * s * 1.0, y - s * .36, z], [x + m * s * 1.42, y - s * .27, z], [x + m * s * 1.62, y - s * .15, z]], t => s * (.085 - .06 * t)), { c: 5, g });
      };
      cloud(-1.62, F + .78, 1.15, .84, -1, 2); cloud(1.52, F + 1.0, .95, .80, 1, 3); cloud(-1.72, F + 2.8, -1.1, .66, 1, 4); cloud(1.66, F + 3.2, -1.2, .62, -1, 5);
      return bake([...rock, ...k.points(N - rock.length)], [.12, F + .16, 1.85], { cell: .11, dense: 5, sz: .0238 });
    },

    // the bridge in "How I teach", in two designs that stand on the same piers. The deck, the gates and the walkers come first and are the same in both, bead for bead; everything after them gets rebuilt.
    // group = kind * 1000 + 200 * the moment it is put in place (0 to 3). Kinds: 0 towers, cables and arches, 1 flags, 2 people, 3 the deck and the gates, 4 the strings of beads that carry the deck
    bridge() { return this.span(0) },
    arch() { return this.span(1) },
    span(arched) {
      const F = FLOOR, D = F + 1.90, L = 4.86, TX = 2.90, HW = .42, S = .0530, A = [], B = [], Q = S * 200, G = (kind, when) => kind * 1000 + round(clampW(when) * 200), clampW = w => min(3, max(0, w));
      const top = x => D + .10 * (1 - (x / L) * (x / L)), span0 = -.15, laid = x => x < span0 ? .45 + .55 * (x + L) / (L + span0) : 2.05 + .65 * (x - span0) / (L - span0); // the deck grows from the students' side; the far half comes later
      // the deck: ivory planks, a burgundy carpet with gold edges, red girders and a gold rail
      const nx = round(2 * L / (S * .97)), nz = 8; for (let i = 0; i <= nx; i++) { const x = -L + 2 * L * i / nx, y = top(x), g = G(3, laid(x)); for (let j = -nz; j <= nz; j++) { const q = abs(j); A.push([x, y, j * HW / nz + (i & 1 ? .008 : -.008), q < 3 ? 2 : q === 3 ? 1 : i % 5 === 0 ? 5 : 0, g]) }
        for (const e of [-1, 1]) { const z = e * (HW + .05); A.push([x, y - .012, z, 1, g], [x, y - .064, z, 3, g], [x, y - .116, z, 3, g], [x, y - .168, z, 1, g]); if (i % 2 === 0) A.push([x, y + .235, z, 1, g]); if (i % 6 === 0) A.push([x, y + .04, z, 0, g], [x, y + .09, z, 0, g], [x, y + .14, z, 0, g], [x, y + .188, z, 0, g]) } }
      const dome = (r, h) => [[r * .92, 0], [r * 1.06, h * .16], [r * 1.08, h * .34], [r * .93, h * .58], [r * .60, h * .80], [r * .22, h * .95], [r * .09, h * 1.05], [r * .15, h * 1.12], [r * .03, h * 1.24]];
      { const k = new Kit(); for (const e of [-1, 1]) { const x = e * 5.02; for (const z of [-.60, .60]) k.add(cyl(.085, 1.10), { at: [x, D + .55, z], c: 0 }).add(cyl(.115, .09), { at: [x, D + .05, z], c: 1 }).add(cyl(.115, .07), { at: [x, D + 1.12, z], c: 1 }).add(lathe(dome(.10, .20)), { at: [x, D + 1.16, z], c: 1, w: 1.2 }); k.add(box(.17, .15, 1.36), { at: [x, D + 1.24, 0], c: 2 }).add(tor(.50, .05, 0, PI), { at: [x, D + .74, 0], ry: PI / 2, c: 2 }).add(lathe(dome(.24, .34)), { at: [x, D + 1.32, 0], c: 1 }) } for (const p of k.points(1560)) { p[4] = 3000; A.push(p) } }
      const deck = A.length; for (let i = 0; i < 64; i++) A.push([i, 0, 0, [0, 6, 7, 8, 9][i % 5], 2000 + 2 * i, .95], [i, 0, 0, 10, 2001 + 2 * i, .95]);
      // what stands on the piers
      const k = new Kit(), M = [], flag = (x, y, z) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 11; i++) M.push([x + .03 + i * .044, y + j * .044, z, 2, G(1, 2.85), .95]) }, hang = (x, z, y0, y1, w) => { const n = round((y1 - y0) / .060); for (let i = 0; i < n; i++) M.push([x, y0 + (y1 - y0) * (i + .5) / n, z, i % 3 ? 0 : 1, G(4, w), .92]) }, Z = HW + .16, H = 2.85;
      if (!arched) {
        const T0 = D + H - .18, mid = D + .46, cable = x => abs(x) < TX ? mid + (T0 - mid) * (x / TX) * (x / TX) : T0 + (D + .10 - T0) * Math.pow((abs(x) - TX) / (5.0 - TX), .86);
        for (const e of [-1, 1]) { const x = e * TX; for (const z of [-Z, Z]) k.add(box(.21, H, .21), { at: [x, D - .06 + H / 2, z], c: 3 }).add(cyl(.155, .08), { at: [x, D + 1.10, z], c: 1 }).add(cyl(.155, .08), { at: [x, D + 2.12, z], c: 1 }).add(cyl(.165, .10), { at: [x, D + H - .06, z], c: 1 }).add(lathe(dome(.15, .27)), { at: [x, D + H, z], c: 1, w: 1.1 });
          k.add(box(.16, .22, 1.02), { at: [x, D + 1.22, 0], c: 3 }).add(tor(.44, .055, 0, PI), { at: [x, D + .70, 0], ry: PI / 2, c: 0 }).add(box(.16, .20, 1.02), { at: [x, D + 2.14, 0], c: 3 }).add(box(.18, .16, 1.02), { at: [x, D + H - .12, 0], c: 0 }).add(lathe(dome(.27, .42)), { at: [x, D + H - .02, 0], c: 0 }); flag(x, D + H + .56, 0) }
        for (const z of [-Z, Z]) for (const e of [-1, 1]) { k.add(tube(Array.from({ length: 13 }, (_, i) => [e * TX * i / 12, cable(TX * i / 12), z]), .036), { c: 1, w: 1.1 }).add(tube(Array.from({ length: 9 }, (_, i) => [e * (TX + (5.0 - TX) * i / 8), cable(TX + (5.0 - TX) * i / 8), z]), .036), { c: 1, w: 1.1 }) }
        for (const z of [-Z, Z]) for (let i = -16; i <= 16; i++) { const x = i * .29; if (abs(abs(x) - TX) < .12) continue; hang(x, z, top(x) + .02, cable(x) - .03, laid(x) + .06) }
      } else {
        const R = 2.62, rib = x => D - .05 + R * (1 - (x / TX) * (x / TX)), low = u => D - .20 - 1.55 * (1 - u) * (1 - u); // u runs from the pier to the cliff
        for (const z of [-Z, Z]) { k.add(tube(Array.from({ length: 25 }, (_, i) => { const x = -TX + 2 * TX * i / 24; return [x, rib(x), z] }), .120), { c: 0 }).add(tube(Array.from({ length: 25 }, (_, i) => { const x = -TX + 2 * TX * i / 24; return [x, rib(x) + .135, z] }), .034), { c: 1, w: 1.1 });
          for (const e of [-1, 1]) { k.add(tube(Array.from({ length: 9 }, (_, i) => [e * (TX + .08 + 1.75 * i / 8), low(i / 8), z]), .085), { c: 0 }).add(box(.27, .62, .27), { at: [e * TX, D + .22, z], c: 2 }).add(cyl(.19, .07), { at: [e * TX, D + .56, z], c: 1 }).add(lathe(dome(.15, .27)), { at: [e * TX, D + .60, z], c: 1, w: 1.1 }) }
          for (let i = -9; i <= 9; i++) { const x = i * .29; hang(x, z, top(x) + .02, rib(x) - .10, 1) } for (const e of [-1, 1]) for (let i = 1; i < 6; i++) { const u = i / 6, x = e * (TX + .08 + 1.75 * u); hang(x, z, low(u) + .06, top(x) - .20, 1) } }
        for (let i = -5; i <= 5; i++) { const x = i * .46; k.add(cyl(.048, 2 * Z), { at: [x, rib(x), 0], rx: PI / 2, c: i % 2 ? 1 : 0 }) } for (let i = -5; i < 5; i++) for (const e of [-1, 1]) k.add(tube([[i * .46, rib(i * .46), e * Z], [(i + .5) * .46, rib((i + .5) * .46), 0], [(i + 1) * .46, rib((i + 1) * .46), -e * Z]], .026), { c: 1 });
        for (const e of [-1, 1]) flag(e * TX, D + 1.0, Z);
      }
      const rest = N - A.length - M.length, U = k.points(rest); if (typeof window !== 'undefined' && window.DBG) console.log('span', arched, 'deck', A.length, 'hangers and flags', M.length, 'rest', rest);
      for (const p of U) { const x = p[0], h = min(1, max(0, (p[1] - D) / H)), col = abs(abs(x) - TX) < .34; p[4] = G(0, col ? (x < 0 ? .10 + .55 * h : 1.15 + .62 * h) : laid(x) + .04) }
      const lamps = light([...A.slice(0, deck), ...U, ...M], { cell: .11, dense: 5 }); for (const p of A.slice(0, deck)) p[5] = .25 + .75 * p[5];
      const X = [...U, ...M].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      return pack([...A, ...X], [0, D, 0], .0272);
    },
    // a fort with domed towers, first in sand, then in stone. Colours: 0 walls, 1 domes, 2 mouldings, 3 openings, 4 flags, 5 spray
    fort() {
      const k = new Kit(), F = FLOOR, dome = (r, h) => [[r * .92, 0], [r * 1.06, h * .16], [r * 1.08, h * .34], [r * .93, h * .58], [r * .60, h * .80], [r * .22, h * .95], [r * .10, h * 1.05], [r * .16, h * 1.12], [r * .03, h * 1.24]];
      const chhatri = (x, y, z, r) => { k.add(cyl(r * 1.12, .05), { at: [x, y + .025, z], c: 2, w: 1.1 }).add(disc(r * 1.12), { at: [x, y + .05, z], c: 0 }); for (let i = 0; i < 8; i++) { const a = TAU * (i + .5) / 8; k.add(cyl(.024, r * 1.25), { at: [x + cos(a) * r * .9, y + .05 + r * .62, z + sin(a) * r * .9], c: 0, w: 1.7 }) } k.add(lathe([[r * .5, 0], [r * 1.30, .02], [r * 1.34, .05], [r * .95, .085]]), { at: [x, y + .04 + r * 1.25, z], c: 2, w: 1.1 }).add(lathe(dome(r, r * 1.25)), { at: [x, y + .10 + r * 1.25, z], c: 1, w: 1.35 }) };
      const teeth = (x0, z0, x1, z1, y, n) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n; k.add(box(.105, .125, .105), { at: [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t], ry: Math.atan2(x1 - x0, z1 - z0), c: 0, w: 1.1 }) } };
      const arch = (x, y, z, w, h, ry = 0, c = 3) => k.add({ a: w * h * .9, fib: 1, f: (u, v) => { const r = sqrt(v), t = TAU * u; let X = r * cos(t), Y = r * sin(t); if (Y > 0) X *= 1 - .45 * Y * Y; else Y *= 1; return [X * w / 2, Y * h / 2, 0] } }, { at: [x, y, z], ry, c, w: 2.4 });
      k.add({ fib: 1, a: 10.5, f: (u, v) => { const r = sqrt(v), t = TAU * u; return [2.55 * r * cos(t), .20 * Math.pow(1 - v, .8), 1.85 * r * sin(t)] } }, { at: [0, F + .005, 0], c: 0, w: .16 });
      const X = 1.62, Zf = 1.02, Zb = -1.05, B = F + .12, H = .66;
      for (const s of [-1, 1]) { k.add(rect(1.02, H), { at: [s * 1.02, B + H / 2, Zf], w: 1.25 }).add(rect(1.02, .15), { at: [s * 1.02, B + H, Zf - .07], rx: -PI / 2, w: 1 }); teeth(s * .60, Zf - .05, s * 1.40, Zf - .05, B + H + .06, 5); k.add(rect(1.02, .045), { at: [s * 1.02, B + H - .10, Zf + .02], c: 2, w: 2 }); for (let i = 0; i < 3; i++) arch(s * (.74 + i * .28), B + .30, Zf + .012, .13, .30);
        k.add(rect(1.95, H), { at: [s * X, B + H / 2, -.02], ry: PI / 2, w: s > 0 ? .3 : .85 }); teeth(s * X, Zb + .3, s * X, Zf - .3, B + H + .06, 7) }
      k.add(rect(2.9, H), { at: [0, B + H / 2, Zb], w: .12 });
      for (const s of [-1, 1]) for (const z of [Zf, Zb]) { k.add(lathe([[.41, 0], [.385, .10], [.355, .55], [.35, .82], [.40, .88], [.40, .97], [.345, .99]]), { at: [s * X, B, z], w: 1.2 }).add(disc(.36), { at: [s * X, B + .99, z] }).add(tor(.405, .028), { at: [s * X, B + .925, z], rx: PI / 2, c: 2, w: 1.5 }); for (let i = 0; i < 10; i++) { const a = TAU * i / 10; k.add(box(.09, .11, .06), { at: [s * X + cos(a) * .36, B + 1.045, z + sin(a) * .36], ry: PI / 2 - a, w: 1.1 }) } chhatri(s * X, B + 1.0, z, .235); for (let i = 0; i < 3; i++) { const a = PI / 2 + (i - 1) * .8 * (z > 0 ? 1 : -1) + (z > 0 ? 0 : PI); arch(s * X + cos(a) * .372, B + .50, z + sin(a) * .372, .11, .26, PI / 2 - a) } }
      // gatehouse
      for (const s of [-1, 1]) { k.add(lathe([[.27, 0], [.25, .08], [.235, 1.02], [.28, 1.08], [.28, 1.16], [.23, 1.18]]), { at: [s * .40, B, Zf + .06], w: 1.25 }).add(tor(.283, .022), { at: [s * .40, B + 1.12, Zf + .06], rx: PI / 2, c: 2, w: 1.5 }).add(lathe(dome(.225, .30)), { at: [s * .40, B + 1.18, Zf + .06], c: 1, w: 1.35 }); arch(s * .40, B + .80, Zf + .306, .13, .28); arch(s * .40, B + .36, Zf + .318, .13, .28) }
      k.add(rect(.36, 1.02), { at: [0, B + .51, Zf + .12], w: 1.3 }).add(box(.40, .07, .16), { at: [0, B + 1.04, Zf + .12], c: 2, w: 1.3 }); arch(0, B + .34, Zf + .14, .33, .66); chhatri(0, B + 1.08, Zf + .08, .135);
      // palace: two storeys, a great dome, four small ones
      const pz = -.34; k.add(box(1.86, .92, 1.02), { at: [0, B + .46, pz], w: 1 }).add(box(1.98, .07, 1.14), { at: [0, B + .955, pz], c: 2, w: 1.1 }).add(box(1.22, .58, .74), { at: [0, B + 1.28, pz], w: 1.15 }).add(box(1.34, .065, .86), { at: [0, B + 1.60, pz], c: 2, w: 1.2 });
      for (let i = 0; i < 5; i++) { arch(-.68 + i * .34, B + .66, pz + .525, .19, .36); arch(-.44 + i * .22, B + 1.28, pz + .385, .135, .36) }
      k.add(cyl(.42, .22), { at: [0, B + 1.74, pz], w: 1.2 }).add(tor(.425, .026), { at: [0, B + 1.85, pz], rx: PI / 2, c: 2, w: 1.5 }).add(lathe(dome(.42, .62)), { at: [0, B + 1.86, pz], c: 1, w: 1.45 }); for (const s of [-1, 1]) for (const z of [-1, 1]) { chhatri(s * .82, B + .99, pz + z * .42, .125); chhatri(s * .52, B + 1.635, pz + z * .30, .085) }
      // flags
      [[0, B + 2.60, pz, .62], [-X, B + 1.70, Zf, .42], [X, B + 1.70, Zf, .42]].forEach(([x, y, z, h], i) => { k.add(tube([[x, y, z], [x, y + h, z]], .012), { c: 2, n: 46 }).add({ uv: [.42, .22], a: 1, f: (u, v) => { const l = i ? .34 : .46, w = (i ? .17 : .23) * (1 - .55 * u); return [x + .015 + u * l, y + h - .02 - (i ? .085 : .115) + (v - .5) * w, z] } }, { c: 4, g: 2, n: i ? 90 : 150 }) });
      const spray = []; for (let i = 0; i < 620; i++) { const a = rnd() * TAU, f = rnd(); spray.push(f < .6 ? [(rnd() - .5) * 3.6, F + .1, Zb - .1 - rnd() * .15, 5, 3, 1] : [cos(a) * 1.95, F + .1, sin(a) * 1.25, 5, 3, 1]) }
      const P = [...k.points(N - spray.length), ...spray]; return bake(P, [2.35, F + .17, 1.55], { dense: 5.5, cell: .10, sz: .0252 });
    },
    // a three-masted ship on a sea of beads. Colours: 0 sails, 1 stripes, 2 hull, 3 dark timber, 4 gold, 5 lamps, 6 to 9 water from deep to crest
    ship() {
      const k = new Kit(), Y = FLOOR + 1.02, L = 1.95; // the hull sits in its own frame; the shader rocks it with the waves
      const beam = u => .50 * Math.pow(sin(PI * Math.pow(min(1, max(0, .08 + .90 * u)), .74)), .62), keel = u => -.60 + .34 * Math.pow(abs(u - .46) * 2, 3.2), rail = u => .20 + .34 * Math.pow(max(0, .42 - u) / .42, 1.5) + .24 * Math.pow(max(0, u - .62) / .38, 1.8);
      const hull = (u, v) => { const x = (u - .5) * 2 * L, y0 = keel(u), y1 = rail(u), y = y0 + (y1 - y0) * v, w = beam(u) * Math.pow(v, .40) * (1 - .10 * v); return [x, y, w] };
      for (const s of [-1, 1]) for (const [v0, v1, c, w] of [[.04, .52, 3, 1.3], [.52, .60, 4, 1.7], [.60, .86, 2, 1.6], [.86, .93, 4, 1.7], [.93, 1, 3, 1.5]]) k.add({ uv: [2 * L, (v1 - v0) * .95], a: 2 * L * (v1 - v0) * .95, f: (u, v) => { const p = hull(u, v0 + (v1 - v0) * v); return [p[0], Y + p[1], s * p[2]] } }, { c, g: 1, w: w * (s < 0 ? .45 : 1) });
      k.add({ uv: [2 * L * .92, .8], a: 1.9, f: (u, v) => { const q = .05 + .9 * u, p = hull(q, .90); return [p[0], Y + min(p[1], .16 + .16 * (q < .25 ? 1 : 0)), (v - .5) * 2 * p[2] * .94] } }, { c: 3, g: 1, w: .8 });
      // stern castle with lit windows, gun ports, lantern, bowsprit
      k.add(rect(.80, .40), { at: [-L - .01, Y + .26, 0], ry: PI / 2, c: 2, g: 1, w: 1.5 }); for (let i = 0; i < 4; i++) k.add(rect(.12, .15), { at: [-L - .03, Y + .30, -.27 + i * .18], ry: PI / 2, c: 5, g: 1, w: 2.4 }); for (let i = 0; i < 7; i++) { const u = .24 + i * .085, p = hull(u, .73); k.add(box(.075, .075, .03), { at: [p[0], Y + p[1], p[2] + .012], c: i % 2 ? 5 : 3, g: 1, w: 2 }) }
      k.add(tube([[-L + .06, Y + .55, 0], [-L - .02, Y + .82, 0]], .014), { c: 3, g: 1, w: 2 }).add(sph(.055, .075, .055), { at: [-L - .02, Y + .88, 0], c: 5, g: 1, w: 2.4 }).add(tube([[L * .90, Y + .36, 0], [L + .42, Y + .62, 0], [L + .78, Y + .76, 0]], t => .036 - .02 * t), { c: 3, g: 1, w: 1.6 });
      // masts, yards, sails full of wind
      const cb = cos(.66), sb = sin(.66), turn = (x, d, z) => [x + d * cb - z * sb, d * sb + z * cb]; // the yards are braced round to catch the wind
      const sail = (x, y, w, h, belly, o = {}) => k.add({ uv: [w, h], a: w * h, f: (u, v) => { const a = (u - .5) * 2, b = v, W = w * (1 - (o.t || .16) * b) / 2, d = belly * (1 - a * a * .82) * sin(PI * (.10 + .80 * (1 - b) + .10)) + .04, q = turn(x, d + (o.up || 0), a * W); return [q[0], y + h * b + .07 * (1 - b) * (1 - a * a), q[1]] } }, { c: o.c || 0, g: o.g || 1, w: o.w || 1.5 });
      const mast = (x, H, r, list) => { k.add(tube([[x, Y - .05, 0], [x, Y + H, 0]], t => r * (1 - .55 * t)), { c: 3, g: 1, w: 1.4 }); for (const [y, w, h, b] of list) { const p = turn(x, .03, -w / 2 - .06), q = turn(x, .03, w / 2 + .06); k.add(tube([[p[0], Y + y + h + .02, p[1]], [q[0], Y + y + h + .02, q[1]]], .017), { c: 3, g: 1, w: 1.7 }); const big = w > 1.6 && x > 1; sail(x, Y + y, w, h, b, big ? { g: 5, w: 1.75 } : {}); if (!big) { sail(x, Y + y + h * .16, w * .985, h * .15, b, { c: 1, w: 1.9, t: .10, up: .012 }); sail(x, Y + y + h * .60, w * .95, h * .15, b, { c: 1, w: 1.9, t: .10, up: .012 }) } } k.add(sph(.03, .03, .03), { at: [x, Y + H + .02, 0], c: 4, g: 1, w: 2 }) };
      mast(.14, 3.10, .048, [[.62, 1.58, 1.04, .34], [1.76, 1.40, .72, .30], [2.56, 1.00, .38, .20]]); mast(1.18, 2.80, .042, [[.62, 1.66, 1.02, .32], [1.72, 1.18, .60, .27], [2.40, .80, .28, .16]]); mast(-1.02, 2.36, .038, [[.92, 1.16, .64, .27], [1.63, .88, .46, .20]]);
      k.add({ uv: [1.0, 1.1], a: .62, f: (u, v) => { const x = L * .86 + (L + .74 - L * .86) * u, top = Y + 2.05 - 1.38 * u, b = Y + .50 + .22 * u; return [x - .06 * v, b + (top - b) * v * (1 - .15 * u), .12 * sin(PI * u) * sin(PI * v)] } }, { c: 0, g: 1, w: 1.5 });
      for (const [a, b] of [[[.14, 3.05], [1.18, 2.74]], [[1.18, 2.74], [L + .74, .74]], [[.14, 3.05], [-1.02, 2.30]], [[-1.02, 2.30], [-L + .05, .60]]]) k.add(tube([[a[0], Y + a[1], 0], [b[0], Y + b[1], 0]], .007), { c: 3, g: 1, w: 2.4 }); for (const x of [.14, 1.18, -1.02]) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = x - .24 + i * .13, p = hull((q / (2 * L)) + .5, 1); k.add(tube([[q, Y + p[1], s * p[2]], [x, Y + (x === .14 ? 1.68 : x > 1 ? 1.54 : 1.60), s * .02]], .006), { c: 3, g: 1, w: 2.0 }) }
      // pennant
      k.add({ uv: [.62, .16], a: 1, f: (u, v) => [.16 + u * .62, Y + 3.10 + (v - .5) * .17 * (1 - .75 * u), 0] }, { c: 1, g: 2, n: 150 });
      const M = 8300, S = k.points(M), W = [], n = N - M - 520, R = 3.80; // the sea: a disc of beads that ride the same waves
      for (let i = 0; i < n; i++) { const r = R * sqrt((i + .5) / n), a = i * 2.39996; W.push([r * cos(a) * 1.18, FLOOR, r * sin(a), 7, 3, 1]) }
      // the mainsail carries the page's question mark
      for (const p of S) if (p[4] === 5) { const x = (p[2] * cb - (p[0] - 1.18) * sb) / .83, y = (p[1] - Y - 1.15) / .51, r = Math.hypot(x, y - .30), a = Math.atan2(y - .30, x); p[4] = 1; if ((abs(r - .36) < .115 && (a > -.95 || a < -2.95)) || (abs(x) < .115 && y < .02 && y > -.36) || Math.hypot(x, y + .66) < .15) p[3] = 1 }
      const P = [...light(S, { dense: 5, cell: .105 }), ...W]; for (let i = 0; i < 520; i++) P.push([(rnd() - .5) * 2, FLOOR, (rnd() - .5) * 2, 9, 4, 1]);
      P.sort((a, b) => key(a) - key(b)); return pack(P, [-1.50, Y + .74, 0, 1], .0230);
    },
    // a space station. Colours: 0 white hull, 1 burgundy, 2 solar cells, 3 gold, 4 steel, 5 warm windows, 6 cool lights, 7 dark, 8 radiators, 9 red beacons
    // groups: 1 wings that turn to the sun, 3 the new module, 4 tether, 5 robot arm
    station() {
      const k = new Kit(), Y = .34, B = -.26, H2 = PI / 2, X = 3.0, q = .075;
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(tube([[-X, Y + a * q, b * q], [0, Y + a * q, b * q], [X, Y + a * q, b * q]], .012), { c: 4, n: 150 });
      for (let i = 0; i < 24; i++) { const h = X / 24, x = -X + (2 * i + 1) * h, s = i % 2 ? 1 : -1; k.add(tube([[x - h, Y - s * q, q], [x + h, Y + s * q, q]], .006), { c: 4, n: 7 }).add(tube([[x - h, Y + q, -s * q], [x + h, Y + q, s * q]], .006), { c: 4, n: 7 }) }
      for (const x of [-2.25, -1.22, 1.22, 2.25]) k.add(box(.30, .23, .23), { at: [x, Y, 0], c: 0, w: 1.1 }).add(box(.31, .05, .24), { at: [x, Y - .02, 0], c: 3, w: 1.1 });
      for (const x of [-2.74, -1.74, 1.74, 2.74]) for (const s of [-1, 1]) {
        k.add(tube([[x, Y + s * .08, 0], [x, Y + s * 1.96, 0]], .012), { c: 3, g: 1, n: 46 });
        for (const e of [-1, 1]) for (let i = 0; i < 8; i++) { const y = .24 + i * .215; k.add(rect(.33, .175), { at: [x + e * .20, Y + s * (y + .088), 0], c: 2, g: 1, w: 1.7 }).add(rect(.35, .02), { at: [x + e * .20, Y + s * (y + .196), 0], c: 3, g: 1, n: 9 }) }
      }
      // pressurised modules along the middle
      const ring = (x, r, c = 3, g = 0) => k.add(tor(r, .020), { at: [x, B, 0], ry: H2, c, g, w: 1.8 });
      k.add(sph(.25), { at: [0, B, 0], w: .9 }).add(cyl(.205, .94), { at: [.69, B, 0], rz: H2 }).add(cyl(.211, .12), { at: [.52, B, 0], rz: H2, c: 1, w: 1.3 }).add(cyl(.205, .66), { at: [-.55, B, 0], rz: H2 }).add(cyl(.211, .07), { at: [-.40, B, 0], rz: H2, c: 1, w: 1.3 });
      ring(.23, .215); ring(1.15, .215); ring(-.23, .215); ring(-.88, .205); k.add(disc(.18), { at: [-.90, B, 0], rz: H2, c: 7, w: 1.2 }).add(tor(.15, .012), { at: [-.915, B, 0], ry: H2, c: 6, n: 46 });
      k.add(sph(.20), { at: [1.33, B, 0], w: .8 }).add(cyl(.20, .30, .11), { at: [1.68, B, 0], rz: -H2, c: 0 }).add(cyl(.165, .22), { at: [1.93, B, 0], rz: H2, c: 4, w: 1.2 }); for (const s of [-1, 1]) k.add(rect(.16, .46), { at: [1.93, B + s * .42, 0], c: 2, w: 1.7 });
      k.add(cyl(.185, .72), { at: [0, B, .58], rx: H2 }).add(cyl(.191, .09), { at: [0, B, .44], rx: H2, c: 1, w: 1.3 }).add(tor(.192, .020), { at: [0, B, .94], c: 3, w: 1.8 }).add(disc(.17), { at: [0, B, .955], rx: H2, c: 7, w: 1.2 }).add(tor(.10, .012), { at: [0, B, .97], c: 6, n: 36 });
      k.add(cyl(.165, .42), { at: [0, B - .43, 0] }).add(cyl(.10, .15, .175), { at: [0, B - .72, 0], c: 7 }).add(tor(.17, .018), { at: [0, B - .64, 0], rx: H2, c: 3, w: 1.8 }); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; k.add(sph(.030), { at: [.145 * cos(a), B - .71, .145 * sin(a)], c: 5, n: 7 }) }
      for (let i = 0; i < 5; i++) k.add(sph(.026), { at: [.74 + i * .085, B + .05, .200], c: 5, n: 5 }); for (let i = 0; i < 3; i++) k.add(sph(.026), { at: [-.52 - i * .10, B + .05, .200], c: 5, n: 5 }); for (let i = 0; i < 3; i++) k.add(sph(.026), { at: [.186, B + .02, .58 + i * .11], c: 5, n: 5 });
      k.add(cyl(.05, .30), { at: [0, .13, 0], c: 4, w: 1.4 });
      for (const x of [-.60, .60]) { for (let i = 0; i < 4; i++) k.add(rect(.40, .25), { at: [x, Y + .30 + i * .27, -.10 - (i % 2) * .05], rx: i % 2 ? -.16 : .16, c: 8, w: 1.15 }); k.add(tube([[x, Y + .06, -.06], [x, Y + 1.26, -.12]], .012), { c: 4, n: 34 }) }
      k.add({ fib: 1, a: .13, f: (u, v) => { const r = .20 * sqrt(v), t = TAU * u; return [r * cos(t), r * sin(t), 1.9 * r * r] } }, { at: [.02, Y + .44, .14], rx: -.5, ry: -.5, c: 0, w: 1.6 }).add(tube([[.02, Y + .06, .05], [.02, Y + .40, .12]], .010), { c: 4, n: 14 }).add(sph(.025), { at: [.0, Y + .49, .25], c: 5, n: 5 });
      // the new module, and the arm that brings it in
      k.add(cyl(.19, .66), { at: [-1.27, B, 0], rz: H2, c: 1, g: 3, w: 1.15 }).add(cyl(.197, .08), { at: [-1.14, B, 0], rz: H2, c: 0, g: 3, w: 1.3 }).add(cyl(.197, .08), { at: [-1.40, B, 0], rz: H2, c: 0, g: 3, w: 1.3 }); ring(-.945, .195, 3, 3); ring(-1.60, .195, 3, 3); k.add(disc(.185), { at: [-1.61, B, 0], rz: H2, c: 0, g: 3 }).add(tor(.10, .012), { at: [-1.625, B, 0], ry: H2, c: 6, g: 3, n: 34 }); for (let i = 0; i < 3; i++) k.add(sph(.026), { at: [-1.19 - i * .08, B + .05, .188], c: 5, g: 3, n: 5 });
      k.add(tube([[-.50, Y + .02, .14], [-.72, Y + .40, .30], [-.98, Y + .42, .36], [-1.20, Y - .02, .30], [-1.27, B + .20, .08]], .020), { c: 8, g: 5, n: 120 }).add(sph(.045), { at: [-.50, Y + .02, .14], c: 3, n: 16 });
      k.add(tube([[-.05, B - .10, .96], [-.22, B - .42, 1.20], [-.48, B - .36, 1.30], [-.74, B - .56, 1.25]], .004), { c: 8, g: 4, n: 44 });
      for (const [x, c] of [[-X - .03, 9], [X + .03, 6]]) k.add(sph(.03), { at: [x, Y, 0], c, n: 7 });
      return bake(k.points(), [-.74, B - .58, 1.25, 4], { dense: 5, cell: .085, sz: .0212 });
    },
    // identical race cars on the grid. Colours: 0 white, 1 burgundy, 2 gold, 3 tyre, 4 rim, 5 carbon, 6 tyre stripe, 7 rain light, 12 start lights, 13 sparks, 14 gantry
    // the two cars behind are colours 8 to 11, group 3: at speed their beads become the requests
    race() {
      const e2 = (x, e) => Math.sign(x) * Math.pow(abs(x), 2 / e);
      // cross-sections [x, height, half width, half height, sideways] joined smoothly
      const loft = (S, e = 2.6) => {
        const n = S.length - 1, C = [], g = i => S[min(n, max(0, i))]; for (let i = 0; i < n; i++) for (let j = 0; j < 12; j++) { const f = j / 12, p = g(i - 1), q = g(i), r = g(i + 1), t = g(i + 2); C.push([0, 1, 2, 3, 4].map(m => .5 * (2 * (q[m] || 0) + ((r[m] || 0) - (p[m] || 0)) * f + (2 * (p[m] || 0) - 5 * (q[m] || 0) + 4 * (r[m] || 0) - (t[m] || 0)) * f * f + (3 * (q[m] || 0) - (p[m] || 0) - 3 * (r[m] || 0) + (t[m] || 0)) * f * f * f))) } C.push([0, 1, 2, 3, 4].map(m => S[n][m] || 0));
        const L = abs(S[n][0] - S[0][0]), P = C.reduce((s, c) => s + 3.5 * (c[2] + c[3]), 0) / C.length;
        return { uv: [L, P], a: L * P, f: (u, v) => { const x = S[0][0] + (S[n][0] - S[0][0]) * u; let i = 1; while (i < C.length - 1 && abs(C[i][0] - S[0][0]) < abs(x - S[0][0])) i++; const p = C[i - 1], q = C[i], t = min(1, max(0, (x - p[0]) / ((q[0] - p[0]) || 1))), m = k => p[k] + (q[k] - p[k]) * t, a = TAU * v; return [x, FLOOR + m(1) + m(3) * e2(sin(a), e), m(4) + m(2) * e2(cos(a), e)] } };
      };
      const car = lite => {
        const k = new Kit(), Q = lite ? [8, 9, 9, 10, 8, 10, 9, 9] : [0, 1, 2, 3, 4, 5, 6, 7], g = lite ? 3 : 0, A = (s, c, o = {}) => k.add(s, Object.assign({ g }, o, { c: Q[c], g: lite ? 3 : o.g || 0 }));
        A(loft([[2.50, .27, .07, .045], [2.30, .30, .115, .075], [1.75, .37, .17, .115], [1.15, .44, .235, .165], [.70, .475, .30, .205]], 2.8), 0, { w: 1.25 });
        A(loft([[.70, .475, .30, .205], [.25, .47, .355, .215], [-.35, .47, .36, .22]], 3.2), 0, { w: 1.1 });
        for (const s of [-1, 1]) A(loft([[.62, .37, .10, .16, s * .48], [.50, .38, .20, .215, s * .50], [.05, .37, .225, .215, s * .50], [-.55, .34, .20, .19, s * .44], [-1.15, .29, .13, .14, s * .30], [-1.60, .26, .07, .10, s * .18]], 3.4), 0, { w: s > 0 ? 1.15 : .6 });
        A(loft([[-.12, .83, .085, .13], [-.30, .80, .125, .17], [-.80, .68, .15, .20], [-1.40, .54, .11, .17], [-1.95, .44, .07, .11]], 2.4), 1, { w: 1.25 });
        A({ uv: [1.35, .30], a: .32, f: (u, v) => { const x = -.55 - 1.35 * u, y0 = .86 - .30 * u - .10 * u * u; return [x, FLOOR + y0 + (.99 - y0) * v * (1 - .18 * u), 0] } }, 0, { w: 1.7 });
        A(rect(2.75, 1.34), 5, { at: [-.40, FLOOR + .10, 0], rx: PI / 2, w: .42 }); for (const s of [-1, 1]) A(tube([[1.0, FLOOR + .12, s * .60], [-.4, FLOOR + .12, s * .69], [-1.35, FLOOR + .12, s * .66]], .016), 2, { n: lite ? 18 : 52 });
        // wings
        for (let i = 0; i < 4; i++) A({ uv: [1.86, .13], a: 1.86 * .13, f: (u, v) => { const z = (u - .5) * 1.86, q = abs(z) / .93; return [2.68 - i * .125 - .115 * v - .10 * q * q, FLOOR + .10 + i * .042 + .050 * v + .035 * i * q * q, z] } }, i === 1 ? 2 : i % 2 ? 0 : 1, { w: 1.7 });
        for (const s of [-1, 1]) A(rect(.52, .24), 1, { at: [2.37, FLOOR + .20, s * .935], w: 1.7 });
        A({ uv: [1.22, .32], a: .42, f: (u, v) => [-1.95 - .34 * v, FLOOR + .985 + .10 * v * v, (u - .5) * 1.22] }, 1, { w: 1.7 }); A({ uv: [1.22, .18], a: .24, f: (u, v) => [-2.24 - .15 * v, FLOOR + 1.115 + .13 * v, (u - .5) * 1.22] }, 0, { w: 1.8 }); A({ uv: [.9, .2], a: .2, f: (u, v) => [-1.98 - .2 * v, FLOOR + .52 + .07 * v, (u - .5) * .9] }, 5, { w: 1.4 });
        for (const s of [-1, 1]) A({ uv: [.52, .70], a: .40, f: (u, v) => [-1.90 - .52 * u + (1 - v) * .10 * u, FLOOR + .54 + .71 * v, s * (.615 - .06 * (1 - v))] }, 0, { w: 1.6 }); A(tube([[-1.86, FLOOR + .46, 0], [-2.02, FLOOR + .74, 0], [-2.10, FLOOR + .98, 0]], .022), 5, { w: 1.6 });
        // screen, mirrors, cockpit rim, suspension
        A({ uv: [.55, .12], a: .07, f: (u, v) => { const t = (u - .5) * 2.5; return [.10 + (.40 - .06 * v) * cos(t), FLOOR + .69 + .11 * v, (.225 - .02 * v) * sin(t)] } }, 6, { w: 1.7 });
        A({ uv: [1.9, .10], a: .19, f: (u, v) => { const t = TAU * u, p = TAU * v; return [.10 + (.37 + .022 * cos(p)) * cos(t), FLOOR + .69 + .022 * sin(p), (.205 + .022 * cos(p)) * sin(t)] } }, 5, { w: 1.7 });
        for (const s of [-1, 1]) { A(box(.07, .075, .17), 1, { at: [.52, FLOOR + .74, s * .50], w: 1.7 }); A(tube([[.50, FLOOR + .62, s * .30], [.52, FLOOR + .72, s * .42]], .010), 5, { n: lite ? 3 : 8 });
          for (const [x0, y0, z0, x1, y1] of [[1.40, .50, .20, 1.62, .47], [1.92, .45, .15, 1.68, .47], [1.36, .36, .20, 1.62, .27], [1.95, .31, .14, 1.68, .27], [-1.35, .52, .11, -1.62, .50], [-1.92, .48, .08, -1.68, .50], [-1.32, .30, .14, -1.62, .28], [-1.94, .30, .08, -1.68, .28]]) A(tube([[x0, FLOOR + y0, s * z0], [x1, FLOOR + y1, s * .66]], .013), 5, { n: lite ? 6 : 18 }) }
        // wheels
        for (const [x, R, W, gr] of [[1.65, .36, .31, 1], [-1.65, .385, .41, 2]]) for (const s of [-1, 1]) { const y = FLOOR + R, z = s * (x > 0 ? .81 : .80), w = s > 0 ? 1.25 : .7;
          A({ uv: [TAU * R, 2 * W + .3], a: TAU * R * (W + .26), f: (u, v) => { const t = TAU * u, a = TAU * v, r = (R + .205) / 2 + (R - .205) / 2 * e2(cos(a), 5); return [x + r * cos(t), y + r * sin(t), z + W / 2 * e2(sin(a), 5)] } }, 3, { g: gr, w });
          A(tor(.285, .011), 6, { at: [x, y, z + s * (W / 2 + .004)], g: gr, n: lite ? 20 : 74 });
          for (let i = 0; i < 9; i++) { const a = i * TAU / 9; A(tube([[x + .05 * cos(a), y + .05 * sin(a), z + s * (W / 2 - .03)], [x + .195 * cos(a + .22), y + .195 * sin(a + .22), z + s * (W / 2 - .07)]], .013), 4, { g: gr, n: lite ? 3 : 10 }) } A(tor(.20, .014), 4, { at: [x, y, z + s * (W / 2 - .04)], g: gr, n: lite ? 14 : 48 }).add(sph(.045), { at: [x, y, z + s * (W / 2 - .01)], c: Q[2], g: lite ? 3 : gr, n: lite ? 5 : 16 }) }
        A(sph(.05, .07, .05), 7, { at: [-2.13, FLOOR + .36, 0], n: lite ? 5 : 22 });
        return k;
      };
      const coat = (P, w, b, gd) => { for (const p of P) { if (p[3] !== w) continue; const x = p[0], y = p[1] - FLOOR, z = abs(p[2]), d = x + .20 - (y - .30) * 1.1; if (x < .66 && z > .27 && y < .62) { if (d < -.04) p[3] = b; else if (d < .05) p[3] = gd } else if (x > .60 && x < 2.42 && z < .055 && y > .30) p[3] = b; else if (x >= 2.18 && x < 2.55 && z < .16 && y > .2) p[3] = b } return P };
      const M = car(0).points(7400); coat(M, 0, 1, 2); light(M, { dense: 8, cell: .10 });
      const O = coat(car(1).points(2700), 8, 9, 9); light(O, { dense: 4, cell: .12 }); const P = M; let id = 1000; // the number of a request, so each can keep its place in the stream
      for (const [dx, dz] of [[-3.9, -2.35], [-7.6, 0]]) for (const p of O) P.push([p[0] + dx, p[1], p[2] + dz, p[3], id++, p[5]]);
      const s = new Kit(), gx = 3.3, gz = -8.9, gy = FLOOR + 3.62, q = .07; // the start lights hang from a boom that reaches out from the stand
      for (const a of [-1, 1]) for (const b of [-1, 1]) s.add(tube([[gx + a * q, gy + b * q, gz], [gx + a * q, gy + b * q, 1.5]], .012), { c: 14, g: 5, n: 155 });
      for (let i = 0; i < 34; i++) { const z0 = gz + i * .30, t = i % 2 ? 1 : -1; s.add(tube([[gx + q, gy - t * q, z0], [gx + q, gy + t * q, z0 + .30]], .008), { c: 14, g: 5, n: 6 }) }
      for (let i = 0; i < 5; i++) s.add(box(.10, .36, .32), { at: [gx, FLOOR + 3.28, -1.5 + i * .56], c: 5, g: 5, w: 1 });
      P.push(...light(s.points(1000), { flat: 1 })); for (let i = 0; i < 5; i++) for (let j = 0; j < 22; j++) { const r = .105 * sqrt((j + .5) / 22), a = j * 2.39996; P.push([gx + .075, FLOOR + 3.28 + r * sin(a), -1.5 + i * .56 + r * cos(a), 12, 20 + i, .98]) }
      while (P.length < N) P.push([rnd(), rnd(), rnd(), 13, 6, .98]); P.length = N; P.sort((a, b) => key(a) - key(b)); return pack(P, [.12, FLOOR + .84, 0], .0258);
    },
    // tutorial views, one bead per 174: 1.3M, 582K, 299K, 261K
    // four towers for four tutorials. Same footprint, and the beads are shared out by views (1.3M, 582K, 299K, 261K), so one bead is about 174 views
    // colours: 0 glass, 1 steel, 2 warm window, 3 cool window, 4 pink neon, 5 blue neon, 6 beacon
    towers() {
      const V = [1300, 582, 299, 261], sum = V.reduce((a, b) => a + b), X = [-1.98, -.66, .66, 1.98], s = .0365, A = .315, P = []; let used = 0, top = 0; const tops = [];
      V.forEach((v, k) => {
        let n = k === 3 ? N - used : round(N * v / sum), j = 0; used += n; const total = n, spire = k ? 0 : 46, rows = Math.ceil((n - spire) / (8 * A / s)); n -= spire;
        while (n > 0) {
          const y = FLOOR + .02 + j * s, h = j / rows, a = k === 0 ? A * (h > .93 ? .56 : h > .80 ? .80 : 1) : k === 1 ? A * (h > .88 ? .74 : 1) : A, m = max(1, round(8 * a / s / 4)), belt = j % 17 === 16, crown = j >= rows - 1 && k > 0, wall = 4 * m;
          for (let i = 0; i < wall && n > 0; i++, n--) {
            const f = floor(i / m), e = i % m, u = -a + 2 * a * e / m, q = [[u, a], [a, -u], [-u, -a], [-a, u]][f], cell = floor((e - 1) / 2), pane = Math.sin(cell * 12.99 + floor(j / 2) * 78.23 + f * 37.7 + k * 9.1) * 43758.55, r = pane - floor(pane), fin = e % 3 === 0;
            let c = 0; if (j < 2) c = k % 2 ? 5 : 4; else if (e === 0) c = 1; else if (belt || crown) c = k % 2 ? 5 : 4;
            else if (k === 0) { const w = j % 34, d = abs((e / m) - (w / 34)), d2 = abs((e / m) - (1 - w / 34)); if (min(d, d2) < .035) c = 1; else if (j % 2 && r < .36) c = r < .25 ? 2 : 3 }
            else if (k === 1) c = j % 3 === 0 ? 1 : r < .42 ? (r < .16 ? 3 : 2) : 0; else if (k === 2) c = fin ? 1 : r < .44 ? 2 : 0; else c = j % 2 && r < .50 ? (r < .30 ? 3 : 2) : 0;
            P.push([X[k] + q[0], y, q[1], c, 1 + k, .92 - .30 * (f === 1 ? .6 : f === 3 ? .25 : f === 2 ? 1 : 0) - (c === 0 ? .08 : 0)]);
          }
          j++;
        }
        const y1 = FLOOR + .02 + j * s; tops.push(y1); if (!k) { for (let i = 0; i < spire; i++) P.push([X[0], y1 + i * .0135, 0, i % 9 === 8 ? 4 : 1, 1, .95]); top = y1 + spire * .0135 }
      });
      const o = pack(P.sort((a, b) => key(a) - key(b)), [X[0], top + .12, 0, 1], .0196); o.tops = tops; return o;
    },
    stars() {
      const P = [], n = [.52, .74, .42], m = Math.hypot(...n), nb = n.map(x => x / m);
      while (P.length < N) {
        const band = rnd() < .62; let az = (rnd() - .5) * 2.1, el = .015 + Math.pow(rnd(), .85) * 1.15, d = [sin(az) * cos(el), sin(el), -cos(az) * cos(el)];
        const q = d[0] * nb[0] + d[1] * nb[1] + d[2] * nb[2]; if (band && rnd() > Math.exp(-q * q * 42)) continue;
        P.push([d[0] * 60, d[1] * 60, d[2] * 60, floor(rnd() * 4), 0]);
      }
      const tall = upright(), A = tall ? .13 : .2, V = tall ? .74 : .36;
      return bake(P, [sin(A) * cos(V) * 60, sin(V) * 60, -cos(A) * cos(V) * 60], { flat: true, sz: .1 });
    }
  };
  return { get, make, rnd, road, coast, tall: upright, ink };
})();
