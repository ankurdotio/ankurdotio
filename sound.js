/* Sound. Nothing here loads or plays until someone presses the sound button.
   One piece of music, in D at 92 beats a minute, runs through the whole page. Each scene picks its own instruments, chords and tune
   and changes on the beat, so nothing cuts. Effects are tied to what is on screen: thunder follows the lightning, the engine follows the bike.
   Every instrument and effect was synthesised for this page, so there is nothing to license. */
const Sound = (() => {
  // where each clip sits in its file: [start, length] in seconds, and 1 if it loops
  const FILES = { music: { tanpura: [0.26998, 5.21739, 1], santoor3: [5.60737, 3], santoor4: [8.65737, 2.4], sitar2: [11.1074, 3.2], sitar3: [14.3574, 2.6], bansuri: [17.0074, 3.7], pad2: [20.7574, 6.6], pad3: [27.4074, 6.6], choir: [34.0574, 6.6], spicc: [40.7074, 0.62], harpsi: [41.3774, 1.7], pizz: [43.1274, 0.8], kalimba: [43.9774, 1.5], bell: [45.5274, 3.7], bass: [49.2774, 1.5], arp: [50.8274, 1], reese: [51.8774, 2.7], taiko: [54.6274, 1.9], ka: [56.5774, 0.28], ge: [56.9074, 0.75], na: [57.7074, 0.6], tin: [58.3574, 0.95], te: [59.3574, 0.18], kick: [59.5874, 0.55], snare: [60.1874, 0.42], clap: [60.6574, 0.5], shaker: [61.2074, 0.16], hat: [61.4174, 0.08], ohat: [61.5474, 0.38], hands: [61.9774, 0.6], swell: [62.6274, 2.9], settle: [65.5774, 1.7], tick: [67.3274, 0.06], click: [67.4374, 0.16], whoosh: [67.6474, 1.5], pour: [69.2674, 4, 1], chimes: [73.3874, 3] },
    places: { water: [0.26998, 8, 1], wave: [8.38998, 7.6], bird1: [16.04, 0.55], bird2: [16.64, 0.83], bird3: [17.52, 0.63], crowd: [18.27, 8, 1], cheer: [26.39, 3.8], chalk: [30.24, 1.7], school: [31.99, 2.7], wind: [34.81, 8, 1], engine: [43, 2.02399, 1], shing: [45.144, 1.8], clash: [46.994, 1], tock: [48.044, 0.34], crumble: [48.434, 1.5], rain: [50.054, 6, 1], thunder1: [56.174, 5.6], thunder2: [61.824, 5.6], creak: [67.474, 1.3], hum: [68.894, 8, 1], radio: [77.014, 0.32], clunk: [77.384, 1.5], lamp: [78.934, 0.24], go: [79.224, 0.8], racer: [80.144, 1, 1], neon: [81.334, 2, 1], crickets: [83.524, 4, 1] } };
  const CLIP = {}; for (const f in FILES) for (const n in FILES[f]) { const [s, d, l] = FILES[f][n]; CLIP[n] = { f, s, d, l } }

  // notes are counted in semitones from the D above middle C. Each instrument lists the pitches it was made at
  const TUNED = { santoor: [[0, 'santoor3'], [12, 'santoor4']], sitar: [[-12, 'sitar2'], [0, 'sitar3']], flute: [[7, 'bansuri']], pad: [[-12, 'pad2'], [0, 'pad3']], choir: [[0, 'choir']], bow: [[-12, 'spicc']], harpsi: [[0, 'harpsi']], pizz: [[-12, 'pizz']], kalimba: [[0, 'kalimba']], bell: [[12, 'bell']], bass: [[-24, 'bass']], arp: [[0, 'arp']], reese: [[-24, 'reese']] };
  // the mixing desk: level, left to right, how much goes to the hall, how much to the echo
  const DESK = { tanpura: [.30, 0, .22, 0], santoor: [.62, -.18, .42, .16], sitar: [.66, .14, .34, .08], flute: [.17, .06, .55, .14], padL: [.052, -.75, .30, 0], padR: [.052, .75, .30, 0], choir: [.040, 0, .60, 0], bow: [.20, -.12, .30, 0], harpsi: [.42, .20, .34, .05], pizz: [.44, .05, .20, 0], kalimba: [.34, -.08, .34, .12], bell: [.22, .22, .62, .34], bass: [.32, 0, .03, 0], arp: [.13, -.25, .20, .28], reese: [.085, 0, .02, 0],
    taiko: [.44, 0, .34, 0], ka: [.26, .3, .4, 0], ge: [.36, -.05, .12, 0], na: [.30, .12, .20, 0], tin: [.26, .12, .20, 0], te: [.22, .12, .16, 0], kick: [.40, 0, .02, 0], snare: [.34, .04, .16, 0], clap: [.34, -.06, .55, 0], shaker: [.070, .35, .10, 0], hat: [.075, .25, .05, 0], ohat: [.060, .25, .10, 0], hands: [.42, 0, .55, 0], swell: [.20, 0, .40, 0], fx: [1, 0, .20, 0], place: [1, 0, .04, 0] };
  const CHORD = { D: [-12, -5, 2, 4], Bm: [-15, -8, -5, 0], G: [-19, -7, -3, 0], A: [-17, -10, -5, -1], C: [-14, -7, -2, 2], Dm: [-12, -5, 0, 3], Bb: [-16, -9, -4, 0], F: [-21, -9, -2, 3], Gm: [-19, -7, -4, 0], Dl: [-12, -5, -1, 6], E: [-12, -6, -3, 2], Dm9: [-12, -9, -2, 2], G9: [-19, -7, -3, 3], Bb7: [-16, -9, -5, 0], C6: [-14, -10, -5, 0] };
  const ROOT = { D: -24, Bm: -27, G: -19, A: -29, C: -26, Dm: -24, Bb: -28, F: -21, Gm: -19, Dl: -24, E: -22, Dm9: -24, G9: -19, Bb7: -28, C6: -26 };

  // tunes: bars split by |, then step:note/length, sixteen steps to a bar. The first is a phrase that climbs and stops on a question; the last scene answers it
  const ASK = '0:0/4 4:4/2 6:7/6 12:9/4 | 0:7/8 8:4/2 10:7/2 12:12/4 | 0:14/12 12:12/2 14:9/2 | 8:9/2 10:12/2 12:14/6 | 0:7/6 6:9/2 8:12/8 | 0:9/6 8:7/4 12:4/4 | 0:2/8 8:4/4 12:7/4 | 0:2/4 4:7/4 8:14/8';
  const ANSWER = '0:0/4 4:4/2 6:7/6 12:9/4 | 0:7/8 8:4/2 10:7/2 12:12/4 | 0:14/12 12:12/2 14:9/2 | 0:9/4 4:12/4 8:14/8 | 0:9/6 6:7/2 8:5/4 12:9/4 | 0:11/8 8:14/4 12:11/4 | 0:12/16 | 4:16/2 6:19/10';
  const KEHERWA = { ge: 'X.x.........X...', na: 'X...x...x.....x.', tin: '......x.....x...', te: '..........x.....' }; // the eight-beat cycle: dha ge na tin, na te dhin na
  const SCORE = {
    dawn: { ch: 'D D Bm G D Bm G A', vol: 1, tan: 1, pad: .8, tunes: [{ i: 'santoor', t: ASK, g: .85 }], places: { water: .085 }, now_: { clips: ['bird1', 'bird2', 'bird3'], gap: [2.4, 6.5], g: .030 } },
    stadium: { ch: 'D A Bm G', vol: 0.8, pad: 1.1, choir: 1, bass: 'X.....x.x.....x.', drums: { kick: 'X...x...X...x...', hands: '....X.......X...', taiko: 'X.........x.....................', shaker: 'x.x.x.x.x.x.x.x.' }, arps: [{ i: 'santoor', p: 'x..x..x.x..x..x.', seq: [0, 2, 3, 1], up: 12, g: .42 }], tunes: [{ i: 'flute', t: '0:12/6 6:11/2 8:9/4 12:7/4 | 0:9/6 6:7/2 8:4/8 | 0:7/4 4:9/4 8:12/4 12:14/4 | 0:14/10 12:12/4 | 0:16/6 6:14/2 8:12/8 | 0:11/6 6:9/2 8:7/8 | 0:9/4 4:12/4 8:14/4 12:16/4 | 0:14/16', g: .9 }], places: { crowd: .13 } },
    class: { ch: 'D G D A', vol: 1.25, pad: .5, bass: 0, arps: [{ i: 'pizz', p: 'x.....x.x...x...', seq: [0, 1, 0, 2], up: 0, g: .8 }], drums: { shaker: '..x...x...x...x.', te: '....o.......o.o.', kick: 'x.......x.......' }, tunes: [{ i: 'kalimba', t: '0:0/3 3:7/3 6:4/2 8:12/2 10:7/2 12:9/2 14:7/2 | 0:5/3 3:9/3 6:12/2 8:14/2 10:12/2 12:9/4 | 0:4/3 3:7/3 6:12/2 8:16/2 10:14/2 12:12/4 | 0:11/3 3:9/3 6:7/2 8:4/4 12:2/4', g: .9 }], places: {} },
    pass: { ch: 'D G Bm A', vol: 0.9, tan: .8, pad: 1, choir: .6, tunes: [{ i: 'flute', t: '0:7/10 10:9/3 13:12/3 | 0:9/12 12:7/4 | 0:4/6 6:7/4 10:4/2 12:2/4 | 0:2/14 | 0:12/8 8:14/4 12:16/4 | 0:14/6 6:12/2 8:9/8 | 0:7/4 4:9/4 8:4/8 | 0:4/4 4:2/12', g: 1.05 }], places: { wind: .13 } },
    ride: { ch: 'D C G D', vol: 0.88, tan: .5, pad: .6, bass: 'X..x..x.X..x....', drums: { ...KEHERWA, kick: 'X.......x.......', shaker: 'x.xxx.xxx.xxx.xx', hands: '....x.......x...' }, arps: [{ i: 'santoor', p: '..x...x...x...x.', seq: [3, 2, 1, 2], up: 12, g: .30 }], tunes: [{ i: 'sitar', t: '0:0/2 3:0/1 4:4/2 6:5/2 8:7/4 12:5/2 14:4/2 | 0:2/2 2:5/2 4:7/3 8:5/2 10:2/2 12:-2/4 | 0:5/2 3:5/1 4:9/2 6:12/2 8:9/4 12:7/2 14:5/2 | 0:4/2 2:2/2 4:4/2 6:2/2 8:0/8', g: .9 }, { i: 'flute', from: 4, of: 8, t: '0:12/10 10:10/2 12:9/4 | 0:10/6 6:9/2 8:7/8 | 0:9/6 6:7/2 8:5/4 12:9/4 | 0:7/16', g: .75 }], places: { wind: .05 } },
    ink: { ch: 'Dm Dm Bb C', vol: 0.95, pad: .75, drums: { taiko: 'X.....x.x...X.......x.x.X...x.x.', ka: '....x.......x.......x.....x.x...' }, tunes: [{ i: 'santoor', t: '0:12/3 3:10/1 4:7/4 8:10/2 10:7/2 12:5/4 | 0:3/3 3:5/1 4:7/12 | 0:12/2 2:15/2 4:17/4 8:15/2 10:12/2 12:10/4 | 0:7/8 8:5/2 10:7/2 12:10/4', g: .95 }], places: { wind: .05 } },
    duel: { ch: 'Dm Dm Bb C', vol: 0.88, pad: .8, drums: { taiko: 'X..x..x.X...x.x.X..x..x.X.X.x.xx', ka: '..x...x...x...x...x...x...x.x.x.' }, arps: [{ i: 'bow', p: 'X.x.x.X.x.x.X.x.', seq: [0, 0, 1, 0], up: 0, g: .9 }], tunes: [{ i: 'santoor', t: '0:12/3 3:10/1 4:7/4 8:10/2 10:7/2 12:5/4 | 0:3/3 3:5/1 4:7/12 | 0:12/2 2:15/2 4:17/4 8:15/2 10:12/2 12:10/4 | 0:7/8 8:5/2 10:7/2 12:10/4', g: .9 }], places: { wind: .06 } },
    gorge: { ch: 'D D G D', vol: 1.05, tan: 1.1, pad: .75, choir: .5, drums: { ...KEHERWA }, arps: [{ i: 'pizz', p: 'X.......x.......', seq: [0, 2], up: 0, g: .7 }], tunes: [{ i: 'sitar', t: '0:7/4 4:9/2 6:7/2 8:4/4 12:5/2 14:4/2 | 0:2/6 6:0/2 8:2/8 | 0:5/4 4:9/2 6:11/2 8:12/6 14:11/2 | 0:9/3 3:7/1 4:9/2 6:7/2 8:4/8 | 0:12/4 4:14/2 6:16/2 8:14/2 10:12/2 12:11/2 14:9/2 | 0:7/8 8:9/2 10:11/2 12:9/4 | 0:12/4 4:9/2 6:7/2 8:5/4 12:4/2 14:2/2 | 0:0/12', g: 1 }], places: { water: .055, wind: .035 }, now_: { clips: ['bird2', 'bird3'], gap: [5, 11], g: .014 } },
    royal: { ch: 'Dm Gm A Dm', vol: 1.25, pad: .95, arps: [{ i: 'harpsi', p: 'x.x.x.x.x.x.x.x.', seq: [0, 1, 2, 3, 2, 1, 2, 1], up: 12, g: .62 }, { i: 'pizz', p: 'X.......x.......', seq: [0, 0], up: 0, g: 1 }], drums: { taiko: 'x...............' }, tunes: [{ i: 'bell', t: '0:12/6 6:11/2 8:12/4 12:14/4 | 0:15/8 8:14/4 12:12/4 | 0:11/8 8:8/4 12:11/4 | 0:12/14', g: .75 }], places: {} },
    tree: { ch: 'G A Bm D', vol: 0.88, pad: 1, choir: .9, bass: 'X.......x.......', arps: [{ i: 'santoor', p: 'x.x.x.x.x.x.x.x.', seq: [0, 1, 2, 3, 2, 1, 3, 2], up: 12, g: .34 }], tunes: [{ i: 'flute', t: '0:9/4 4:12/4 8:14/8 | 0:16/4 4:14/4 8:11/8 | 0:12/4 4:14/2 6:12/2 8:9/8 | 0:7/4 4:9/4 8:12/8', g: .95 }], places: {}, now_: { clips: ['chimes'], gap: [7, 12], g: .035 } },
    beach: { ch: 'G D A Bm', vol: 1.32, pad: .7, tunes: [{ i: 'kalimba', t: '0:9/4 6:7/2 8:5/8 | 0:7/4 6:4/2 8:0/8 | 0:2/4 6:4/2 8:7/8 | 0:9/4 4:7/2 6:4/2 8:2/8', g: 1 }], places: { water: .10 } },
    stone: { ch: 'G A D D', vol: 1.18, pad: 1, choir: .7, bass: 'X...............', tunes: [{ i: 'santoor', t: '0:9/4 4:12/4 8:14/8 | 0:11/4 4:14/4 8:16/8 | 0:14/4 4:12/12 | 8:7/2 10:9/2 12:12/4', g: .95 }], places: { water: .10 } },
    storm: { ch: 'Dm Bb F C', vol: 1, pad: 1.1, choir: 1, bass: 'X.......x.......', arps: [{ i: 'bow', p: 'XxxxXxxxXxxxXxxx', seq: [0, 0, 1, 0], up: 0, g: .85 }], drums: { taiko: 'X..x..x.X.......X..x..x.X...x.x.' }, tunes: [{ i: 'choir', t: '0:3/8 8:5/8 | 0:0/12 12:-2/4 | 0:7/8 8:5/4 12:3/4 | 0:2/16', g: 2.0 }], places: { rain: .13, wind: .10 } },
    orbit: { ch: 'Dl E', per: 2, vol: 1.28, pad: 1.25, choir: .8, stars: { i: 'bell', of: [12, 14, 18, 19, 23, 26], p: .20, g: .55 }, places: { hum: .11 } },
    grid: { ch: 'Dm', vol: 1.25, pad: .5, bass: 'X.......X.......', drums: { kick: 'X..x............', hat: 'x.x.x.x.x.x.x.x.' }, arps: [{ i: 'arp', p: 'xxxxxxxxxxxxxxxx', seq: [0], up: 0, g: .45 }], places: { crowd: .06, racer: 0 } },
    race: { ch: 'Dm Dm Bb C', vol: 1.35, pad: .8, reese: 1, arps: [{ i: 'arp', p: 'xxxxxxxxxxxxxxxx', seq: [0, 1, 2, 3, 2, 3, 1, 2], up: 12, g: 1 }], drums: { kick: 'X....x..X....x..', snare: '..X...X...X...X.', hat: 'xoxoxoxoxoxoxoxo', ohat: '...x.......x...x' }, places: { racer: 0, wind: .045 } }, // drum and bass: its 174-odd beats are ours counted twice
    city: { ch: 'Dm9 G9 Bb7 C6', vol: 0.88, pad: 1.1, bass: 'x.xxx.xxx.xxx.xx', drums: { kick: 'X...X...X...X...', clap: '....X.......X...', hat: '..x...x...x...x.', shaker: 'x.xxx.xxx.xxx.xx' }, arps: [{ i: 'arp', p: 'x.xxx.xxx.xxx.xx', seq: [0, 1, 2, 3, 2, 1], up: 12, g: .85 }], tunes: [{ i: 'bell', t: '0:7/4 4:12/8 12:14/4 | 0:15/6 6:14/2 8:12/8 | 0:12/4 4:10/4 8:7/8 | 0:9/4 4:10/4 8:14/8', g: .8 }], places: { neon: .007 } },
    sheet: { ch: 'Bm G D A', vol: 0.8, pad: .9, bass: 'X.........x.....', drums: { kick: 'x.........x.....', hat: '..o...o...o...o.', te: '....o.......o...' }, arps: [{ i: 'kalimba', p: 'x...x..x..x.....', seq: [1, 2, 3, 2], up: 12, g: .55 }], places: {} },
    night: { ch: 'D D Bm G G A D D', vol: 1.05, tan: .9, pad: .9, choir: .8, tunes: [{ i: 'santoor', t: ANSWER, g: .85 }], places: { crickets: .035, wind: .04 } }
  };
  const VEL = { X: 1, x: .68, o: .36 }, tune = q => q.split('|').map(b => b.trim().split(/\s+/).filter(Boolean).map(n => { const [a, r] = n.split(':'), [k, l] = r.split('/'); return [+a, +k, +l] }));
  for (const k in SCORE) { const s = SCORE[k]; s.ch = s.ch.split(' '); s.per = s.per || 1; for (const q of s.tunes || []) q.bars = tune(q.t) }
  const BPM = 92, STEP = 60 / BPM / 4, rnd = Math.random;

  // ---- a studio: clips in, sound out. It works on a live page and on a tape, which is how the mix was checked ----
  function studio(c, tape) {
    const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -15; lim.knee.value = 14; lim.ratio.value = 3.2; lim.attack.value = .006; lim.release.value = .22; const out = gain(0, c.destination); lim.connect(out);
    const eq = (type, f, g) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (g) b.gain.value = g; return b }, cut = eq('highpass', 38), low = eq('lowshelf', 120, -2.5), air = eq('highshelf', 4200, 3.5); cut.connect(low); low.connect(air); air.connect(lim); // small speakers: less rumble, a little more air
    const music = gain(1, cut), hall = c.createConvolver(), wet = gain(.95, lim), echo = c.createDelay(1.5), back = gain(.38), dark = c.createBiquadFilter();
    { const n = Math.round(c.sampleRate * (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 1.9 : 2.9)), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, a = t < .016 ? 0 : Math.exp(-t * 2.35) * (1 - Math.exp(-(t - .016) * 160)), w = .80 * Math.exp(-t * 1.25) + .07; l += w * ((rnd() * 2 - 1) - l); d[i] = l * a } } hall.buffer = ir; hall.connect(wet) } // a hall that loses its brightness as it fades
    echo.delayTime.value = STEP * 3; dark.type = 'lowpass'; dark.frequency.value = 2700; echo.connect(dark); dark.connect(back); back.connect(echo); dark.connect(music); dark.connect(hall);
    const strips = {}; for (const n in DESK) { const [v, p, h, e] = DESK[n], g = gain(v), s = c.createStereoPanner ? c.createStereoPanner() : gain(1); if (s.pan) s.pan.value = p; g.connect(s); s.connect(n === 'fx' || n === 'place' ? lim : music); if (h) s.connect(gain(h, hall)); if (e) s.connect(gain(e, echo)); strips[n] = g }
    // one clip: at time t, at rate r and level g, swelling in over a, held for len and let go over rel
    const play = (n, t, o = {}) => {
      const q = CLIP[n], b = tape[q.f]; if (!b) return null; const s = c.createBufferSource(), g = c.createGain(), r = o.r || 1; s.buffer = b.buf; s.playbackRate.value = r; const from = q.s + b.shift, v = o.g === undefined ? 1 : o.g, a = o.a || 0, full = q.d / r;
      if (o.loop) { s.loop = true; s.loopStart = from; s.loopEnd = from + q.d; g.gain.value = 0; s.connect(g); g.connect(o.to || strips.place); s.start(t, from + (o.off || 0) * q.d); return { s, g: g.gain, r: s.playbackRate } }
      const len = Math.min(o.len || full, full), rel = o.rel === undefined ? .03 : o.rel; if (a) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(a, len)) } else g.gain.setValueAtTime(v, t);
      let dest = o.to || strips.fx; if (o.hold) { const h = gain(1, dest); o.hold.push({ g: h.gain, end: t + len + rel }); dest = h }
      if (o.len) g.gain.setTargetAtTime(0, t + len, rel / 3.2); if (o.bend) { s.playbackRate.setValueAtTime(r * o.bend, t); s.playbackRate.linearRampToValueAtTime(r, t + .11) }
      s.connect(g); if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(), w = o.pan; if (w.length) { p.pan.setValueAtTime(w[0], t); p.pan.linearRampToValueAtTime(w[1], t + w[2]) } else p.pan.value = w; g.connect(p); p.connect(dest) } else g.connect(dest); s.start(t, from, Math.min(q.d, (len + rel * 1.6) * r)); return { s, g: g.gain, r: s.playbackRate };
    };
    const note = (i, k, t, o) => { let best = TUNED[i][0]; for (const q of TUNED[i]) if (Math.abs(q[0] - k) < Math.abs(best[0] - k)) best = q; return play(best[1], t, Object.assign({ to: strips[i === 'pad' ? o.side : i], r: Math.pow(2, (k - best[0] + (o.fine || 0)) / 12) }, o)) };

    // the conductor: everything a scene plays on one sixteenth
    const hold = []; let sung = -1; // long notes still sounding, and the last bar that got its chord
    function chord(s, bar, t, len) { sung = bar; const k = CHORD[s.ch[Math.floor(bar / s.per) % s.ch.length]]; if (s.pad) for (const n of k) { note('pad', n, t, { side: 'padL', g: s.pad, a: .75, len, rel: 1.5, fine: -.05, hold }); note('pad', n, t, { side: 'padR', g: s.pad, a: .75, len, rel: 1.5, fine: .05, hold }) } if (s.choir) for (const n of k.slice(1)) note('choir', n < -4 ? n + 12 : n, t, { g: s.choir, a: 1.0, len, rel: 1.7, hold }) }
    function step(s, n, t, fresh) { // n counts sixteenths since the scene began, from the start of its bar
      const bar = Math.floor(n / 16), q = n % 16, name = s.ch[Math.floor(bar / s.per) % s.ch.length], k = CHORD[name], h = () => (rnd() - .5) * .009, v = () => .90 + rnd() * .16, hits = [];
      if (q === 0 || fresh && sung !== bar) chord(s, bar, t, STEP * (16 - q));
      for (const d in s.drums || {}) { const p = s.drums[d], e = VEL[p[n % p.length]]; if (e) { play(d, t + (d === 'kick' ? 0 : Math.abs(h())), { to: strips[d], g: e * v(), r: d === 'taiko' ? .94 + rnd() * .1 : .985 + rnd() * .03 }); if (d === 'kick' || d === 'taiko' || d === 'hands') hits.push([t, e]) } }
      if (s.bass) { const e = VEL[s.bass[n % s.bass.length]]; if (e) note('bass', ROOT[name], t, { g: e * v(), len: STEP * 2.6, rel: .12 }) }
      if (s.reese && q % 8 === 0) note('reese', ROOT[name] + (q === 8 && bar % 2 ? 7 : 0), t, { g: s.reese, a: .012, len: STEP * 7.4, rel: .10, hold });
      for (const a of s.arps || []) { const e = VEL[a.p[n % a.p.length]]; if (e) { let c0 = 0; for (let i = 0; i < n % a.p.length; i++) if (a.p[i] !== '.') c0++; const z = k[a.seq[c0 % a.seq.length] % k.length] + a.up; note(a.i, z, t + Math.abs(h()), { g: a.g * e * v(), len: a.i === 'bow' ? STEP * 1.6 : undefined, rel: .1 }) } }
      for (const u of s.tunes || []) { const L = u.bars.length, of = u.of || L, m = bar % of - (u.from || 0); if (m < 0 || m >= L) continue; for (const [a, z, l] of u.bars[m]) if (a === q) { const soft = u.i === 'flute' || u.i === 'choir'; note(u.i, z, t + Math.abs(h()), soft ? { g: u.g * v(), a: u.i === 'choir' ? .35 : .05, len: l * STEP * .96, rel: u.i === 'choir' ? .9 : .28, bend: u.i === 'flute' && l > 3 ? .965 : 0, hold } : { g: u.g * v() * (a % 4 ? .82 : 1), len: u.i === 'sitar' || u.i === 'santoor' ? Math.max(l * STEP, .5) + .6 : undefined, rel: .5, bend: u.i === 'sitar' && l > 3 ? .945 : 0 }) } }
      if (s.stars && q % 2 === 0 && rnd() < s.stars.p) note(s.stars.i, s.stars.of[Math.floor(rnd() * s.stars.of.length)], t, { g: s.stars.g * v() });
      return hits;
    }
    const hush = t => { sung = -1; for (const h of hold) if (h.end > t) h.g.setTargetAtTime(0, t, .26); hold.length = 0 };
    return { c, out, play, note, step, hush, strips, lim, vol: (v, t) => music.gain.setTargetAtTime(v, t, .18) };
  }

  // ---- the player: loads when asked, then follows the page ----
  const LEVEL = .92, api = { on: false, playing: false, pulse: 0, hop: 0, bands: new Float32Array(8), frame, set, press, gone, SCORE, studio, tape: {}, STEP };
  const tape = api.tape, clampA = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), hash = (a, b) => { const f = x => x - Math.floor(x); let q = [a, b, a].map(v => f(v * .1031)); const d = q[0] * (q[1] + 33.33) + q[1] * (q[2] + 33.33) + q[2] * (q[0] + 33.33); q = q.map(v => v + d); return f((q[0] + q[1]) * q[2]) }; // the shaders' own dice, so thunder knows about lightning
  let ctx = null, st = null, scan = null, bins = null, timer = 0, loading = null, wait = 0, rest = '';
  let scene = 'dawn', cur = null, askAt = 0, n = 0, g = 0, next = 0, ahead = .2, ran = 0, hits = [], loops = {}, last = null, flow = 0, rev = 0, soon = 0, due = {}, rung = {};
  const save = v => { try { localStorage.setItem('sound', v) } catch (e) { } }, saved = () => { try { return localStorage.getItem('sound') } catch (e) { return null } };

  async function fetchTape(f) {
    const r = await fetch('audio/' + f + '.mp3'); if (!r.ok) throw new Error('audio/' + f); const raw = await r.arrayBuffer(), b = await new Promise((ok, no) => { const p = ctx.decodeAudioData(raw, ok, no); if (p && p.catch) p.catch(no) });
    const d = b.getChannelData(0), m = Math.min(d.length, Math.round(b.sampleRate * .25)); let top = 0, i = 0; for (let k = 0; k < m; k++) top = Math.max(top, Math.abs(d[k])); while (i < m && Math.abs(d[i]) < top * .5) i++; tape[f] = { buf: b, shift: i / b.sampleRate - .05 }; // a click at the start of each file shows how far the decoder moved it
  }
  // buttons: every element with data-sound shows the same state
  function show(state) { for (const b of document.querySelectorAll('[data-sound]')) { b.dataset.sound = state; b.setAttribute('aria-pressed', state === 'on' || state === 'wait'); const w = b.querySelector('.word'); if (w) w.textContent = { off: 'Play with sound', wait: 'Loading the sound', on: 'Sound is on', bad: 'Sound could not load' }[state] } }
  async function set(v) {
    clearTimeout(wait); save(v ? 'on' : 'off');
    if (!v) { api.on = false; show('off'); if (ctx) { st.out.gain.cancelScheduledValues(ctx.currentTime); st.out.gain.setTargetAtTime(0, ctx.currentTime, .09); wait = setTimeout(() => { if (!api.on) { clearInterval(timer); timer = 0; ctx.suspend() } }, 600) } return }
    api.on = true; show(tape.music ? 'on' : 'wait');
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' }); st = studio(ctx, tape); scan = ctx.createAnalyser(); scan.fftSize = 512; scan.smoothingTimeConstant = .72; scan.minDecibels = -88; scan.maxDecibels = -22; bins = new Uint8Array(scan.frequencyBinCount); st.lim.connect(scan) }
      ctx.resume(); if (!loading) loading = fetchTape('music').then(() => { fetchTape('places').catch(() => { }) }); await loading; if (!api.on) return; show('on');
      const t = ctx.currentTime; st.out.gain.cancelScheduledValues(t); st.out.gain.setTargetAtTime(LEVEL, t + .05, .35); if (!timer) { cur = null; next = t + .12; ran = t; timer = setInterval(run, 40) }
    } catch (e) { loading = null; api.on = false; show('bad'); wait = setTimeout(() => show('off'), 3500); console.warn('Sound could not load', e) }
  }
  function press() { set(!api.on) }
  function gone() { if (api.on) set(false); for (const b of document.querySelectorAll('[data-sound]')) b.hidden = true } // no 3D, nothing for the sound to follow

  // a looping sound: say how loud and how fast it should be now, and it glides there. It is made when first needed and dropped when quiet
  function loop(name, v, r = 1, glide = .35, t = ctx.currentTime, off = rnd()) {
    let l = loops[name]; if (!l) { if (v <= 0 || !tape[CLIP[name].f]) return; l = loops[name] = st.play(name, t, { loop: true, off, to: st.strips[name === 'tanpura' ? 'tanpura' : 'place'] }); l.v = 0; l.k = 1 }
    if (Math.abs(v - l.v) > .02 * Math.max(v, l.v) || (v === 0 && l.v)) { l.g.setTargetAtTime(v, t, glide); l.v = v; l.end = v ? 0 : t + glide * 7 } if (Math.abs(r - l.k) > .004) { l.r.setTargetAtTime(r, t, .06); l.k = r } if (l.end && t > l.end) { l.s.stop(); delete loops[name] }
  }
  // the conductor plans a fifth of a second ahead of the speakers
  function run() {
    if (!api.on || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime; let late = false; ahead = Math.max(.18, ahead * .985, Math.min(.7, (t - ran) * 1.5 + .06)); ran = t; // on a busy device it plans further ahead
    if (next < t) { const k = Math.ceil((t + .02 - next) / STEP); next += k * STEP; n += k; g += k; late = true } // the page was busy: skip what was missed instead of playing it late
    while (next < t + ahead) {
      if (scene !== cur && g % 4 === 0 && (!cur || performance.now() - askAt > 240)) { st.hush(next); cur = scene; n = 0; soon = next + 1.2; st.vol(SCORE[cur].vol, next); loop('tanpura', SCORE[cur].tan || 0, 1, .6, next, (g % 32) / 32) } // a new scene starts on a beat, once the reader has settled on it
      if (cur) { for (const h of st.step(SCORE[cur], n, next, late)) hits.push(h); n++; late = false } g++; next += STEP;
    }
    hits = hits.filter(h => h[0] > t - 1.2);
    const s = SCORE[cur], w = s && s.now_; if (w && t > soon) { const f = w.clips[Math.floor(rnd() * w.clips.length)]; st.play(f, t + .02, { g: w.g * (.6 + rnd() * .7), r: .92 + rnd() * .2, pan: rnd() * 1.5 - .75 }); soon = t + w.gap[0] + rnd() * (w.gap[1] - w.gap[0]) }
  }

  // ---- effects: called once a frame with what is on screen ----
  const knocks = (P, t, n, gap, up) => { for (let i = 0; i < n; i++) P('tock', t + i * gap + rnd() * .02, { g: .09 + .03 * (i % 3 === 0), r: (up ? .80 + .55 * i / n : 1.35 - .55 * i / n) + rnd() * .05, pan: -.5 + i / n }) }; // planks being laid, one after another
  const RUN = [0, 4, 7, 12, 2, 7, 9, 14, 4, 9, 12, 16, 7, 12, 14, 19, 9, 14, 16, 21, 12, 16, 19, 24, 24]; // one note for each of the 25 tools students added
  const HERE = { // what each sculpture says when it has just come together
    crowd: (P, t) => P('cheer', t, { g: .13, pan: [-.6, .6, 3.4] }), desk: (P, t) => { P('chalk', t + .1, { g: .11, pan: .3 }); if (!rung.school || t - rung.school > 60) { rung.school = t; P('school', t + .5, { g: .055, pan: -.4 }) } },
    pad: (P, t) => { P('click', t, { g: .16 }); P('click', t + .13, { g: .12, r: 1.12 }) }, duel: (P, t) => { P('shing', t, { g: .10, r: .96, pan: [-.4, .3, .6] }); P('clash', t + .33, { g: .09, pan: .1 }) },
bridge: (P, t) => { P('chimes', t, { g: .045, pan: [.4, -.4, 2] }) },
    pawns: (P, t) => { for (let i = 0; i < 4; i++) P('tock', t + i * .11, { g: .16 - i * .025, r: .92 + rnd() * .16, pan: i * .3 - .45 }) }, queen: (P, t) => { P('tock', t, { g: .26, r: .74 }); st.note('bell', 12, t + .06, { to: st.strips.bell, g: .5 }) },
    tree: (P, t) => P('chimes', t, { g: .06, pan: [-.5, .5, 2.4] }), ship: (P, t) => P('creak', t, { g: .09, pan: .3 }), station: (P, t) => P('radio', t + .2, { g: .05, pan: -.3 }), race: (P, t) => P('whoosh', t, { g: .10, r: 1.25, pan: [-.9, .9, .8] }), towers: (P, t) => { for (let i = 0; i < 5; i++) P('tick', t + rnd() * .5, { g: .07, r: .7 + rnd() * .3, pan: rnd() - .5 }) }
  };
  function frame(q) {
    if (q.scene !== scene) { scene = q.scene; askAt = performance.now() }
    api.playing = !!(api.on && st && tape.music && ctx.state === 'running'); if (!api.playing || !tape.places) { last = { t: q.t, tier: q.tier, lit: q.lit, design: q.design, f: q.f, pins: q.pins.slice() }; api.pulse *= .9; api.hop *= .9; for (let i = 0; i < 8; i++) api.bands[i] *= .92; if (rest !== 'flat') { rest = 'flat'; for (const el of bars) el.style.transform = '' } return }
    rest = ''; const t = ctx.currentTime, P = st.play, S = SCORE[cur] || {}, T = {}, L = last || q, dt = q.dt, ease = k => 1 - Math.exp(-dt * k), at = (len, f) => { const a = (L.t / len) % 1, b = (q.t / len) % 1; return a < f && b >= f || b < a && (f <= b || f > a) }, some = (k, a, b) => { if (!due[k]) due[k] = t + a * rnd(); if (t < due[k]) return false; due[k] = t + a + (b - a) * rnd(); return true }, is = s => scene === s && cur === s;
    for (const k in S.places || {}) T[k] = [S.places[k], 1];

    // beads: poured while a sculpture changes, stirred by the pointer, and they click into place at the end
    const sp = clampA(q.morph * .85); flow += (sp - flow) * ease(sp > flow ? 16 : 5); let pour = .17 * Math.pow(flow, .75) + .030 * clampA(q.push), rate = .82 + .40 * flow;
    if (q.landed) { P('settle', t, { g: .06 + .16 * flow, r: .94 + rnd() * .12 }); const h = HERE[q.f]; if (h) h(P, t + .04, q) }

    // the bike: idling at the pass, pulling away as the road goes by, a note for every place it reaches
    rev += (clampA(Math.abs(q.ride) * .9) - rev) * ease(rev < Math.abs(q.ride) * .9 ? 7 : 3); if (is('pass')) T.engine = [.050 + .06 * flow, .84 + .5 * flow]; if (scene === 'ride' && q.f === 'map') T.engine = [.020 + .12 * rev, .84 + .85 * rev];
    q.pins.forEach((k, i) => { if (k > .3 && (L.pins[i] || 0) <= .3 && scene === 'ride' && Math.abs(q.ride) < 4) { P('click', t, { g: .10 }); st.note('bell', [12, 14, 16, 19, 21, 24][i], t, { to: st.strips.bell, g: .75 }) } });

    if (is('stadium') && at(7.529, .1)) P('cheer', t, { g: .06, a: .5, r: .9, pan: [-.9, .9, 3.6] }); // the wave goes round the stands
    if (is('ink') && q.f === 'pad') for (let i = 0; i < 4; i++) if (at(2.856, (.25 + i * .334) % 1)) P('click', t, { g: .045, r: 1 + i * .07, pan: .25 + i * .1 });
    // the bridge: planks and piers as it grows, a new chord every time it is rebuilt in the other design, and a cheer when people start to cross
    if (scene === 'gorge' && q.f === 'bridge' && L.f === 'bridge') {
      const bell = (k, at, g = .6) => st.note('bell', k, t + at, { to: st.strips.bell, g });
      if (q.tier !== L.tier) {
        if (q.tier > 99) { P('cheer', t + .1, { g: .075, a: .4, pan: [-.6, .6, 3.4] }); [12, 16, 19, 24].forEach((k, i) => bell(k, i * .12, .6)) }
        else if (q.tier > L.tier) { if (L.tier < 99) { P('clunk', t + .05, { g: .15, r: .74 }); knocks(P, t + .15, 9, .105, true); if (q.tier === 2) P('clunk', t + .55, { g: .13, r: .64 }); if (q.tier === 3) { bell(12, 1.05); bell(19, 1.17) } } }
        else if (L.tier < 99) knocks(P, t, 6, .08, false);
      }
      if (q.design !== L.design && q.tier === L.tier) { knocks(P, t, 7, .07, false); P('whoosh', t + .25, { g: .06, r: .8, pan: [-.7, .7, 1.4] }); knocks(P, t + 1.3, 8, .09, true); P('clunk', t + 2.15, { g: .13, r: .8 }); (q.design ? [14, 18, 21] : [12, 16, 19]).forEach((k, i) => bell(k, 2.25 + i * .10)) }
    }
    if (q.f === 'tree' && q.lit > L.lit) { if (q.lit - L.lit > 4) [12, 16, 19].forEach((k, i) => st.note('bell', k, t + i * .09, { to: st.strips.bell, g: .6 })); else for (let i = L.lit; i < q.lit; i++) { P('click', t, { g: .035, r: 1 + (i - 2) * .02, pan: Math.sin(i * 2.4) * .6 }); st.note('santoor', RUN[i - 2], t + .01, { to: st.strips.santoor, g: .40 + i * .008 }) } if (q.lit === 27) { st.note('bell', 24, t + .1, { to: st.strips.bell, g: .7 }); P('chimes', t + .1, { g: .06, pan: [.4, -.4, 2] }) } }
    if (scene === 'beach' || scene === 'stone') { if (at(11, .955)) P('wave', t, { g: .20, pan: [.5, -.2, 6] }); if (scene === 'beach' && at(11, .10)) P('crumble', t, { g: .11 }); const u = (q.t / 11) % 1; if (scene === 'beach' && u > .72 && u < .92) pour += .045 }
    if (scene === 'storm') {
      if (at(3.7, .004)) { const id = Math.floor(q.t / 3.7); if (hash(id, 7) >= .25) { const x = hash(id, 3); P(x > .5 ? 'thunder1' : 'thunder2', t + .18 + x * .9, { g: .42 - .16 * x, r: .88 + .2 * hash(id, 5), pan: clampA(x * 1.6 - .8, -.8, .8) }) } }
      if (some('creak', 4, 9)) P('creak', t, { g: .07, r: .8 + rnd() * .35, pan: rnd() - .5 }); if (some('swellsea', 5, 9)) P('wave', t, { g: .13, r: 1.1 + rnd() * .2, pan: [rnd() - .5, rnd() - .5, 5] });
    }
    if (scene === 'orbit') { if (at(12, .43)) P('clunk', t, { g: .16 }); if (at(12, .88)) P('clunk', t, { g: .05, r: 1.3 }); if (some('radio', 4, 9)) { const k = 1 + Math.floor(rnd() * 3); for (let i = 0; i < k; i++) P('radio', t + i * .36, { g: .035, r: .9 + rnd() * .3, pan: -.4 }) } }
    if (scene === 'grid') { const u = q.t % 9; for (let i = 0; i < 5; i++) if (at(9, (.6 + i) / 9)) P('lamp', t, { g: .13, pan: i * .2 - .4 }); if (at(9, 6.4 / 9)) { P('go', t, { g: .13 }); P('whoosh', t + .1, { g: .10, r: 1.1, pan: [-.4, .9, 1] }) } T.racer = u < .6 ? [.012, .50] : u < 6.4 ? [.020 + .006 * u, .50 + .085 * u + .05 * Math.sin(q.t * 9)] : [.030, 1.05 - .20 * (u - 6.4)] }
    if (scene === 'race') { T.racer = [.050, 1.18 + .10 * Math.sin(q.t * .9) + .04 * Math.sin(q.t * 2.7)]; if (some('pass', 2.5, 5.5)) { const s = rnd() < .5 ? -1 : 1; P('whoosh', t, { g: .13, r: 1.1 + rnd() * .5, pan: [-.95 * s, .95 * s, .7] }) } }
    if (scene === 'city' && some('buzz', 3, 8)) for (let i = 0; i < 3; i++) P('tick', t + rnd() * .22, { g: .05, r: .6 + rnd() * .3, pan: .5 });

    T.pour = [pour, rate]; for (const k in loops) if (!T[k] && k !== 'tanpura') T[k] = [0, 1]; for (const k in T) loop(k, T[k][0] < .002 ? 0 : T[k][0], T[k][1], k === 'pour' || k === 'engine' || k === 'racer' ? .05 : .5);

    // what the picture can dance to: a pulse on every drum, and the height of a hop that lands on the beat
    const heard = t - (ctx.outputLatency || .02); let p = 0; for (const [h, e] of hits) if (h <= heard) p = Math.max(p, e * Math.exp((h - heard) * 7)); api.pulse = p; const ph = ((g - (next - heard) / STEP) / 4 % 1 + 1) % 1; api.hop = Math.sin(Math.PI * ph);
    scan.getByteFrequencyData(bins); for (const el of bars) { const i = +el.dataset.i, [a, z] = [[1, 4], [4, 12], [12, 34], [34, 90]][i]; let m = 0; for (let k = a; k < z; k++) m = Math.max(m, bins[k]); el.style.transform = `scaleY(${(.18 + .82 * Math.pow(m / 255, 1.6)).toFixed(3)})` }
    BANDS.forEach(([a, z], i) => { let m = 0; for (let k = a; k < z; k++) m = Math.max(m, bins[k]); const v = Math.pow(m / 255, 1.5) * (1 + i * .07); api.bands[i] = v > api.bands[i] ? api.bands[i] + (v - api.bands[i]) * ease(26) : api.bands[i] + (v - api.bands[i]) * ease(7) });
    last = { t: q.t, tier: q.tier, lit: q.lit, design: q.design, f: q.f, pins: q.pins.slice() };
  }
  const BANDS = [[1, 2], [2, 4], [4, 7], [7, 12], [12, 22], [22, 40], [40, 75], [75, 140]];
  let bars = [];
  if (typeof document !== 'undefined') {
    bars = [...document.querySelectorAll('.bars i')]; bars.forEach((b, i) => { b.dataset.i = i % 4 });
    const ok = (window.AudioContext || window.webkitAudioContext) && document.documentElement.classList.contains('live'); if (!ok) for (const b of document.querySelectorAll('[data-sound]')) b.hidden = true;
    addEventListener('click', e => { const b = e.target.closest('[data-sound]'); if (b) { press(); return } if (ok && !api.on && !ctx && saved() === 'on') set(true); if (api.on && ctx && ctx.state !== 'running') ctx.resume(); // a phone call can stop the sound; the next tap brings it back
      if (api.on && st && tape.music && e.target.closest('a,button')) { st.play('click', ctx.currentTime, { g: .14 }); if (e.target.closest('a[href^="#"]')) st.play('whoosh', ctx.currentTime, { g: .09 }) } }); // someone who had sound on last time gets it back with their first click
    addEventListener('pointerover', e => { if (!api.on || !st || !tape.music || e.pointerType === 'touch') return; const b = e.target.closest('a,button'); if (b && !b.contains(e.relatedTarget)) st.play('tick', ctx.currentTime, { g: .05 }) }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!ctx || !api.on) return; if (document.hidden) ctx.suspend(); else ctx.resume() });
    show('off');
  }
  return api;
})();
