/* The stage. One canvas sits behind the page; scrolling turns 14,000 beads from one sculpture into the next.
   Text stays in the HTML. Colours and camera angles for each beat are in LOOKS and FORMS below. */
{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const Music = typeof Sound === 'undefined' ? null : Sound, root = document.documentElement, canvas = $('#gl'), sheet = $('#resume'), ending = $('#contact'), beats = $$('.beat');
const sculptorURL = new URL('sculptor.js', document.currentScript.src);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(pointer: fine)').matches, PHONE = matchMedia('(max-width:1100px) and (max-aspect-ratio:1/1)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const unit = v => { const m = Math.hypot(...v); return v.map(x => x / m) };

// ---- the light of the day, sunrise to blue hour ----
const LOOKS = {
  dawn:    { world: 'lake', top: '#8a6bb4', hor: '#ffab74', flo: '#9a4a44', key: '#fff0dc', keyk: 1.16, amb: 1.14, sun: '#ffd27a', dir: [0, .085, -1], r: .15, cloud: 0, sh: .6, rip: .05, ray: .40, rim: '#ffab4a', rimk: 1.15, tint: '#fff0c8', shade: ['#2b0d1c', .46], ui: 'light' },
  arena:   { world: 'arena', top: '#2a1034', hor: '#ff9a62', flo: '#3a1024', key: '#fff0da', keyk: 1.06, amb: .60, sun: '#ffd08a', dir: [-.42, .50, -1], r: 0, sh: .9, rim: '#ffb765', rimk: .62, tint: '#2a0716', shade: ['#0e0310', .62], bar: .62, barc: '#12040f', ui: 'light' },
  atlas:   { world: 'atlas', top: '#3a0a1c', hor: '#ffe0bd', flo: '#7a2236', key: '#fff2dc', keyk: 1.12, amb: .96, sun: '#ffcf8a', dir: [-.42, .62, -1], r: 0, sh: .95, dof: .62, rim: '#ffb46a', rimk: .42, bar: .55, barc: '#2a0512', tint: '#3c0716', ui: 'light' },
  ink:     { top: '#e6dfd2', hor: '#f3ede1', flo: '#d9d1c3', key: '#ffffff', sun: '#c4122b', dir: [0, .124, -1], r: .160, cloud: 0, sh: .46, world: 'ink', tint: '#fffaf0', ui: 'ink' },
  royal:   { top: '#5a1a26', hor: '#dba99e', flo: '#a0625a', key: '#fff3e4', sun: '#c22a48', dir: [0, -.3, -1], r: 0, cloud: 0, sh: .62, world: 'hall', tint: '#3c0716', bar: .82, barc: '#170107', ui: 'light' },
  class:   { world: 'class', top: '#f1dcb8', hor: '#ffe8c4', flo: '#8a5a36', key: '#fff0d4', sun: '#ffe2ae', dir: [-.8, .3, -1], r: 0, sh: .6, rim: '#ffd08a', rimk: .35, tint: '#20342e', ui: 'light', nav: 'ink' },
  pass:    { world: 'pass', top: '#5f78c4', hor: '#ffd2ac', flo: '#8a6f5e', key: '#ffe9cc', sun: '#ffd6a0', dir: [-.9, .28, -1], r: 0, sh: .8, rim: '#ffb46a', rimk: .55, tint: '#ffffff', ui: 'ink', tall: { ui: 'light', shade: ['#17120f', .58] } },
  storm:   { world: 'storm', top: '#4f6f7c', hor: '#b9cbbd', flo: '#1c3d46', key: '#e9f4f4', sun: '#dfe9d8', dir: [-.3, .1, -1], r: 0, sh: 0, rim: '#bfe4ea', rimk: .55, tint: '#12323b', shade: ['#17353d', .40], bar: .34, barc: '#12323b', ui: 'light' },
  orbit:   { world: 'orbit', top: '#0b1430', hor: '#c9dcf6', flo: '#3f78c8', key: '#fff6ea', keyk: 1.18, sun: '#fff1da', dir: [-.9, .2, -1], r: 0, sh: 0, amb: .42, rim: '#6fb4ff', rimk: .50, tint: '#0a1530', ui: 'light' },
  track:   { world: 'track', top: '#0a1226', hor: '#8fa3c8', flo: '#2a3040', key: '#f4f8ff', keyk: 1.30, sun: '#ffffff', dir: [-.3, .5, -1], r: 0, sh: .9, amb: .66, rim: '#cfe2ff', rimk: .22, bar: .74, barc: '#070b14', tint: '#0a1020', shade: ['#04060c', .62], ui: 'light' },
  city:    { world: 'city', top: '#14235e', hor: '#a86a92', flo: '#1a2148', key: '#dfe6ff', keyk: .82, sun: '#ffffff', dir: [-.3, .5, -1], r: 0, sh: .6, amb: .50, rip: .055, rim: '#ff7fae', rimk: .50, bar: .35, barc: '#0b1440', tint: '#0e1740', shade: ['#070c28', .42], ui: 'light' },
  beach:   { world: 'beach', top: '#6f8fb4', hor: '#ffd9b0', flo: '#c08a5c', key: '#fff0da', sun: '#ffd9a0', dir: [-.25, .04, -1], r: .05, sh: .8, rip: .03, ray: .30, rim: '#ffb070', rimk: .75, tint: '#fff1e2', shade: ['#ffe6cc', .46], ui: 'ink' },
gorge:   { world: 'gorge', top: '#a9c0dc', hor: '#ffe6cc', flo: '#a86458', key: '#fff2dc', keyk: 1.10, amb: .98, sun: '#fff0cc', dir: [.02, .115, -1], r: .062, sh: .85, rim: '#ffc27a', rimk: .50, tint: '#fff4e6', shade: ['#fff0e4', .78], bar: .66, barc: '#f7e2d8', ui: 'ink' },
  night:   { world: 'night', top: '#02040c', hor: '#12305c', flo: '#050b1a', key: '#ffffff', sun: '#000000', dir: [0, -1, 0], r: 0, cloud: 0, sh: 0, tint: '#050b1a', ui: 'light' }
};
for (const l of Object.values(LOOKS)) { l.amb = l.amb === undefined ? 1 : l.amb; l.rim = l.rim || '#000000'; for (const k of ['top', 'hor', 'flo', 'key', 'sun', 'tint', 'rim']) l[k] = hex(l[k]); l.rim = l.rim.map(x => x * (l.rimk || 1)); l.key = l.key.map(x => x * (l.keyk || 1)); for (const q of [l, l.tall]) if (q && q.shade) q.shade = [...hex(q.shade[0]), q.shade[1]]; l.dir = unit(l.dir); l.barc = hex(l.barc || '#6bbdf2'); l.world = l.world || 'day' }
// lettering: k 0 lacquer, 1 metal, 2 chalk, 3 brush, 4 neon, 5 ice, 6 sand, 7 starlight; a, b, c its colours; sd a soft shadow behind it
const TYPES = {
  dawn: { k: 1, a: '#6b2a1c', b: '#ffcf96', c: '#fffdf6', sd: ['#1a0510', .60] }, arena: { k: 1, a: '#5a2208', b: '#e8a850', c: '#fff4d6', sd: ['#0a0210', .62] }, sea: { k: 0, a: '#0b2c4a', b: '#8fe0ff', sd: ['#ffffff', 0] }, ink: { k: 3, a: '#14100f' },
  class: { k: 2, a: '#f8f4e8' }, city: { k: 4, a: '#ff3f7a', b: '#ff9ac0' }, track: { k: 1, a: '#20242e', b: '#aab6c8', c: '#ffffff', sd: ['#020306', .6] }, orbit: { k: 1, a: '#1b2740', b: '#9db4d6', c: '#ffffff', sd: ['#02050c', .55] }, storm: { k: 1, a: '#0d2a33', b: '#8fb3ba', c: '#ffffff', sd: ['#04161b', .60] }, beach: { k: 0, a: '#6d1030', b: '#ffb27a', sd: ['#ffe9d2', .50] }, gorge: { k: 0, a: '#6a0a24', b: '#e8a052', sd: ['#fff1e2', .55] }, pass: { k: 0, a: '#1c2148', b: '#ffb06a', sd: ['#ffe6d2', .45] }, passTall: { k: 0, a: '#fff0dc', b: '#ff9a4a', sd: ['#120c08', .55] }, sheet: { k: 0, a: '#7d0e2a', b: '#f2a65a' }, foil: { k: 1, a: '#4a0616', b: '#a81738', c: '#f0a878' }, atlas: { k: 1, a: '#5a2208', b: '#e0a04a', c: '#fff0c8' }, royal: { k: 1, a: '#4a1608', b: '#dfa13a', c: '#fff3cf', sd: ['#140003', .55] }, night: { k: 7, a: '#ffffff', b: '#9fc4ff', sd: ['#020612', .5] }, day: { k: 0, a: '#0b2c4a', b: '#8fe0ff' }
};
for (const t of Object.values(TYPES)) { for (const k of ['a', 'b', 'c']) t[k] = hex(t[k] || '#ffffff'); t.sd = t.sd ? [...hex(t.sd[0]), t.sd[1]] : [0, 0, 0, 0] }
const RED = '#f22d18', W = '#fffaf0', INK = '#2a1408';
// k: motion in the SIM shader, fit: width and height to frame, cy: centre height, red: size of the red bead, pal: colours, metal, camera yaw and pitch
const FORMS = {
  why:     { k: 1, pitch: -.095, fit: [5.6, 3.0], cy: .1, red: .22, pal: [W] },
  kyon:    { k: 1, fit: [5.9, 3.0], cy: .1, red: .22, pal: [W] },
  crowd:   { k: 2, fit: [8.8, 4.9], cy: -.75, red: .13, pal: ['#fff3e0', '#ffbe5c', '#ff7a84', '#8fd2ff'], mat: { 1: -.13, 2: -.16, 3: -.16 }, refl: [.34, 1.6], yaw: 0, pitch: .40 },
  desk:    { k: 3, fit: [6.1, 4.5], cy: FLOOR + 1.85, red: .32, pal: ['#fff8ea', '#74401d', '#b06a34', '#1a2531', '#cdd6dc', '#ffc24a', '#7fd8ff', '#8c1230', '#2c7a66', '#b9602a'], mat: { 4: 1, 5: -.12, 6: -.28 }, yaw: -.10, pitch: .15, ss: 5.6, refl: [.20, 2.6] },
  bike:    { k: 4, fit: [6.3, 4.1], cy: FLOOR + 1.62, red: .19, pal: ['#ffffff', '#141b24', '#124f80', '#7b4320', '#ffd65a', '#9c1433', '#f6f1e6', '#2c8a4c', '#2c68c8', '#f4b32a', '#3b2a20', '#f6e6c6', '#ff3a22', '#3d434b', '#fff0c2'], mat: { 0: 1, 12: -.7, 14: -1 }, yaw: .40, pitch: -.012, ss: 5.4, refl: [0, 3] },
  map:     { k: 17, fit: [5.7, 5.7], cy: FLOOR + .1, red: .082, pal: ['#f6e6c8', '#ecc88c', '#d9a052', '#fffdf8', '#f6dcd2', '#dd9a98', '#fffaf0', '#a81230', '#ffffff', '#13202c', '#12507e', '#a8693c', '#f3b645', '#1f7a4e', '#e00d26'], mat: { 1: 1.85, 2: 1.9, 8: 1, 12: 1.9, 14: -.22 }, yaw: .16, pitch: .80, ss: 4.6 },
  pad:     { k: 21, fit: [6.1, 4.2], cy: .1, red: .125, pal: ['#fffaf0', '#1c2027'], yaw: -.30, pitch: -.045 },
  duel:    { k: 22, fit: [5.9, 4.9], cy: FLOOR + 2.12, red: .16, pal: ['#eef2f6', '#2b2f37', '#4a4f59', '#191c22', '#d99527', '#ffffff'], metal: 1, yaw: -.12, pitch: -.05, ss: 5 },
  pawns:   { k: 18, fit: [5.6, 2.9], cy: FLOOR + .55, red: .15, pal: ['#fff6e8', '#8c1230'], yaw: .34, pitch: .26, ss: 4.4, refl: [.42, 1.1] },
  queen:   { k: 19, fit: [2.6, 3.05], cy: FLOOR + 1.06, red: .15, pal: ['#fff6e8', '#8c1230', '#e9c993'], yaw: .30, pitch: .13, ss: 2.8, refl: [.42, 1.1] },
  tree:    { k: 20, fill: 1, T: .46, fit: [6.4, 5.0], cy: FLOOR + 2.25, red: .130, pal: ['#c79a66', '#fffaf2', '#f0b03c', '#b3173a', '#c08e5a', '#e6a22e', '#fff6e8', '#9c1236', '#d99a3a'], mat: { 5: 1.95, 8: 1.86 }, yaw: -.10, pitch: -.12, ss: 8.0, refl: [.34, .9] },
  bridge:  { k: 23, fill: 1, alt: 'arch', T: .40, fit: [11.0, 6.6], cy: FLOOR + 1.75, red: .150, pal: ['#fff3e0', '#e2a336', '#9c1030', '#b3122c', '#ffffff', '#e6cfae', '#f2b43c', '#c2224a', '#2f6f8f', '#fff3e0', '#e9b48a'], mat: { 1: 1.88 }, yaw: -.42, pitch: .10, ss: 8.4, refl: [0, 3] },
  arch:    { k: 24, fit: [1, 1], cy: 0, red: .150, pal: ['#fff6e8', '#e2a336', '#9c1030', '#b3122c', '#ffffff', '#e6cfae', '#f2b43c', '#c2224a', '#2f6f8f', '#fff3e0', '#e9b48a'], mat: { 1: 1.88 } },
  fort:    { k: 6, fit: [5.3, 4.1], cy: FLOOR + 1.62, red: .19, pal: ['#eec184', '#dca763', '#bd8344', '#6e4523', '#c3203c', '#ffffff'], pal2: ['#fdf4e6', '#8f1534', '#e0a83c', '#35101a', '#c3203c', '#ffffff'], mat2: { 2: 1.8, 1: 0 }, yaw: .30, pitch: .105, ss: 4.8, refl: [.34, 1.2] },
  ship:    { k: 7, fit: [6.0, 4.9], cy: FLOOR + 2.10, red: .13, pal: ['#fff8ec', '#9c1636', '#8a4a24', '#3a2118', '#e2a63c', '#ffc873', '#0b3a48', '#12505c', '#7fbfc0', '#f2fbfa'], mat: { 4: 1.7, 5: -.6 }, yaw: .44, pitch: .070, refl: [0, 3], ss: 7 },
  station: { k: 8, fit: [7.3, 4.7], tall: { yaw: -.98, fit: [5.5, 4.4] }, cy: .16, red: .115, pal: ['#f6f3ec', '#9a1436', '#16277c', '#e8a93f', '#cdd6e0', '#ffd08a', '#a6e0ff', '#1d222b', '#ffffff', '#ff4a2a'], mat: { 2: 1.62, 3: 1.85, 4: 1, 5: -.42, 6: -.34, 9: -.9 }, yaw: -.56, pitch: .15, refl: [0, 3] },
  race:    { k: 12, streak: 1, fit: [6.4, 4.5], tall: { fit: [5.0, 4.3], yaw: .92 }, cy: FLOOR + 1.62, red: .175, pal: ['#fbf7f0', '#a30f34', '#e8b04a', '#191a1f', '#d5dbe2', '#23252c', '#ff3b2a', '#ff2a1a', '#fbf7f0', '#a30f34', '#1d1e24', '#d5dbe2', '#ff1d10', '#ffb04a', '#3a3e48'], pal2: ['#fbf7f0', '#a30f34', '#e8b04a', '#191a1f', '#d5dbe2', '#23252c', '#ff3b2a', '#ff2a1a', '#ffffff', '#ffb45a', '#9fdcff', '#d6efff', '#ff1d10', '#ffb04a', '#3a3e48'], mat: { 2: 1.85, 4: 1, 7: -1, 12: -.5, 13: -.8, 14: .75 }, mat2: { 2: 1.85, 4: 1, 7: -1, 8: -.07, 9: -.12, 10: -.10, 11: -.07, 12: -1, 13: -.8, 14: .75 }, yaw: .80, pitch: .13, ss: 7, refl: [.30, 1.5],
             fast: { yaw: .20, pitch: .075, fit: [7.4, 3.2], cy: FLOOR + 1.0, tall: { yaw: .52, fit: [5.4, 3.4] } } },
  towers:  { k: 13, fit: [5.9, 5.3], tall: { fit: [5.3, 5.2], yaw: .30 }, cy: FLOOR + 2.32, red: .13, pal: ['#22366f', '#8ea6dc', '#ffc36a', '#a9dcff', '#ff4b8c', '#46dcff', '#ff3a22'], mat: { 0: 1.5, 1: 1.5, 2: -.42, 3: -.38, 4: -.95, 5: -.95, 6: -1 }, yaw: .42, pitch: .085, ss: 5, refl: [.52, .62] },
  stars:   { k: 0, fit: [1, 1], cy: 0, red: .1, pal: ['#ffffff'] }
};
const ink48 = q => { const p = q.map(hex), o = new Float32Array(48).fill(1); for (let i = 0; i < 15; i++) o.set(p[Math.min(i, p.length - 1)], i * 3); o.set(hex(RED), 45); return o };
for (const f of Object.values(FORMS)) { f.pal = ink48(f.pal); if (f.pal2) { f.pal2 = ink48(f.pal2); f.mat2 = Object.assign(new Float32Array(16), f.mat2 || {}) } f.mat = Object.assign(new Float32Array(16), f.mat || (f.metal ? { 0: f.metal } : {})); f.yaw = f.yaw || 0; f.pitch = f.pitch === undefined ? .06 : f.pitch; f.ss = f.ss || 6.5; f.refl = f.refl || [.30, 2.1] }
// how close the camera goes at each stop of the ride, and from which side: Bhopal, Spiti, Ladakh, Kashmir, Nepal, Goa
const RIDE = [{ zoom: 1, yaw: .02, pitch: 1.02 }, { zoom: .60, yaw: .44, pitch: .64 }, { zoom: .56, yaw: .34, pitch: .60 }, { zoom: .54, yaw: .10, pitch: .62 }, { zoom: .60, yaw: -.16, pitch: .66 }, { zoom: .62, yaw: .12, pitch: .76 }];

// ---- words appear one after another; the markup stays readable ----
for (const h of $$('.beat h1,.beat h2,#contact h2')) { const t = h.textContent.trim().split(/\s+/); h.setAttribute('aria-label', t.join(' ')); h.innerHTML = t.map((w, i) => `<span class="w" aria-hidden="true"><i style="--i:${i}"></i></span>`).join(' '); $$('i', h).forEach((e, i) => { e.textContent = t[i] }) }
for (const b of beats) $$('.in', b).forEach((e, i) => e.style.setProperty('--i', i));
for (const p of $$('.beat p.in')) {
  if (p.querySelector('a')) continue; let n = 0; p.classList.add('sp');
  const walk = q => [...q.childNodes].forEach(c => { if (c.nodeType !== 3) return walk(c); const f = document.createDocumentFragment(); for (const w of c.textContent.split(/(\s+)/)) if (/\S/.test(w)) { const s = document.createElement('span'); s.className = 'v'; s.style.setProperty('--n', n++); s.textContent = w; f.append(s) } else if (w) f.append(' '); c.replaceWith(f) }); walk(p);
}
// the résumé's headings and figures get the same lettering, on small canvases of their own
const plates = $$('#resume h2,#resume .row>h3,#resume .figs dd').map(h => { for (const c of [...h.childNodes]) if (c.nodeType === 3 && c.textContent.trim()) { const f = document.createDocumentFragment(); c.textContent.trim().split(/\s+/).forEach((w, i) => { if (i) f.append(' '); const s = document.createElement('span'); s.className = 'w'; s.textContent = w; f.append(s) }); c.replaceWith(f) } h.classList.add('ink'); const cv = document.createElement('canvas'); cv.width = cv.height = 0; cv.setAttribute('aria-hidden', 'true'); h.append(cv); return { el: h, h, cv, c: cv.getContext('2d'), type: h.matches('h3') ? 'sheet' : 'foil', pad: .2, r: 0, m: null, key: null, dx: 0, dy: 0 } });

const BEATS = beats.map(el => ({ el, f: el.dataset.f, look: LOOKS[el.dataset.look], side: el.classList.contains('L') ? 'L' : el.classList.contains('R') ? 'R' : el.classList.contains('T') ? 'T' : 'B', q: +(el.dataset.q || 0), close: el.dataset.close !== undefined, stop: +(el.dataset.stop || 0), w: +(el.dataset.w || 1), p: +(el.dataset.p || 0), cam0: el.dataset.cam ? JSON.parse(el.dataset.cam) : null, box: null, tags: $$('.tag', el).map(t => ({ t, p: t.dataset.at.split(',').map(Number) })) }));
// the story comes in two pinned parts: the teaching, then, after the résumé, the person
const PARTS = $$('.story').map(el => ({ el, a: beats.indexOf($('.beat', el)), b: beats.indexOf($$('.beat', el).pop()), y: 0 })), partOf = i => PARTS[i > PARTS[0].b ? 1 : 0];
const AT = [0]; BEATS.forEach((b, i) => { AT[i + 1] = AT[i] + b.w }); // data-w makes a beat shorter or longer

// ---- smooth scrolling ----
let lenis = null; if (!still && fine && window.Lenis && root.classList.contains('live')) { try { lenis = new Lenis({ lerp: .085, wheelMultiplier: .95 }) } catch (e) { lenis = null } }
let vw = 1, vh = 1, lvh = 1, step = 800, sheetTop = 1e9, sheetEnd = 1e9;
const beatY = i => { const p = partOf(i); return p.el.offsetTop + (AT[i] - AT[p.a]) * step }, endY = () => root.scrollHeight - vh;
function go(y) { if (lenis) lenis.scrollTo(y, { duration: 1.9, easing: t => 1 - Math.pow(1 - t, 4) }); else scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' }) }
addEventListener('click', async e => {
  const c = e.target.closest('[data-copy]');
  if (c) { const old = c.dataset.label || (c.dataset.label = c.textContent); try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = 'Copied' } catch (x) { c.textContent = 'Select it above to copy' } setTimeout(() => { c.textContent = old }, 2200); return }
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault();
  const i = beats.indexOf(t); go(i >= 0 && root.classList.contains('live') ? beatY(i) : t === ending ? endY() : t.getBoundingClientRect().top + scrollY);
});
for (const p of PARTS) p.el.addEventListener('focusin', e => { const i = beats.indexOf(e.target.closest('.beat')); if (i >= 0 && !beats[i].classList.contains('on')) go(beatY(i)) });
const nav = $('.nav'); let lastY = 0, navUp = 0;
// the chapter rail: one stop per data-ch, in page order, with the résumé between the two parts
const rail = $('.rail'), stopsOf = p => beats.slice(p.a, p.b + 1).map((b, i) => [b.dataset.ch, () => beatY(p.a + i)]).filter(c => c[0]), CH = [...stopsOf(PARTS[0]), ['Résumé', () => sheet.offsetTop], ...stopsOf(PARTS[1]), ['Contact', endY]];
rail.innerHTML = CH.map((c, i) => `<button type="button" style="--y:${i / (CH.length - 1)};--n:${CH.length - 1 - i}"><span></span></button>`).join('') + '<i></i>'; const stops = $$('button', rail), dot = $('i', rail); let railH = 1, railAt = -1, railY = CH.map(() => 0);
stops.forEach((b, i) => { b.firstChild.textContent = CH[i][0]; b.addEventListener('click', () => { go(CH[i][1]()); b.blur() }) });
function railTo(y) { if (!railH) return; let i = 0; while (i < CH.length - 2 && y >= railY[i + 1]) i++; const f = clamp((y - railY[i]) / Math.max(1, railY[i + 1] - railY[i])); dot.style.transform = `translate3d(0,${((i + f) / (CH.length - 1) * railH).toFixed(1)}px,0) scale(${(1 + beatNow * .35).toFixed(3)})`; const k = f > .85 ? i + 1 : i; if (k !== railAt) { if (stops[railAt]) stops[railAt].removeAttribute('aria-current'); stops[railAt = k].setAttribute('aria-current', 'true') } }
let beatNow = 0;

// without 3D the same sections stack as a plain page, at their natural height
function plain(e) { root.classList.remove('type'); if (Music) Music.gone(); if (e) console.error(e); const at = beats.find(b => b.classList.contains('on')); root.classList.remove('live'); for (const p of PARTS) p.el.style.height = ''; if (lenis) { lenis.destroy(); lenis = null } if (at && scrollY > 80) at.scrollIntoView() }
try { start() } catch (e) { plain(e) }

function start(again) {
  if (!root.classList.contains('live')) return;
  for (const [i, b] of BEATS.entries()) {
    const name = b.el.dataset.look;
    if (!Object.hasOwn(LOOKS, name)) throw new Error(`Unknown data-look ${JSON.stringify(name ?? '')} on scene ${b.el.id ? '#' + b.el.id : i + 1}`);
  }
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('WebGL 2 is not available');
  // phones can take the graphics away from a tab in the background: wait for them to come back, then pick up where we were
  const off = new AbortController(), quiet = { passive: true, signal: off.signal }; let lost = false;
  const giveUp = () => { if (off.signal.aborted) return; if (document.hidden) { setTimeout(giveUp, 3000); return } off.abort(); plain() };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; setTimeout(giveUp, 4000) }, { signal: off.signal });
  canvas.addEventListener('webglcontextrestored', () => { off.abort(); try { start(true) } catch (e) { plain(e) } }, { signal: off.signal });

  // ---- programs: started early so the driver can compile them in the background, finished when first used ----
  function begin(vs, fs, tf) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); return x });
    if (tf) gl.transformFeedbackVaryings(p, tf, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); return { p, sh, u: null };
  }
  function finish(o) {
    if (o.u) return o; const p = o.p; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(o.sh.map(x => gl.getShaderInfoLog(x)).join('\n') + gl.getProgramInfoLog(p));
    o.u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); o.u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name) } return o;
  }
  const PSC = gl.getExtension('KHR_parallel_shader_compile'), ready = o => o.u || !PSC || gl.getProgramParameter(o.p, PSC.COMPLETION_STATUS_KHR);
  const program = (vs, fs, tf) => finish(begin(vs, fs, tf)), worlds = {};
  const warm = n => worlds[n] || (worlds[n] = { main: begin(QUAD_VS, WORLD_HEAD + WORLDS[n].glsl + WORLD_MAIN), veil: WORLDS[n].veil ? begin(QUAD_VS, WORLD_HEAD + WORLDS[n].veil + VEIL_MAIN) : null });
  const SIM = program(SIM_VS, NULL_FS, ['oP', 'oO', 'oV', 'oC', 'oM', 'oT']), SHADOW = program(SHADOW_VS, SHADOW_FS), BEAD = program(BEAD_VS, BEAD_FS), FILL = program(FILL_VS, FILL_FS), WOOD = program(WOOD_VS, WOOD_FS), HALO = program(HALO_VS, HALO_FS), STREAK = program(STREAK_VS, STREAK_FS), STAR = program(STAR_VS, STAR_FS), BEAM = program(QUAD_VS, BEAM_FS), GLASS = program(QUAD_VS, GLASS_FS), FLOW = program(QUAD_VS, FLOW_FS), TMAP = program(QUAD_VS, TYPEMAP_FS), TYPE = program(TYPE_VS, TYPE_FS);

  // ---- backdrops from img/, uploaded when they arrive; phones get them at half size ----
  const prime = []; // worlds waiting for a first draw of one pixel, so the graphics driver has done its setup before anyone scrolls there
  let coastline = null; const pics = {}, blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  function pic(n) {
    if (!n) return { t: null, a: 0 }; if (pics[n]) return pics[n]; const p = pics[n] = { t: null, a: 0 };
    if (n === 'coast') { const q = coastline || Shapes.coast(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, q.n, q.n, 0, gl.RED, gl.FLOAT, q.d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); p.t = t; p.done = Promise.resolve(); return p }
    p.done = fetch('img/' + n + '.webp').then(q => { if (!q.ok) throw new Error(n); return q.blob() }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none' }).catch(() => createImageBitmap(b))).then(m => {
      if (off.signal.aborted) return; const k = Math.min(1, Math.min(fine ? 4096 : 2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)) / m.width); let src = m;
      if (k < 1) { src = document.createElement('canvas'); src.width = Math.round(m.width * k); src.height = Math.round(m.height * k); src.getContext('2d').drawImage(m, 0, 0, src.width, src.height) }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
      for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); p.t = t; if (m.close) m.close();
    }).catch(() => { }); return p;
  }
  const maxPt = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1], CNT = N + 1, STRIDE = 72;

  // ---- buffers ----
  const forms = {}, buf = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use || gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, null); return b };
  const timber = w => { if (!w) return null; const v = gl.createVertexArray(), b = buf(w); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16) } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return { v, n: w.length / 12 } };
  const keep = (n, d, sz, red, wood) => forms[n] || (forms[n] = { b: buf(d), sz, red: red || FORMS[n].red, wood: timber(wood) }), form = n => { if (!forms[n]) { const d = Shapes.get(n); keep(n, d, d.sz, d.red, d.wood) } return forms[n] };
  const R = new Float32Array(CNT * 4); for (let i = 0; i < R.length; i++) R[i] = Shapes.rnd(); const rb = buf(R);
  const S = [0, 1].map(() => buf(CNT * STRIDE, gl.DYNAMIC_COPY)); let cur = 0;
  const simVao = gl.createVertexArray(), tf = gl.createTransformFeedback(), none = gl.createVertexArray();
  const drawVao = S.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[0, 4, 0], [1, 4, 40], [2, 1, 56]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE, o) }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return v });

  const streakVao = S.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[0, 4, 0], [1, 4, 40], [2, 1, 56], [3, 3, 60]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE, o); gl.vertexAttribDivisor(l, 1) }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return v });

  // ---- the liquid layer ----
  const halfOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  // ---- render targets ----
  const tex = (w, h, f, lv) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lv || 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lv > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t };
  const fbo = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f };
  const SR = 256; let SS = 6.5; const flow = halfOK ? [0, 1].map(() => { const t = tex(160, 96, gl.RGBA16F); return { t, f: fbo(t) } }) : null; let fcur = 0;
  let shT = tex(SR, SR, gl.R16F), shF = fbo(shT); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { shT = tex(SR, SR, gl.RGBA8); shF = fbo(shT) }
  let PW = 0, PH = 0, dpr = 1, scT, scF, bmT, bmF, BW = 1, BH = 1, msF, msC, msD; const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  function targets() {
    const w = Math.max(2, Math.round(vw * dpr)), h = Math.max(2, Math.round(lvh * dpr)); if (w === PW && h === PH) return; PW = w; PH = h; canvas.width = w; canvas.height = h;
    if (scT) { gl.deleteTexture(bmT); gl.deleteFramebuffer(bmF); gl.deleteTexture(scT); gl.deleteFramebuffer(scF); gl.deleteFramebuffer(msF); gl.deleteRenderbuffer(msC); gl.deleteRenderbuffer(msD) }
    scT = tex(w, h, gl.RGBA8, Math.min(6, Math.floor(Math.log2(Math.max(w, h))) + 1)); scF = fbo(scT); BW = Math.max(2, w >> 2); BH = Math.max(2, h >> 2); bmT = tex(BW, BH, gl.RGBA8); bmF = fbo(bmT);
    msF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msF);
    msC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msC);
    msD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msD);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // ---- headlines: the words stay in the page for reading and copying, and are lettered here in the material of their world ----
  const STRETCH = { '75%': 'condensed', '87.5%': 'semi-condensed', '100%': 'normal', '112.5%': 'semi-expanded', '125%': 'expanded' };
  const heads = [...BEATS.map(b => ({ el: b.el, h: $('h1,h2', b.el), type: b.el.dataset.type || b.el.dataset.look })), { el: $('#contact'), h: $('#contact h2'), type: 'night', free: true }].map(q => Object.assign(q, { r: 0, x: 1, m: null, on: false, dx: 0, dy: 0 }));
  function letter(q) {
    const cs = getComputedStyle(q.h), em = parseFloat(cs.fontSize), eb = q.el.getBoundingClientRect(), base = { left: eb.left + q.dx, top: eb.top + q.dy }, pad = Math.round(em * (q.pad || .62)), W = $$('.w', q.h).map(w => { const b = w.getBoundingClientRect(); return { t: w.textContent, x: b.left - base.left + .03 * em, y: b.top - base.top + .12 * em, w: b.width - .06 * em, h: b.height - .28 * em } }).filter(w => w.w > 0); if (!W.length) return null;
    const x0 = Math.min(...W.map(w => w.x)) - pad, y0 = Math.min(...W.map(w => w.y)) - pad, x1 = Math.max(...W.map(w => w.x + w.w)) + pad, y1 = Math.max(...W.map(w => w.y + w.h)) + pad, w = x1 - x0, h = y1 - y0, k = Math.min(2, Math.max(1, PH / lvh) * 1.15, 2048 / w);
    const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.font = `${cs.fontStyle} ${cs.fontWeight} ${STRETCH[cs.fontStretch] || 'normal'} ${em}px ${cs.fontFamily}`; if ('letterSpacing' in c && cs.letterSpacing !== 'normal') c.letterSpacing = cs.letterSpacing;
    for (const q of W) { const m = c.measureText(q.t), A = m.fontBoundingBoxAscent || em * .9, D = m.fontBoundingBoxDescent || em * .25; c.setTransform(k * Math.min(1.12, Math.max(.8, q.w / m.width)), 0, 0, k, (q.x - x0) * k, (q.y - y0 + (q.h - A - D) / 2 + A) * k); c.fillText(q.t, 0, 0) }
    const src = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, src); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(cv.width, cv.height))) + 1, gl.RGBA8, cv.width, cv.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const t = tex(cv.width, cv.height, halfOK ? gl.RGBA16F : gl.RGBA8), F = fbo(t); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(TMAP.p); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(TMAP.u.uT, 0); gl.uniform2f(TMAP.u.uPx, 1 / cv.width, 1 / cv.height); gl.uniform1f(TMAP.u.uEm, em * k); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(F); gl.deleteTexture(src); return { t, x: x0, y: y0, w, h, em };
  }
  function headlines(dt, night, Lv, z) {
    const u = TYPE.u; let bound = false;
    heads.forEach((q, i) => {
      const on = q.free ? night && q.el.getBoundingClientRect().top + q.h.offsetTop < vh * .92 : i === onI; if (on && !q.on) { q.r = 0; q.x = 0 } q.on = on;
      if (on) { q.r = dt > .5 || still ? 1 : Math.min(1, q.r + dt / 1.5); q.x = 0 } else if (q.x < 1) q.x = dt > .5 ? 1 : Math.min(1, q.x + dt / .32);
      if (q.x >= 1) { if (q.m && Math.abs(i - Math.max(0, onI)) > 3) { gl.deleteTexture(q.m.t); q.m = null } return }
      if (!q.m) { if (bound) gl.disable(gl.BLEND); q.m = letter(q); bound = false } const m = q.m; if (!m) return;
      if (!bound) { bound = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, PW, PH); gl.useProgram(TYPE.p); gl.bindVertexArray(none); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, scT); gl.uniform1i(u.uS, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, flow ? flow[fcur].t : blank); gl.uniform1i(u.uFl, 2); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uRes, PW, PH); gl.uniform1f(u.uD, z); gl.uniform1f(u.uPulse, beat.pulse); gl.uniform1f(u.uTime, still ? 2 : now); gl.uniform3fv(u.uL, Lv); gl.uniform3f(u.uPt, ptr.sx, lvh - ptr.sy, still ? 0 : ptr.on) }
      const ty = (PHONE.matches && TYPES[q.type + 'Tall']) || TYPES[q.type] || TYPES.day, oy = q.free ? q.el.getBoundingClientRect().top : 0, X = m.x + q.dx, Y = m.y + oy + q.dy; gl.bindTexture(gl.TEXTURE_2D, m.t); gl.uniform4f(u.uQ, X / vw * 2 - 1, 1 - Y / lvh * 2, (X + m.w) / vw * 2 - 1, 1 - (Y + m.h) / lvh * 2); gl.uniform2f(u.uWH, m.w, m.h); gl.uniform1f(u.uEm, m.em); gl.uniform1f(u.uR, smooth(q.r) * .35 + q.r * .65); gl.uniform1f(u.uX, q.x); gl.uniform1i(u.uK, ty.k); gl.uniform3fv(u.uA, ty.a); gl.uniform3fv(u.uB, ty.b); gl.uniform3fv(u.uC, ty.c); gl.uniform4fv(u.uSd, ty.sd); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    if (bound) gl.disable(gl.BLEND);
  }

  // the résumé: each heading is lettered in a corner of the stage, which the sheet hides, and copied into the page
  const foil = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, foil); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 2, 4, 255, 22, 5, 10, 255, 58, 18, 22, 255, 128, 76, 54, 255])); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
  function sheets(dt) {
    const u = TYPE.u, z = PH / lvh, tilt = fine && !still ? Math.sin(sm * .0021) : 0, L = unit([-.46 + tilt * .75, .74, .49]); let bound = false;
    for (const q of plates) {
      const b = q.h.getBoundingClientRect(); if (b.bottom < -40 || b.top > lvh * .97) { if (q.m && (b.bottom < -lvh * 2 || b.top > lvh * 3)) { gl.deleteTexture(q.m.t); q.m = null; q.key = null } continue }
      const near = fine && !still && ptr.on > .02 && ptr.sx > b.left - 190 && ptr.sx < b.right + 190 && ptr.sy > b.top - 190 && ptr.sy < b.bottom + 190, key = Math.round(tilt * 80) + (near ? Math.round(ptr.sx) * 1e4 + Math.round(ptr.sy) * 1e8 + Math.round(ptr.on * 40) * 100 : 0);
      if (q.r >= 1 && q.key === key) continue; q.key = key; q.r = dt > .5 || still ? 1 : Math.min(1, q.r + dt / 1.5);
      if (!q.m) { if (bound) gl.disable(gl.BLEND); q.m = letter(q); bound = false; if (!q.m) continue; q.cv.width = Math.ceil(q.m.w * z); q.cv.height = Math.ceil(q.m.h * z); Object.assign(q.cv.style, { left: q.m.x + 'px', top: q.m.y + 'px', width: q.m.w + 'px', height: q.m.h + 'px' }) }
      const m = q.m, ty = TYPES[q.type];
      if (!bound) { bound = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, PW, PH); gl.useProgram(TYPE.p); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, foil); gl.uniform1i(u.uS, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, blank); gl.uniform1i(u.uFl, 2); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uRes, PW, PH); gl.uniform1f(u.uD, z); gl.uniform3fv(u.uL, L); gl.uniform1f(u.uX, 0) }
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, PH - q.cv.height, q.cv.width, q.cv.height); gl.clearColor(253 / 255, 247 / 255, 238 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindTexture(gl.TEXTURE_2D, m.t); gl.uniform1f(u.uTime, 2 + tilt * 9); gl.uniform3f(u.uPt, ptr.sx - b.left - m.x, lvh - (ptr.sy - b.top - m.y), near ? ptr.on : 0); gl.uniform4f(u.uQ, -1, 1, m.w / vw * 2 - 1, 1 - m.h / lvh * 2); gl.uniform2f(u.uWH, m.w, m.h); gl.uniform1f(u.uEm, m.em); gl.uniform1f(u.uR, smooth(q.r) * .35 + q.r * .65); gl.uniform1i(u.uK, ty.k); gl.uniform3fv(u.uA, ty.a); gl.uniform3fv(u.uB, ty.b); gl.uniform3fv(u.uC, ty.c); gl.uniform4fv(u.uSd, ty.sd); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      q.c.drawImage(canvas, 0, 0, q.cv.width, q.cv.height, 0, 0, q.cv.width, q.cv.height);
    }
    if (bound) gl.disable(gl.BLEND);
  }

  // ---- layout: beat length, glass panels, where each sculpture sits on screen ----
  const FLOOD = .95; // how long the ink takes to run over the last scene and turn into the night, in screens
  let duskY = 1e9, nightY = 1e9, askY = 1e9;
  function measure() { sheetTop = sheet.offsetTop; sheetEnd = sheetTop + sheet.offsetHeight; for (const p of PARTS) p.y = p.el.offsetTop; const p = PARTS[1]; duskY = p.y + (AT[p.b] - AT[p.a]) * step + vh * .30; nightY = duskY + vh * FLOOD * .52; askY = ending.offsetTop; railY = CH.map(c => c[1]()) }
  let quality = 1, budget = fine ? 3.4e6 : 1.7e6;
  function layout() {
    vw = root.clientWidth; vh = $('.pin').offsetHeight || innerHeight; lvh = canvas.offsetHeight || innerHeight;
    step = Math.round(vh * (PHONE.matches ? .86 : .94)); PARTS.forEach((p, i) => { p.el.style.height = ((AT[p.b] - AT[p.a]) * step + vh * (i ? 1.30 + FLOOD : 1.35)) + 'px' }); for (const b of BEATS) for (const q of b.tags) q.t.half = 0; measure(); askTop = $('#contact h2').offsetTop;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / (vw * lvh))) * quality; targets(); for (const q of [...heads, ...plates]) if (q.m) { gl.deleteTexture(q.m.t); q.m = null; q.key = null }
    const inside = (el, root) => { let x = 0, y = 0, e = el; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent } return [x + el.offsetWidth / 2, y + el.offsetHeight / 2, el.offsetWidth / 2, el.offsetHeight / 2] };
    for (const b of BEATS) {
      const tx = $('.txt', b.el), on = b.el.dataset.on; b.pin = null; b.box = null;
      if (on) { // words painted on the blackboard or the wall; where that would be too small, a glass panel carries them
        let fits = !PHONE.matches; tx.style.cssText = ''; tx.classList.remove('glass'); b.el.classList.toggle('placed', fits); b.cam = camera(b);
        if (fits) { const [x0, y0, x1, y1, z] = on.split(',').map(Number), p = project(b.cam, [x0, FLOOR + y1, z]), q = project(b.cam, [x1, FLOOR + y0, z]), w = Math.min(q[0], vw - 24) - p[0], h = q[1] - p[1]; b.el.style.setProperty('--w', w.toFixed(1) + 'px'); Object.assign(tx.style, { left: p[0].toFixed(1) + 'px', top: p[1].toFixed(1) + 'px', width: w.toFixed(1) + 'px', height: h.toFixed(1) + 'px' }); fits = p[0] > 4 && p[1] > 40 && [...tx.children].reduce((s, e) => s + e.offsetHeight + (parseFloat(getComputedStyle(e).marginTop) || 0), 0) < h * .98; if (fits) { b.pin = { p: [(x0 + x1) / 2, FLOOR + (y0 + y1) / 2, z], s: null, tx }; b.pin.s = project(b.cam, b.pin.p) } }
        if (!fits) { b.el.classList.remove('placed'); tx.style.cssText = ''; tx.classList.add('glass') }
      }
      const g = $('.glass', b.el); if (g) b.box = inside(g, b.el); b.shade = (PHONE.matches && b.look.tall && b.look.tall.shade) || b.look.shade; b.tb = b.shade && !g ? inside(tx, b.el) : null; b.cam = camera(b);
    }
    { const c = $('#contact'), p = inside($('#contact>p'), c), h = inside($('#contact h2'), c), m = inside($('.mail', c), c), y0 = h[1] - h[3] * .2, y1 = m[1] + m[3], x1 = Math.max(p[0] + p[2], m[0] - m[2] + Math.min(m[2] * 2, 560)), x0 = p[0] - p[2]; ask = { tb: [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2], shade: [.008, .018, .055, .62] } }
    railH = rail.offsetHeight; if (lenis) lenis.resize();
  }
  function camera(b) {
    const asp = vw / lvh, tall = PHONE.matches, F0 = FORMS[b.f], f = Object.assign({}, F0, b.p ? F0.fast : 0, b.cam0, tall ? F0.tall : 0, tall && b.p && F0.fast ? F0.fast.tall : 0, tall && b.cam0 ? b.cam0.tall : 0), T = f.T || .285, air = vh < 560 ? [.17, .98] : [.07, .95]; let r; // short screens keep clear of the nav
    if (tall) { const tb = $('.txt', b.el), top = b.side === 'T' ? (tb.offsetTop + tb.offsetHeight + 8) / lvh : 0, room = (vh - tb.offsetHeight - 40) / lvh; r = b.f === 'why' ? [.02, .98, .10, .62] : [.03, .97, .085, Math.max(.32, room)]; if (top) { r[2] = top; r[3] = Math.min(.97, top + .5) } if (b.f === 'towers') r[3] *= .92 }
    else r = b.f === 'why' ? [.07, .93, .06, .72] : b.f === 'map' ? [.30, 1, .06, .97] : b.side === 'L' ? [asp < 1 || vh < 560 ? .5 : .44, 1, ...air] : b.side === 'R' ? [0, asp < 1 || vh < 560 ? .48 : .56, ...air] : b.side === 'T' ? (vh < 560 ? [.47, 1, .14, .96] : [.24, 1, .30, .99]) : b.close && vh < 760 ? [.34, 1.04, .05, .86] : [.06, .94, .05, .72]; // on a short screen the stage moves over, so the text does not cover the red bead
    let w = f.fit[0], h = f.fit[1], tx = f.tx || 0, ty = f.cy, tz = 0, yaw = f.yaw, pitch = f.pitch;
    if (b.close) { w = 3.6; h = 2.5; ty = FLOOR + .62; tz = .9; yaw = .34; pitch = .27; w = 4.9; h = 3.1; ty = FLOOR + .85; tz = .5 }
    if (b.f === 'map') { const q = RIDE[b.stop], c = Shapes.road().pins[b.stop], m = b.stop ? .94 : 0; tx = c[0] * m; tz = c[2] * m; ty = b.stop ? c[1] + .05 : f.cy; tz += b.stop ? 0 : .1; w *= q.zoom; h *= q.zoom; yaw = q.yaw; pitch = q.pitch; if (tall && !b.stop) w = 5.7 }
    const d = Math.max(h / (2 * T * (r[3] - r[2])), w / (2 * T * asp * (r[1] - r[0])));
    return { tx, ty, tz, d, yaw, pitch, sx: r[0] + r[1] - 1, sy: 1 - r[2] - r[3], T };
  }
  // where a point in the scene lands on the page, for a given camera
  const project = (c, p) => { const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), v = [p[0] - c.tx - c.d * sy * cp, p[1] - c.ty - c.d * sp, p[2] - c.tz - c.d * cy * cp], z = -(v[0] * sy * cp + v[1] * sp + v[2] * cy * cp), x = v[0] * cy - v[2] * sy, y = -v[0] * sy * sp + v[1] * cp - v[2] * cy * sp; return [((x / (z * vw / lvh * c.T) + c.sx) * .5 + .5) * vw, (.5 - (y / (z * c.T) + c.sy) * .5) * lvh] };
  const mixCam = (a, b, t) => { const o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o };

  const places = $('.places'), sky = $('.sky'), skyNames = $$('span', sky); places.innerHTML = [HOME, ...ROAD].map(p => '<span></span>').join(''); const names = $$('span', places); [HOME, ...ROAD].forEach((p, i) => { names[i].textContent = p.name });
  let askTop = 0, ask = null, mapOn = false, skyOn = false, nearOn = -1, placesAway = 0;

  // ---- pointer: beads part around it, and a drop of liquid glass follows ----
  const ptr = { x: 0, y: 0, px: 0, py: 0, sx: 0, sy: 0, vx: 0, vy: 0, on: 0, last: -9, seen: false }, drops = [0, 1, 2].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0 }));
  const move = (x, y) => { ptr.x = x; ptr.y = y; if (!ptr.seen) { ptr.px = x; ptr.py = y } ptr.seen = true; ptr.last = now };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY) }, quiet);
  addEventListener('touchstart', e => { const t = e.touches[0]; ptr.px = t.clientX; ptr.py = t.clientY; move(t.clientX, t.clientY) }, quiet);
  addEventListener('touchmove', e => { const t = e.touches[0]; move(t.clientX, t.clientY) }, quiet);
  document.addEventListener('pointerleave', () => { ptr.last = -9 }, quiet);

  // ---- state that eases over time ----
  let now = 0, sm = scrollY, prevSm = sm, lag = 0, hero = 0, heroTo = 0, swap = 0, swapTo = 0, swapAt = 0, swapFix = null, box = [0, 0, 1, 1], pan = 0, hazeOn = null, hazeA = 0, onI = -1, intro = still ? 1 : 0, busy = 0, slow = 0, frames = 0, ui = '', navUi = '';
  const M = new Float32Array(16), pal = new Float32Array(144), mats = new Float32Array(48), beat = { pulse: 0, on: 0, hop: 0, bands: new Float32Array(8) }, fruitAt = BEATS.findIndex(b => b.el.dataset.fruit !== undefined), ride = { run: 0, up: [0, 0, 0, 0, 0], s: 0, flip: 0, wheel: 0, dir: 1, lift: 0, far: 0 };

  function where(y) { // which two beats, and how far between them
    const p = PARTS[y > (sheetTop + sheetEnd) / 2 ? 1 : 0], s = clamp((y - p.y) / step + AT[p.a], AT[p.a], AT[p.b]); let j = p.b; while (j > p.a && AT[j] > s) j--; const f = j === p.b ? 0 : (s - AT[j]) / BEATS[j].w, c = j + f, h = .27;
    return { c, f, p, a: j, b: Math.min(p.b, j + 1), t: still ? (f > .5 ? 1 : 0) : clamp((f - h) / (1 - 2 * h)) };
  }

  const uiOf = b => (PHONE.matches && b.look.tall && b.look.tall.ui) || b.look.ui;
  function draw(dt) {
    const top = sheetTop - sm, bottom = sheetEnd - sm, onSheet = top < 60 && bottom > 60, covered = top <= 0 && bottom >= lvh, night = sm >= nightY, flood = sm < duskY ? 0 : night ? 1 - Math.pow(clamp((sm - nightY) / (vh * FLOOD * .60)), .72) : clamp((sm - duskY) / (nightY - duskY));
    const P = where(sm), A = BEATS[P.a], B = BEATS[P.b], t = P.t, trip = A.f === 'map' && B.f === 'map', e = trip ? smooth((P.f - .06) / .88) : smooth(t);

    // the big tree grows its fruit, one for each tool, while someone is looking at it
    if (fruitAt >= 0) { const b = BEATS[fruitAt], here = onI === fruitAt; b.p = still || dt > .5 ? 1 : here ? Math.min(1, b.p + dt / 4.1) : P.a > fruitAt + 1 || P.b < fruitAt ? 0 : b.p }
    // text: switch a beat on while its sculpture is still settling
    const want = (P.p === PARTS[0] ? top < vh * .55 : bottom > 3) || flood > .04 || night ? -1 : (Math.abs(P.c - Math.round(P.c)) < .40 ? Math.round(P.c) : -1);
    if (want !== onI) { if (onI >= 0) beats[onI].classList.remove('on'); if (want >= 0) beats[want].classList.add('on'); onI = want }
    const dark = night || flood > .095, u = onSheet ? 'ink' : dark ? 'light' : uiOf(e < .5 ? A : B); if (u !== ui) root.dataset.ui = ui = u; { const nv = onSheet || dark ? u : (e < .5 ? A : B).look.nav || u; if (nv !== navUi) root.dataset.nav = navUi = nv } nav.classList.toggle('sheet', onSheet);
    if (top < vh && bottom > 0) sheets(dt);
    if (covered) return;

    // camera
    let c, L, kA = FORMS[A.f], kB = FORMS[B.f];
    const sway = still ? 0 : Math.sin(now * .27) * .10, mx = (ptr.sx / vw - .5) * (ptr.seen ? 1 : 0), my = (ptr.sy / lvh - .5) * (ptr.seen ? 1 : 0);
    const asp = vw / lvh; let E, yaw, pitch, T, sx, sy;
    if (night) {
      const q = smooth(clamp((sm - nightY) / Math.max(1, root.scrollHeight - vh - nightY))); L = LOOKS.night; T = asp < .9 ? .62 : .46; E = [0, 0, 0]; yaw = mx * .10 + (still ? 0 : Math.sin(now * .06) * .03); pitch = -mix(.72, asp < .9 ? .36 : .21, q) + my * .04; sx = sy = 0;
    } else {
      c = mixCam(A.cam, B.cam, e); L = {}; for (const k of ['top', 'hor', 'flo', 'key', 'sun', 'tint', 'rim', 'barc', 'dir']) L[k] = mix3(A.look[k], B.look[k], e); L.dir = unit(L.dir); for (const k of ['r', 'cloud', 'sh', 'sea', 'bar', 'rip', 'ray', 'glow', 'amb', 'dof']) L[k] = mix(A.look[k] || 0, B.look[k] || 0, e); L.world = A.look.world; L.p = mix(A.p, B.p, e);
      T = c.T; yaw = c.yaw + sway + mx * .22 + Math.sin(t * Math.PI) * (A.f !== B.f ? .35 : 0) * (P.a % 2 ? 1 : -1); pitch = Math.max(Math.min(-.1, c.pitch), c.pitch + my * .10); sx = c.sx; sy = c.sy;
      const d = c.d * (1 + Math.sin(t * Math.PI) * (A.f !== B.f ? .10 : 0)) * mix(1.25, 1, smooth(intro));
      E = [c.tx + d * Math.sin(yaw) * Math.cos(pitch), c.ty + d * Math.sin(pitch), c.tz + d * Math.cos(yaw) * Math.cos(pitch)];
    }
    const cy = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const f = [-syw * cp, -sp, -cy * cp], r = [cy, 0, -syw], up = [-syw * sp, cp, -cy * sp], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const X = 1 / (asp * T), Y = 1 / T, zn = .1, zf = 120, za = (zf + zn) / (zf - zn), zb = -2 * zf * zn / (zf - zn), eR = -dot(E, r), eU = -dot(E, up), eF = -dot(E, f);
    // clip = projection * view, with the vanishing point moved to (sx, sy) so a sculpture can sit beside the text
    for (let i = 0; i < 3; i++) { M[i * 4] = r[i] * X + f[i] * sx; M[i * 4 + 1] = up[i] * Y + f[i] * sy; M[i * 4 + 2] = f[i] * za; M[i * 4 + 3] = f[i] }
    M[12] = eR * X + eF * sx; M[13] = eU * Y + eF * sy; M[14] = eF * za + zb; M[15] = eF;
    const Lw = unit([-.46, .74, .49]), Lv = [dot(Lw, r), dot(Lw, up), -dot(Lw, f)];

    if (!night) for (const i of [P.a, P.b]) { const n = BEATS[i].pin; if (!n) continue; const [x, y, z] = n.p, w = M[3] * x + M[7] * y + M[11] * z + M[15], dx = ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * .5 + .5) * vw - n.s[0], dy = (.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * .5) * lvh - n.s[1]; heads[i].dx = dx; heads[i].dy = dy; n.tx.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)` }

    // hero word turns from English to Hindi and back
    const atHero = P.a === 0 && t < .02 && !night; if (atHero && !still) heroTo = Math.floor(Math.max(0, now - 4.2) / 6.5) % 2; const dh = clamp((heroTo - hero) * 99, -1, 1) * dt / 2.6; hero = Math.abs(heroTo - hero) <= Math.abs(dh) ? heroTo : hero + dh;

    // the bridge is taken down and rebuilt in another design, for as long as someone watches
    { const w = onI >= 0 && beats[onI].dataset.swap !== undefined && !still; if (!w) swapAt = now; swapTo = w ? Math.floor(Math.max(0, now - swapAt + 2.6) / 5.8) % 2 : 0; const ds = clamp((swapTo - swap) * 99, -1, 1) * dt / (w ? 2.6 : 1.2); swap = Math.abs(swapTo - swap) <= Math.abs(ds) ? swapTo : swap + ds; if (swapFix !== null) swap = swapTo = w ? swapFix : 0 }

    // pointer and drops
    const idle = now - ptr.last > 2.4, k1 = 1 - Math.exp(-dt * 12);
    ptr.sx += (ptr.x - ptr.sx) * k1; ptr.sy += (ptr.y - ptr.sy) * k1; ptr.vx = mix(ptr.vx, (ptr.x - ptr.px) / Math.max(dt, .008) / lvh, .35); ptr.vy = mix(ptr.vy, -(ptr.y - ptr.py) / Math.max(dt, .008) / lvh, .35); ptr.px = ptr.x; ptr.py = ptr.y;
    ptr.on += ((idle ? 0 : 1) - ptr.on) * (1 - Math.exp(-dt * 5));
    const sp2 = Math.min(1.6, Math.hypot(ptr.vx, ptr.vy)), wander = P.a === 0 && t < .4 && !still && !night, R0 = Math.min(vw, lvh) * .062;
    let gx = ptr.x, gy = ptr.y, show = !still && !night && !idle && fine; if (idle || !fine) { gx = vw * (.5 + .36 * Math.sin(now * .42)); gy = lvh * ((vw < 760 ? .37 : .40) + .11 * Math.sin(now * .77 + 1)); show = wander }
    drops.forEach((d, i) => { const st = [150, 70, 38][i], dm = [17, 11, 8.2][i], tx = i ? drops[i - 1].x : gx, ty = i ? drops[i - 1].y : gy; if (!d.x && !d.y) { d.x = gx; d.y = gy } const h = Math.min(dt, .033); d.vx += ((tx - d.x) * st - d.vx * dm) * h; d.vy += ((ty - d.y) * st - d.vy * dm) * h; d.x += d.vx * h; d.y += d.vy * h; d.r += ((show ? R0 * [1, .72, .46][i] * smooth(intro * 2 - 1) : 0) - d.r) * (1 - Math.exp(-dt * 5)) });

    // 1. move the beads
    const same = A.f === B.f, fa = form(night ? 'stars' : A.f), fb = form(night ? 'stars' : B.f), alt = night ? 0 : P.a === 0 ? hero || heroTo : A.f === 'bridge' ? swap || swapTo : 0, altF = P.a === 0 ? 'kyon' : kA.alt || 'kyon', fc = alt ? form(altF) : fa, nxt = 1 - cur, u1 = SIM.u;
    gl.useProgram(SIM.p); gl.bindVertexArray(simVao);
    [[fa.b, 0], [fc.b, 1], [fb.b, 2], [rb, 3]].forEach(([b, l]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0) });
    gl.bindBuffer(gl.ARRAY_BUFFER, S[cur]); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, STRIDE, 16); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, STRIDE, 28); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const parA = same ? mix(A.p, B.p, e) : A.p, parB = same ? parA : B.p, dye = (o, k, q, p, i) => { if (!k[q + '2'] || !p) o.set(k[q], i); else for (let j = 0; j < k[q].length; j++) o[i + j] = mix(k[q][j], k[q + '2'][j], p) }; dye(pal, kA, 'pal', parA, 0); pal.set(FORMS[altF].pal, 48); dye(pal, kB, 'pal', parB, 96); rider(A, B, t, e, dt, u1);
    if (A.f === 'race' || B.f === 'race') ride.run = dt > .5 ? now * 21 * L.p : ride.run + dt * 21 * (A.f === 'race' && B.f === 'race' ? L.p : A.f === 'race' ? A.p : B.p) * (still ? 0 : 1); gl.uniform1f(u1.uRun, ride.run % 4000);
    const ik = smooth(intro), size = f => f.sz;
    gl.uniform3i(u1.uK, night ? 0 : kA.k, FORMS[altF].k, night ? 0 : kB.k); gl.uniform3f(u1.uSz, size(fa), size(fc), size(fb)); gl.uniform3f(u1.uRd, fa.red, fc.red, fb.red); dye(mats, kA, 'mat', parA, 0); mats.set(FORMS[altF].mat, 16); dye(mats, kB, 'mat', parB, 32); gl.uniform1fv(u1.uMat, mats); gl.uniform1f(u1.uPa, parA); gl.uniform1f(u1.uPb, parB); gl.uniform3fv(u1.uPal, pal);
    gl.uniform1f(u1.uT, night || same ? 0 : t); gl.uniform1f(u1.uH, P.a === 0 ? hero : A.f === 'bridge' && !night ? swap : 0); gl.uniform1f(u1.uTime, still ? 2 : now); gl.uniform1f(u1.uDt, dt > .5 ? 0 : Math.min(dt, .033)); gl.uniform1f(u1.uAmp, 1.15); gl.uniform1f(u1.uTier, 5 - mix(A.q, B.q, e));
    gl.uniform1f(u1.uAsp, asp); gl.uniform1f(u1.uTan, T); gl.uniform1f(u1.uLag, still ? 0 : clamp(lag, -1, 1) * 9 + (1 - ik) * 34); gl.uniform1f(u1.uN, N); gl.uniform1f(u1.uHop, beat.hop); gl.uniform1f(u1.uGlow, beat.pulse); gl.uniformMatrix4fv(u1.uVP, false, M);
    gl.uniform3fv(u1.uCr, r); gl.uniform3fv(u1.uCu, up); gl.uniform3fv(u1.uCf, f); gl.uniform4f(u1.uPtr, ptr.sx / vw * 2 - 1, 1 - ptr.sy / lvh * 2, still || night ? 0 : ptr.on * (.30 + sp2 * .8), vw < 760 ? .30 : .24); gl.uniform2f(u1.uPv, clamp(ptr.vx, -2, 2), clamp(ptr.vy, -2, 2));
    gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, S[nxt]); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, CNT); gl.endTransformFeedback(); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); cur = nxt;

    // 2. their shadow
    gl.disable(gl.DEPTH_TEST);
    if (!night) { gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SR, SR); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(SHADOW.p); gl.uniform3fv(SHADOW.u.uL, Lw); gl.uniform1f(SHADOW.u.uS, SS = mix(kA.ss, kB.ss, e)); gl.uniform1f(SHADOW.u.uRes, SR); gl.bindVertexArray(drawVao[cur]); gl.drawArrays(gl.POINTS, 0, CNT); gl.disable(gl.BLEND) }

    // 3. the world behind: one, or one opening through the other
    gl.bindFramebuffer(gl.FRAMEBUFFER, msF); gl.viewport(0, 0, PW, PH); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    if (prime.length && dt < .5 && !night && t === 0 && now > prime[0][1] && ready(prime[0][0])) { const q = finish(prime.shift()[0]); gl.viewport(0, 0, 1, 1); gl.useProgram(q.p); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, blank); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.viewport(0, 0, PW, PH) }
    const wide = Math.min(1, asp / 1.2), two = !night && A.look.world !== B.look.world && e > 0;
    const paint = (V, cam, m, veil) => {
      const W = warm(V.world); let q = veil ? W.veil : W.main; if (!q) return; if (dt < .5 && !ready(q)) { if (veil) return; q = warm('day').main } // still compiling: a plain sky in the same colours, rather than a frozen page
      const s = finish(q).u, I = WORLDS[V.world].img || [], pn = WORLDS[V.world].pn || [2.1, -.03, .572, 0]; gl.useProgram(q.p); gl.bindVertexArray(none);
      const put = (i, t, n) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(n, i) }, have = I.map(n => { const p = pic(n); if (p.t) p.a = dt > .5 ? 1 : Math.min(1, p.a + dt * 2.2); return p });
      put(0, shT, s.uShT); put(1, have[0] && have[0].t || blank, s.uPano); put(2, have[1] && have[1].t || blank, s.uAux); gl.activeTexture(gl.TEXTURE0);
      gl.uniform3fv(s.uE, E); gl.uniform3fv(s.uCr, r); gl.uniform3fv(s.uCu, up); gl.uniform3fv(s.uCf, f); gl.uniform3fv(s.uTop, V.top); gl.uniform3fv(s.uHor, V.hor); gl.uniform3fv(s.uFlo, V.flo); gl.uniform3fv(s.uSunC, V.sun);
      // the sun keeps its place behind the sculpture whatever the camera angle
      const sd = [V.dir[0] * wide, V.dir[1], V.dir[2]], sw = [0, 1, 2].map(i => r[i] * sd[0] + (i === 1 ? sd[1] : 0) + (i === 0 ? -syw : i === 2 ? -cy : 0) * -sd[2]); gl.uniform3fv(s.uSunD, unit(sw));
      gl.uniform2f(s.uSh, sx, sy); gl.uniform1f(s.uAsp, asp); gl.uniform1f(s.uTan, T); gl.uniform1f(s.uSunR, V.r * wide); gl.uniform1f(s.uTime, still ? 2 : now); gl.uniform1f(s.uS, SS); gl.uniform1f(s.uCloud, V.cloud || 0); gl.uniform1f(s.uSea, V.sea || 0); gl.uniform1f(s.uPix, 2 * T / PH); gl.uniform1f(s.uShA, V.sh); gl.uniform1f(s.uMixT, m); gl.uniform1f(s.uP, V.p || 0); gl.uniform1f(s.uRun, ride.run % 4000); gl.uniform1f(s.uPulse, beat.pulse); gl.uniform1f(s.uStar, V.world === 'hall' ? (A.f === 'tree' ? 1 - e : 0) + (B.f === 'tree' ? e : 0) : V.world === 'gorge' ? mix(A.f === 'bridge' ? A.q : 0, B.f === 'bridge' ? B.q : A.q, B.f === 'bridge' ? e : 0) : 0); gl.uniform1f(s.uOn, beat.on); gl.uniform1fv(s.uBand, beat.bands);
      gl.uniform2f(s.uHave, have[0] ? have[0].a : 0, have[1] ? have[1].a : 0); gl.uniform4f(s.uPn, pn[0], pn[1], pn[2], pn[3] + (cam ? cam.yaw : 0)); if (veil) gl.uniform1f(s.uVeil, m);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const VA = two ? Object.assign({}, A.look, { p: A.p }) : L, VB = two ? Object.assign({}, B.look, { p: B.p }) : null;
    paint(VA, night ? null : two ? A.cam : c, 1); if (two) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); paint(VB, B.cam, Math.min(e, .999)); gl.disable(gl.BLEND) }

    // 4. reflection, then beads (or stars)
    gl.bindVertexArray(drawVao[cur]); const px = PH / 2 / T;
    if (night) {
      const g = STAR.u; gl.useProgram(STAR.p); gl.uniformMatrix4fv(g.uVP, false, M); gl.uniform3fv(g.uE, E); gl.uniform1f(g.uDpr, PH / lvh); gl.uniform1f(g.uTime, still ? 2 : now); gl.uniform1f(g.uMax, maxPt); { const q = pic('night'); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.t || blank); gl.uniform1i(g.uPano, 1); gl.uniform1f(g.uHv, q.t ? 1 : 0); gl.activeTexture(gl.TEXTURE0) } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(g.uFlip, 1); gl.drawArrays(gl.POINTS, 0, CNT); gl.uniform1f(g.uFlip, 0); gl.drawArrays(gl.POINTS, 0, CNT); gl.disable(gl.BLEND);
    } else {
      const g = BEAD.u; gl.useProgram(BEAD.p); gl.enable(gl.DEPTH_TEST); gl.uniformMatrix4fv(g.uVP, false, M); gl.uniform1f(g.uPx, px); gl.uniform1f(g.uMax, maxPt); gl.uniform3fv(g.uL, Lv); gl.uniform3fv(g.uTop, L.top); gl.uniform3fv(g.uHor, L.hor); gl.uniform3fv(g.uFlo, L.flo); gl.uniform3fv(g.uKey, L.key); gl.uniform2f(g.uRefl, mix(kA.refl[0], kB.refl[0], e), mix(kA.refl[1], kB.refl[1], e)); gl.uniform1f(g.uRip, L.rip || 0); gl.uniform1f(g.uTime, still ? 2 : now); gl.uniform3fv(g.uRim, L.rim); gl.uniform1f(g.uAmb, L.amb); { const q = [L.dir[0], L.dir[1] + .35, 0], m = Math.hypot(...q) || 1; gl.uniform3f(g.uRimD, q[0] / m, q[1] / m, 0) }
      const bark = fa.wood || fb.wood, grown = same ? 1.2 : 1.2 * smooth(fa.wood ? 1 - t / .45 : (t - .52) / .48); // the big tree's wood grows once its beads are nearly in place
      const wood = flip => { const q = WOOD.u; gl.useProgram(WOOD.p); gl.bindVertexArray(bark.v); gl.uniformMatrix4fv(q.uVP, false, M); gl.uniform3fv(q.uE, E); gl.uniform1f(q.uTime, still ? 2 : now); gl.uniform1f(q.uFlip, flip); gl.uniform2f(q.uRefl, mix(kA.refl[0], kB.refl[0], e), mix(kA.refl[1], kB.refl[1], e)); gl.uniform3fv(q.uL, Lw); gl.uniform3fv(q.uFlo, L.flo); gl.uniform3fv(q.uKey, L.key); gl.uniform1f(q.uAmb, L.amb); gl.uniform1f(q.uGrow, grown); gl.drawArrays(gl.TRIANGLES, 0, bark.n); gl.bindVertexArray(drawVao[cur]); gl.useProgram(BEAD.p) };
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); if (bark && grown > .01) wood(1); gl.uniform1f(g.uFlip, 1); gl.drawArrays(gl.POINTS, 0, CNT); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); if (bark && grown > .01) wood(0);
      if (kA.fill || kB.fill) { const q = FILL.u, k = same ? 1 : t < .5 ? (kA.fill ? smooth(1 - t / .30) : 0) : kB.fill ? smooth((t - .72) / .28) : 0; if (k > .03) { gl.useProgram(FILL.p); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniformMatrix4fv(q.uVP, false, M); gl.uniform1f(q.uPx, px); gl.uniform1f(q.uMax, maxPt); gl.uniform1f(q.uFill, k); gl.uniform3fv(q.uL, Lv); gl.uniform3fv(q.uFlo, L.flo); gl.uniform3fv(q.uKey, L.key); gl.uniform1f(q.uAmb, L.amb); gl.drawArrays(gl.POINTS, 0, CNT); gl.useProgram(BEAD.p) } } // a solid layer under bark, petals and towers
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(g.uFlip, 0); gl.drawArrays(gl.POINTS, 0, CNT); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      if (beat.pulse > .02 || kA.mat.some(x => x < 0) || kB.mat.some(x => x < 0)) { const q = HALO.u; gl.useProgram(HALO.p); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniformMatrix4fv(q.uVP, false, M); gl.uniform1f(q.uPx, px); gl.uniform1f(q.uMax, maxPt); gl.uniform1f(q.uTime, still ? 2 : now); gl.uniform1f(q.uPulse, beat.pulse); gl.uniform1f(q.uFlip, 0); gl.drawArrays(gl.POINTS, 0, CNT); if (L.rip) { gl.disable(gl.DEPTH_TEST); gl.uniform1f(q.uFlip, 1); gl.drawArrays(gl.POINTS, 0, CNT) } gl.disable(gl.BLEND); gl.depthMask(true) }
      if (kA.streak || kB.streak) { const q = STREAK.u; gl.useProgram(STREAK.p); gl.bindVertexArray(streakVao[cur]); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniformMatrix4fv(q.uVP, false, M); gl.uniform2f(q.uHalf, PW / 2, PH / 2); gl.uniform1f(q.uPx, px); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, CNT); gl.disable(gl.BLEND); gl.depthMask(true) }
      gl.disable(gl.DEPTH_TEST);
      // light beams, mist and weather in front of the beads
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); paint(VA, two ? A.cam : c, two ? 1 - e : 1, true); if (two) paint(VB, B.cam, e, true); gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scF); gl.blitFramebuffer(0, 0, PW, PH, 0, 0, PW, PH, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);

    // 5. liquid glass
    const pb = onI >= 0 && !night ? BEATS[onI].box : null, kp = 1 - Math.exp(-dt * 7);
    if (pb) { if (pan < .03) box = [pb[0], pb[1] + 40, pb[2] * .82, pb[3] * .82]; box = box.map((v, i) => v + (pb[i] - v) * kp) } pan += ((pb ? 1 : 0) - pan) * (1 - Math.exp(-dt * (pb ? 6 : 9))); if (pan < .003) pan = 0; if (still) { pan = pb ? 1 : 0; if (pb) box = pb.slice() }
    { const q = onI >= 0 && !night && BEATS[onI].tb ? BEATS[onI] : null, now_ = dt > .5 || still; if (q !== hazeOn) { hazeA *= Math.exp(-dt * 9); if (hazeA < .04 || now_) { hazeOn = q; hazeA = 0 } } else if (q) hazeA += (1 - hazeA) * (1 - Math.exp(-dt * 4)); if (now_) hazeA = hazeOn ? 1 : 0 }
    const z = PH / lvh, g = GLASS.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(GLASS.p); gl.bindVertexArray(none); gl.bindTexture(gl.TEXTURE_2D, scT); gl.generateMipmap(gl.TEXTURE_2D);
    if (flow) { const q = FLOW.u; gl.useProgram(FLOW.p); gl.bindFramebuffer(gl.FRAMEBUFFER, flow[1 - fcur].f); gl.viewport(0, 0, 160, 96); gl.bindTexture(gl.TEXTURE_2D, flow[fcur].t); gl.uniform1i(q.uS, 0); gl.uniform2f(q.uM, ptr.sx / vw, 1 - ptr.sy / lvh); gl.uniform2f(q.uV, clamp(ptr.vx * .9, -1.4, 1.4), clamp(ptr.vy * .9, -1.4, 1.4)); gl.uniform1f(q.uAsp, asp); gl.uniform1f(q.uKeep, dt > .5 || still ? 0 : Math.exp(-Math.min(dt, .05) * 2.6)); gl.uniform1f(q.uOn, still ? 0 : ptr.on); gl.drawArrays(gl.TRIANGLES, 0, 3); fcur = 1 - fcur; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, PW, PH); gl.useProgram(GLASS.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, flow[fcur].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scT) } else { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, blank); gl.activeTexture(gl.TEXTURE0) }
    { const k = (L.ray || 0) * smooth(intro), s2 = [r[0] * L.dir[0] * wide + (-syw) * -L.dir[2], L.dir[1], r[2] * L.dir[0] * wide + (-cy) * -L.dir[2]], q = [0, 1, 3].map(i => M[i] * s2[0] + M[4 + i] * s2[1] + M[8 + i] * s2[2]); if (k > .002) { const b = BEAM.u; gl.useProgram(BEAM.p); gl.bindFramebuffer(gl.FRAMEBUFFER, bmF); gl.viewport(0, 0, BW, BH); gl.uniform1i(b.uS, 0); gl.uniform2f(b.uSun, q[0] / q[2] * .5 + .5, q[1] / q[2] * .5 + .5); gl.uniform1f(b.uTime, now); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, PW, PH); gl.useProgram(GLASS.p) } gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, bmT); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(g.uBeam, 2); gl.uniform1i(g.uFl, 1); gl.uniform3f(g.uRay, 0, 0, k) }
    { const h = night ? ask : hazeOn, on = night ? 1 : hazeA, dy = night ? askY - sm : 0; if (h && on > .01) { const q = h.tb, k = h.shade; gl.uniform4f(g.uTb, q[0] * z, PH - (q[1] + dy) * z, q[2] * z, q[3] * z); gl.uniform4f(g.uTc, k[0], k[1], k[2], k[3] * on) } else gl.uniform4f(g.uTc, 0, 0, 0, 0) }
    gl.uniform1f(g.uDof, L.dof || 0); gl.uniform1f(g.uFoc, .5 + sy * .5);
    gl.uniform1i(g.uS, 0); gl.uniform2f(g.uRes, PW, PH); gl.uniform1f(g.uD, z); gl.uniform1f(g.uTime, now); gl.uniform1f(g.uVig, night ? .5 : .07); gl.uniform2f(g.uInk, flood, night ? 1 : 0); gl.uniform4f(g.uBox, box[0] * z, PH - box[1] * z, box[2] * z, box[3] * z); gl.uniform4f(g.uBp, Math.min(30, box[3]) * z, pan, .56, 0); gl.uniform4f(g.uBar, ...L.barc, night ? 0 : L.bar || 0); gl.uniform3fv(g.uTint, L.tint);
    gl.uniform3fv(g.uBlob, drops.flatMap(d => [d.x * z, PH - d.y * z, d.r * z])); gl.drawArrays(gl.TRIANGLES, 0, 3);
    headlines(dt, night, Lv, z);

    // place names on the map, and two names in the night sky
    const spot = (el, p, dy) => { const q = [0, 1, 3].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]); spot.x = (q[0] / q[2] * .5 + .5) * vw; el.style.transform = `translate3d(${((q[0] / q[2] * .5 + .5) * vw).toFixed(1)}px,${((.5 - q[1] / q[2] * .5) * lvh).toFixed(1)}px,0) translate(-50%,${dy})`; return (.5 - q[1] / q[2] * .5) * lvh };
    const showMap = !night && (A.f === 'map' || B.f === 'map') && (A.f !== 'bike' || t > .8) && (B.f === 'map' || t < .12); if (showMap !== mapOn) { mapOn = showMap; places.style.opacity = showMap ? 1 : 0 }
    if (showMap || placesAway > now) { if (showMap) placesAway = now + .5; const R = Shapes.road(), near = A.f === 'map' && B.f === 'map' ? (e < .5 ? A.stop : B.stop) : A.f === 'map' ? A.stop : B.stop; names.forEach((el, i) => { const q = R.pins[i], y = spot(el, [q[0] + [.28, .74, .30, -.24, .30, .3][i], q[1] + .12 + [.36, .16, .46, .64, .66, .60][i] * Math.min(1, ride.up[i]), q[2]], '-100%'); el.style.visibility = y < 92 || (pan > .15 && i !== near && Math.abs(spot.x - box[0]) < box[2] + 30 && Math.abs(y - 14 - box[1]) < box[3] + 12) ? 'hidden' : ''; if (near !== nearOn) el.classList.toggle('here', i === near) }); nearOn = near }
    const low = askY - sm, inSky = night && low < lvh * .35; if (inSky !== skyOn) { skyOn = inSky; sky.style.opacity = inSky ? 1 : 0 }
    if (night) { const tall = Shapes.tall(), a = tall ? .13 : .2, v = tall ? .74 : .36, far = (a, v) => [Math.sin(a) * Math.cos(v) * 60, Math.sin(v) * 60, -Math.cos(a) * Math.cos(v) * 60]; const roof = low + askTop - 34, put = (el, p, dy, room) => { el.style.visibility = spot(el, p, dy) + room > roof ? 'hidden' : '' }; put(skyNames[1], far(a, v), '24px', 44); put(skyNames[0], tall ? far(-.13, .60) : far(-.06, .50), '-50%', 12) }
    // labels pinned to points in the sculpture
    if (onI >= 0) for (const { t: el, p } of BEATS[onI].tags) { const q = [0, 1, 3].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]), hw = (el.half || (el.half = el.offsetWidth / 2)) + 8; el.style.transform = `translate3d(${clamp((q[0] / q[2] * .5 + .5) * vw, hw, vw - hw).toFixed(1)}px,${((.5 - q[1] / q[2] * .5) * lvh).toFixed(1)}px,0) translate(-50%,-100%)` }
  }

  // the bike on the map: where it is, which way it faces, how far its wheels have turned, and which landmarks are up
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], SMALL = .20;
  function rider(A, B, t, e, dt, u) {
    const inMap = A.f === 'map' || B.f === 'map'; if (A.f !== 'bike' && B.f !== 'bike' && !inMap) return;
    let grow = 0; // 0: full size, standing where the big bike stands. 1: small, on the road
    let P = [.02, FLOOR, 0], f = [1, 0, 0], up = [0, 1, 0], side = [0, 0, 1], S = 1, to = 0;
    if (inMap) {
      const R = Shapes.road(); to = mix(A.f === 'map' ? R.stops[A.stop] : R.stops[B.stop], B.f === 'map' ? R.stops[B.stop] : R.stops[A.stop], e); grow = A.f === 'bike' ? smooth(clamp(t * 1.15)) : 1;
      const ds = to - ride.s; if (Math.abs(ds) > .0004 && dt < .5) ride.dir = ds > 0 ? 1 : -1; ride.s = to; ride.wheel += Math.abs(ds) / (.69 * SMALL);
      ride.flip += ((ride.dir > 0 ? 0 : 1) - ride.flip) * (dt > .5 ? 1 : 1 - Math.exp(-dt * 7));
      const hb = 1.3 * SMALL, a = R.at(to - hb), b = R.at(to + hb), v = unit([b[0] - a[0], (b[1] - a[1]) * .5, b[2] - a[2]]); let lift = 0; for (let i = 0; i <= 6; i++) { const k = i / 6; lift = Math.max(lift, R.ground(mix(a[0], b[0], k), mix(a[2], b[2], k)) - mix(a[1], b[1], k) - (k > .15 && k < .85 ? .07 : 0)) }
      ride.lift += (lift - ride.lift) * (dt > .5 ? 1 : 1 - Math.exp(-dt * 9));
      let sd = unit(cross(v, [0, 1, 0])), u2 = cross(sd, v); const w = Math.PI * ride.flip, c = Math.cos(w), s = Math.sin(w), f2 = v.map((x, i) => x * c + sd[i] * s); sd = sd.map((x, i) => x * c - v[i] * s);
      const C = [0, 1, 2].map(i => (a[i] + b[i]) / 2 + u2[i] * ride.lift); f = unit(mix3(f, f2, grow)); up = unit(mix3(up, u2, grow)); side = unit(cross(f, up)); up = cross(side, f); P = mix3(P, C, smooth(clamp(t * 1.3 * (A.f === 'bike' ? 1 : 9)))); S = A.f === 'bike' ? Math.pow(SMALL, grow) : SMALL;
      if (A.f !== 'bike') P = C;
      gl.uniform1f(u.uRide, to / R.L); gl.uniform3fv(u.uPin, R.pins.flat()); gl.uniform1fv(u.uStop, ride.up = R.stops.map((q, i) => { const k = i ? clamp((to - q + .34) / .30) : clamp(grow * 3 - 2), m = k - 1; return k <= 0 ? 0 : 1 + 2.7 * m * m * m + 1.7 * m * m }));
    }
    if (A.f === 'bike' || B.f === 'bike') ride.wheel += Math.min(dt, .05) * 5 * (1 - grow) * (still ? 0 : smooth(t * 3)); // it starts rolling as it leaves
    gl.uniform1f(u.uWheel, ride.wheel % 6283.185); gl.uniform1f(u.uBikeS, S); gl.uniform1f(u.uBikeZ, mix(.024, .047, grow) * S); gl.uniform3fv(u.uBikeP, P); gl.uniformMatrix3fv(u.uBikeM, false, [...f, ...up, ...side]);
  }

  // ---- sound.js is told what this frame shows; the lights and the red bead take the beat from it ----
  const ear = { t: 0, dt: 0, scene: 'dawn', f: 'why', morph: 0, landed: false, ride: 0, pins: ride.up, tier: 0, lit: 0, design: 0, push: 0 }, heard = { a: 0, t: 0, hero: 0, swap: 0, built: 0, f: '', s: 0 }, SCENES = { arena: 'stadium', atlas: 'ride', ink: 'ink', royal: 'royal' };
  function listen(dt) {
    if (!Music) return; const P = where(sm), A = BEATS[P.a], B = BEATS[P.b], t = P.t, b = t < .5 ? A : B, top = sheetTop - sm, bottom = sheetEnd - sm, l = b.el.dataset.look, turns = A.f !== B.f;
    ear.t = still ? 2 : now; ear.dt = dt; const page = top < vh * .45 && bottom > vh * .55; ear.f = page ? '' : b.f; ear.scene = sm >= nightY ? 'night' : page ? 'sheet' : b.f === 'duel' || b.f === 'tree' ? b.f : l === 'track' ? (b.p ? 'race' : 'grid') : l === 'beach' ? (b.p ? 'stone' : 'beach') : SCENES[l] || l;
    const built = A.f === 'bridge' && B.f === 'bridge' ? mix(A.q, B.q, smooth(t)) : b.q; ear.morph = page ? 0 : (turns && heard.a === P.a ? Math.abs(t - heard.t) / dt : 0) + (Math.abs(hero - heard.hero) + Math.abs(swap - heard.swap) + (b.f === 'bridge' && heard.f === 'bridge' ? .5 * Math.abs(built - heard.built) : 0)) / dt * 1.4; heard.swap = swap; heard.built = built; heard.f = b.f; ear.design = swapTo; ear.landed = turns && heard.a === P.a && (t === 1 || t === 0) && heard.t > 0 && heard.t < 1 && !page;
    ear.ride = (ride.s - heard.s) / dt; ear.pins = ride.up; ear.tier = b.f === 'bridge' ? b.q + 100 * b.p : 0; ear.lit = fruitAt >= 0 ? Math.floor(2 + 25 * BEATS[fruitAt].p + .001) : 0; ear.push = still ? 0 : ptr.on * Math.min(1.6, Math.hypot(ptr.vx, ptr.vy)); heard.a = P.a; heard.t = t; heard.hero = hero; heard.s = ride.s; Music.frame(ear);
    const k = 1 - Math.exp(-dt * 6), on = Music.playing && !still ? 1 : 0; beat.on += (on - beat.on) * k; beat.pulse = Music.pulse * beat.on; beat.hop = Music.hop * beat.on * .085; beat.bands.set(Music.bands);
  }

  // ---- the loop, with a quality governor for slower phones ----
  let last = 0, live = true, before = 0, settled = false;
  function frame(ms) {
    if (!live || off.signal.aborted) return; requestAnimationFrame(frame); if (lenis) lenis.raf(ms); if (lost) return;
    const raw = (ms - last) / 1000; last = ms; const dt = clamp(raw, .001, .05); now += dt; const y = scrollY;
    sm = still || Math.abs(y - sm) > vh * 30 ? y : sm + (y - sm) * (1 - Math.exp(-dt * (lenis ? 26 : 13))); lag = mix(lag, (sm - prevSm) / vh / Math.max(dt, .008) * .35, .2); prevSm = sm; intro = Math.min(1, intro + dt / 1.9);
    if (Math.abs(y - lastY) > 4) { navUp = y < lastY || y < 80 ? 1 : 0; lastY = y; nav.classList.toggle('away', !navUp) }
    draw(dt); listen(dt); beatNow = beat.pulse; railTo(sm);
    if (settled || raw > .2 || now < 3) return;
    slow = slow * .95 + raw * .05; if (++frames < 70 || slow < .0215) return;
    if (before && slow > before * .93) { quality = Math.min(1, quality / .82); settled = true } // fewer pixels did not help: the device caps its frame rate, so go back to sharp
    else if (quality > .5) { before = slow; quality *= .82 } else settled = true;
    frames = 0; layout();
  }
  const stopAt = window.stage = { loading: () => Object.values(pics).some(p => !p.t), // draw one exact frame: stage.at(scroll position, seconds). Handy for thumbnails.
    at(y, s) { live = false; sm = prevSm = y; lag = 0; intro = 1; now = s; pan = 0; if (s > 4.2 && y < 9) hero = heroTo = Math.floor((s - 4.2) / 6.5) % 2; for (let i = 0; i < 3; i++) draw(i ? .9 : 0); railTo(y) }, beatY, duskY: () => duskY, beats: BEATS, set design(v) { swapFix = v }
  };

  function boot() {
    layout(); form('why'); let w = vw;
    addEventListener('resize', () => { if (root.clientWidth !== w || Math.abs(canvas.offsetHeight - lvh) > 90) { w = root.clientWidth; layout() } }, quiet);
    if (window.ResizeObserver) { const ro = new ResizeObserver(measure); ro.observe(sheet); off.signal.addEventListener('abort', () => ro.disconnect()) }
    sm = prevSm = scrollY; root.classList.add('ready', 'type'); railH = rail.offsetHeight; last = performance.now(); requestAnimationFrame(frame);
    // the other sculptures are built by a helper, off the page; if it cannot start, they are carved here in the gaps between frames. The worlds compile alongside
    const all = [...new Set(['kyon', ...BEATS.flatMap(b => ['*' + b.look.world, b.f, ...(FORMS[b.f].alt ? [FORMS[b.f].alt] : [])]), '*night', 'coast', 'stars'])].filter(n => n !== 'why'); let hand = null;
    const here = list => { const next = () => { const n = list.shift(); if (!n || lost || off.signal.aborted) return; if (n === 'coast') coastline = coastline || Shapes.coast(); else form(n); setTimeout(next, 90) }; next() }, left = new Set(all.filter(n => n[0] !== '*')), fail = () => { if (hand) { hand.terminate(); hand = null; here([...left]) } };
    const skies = all.filter(n => n[0] === '*'), open = () => { const n = skies.shift(); if (!n || lost || off.signal.aborted) return; const k = n.slice(1), w = warm(k); prime.push([w.main, now + 1.6]); if (w.veil) prime.push([w.veil, now + 1.6]); (WORLDS[k].img || []).forEach(p => { if (p !== 'coast') pic(p) }); setTimeout(open, 90) }; setTimeout(open, 400);
    setTimeout(() => {
      try { hand = new Worker(sculptorURL) } catch (e) { here([...left]); return } off.signal.addEventListener('abort', () => { if (hand) hand.terminate() });
      hand.onerror = fail; hand.onmessage = ({ data: m }) => { if (!hand || lost) return; left.delete(m.n); if (!m.d) { here([m.n]); return } if (m.n === 'coast') coastline = { n: m.size, d: m.d }; else keep(m.n, m.d, m.sz, m.red, m.wood); if (!left.size) { hand.terminate(); hand = null } };
      for (const n of left) hand.postMessage({ n, tall: Shapes.tall(), img: n === 'kyon' ? Shapes.ink('kyon') : null });
    }, 500);
  }
  const first = pic((WORLDS[BEATS[0].look.world].img || [])[0] || 'dawn'); warm(BEATS[0].look.world); warm('day');
  const fonts = document.fonts ? Promise.race([Promise.all([first.done, document.fonts.load('800 80px "Anek Latin"', 'why?'), document.fonts.load('600 80px "Anek Devanagari"', 'क्यों?')]), new Promise(r => setTimeout(r, 3500))]) : Promise.resolve();
  fonts.catch(() => { }).then(() => { try { if (again) { intro = 1; now = 5 } boot() } catch (e) { off.abort(); plain(e) } });
}
}
