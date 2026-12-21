/* ============================================================
   Emberlight — audio.js
   Band-limited multi-instrument procedural synth,
   9 seamless 8-bar BGM tracks, 26 SFX, Howler + WebAudio fallback.
   ============================================================ */
"use strict";

const SR = 22050;
function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function mkBuf(dur) { return new Float32Array(Math.max(1, Math.round(dur * SR))); }

function renderVoice(out, startSec, durSec, freq, inst, vol, wrap) {
  const N = out.length;
  const off = Math.round(startSec * SR);
  const n = Math.max(1, Math.round(durSec * SR));
  let att = 0.012, dec = 0.14, sus = 0.65, rel = 0.06, vibRate = 0, vibDepth = 0;
  if (inst === "flute")        { att = 0.035; dec = 0.10; sus = 0.78; rel = 0.08; vibRate = 5.4; vibDepth = 0.0045; }
  else if (inst === "harp")    { att = 0.004; dec = 0.28; sus = 0.08; rel = 0.08; }
  else if (inst === "bell")    { att = 0.003; dec = 0.32; sus = 0.05; rel = 0.12; }
  else if (inst === "lead")    { att = 0.010; dec = 0.12; sus = 0.70; rel = 0.05; vibRate = 5.8; vibDepth = 0.003; }
  else if (inst === "strings") { att = 0.14;  dec = 0.20; sus = 0.80; rel = 0.16; }
  else if (inst === "bass")    { att = 0.006; dec = 0.18; sus = 0.55; rel = 0.04; }
  else if (inst === "organ")   { att = 0.015; dec = 0.08; sus = 0.88; rel = 0.07; }

  const nyq = SR * 0.44;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / SR;
    const f = vibRate ? freq * (1 + Math.sin(TWO_PI * vibRate * tt) * vibDepth * Math.min(1, tt * 5)) : freq;
    phase += f / SR;
    const ph = TWO_PI * phase;

    let s = 0;
    const s1 = Math.sin(ph), c1 = Math.cos(ph);
    const s2 = 2 * s1 * c1;
    const s3 = s1 * (3 - 4 * s1 * s1);
    if (inst === "flute") {
      s = s1 * 0.80 + (f * 2 < nyq ? s2 * 0.16 : 0) + (f * 3 < nyq ? s3 * 0.05 : 0);
    } else if (inst === "harp") {
      const bright = Math.exp(-tt * 6.5);
      const s4 = f * 4 < nyq ? 2 * s2 * (1 - 2 * s1 * s1) : 0;
      s = s1 * 0.65
        + (f * 2 < nyq ? s2 * 0.25 * (0.4 + 0.6 * bright) : 0)
        + (f * 3 < nyq ? s3 * 0.12 * bright : 0)
        + s4 * 0.06 * bright;
    } else if (inst === "bell") {
      const mod = s3 * 1.4 * Math.exp(-tt * 8);
      s = Math.sin(ph + mod) * 0.72 + (f * 2 < nyq ? s2 * 0.20 * Math.exp(-tt * 4) : 0);
    } else if (inst === "lead") {
      const s5 = f * 5 < nyq ? Math.sin(ph * 5) : 0;
      s = s1 * 0.56
        + (f * 2 < nyq ? s2 * 0.28 : 0)
        + (f * 3 < nyq ? s3 * 0.16 : 0)
        + s5 * 0.07;
    } else if (inst === "strings") {
      const ph2 = ph * 1.0035;
      const d1 = Math.sin(ph2), dc = Math.cos(ph2);
      s = (s1 + d1) * 0.34
        + (f * 2 < nyq ? (s2 + 2 * d1 * dc) * 0.14 : 0)
        + (f * 3 < nyq ? s3 * 0.08 : 0);
    } else if (inst === "bass") {
      const p = Math.exp(-tt * 9);
      s = s1 * 0.74 + (f * 2 < nyq ? s2 * (0.20 + 0.16 * p) : 0)
        + (f * 3 < nyq ? s3 * 0.08 * p : 0);
    } else if (inst === "organ") {
      const s4 = f * 4 < nyq ? 2 * s2 * (1 - 2 * s1 * s1) : 0;
      const s6 = f * 6 < nyq ? 2 * s3 * (4 * c1 * c1 * c1 - 3 * c1) : 0;
      s = s1 * 0.44
        + (f * 2 < nyq ? s2 * 0.28 : 0)
        + (f * 3 < nyq ? s3 * 0.16 : 0)
        + s4 * 0.10 + s6 * 0.05;
    } else {
      s = s1;
    }

    let env;
    if (tt < att) env = tt / att;
    else if (tt < att + dec) env = 1 - (1 - sus) * ((tt - att) / dec);
    else env = sus;
    if (tt > durSec - rel) env *= Math.max(0, (durSec - tt) / rel);

    const idx = wrap ? ((off + i) % N + N) % N : off + i;
    if (!wrap && (idx < 0 || idx >= N)) continue;
    out[idx] += s * vol * env;
  }
}

function addKick(out, startSec, vol, wrap) {
  const N = out.length, off = Math.round(startSec * SR), n = Math.round(0.15 * SR);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / SR;
    const f = 44 + 110 * Math.exp(-tt * 34);
    phase += f / SR;
    const env = Math.exp(-tt * 22);
    const click = tt < 0.008 ? (Math.random() * 2 - 1) * (1 - tt / 0.008) * 0.22 : 0;
    const idx = wrap ? ((off + i) % N + N) % N : off + i;
    if (!wrap && (idx < 0 || idx >= N)) continue;
    out[idx] += (Math.sin(TWO_PI * phase) * env + click) * vol;
  }
}

function addSnare(out, startSec, vol, wrap) {
  const N = out.length, off = Math.round(startSec * SR), n = Math.round(0.13 * SR);
  let lp = 0, phase = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / SR;
    phase += (190 - 70 * Math.min(1, tt * 12)) / SR;
    const body = Math.sin(TWO_PI * phase) * Math.exp(-tt * 30) * 0.45;
    const raw = Math.random() * 2 - 1;
    lp += 0.35 * (raw - lp);
    const noise = (raw - lp * 0.5) * Math.exp(-tt * 24) * 0.65;
    const idx = wrap ? ((off + i) % N + N) % N : off + i;
    if (!wrap && (idx < 0 || idx >= N)) continue;
    out[idx] += (body + noise) * vol;
  }
}

function addHat(out, startSec, vol, open, wrap) {
  const N = out.length, off = Math.round(startSec * SR), n = Math.round((open ? 0.11 : 0.038) * SR);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / SR;
    const raw = Math.random() * 2 - 1;
    const hp = raw - prev; prev = raw;
    const env = Math.exp(-tt * (open ? 28 : 85));
    const idx = wrap ? ((off + i) % N + N) % N : off + i;
    if (!wrap && (idx < 0 || idx >= N)) continue;
    out[idx] += hp * env * vol * 0.55;
  }
}

function addTom(out, startSec, baseFreq, vol, wrap) {
  const N = out.length, off = Math.round(startSec * SR), n = Math.round(0.22 * SR);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / SR;
    phase += (baseFreq * (0.72 + 0.5 * Math.exp(-tt * 16))) / SR;
    const env = Math.exp(-tt * 14);
    const idx = wrap ? ((off + i) % N + N) % N : off + i;
    if (!wrap && (idx < 0 || idx >= N)) continue;
    out[idx] += Math.sin(TWO_PI * phase) * env * vol;
  }
}

function addNoiseSweep(out, startSec, durSec, fStart, fEnd, vol) {
  const N = out.length, off = Math.round(startSec * SR), n = Math.round(durSec * SR);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const idx = off + i; if (idx < 0 || idx >= N) continue;
    const p = i / n;
    const cut = clamp((fStart + (fEnd - fStart) * p) / SR * 4, 0.02, 0.95);
    const raw = Math.random() * 2 - 1;
    lp += cut * (raw - lp);
    const env = Math.sin(Math.PI * p);
    out[idx] += lp * env * vol;
  }
}

function applyLoopEchoAndMaster(buf, delaySec, feedback, wet, gain) {
  const N = buf.length;
  if (wet > 0 && delaySec > 0) {
    const dSamp = Math.max(1, Math.round(delaySec * SR)) % N;
    const temp = new Float32Array(N);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < N; i++) {
        const src = (i - dSamp + N) % N;
        temp[i] = buf[src] * wet + temp[src] * feedback;
      }
    }
    for (let i = 0; i < N; i++) buf[i] += temp[i];
  }
  let lp = 0;
  for (let i = 0; i < N; i++) {
    lp += 0.72 * (buf[i] - lp);
    buf[i] = Math.tanh(lp * gain);
  }
}

/* ---------------- 26 Sound Effects ---------------- */
function makeSFX(name) {
  let b;
  switch (name) {
    case "select":
      b = mkBuf(0.065);
      renderVoice(b, 0, 0.055, midi(81), "harp", 0.34, false);
      renderVoice(b, 0.012, 0.045, midi(88), "bell", 0.12, false);
      break;
    case "confirm":
      b = mkBuf(0.19);
      renderVoice(b, 0, 0.10, midi(76), "harp", 0.32, false);
      renderVoice(b, 0.055, 0.13, midi(83), "bell", 0.34, false);
      renderVoice(b, 0.055, 0.12, midi(79), "harp", 0.18, false);
      break;
    case "cancel":
      b = mkBuf(0.14);
      renderVoice(b, 0, 0.07, midi(69), "harp", 0.28, false);
      renderVoice(b, 0.045, 0.09, midi(64), "harp", 0.26, false);
      break;
    case "bump":
      b = mkBuf(0.09);
      addTom(b, 0, 105, 0.24, false);
      break;
    case "talk":
      b = mkBuf(0.045);
      renderVoice(b, 0, 0.038, 520 + rnd(90), "flute", 0.16, false);
      break;
    case "slash":
      b = mkBuf(0.22);
      addNoiseSweep(b, 0, 0.15, 2800, 500, 0.48);
      renderVoice(b, 0.01, 0.13, midi(84), "bell", 0.22, false);
      renderVoice(b, 0.03, 0.12, midi(76), "lead", 0.16, false);
      break;
    case "crit":
      b = mkBuf(0.38);
      addKick(b, 0, 0.55, false);
      addNoiseSweep(b, 0, 0.20, 4200, 600, 0.55);
      renderVoice(b, 0.02, 0.14, midi(84), "bell", 0.34, false);
      renderVoice(b, 0.08, 0.18, midi(91), "bell", 0.36, false);
      renderVoice(b, 0.14, 0.22, midi(96), "bell", 0.32, false);
      break;
    case "hit":
      b = mkBuf(0.20);
      addKick(b, 0, 0.55, false);
      addSnare(b, 0.015, 0.38, false);
      break;
    case "fire":
      b = mkBuf(0.50);
      addNoiseSweep(b, 0, 0.46, 1800, 260, 0.65);
      addNoiseSweep(b, 0.06, 0.35, 3200, 600, 0.30);
      addKick(b, 0.03, 0.45, false);
      renderVoice(b, 0.04, 0.34, midi(50), "organ", 0.20, false);
      break;
    case "ice":
      b = mkBuf(0.52);
      addNoiseSweep(b, 0, 0.44, 5200, 1400, 0.36);
      [88, 91, 95, 96, 91, 84].forEach((m, i) => renderVoice(b, i * 0.055, 0.18, midi(m), "bell", 0.24, false));
      break;
    case "thunder":
      b = mkBuf(0.56);
      addNoiseSweep(b, 0, 0.16, 6500, 1200, 0.72);
      addNoiseSweep(b, 0.12, 0.42, 900, 140, 0.55);
      addKick(b, 0.04, 0.60, false);
      renderVoice(b, 0, 0.14, midi(92), "lead", 0.24, false);
      renderVoice(b, 0.05, 0.16, midi(87), "lead", 0.22, false);
      break;
    case "buff":
      b = mkBuf(0.48);
      [64, 69, 73, 76, 81].forEach((m, i) => {
        renderVoice(b, i * 0.06, 0.22, midi(m), "bell", 0.24, false);
        renderVoice(b, i * 0.06, 0.24, midi(m - 12), "strings", 0.16, false);
      });
      break;
    case "poison":
      b = mkBuf(0.36);
      [63, 60, 56, 53].forEach((m, i) => renderVoice(b, i * 0.065, 0.11, midi(m), "flute", 0.26, false));
      break;
    case "charge":
      b = mkBuf(0.65);
      addNoiseSweep(b, 0, 0.62, 220, 2600, 0.46);
      renderVoice(b, 0, 0.60, midi(46), "organ", 0.26, false);
      renderVoice(b, 0.12, 0.48, midi(53), "organ", 0.22, false);
      break;
    case "hurt":
      b = mkBuf(0.26);
      addKick(b, 0, 0.62, false);
      addSnare(b, 0.01, 0.32, false);
      renderVoice(b, 0, 0.14, midi(51), "lead", 0.26, false);
      renderVoice(b, 0.06, 0.16, midi(46), "lead", 0.24, false);
      break;
    case "defend":
      b = mkBuf(0.24);
      renderVoice(b, 0, 0.18, midi(74), "bell", 0.32, false);
      renderVoice(b, 0.04, 0.19, midi(81), "bell", 0.26, false);
      break;
    case "run":
      b = mkBuf(0.32);
      [64, 67, 71, 76, 81].forEach((m, i) => renderVoice(b, i * 0.045, 0.09, midi(m), "flute", 0.26, false));
      break;
    case "heal":
      b = mkBuf(0.55);
      [67, 71, 74, 79, 83, 86].forEach((m, i) => {
        renderVoice(b, i * 0.065, 0.22, midi(m), "harp", 0.26, false);
        renderVoice(b, i * 0.065, 0.20, midi(m + 12), "bell", 0.12, false);
      });
      break;
    case "chest":
      b = mkBuf(0.75);
      [[64,0,0.10],[68,0.09,0.10],[71,0.18,0.10],[76,0.28,0.44]].forEach(([m,o,d]) => {
        renderVoice(b, o, d, midi(m), "bell", 0.28, false);
        renderVoice(b, o, d, midi(m), "harp", 0.22, false);
      });
      renderVoice(b, 0.28, 0.44, midi(64), "strings", 0.22, false);
      break;
    case "unseal":
      b = mkBuf(1.35);
      [[57,0,0.28],[60,0.16,0.28],[64,0.32,0.28],[69,0.48,0.36],[72,0.64,0.68],[76,0.64,0.68],[81,0.64,0.68]].forEach(([m,o,d]) => {
        renderVoice(b, o, d, midi(m), "bell", 0.22, false);
        renderVoice(b, o, d, midi(m - 12), "organ", 0.18, false);
      });
      addNoiseSweep(b, 0.40, 0.85, 500, 3200, 0.25);
      break;
    case "encounter":
      b = mkBuf(0.62);
      [57, 60, 63, 66, 69, 72, 75, 78, 81].forEach((m, i) => renderVoice(b, i * 0.048, 0.12, midi(m), "lead", 0.22, false));
      addNoiseSweep(b, 0.05, 0.50, 400, 3200, 0.32);
      addKick(b, 0.42, 0.52, false);
      break;
    case "levelup":
      b = mkBuf(1.05);
      [[60,0,0.12],[64,0.11,0.12],[67,0.22,0.12],[72,0.34,0.12],[76,0.46,0.14],[79,0.60,0.42]].forEach(([m,o,d]) => {
        renderVoice(b, o, d, midi(m), "lead", 0.30, false);
        renderVoice(b, o, d + 0.05, midi(m - 12), "harp", 0.22, false);
      });
      renderVoice(b, 0.60, 0.42, midi(72), "strings", 0.24, false);
      renderVoice(b, 0.60, 0.42, midi(76), "strings", 0.20, false);
      break;
    case "victory":
      b = mkBuf(1.65);
      [[60,0,0.14],[60,0.15,0.14],[60,0.30,0.14],[64,0.46,0.28],[62,0.74,0.28],[67,1.02,0.60]].forEach(([m,o,d]) => {
        renderVoice(b, o, d, midi(m + 12), "lead", 0.28, false);
        renderVoice(b, o, d, midi(m), "organ", 0.18, false);
      });
      renderVoice(b, 1.02, 0.60, midi(60), "strings", 0.25, false);
      renderVoice(b, 1.02, 0.60, midi(64), "strings", 0.22, false);
      renderVoice(b, 1.02, 0.60, midi(72), "bell", 0.24, false);
      addKick(b, 0, 0.35, false); addSnare(b, 0.46, 0.26, false); addKick(b, 1.02, 0.45, false);
      break;
    case "gameover":
      b = mkBuf(1.75);
      [[64,0,0.38],[62,0.38,0.38],[60,0.76,0.38],[57,1.14,0.58]].forEach(([m,o,d]) => {
        renderVoice(b, o, d, midi(m), "flute", 0.28, false);
        renderVoice(b, o, d + 0.06, midi(m - 12), "strings", 0.24, false);
      });
      renderVoice(b, 1.14, 0.58, midi(52), "strings", 0.20, false);
      renderVoice(b, 1.14, 0.58, midi(45), "bass", 0.26, false);
      break;
    case "save":
      b = mkBuf(0.75);
      [[60,0],[64,0.09],[67,0.18],[71,0.27],[72,0.36],[79,0.45]].forEach(([m,o]) => {
        renderVoice(b, o, 0.34, midi(m), "bell", 0.22, false);
        renderVoice(b, o, 0.30, midi(m), "harp", 0.20, false);
      });
      break;
    case "buy":
      b = mkBuf(0.32);
      renderVoice(b, 0, 0.12, midi(83), "bell", 0.34, false);
      renderVoice(b, 0.08, 0.22, midi(88), "bell", 0.36, false);
      break;
    case "transition":
      b = mkBuf(0.24);
      addNoiseSweep(b, 0, 0.22, 600, 1400, 0.22);
      renderVoice(b, 0, 0.18, midi(67), "harp", 0.16, false);
      break;
    default:
      b = mkBuf(0.10);
      renderVoice(b, 0, 0.09, midi(72), "harp", 0.25, false);
  }
  applyLoopEchoAndMaster(b, 0, 0, 0, 1.08);
  return b;
}

/* ---------------- 9 Melodic 8-Bar BGM Tracks ---------------- */
function buildBGM(name) {
  const specs = {
    // 1. Title — "Prologue of the First Flame"
    title: {
      bpm: 92, bars: 8, echoBeats: 0.75, echoWet: 0.26, echoFb: 0.28,
      chords: [
        [50,53,57,62],[53,57,60,65],[46,50,53,58],[45,52,55,61],
        [50,53,57,62],[48,52,55,60],[46,50,53,58],[45,52,57,61]
      ],
      melodyInst: "flute", melVol: 0.24,
      melody: [
        [0,69,6],[6,72,2],[8,74,6],[14,72,2],[16,77,6],[22,76,2],[24,72,8],
        [32,70,4],[36,69,4],[40,65,4],[44,67,4],[48,69,12],[60,67,4],
        [64,69,6],[70,74,2],[72,77,6],[78,76,2],[80,79,6],[86,76,2],[88,72,8],
        [96,74,4],[100,72,4],[104,70,4],[108,69,4],[112,69,8],[120,64,8]
      ],
      arpInst: "harp", arpVol: 0.16, arpPat: [0,1,2,3,2,1,2,3],
      padInst: "strings", padVol: 0.11, bassVol: 0.20, bassStyle: "whole", drums: "soft"
    },

    // 2. Town — "Hearth & Home"
    town: {
      bpm: 108, bars: 8, echoBeats: 0.5, echoWet: 0.18, echoFb: 0.20,
      chords: [
        [48,52,55,60],[47,50,55,59],[45,48,52,57],[43,47,52,55],
        [41,45,48,53],[48,52,55,60],[50,53,57,60],[43,47,50,55]
      ],
      melodyInst: "flute", melVol: 0.24,
      melody: [
        [0,72,4],[4,76,4],[8,79,6],[14,76,2],[16,74,4],[20,71,4],[24,74,8],
        [32,72,4],[36,69,4],[40,72,4],[44,76,4],[48,74,10],[58,72,2],[60,71,4],
        [64,69,4],[68,72,4],[72,77,6],[78,76,2],[80,72,4],[84,76,4],[88,79,8],
        [96,77,4],[100,76,4],[104,74,4],[108,72,4],[112,74,10],[124,71,4]
      ],
      arpInst: "harp", arpVol: 0.17, arpPat: [0,2,1,3,2,1,3,2],
      padInst: "strings", padVol: 0.08, bassVol: 0.20, bassStyle: "walk", drums: "village"
    },

    // 3. Field — "Across the Emerald Plains"
    field: {
      bpm: 126, bars: 8, echoBeats: 0.5, echoWet: 0.15, echoFb: 0.18,
      chords: [
        [43,47,50,55],[50,54,57,62],[52,55,59,64],[47,50,54,59],
        [48,52,55,60],[43,47,50,55],[45,48,52,57],[50,54,57,62]
      ],
      melodyInst: "lead", melVol: 0.22,
      melody: [
        [0,67,6],[6,71,2],[8,74,4],[12,79,4],[16,78,6],[22,74,2],[24,74,6],[30,71,2],
        [32,76,6],[38,74,2],[40,71,4],[44,67,4],[48,71,12],[60,74,4],
        [64,76,4],[68,79,4],[72,81,4],[76,79,4],[80,74,6],[86,71,2],[88,74,8],
        [96,72,4],[100,71,4],[104,69,4],[108,72,4],[112,74,10],[122,71,2],[124,74,4]
      ],
      arpInst: "harp", arpVol: 0.14, arpPat: [0,1,2,3,0,2,3,2],
      padInst: "strings", padVol: 0.10, bassVol: 0.24, bassStyle: "march", drums: "march"
    },

    // 4. Forest — "Whispering Glade" (NEW! Enchanted woodland flute + twinkling harp/bells)
    forest: {
      bpm: 100, bars: 8, echoBeats: 0.75, echoWet: 0.30, echoFb: 0.30,
      chords: [
        [52,55,59,64],[48,52,55,60],[50,54,57,62],[47,50,54,59],
        [48,52,55,60],[43,47,50,55],[45,48,52,57],[47,51,54,59]
      ],
      melodyInst: "flute", melVol: 0.23,
      melody: [
        [0,71,4],[4,74,4],[8,76,6],[14,74,2],[16,72,6],[22,71,2],[24,67,8],
        [32,69,4],[36,74,4],[40,78,6],[46,76,2],[48,74,10],[58,71,2],[60,74,4],
        [64,76,4],[68,79,4],[72,76,4],[76,72,4],[80,74,6],[86,71,2],[88,67,8],
        [96,69,4],[100,72,4],[104,76,4],[108,72,4],[112,71,12]
      ],
      arpInst: "harp", arpVol: 0.18, arpPat: [0,2,3,1,2,3,1,0],
      padInst: "strings", padVol: 0.11, bassVol: 0.18, bassStyle: "whole", drums: "soft"
    },

    // 5. Port Solis — "Harbor of Sails" (NEW! Breezy F major coastal town)
    port: {
      bpm: 118, bars: 8, echoBeats: 0.5, echoWet: 0.16, echoFb: 0.18,
      chords: [
        [41,45,48,53],[48,52,55,60],[46,50,53,58],[48,52,55,60],
        [50,53,57,62],[45,48,52,57],[46,50,53,58],[48,52,55,60]
      ],
      melodyInst: "flute", melVol: 0.24,
      melody: [
        [0,65,4],[4,69,2],[6,72,2],[8,77,6],[14,76,2],[16,72,4],[20,74,4],[24,72,8],
        [32,70,4],[36,74,4],[40,77,4],[44,74,4],[48,72,10],[58,70,2],[60,69,4],
        [64,74,6],[70,72,2],[72,69,4],[76,74,4],[80,72,6],[86,69,2],[88,65,8],
        [96,70,4],[100,72,4],[104,74,4],[108,76,4],[112,72,12]
      ],
      arpInst: "harp", arpVol: 0.17, arpPat: [0,1,3,2,0,2,3,1],
      padInst: "strings", padVol: 0.08, bassVol: 0.22, bassStyle: "walk", drums: "village"
    },

    // 6. Cave — "Caverns of Glowing Ash"
    cave: {
      bpm: 88, bars: 8, echoBeats: 0.75, echoWet: 0.34, echoFb: 0.34,
      chords: [
        [45,48,52,57],[41,45,48,52],[50,53,57,62],[40,44,47,52],
        [45,48,52,57],[43,47,50,55],[41,45,48,53],[40,44,47,52]
      ],
      melodyInst: "bell", melVol: 0.20,
      melody: [
        [0,69,6],[8,72,4],[12,71,4],[16,69,8],[24,64,8],
        [32,65,6],[40,69,4],[44,67,4],[48,64,12],[60,68,4],
        [64,72,6],[72,71,4],[76,69,4],[80,67,8],[88,71,8],
        [96,69,4],[100,65,4],[104,64,4],[108,65,4],[112,64,12]
      ],
      arpInst: "harp", arpVol: 0.13, arpPat: [0,2,3,2,1,2,0,3],
      padInst: "strings", padVol: 0.14, bassVol: 0.22, bassStyle: "pulse", drums: "cave"
    },

    // 7. Ancient Ruins — "Sanctum of Ancient Ash" (NEW! Majestic C minor temple organ & bell)
    ruins: {
      bpm: 94, bars: 8, echoBeats: 0.75, echoWet: 0.32, echoFb: 0.32,
      chords: [
        [48,51,55,60],[44,48,51,56],[46,50,53,58],[43,47,50,55],
        [48,51,55,60],[41,44,48,53],[44,48,51,56],[43,47,50,55]
      ],
      melodyInst: "organ", melVol: 0.20,
      melody: [
        [0,72,6],[6,75,2],[8,74,4],[12,72,4],[16,68,8],[24,72,8],
        [32,70,6],[38,74,2],[40,75,4],[44,74,4],[48,71,12],[60,67,4],
        [64,72,6],[70,79,2],[72,77,4],[76,75,4],[80,77,8],[88,72,8],
        [96,75,4],[100,74,4],[104,72,4],[108,71,4],[112,74,12]
      ],
      arpInst: "bell", arpVol: 0.13, arpPat: [0,3,2,1,0,2,3,2],
      padInst: "strings", padVol: 0.14, bassVol: 0.24, bassStyle: "pulse", drums: "cave"
    },

    // 8. Battle — "Blades of Courage"
    battle: {
      bpm: 152, bars: 8, echoBeats: 0.375, echoWet: 0.14, echoFb: 0.18,
      chords: [
        [52,55,59,64],[48,52,55,60],[50,54,57,62],[47,51,54,59],
        [52,55,59,64],[43,47,50,55],[45,48,52,57],[47,51,54,59]
      ],
      melodyInst: "lead", melVol: 0.24,
      melody: [
        [0,76,3],[3,79,3],[6,83,2],[8,81,4],[12,79,4],[16,76,4],[20,72,4],[24,76,4],[28,79,4],
        [32,78,3],[35,74,3],[38,78,2],[40,81,4],[44,78,4],[48,79,4],[52,78,4],[56,75,8],
        [64,76,3],[67,79,3],[70,83,2],[72,88,6],[78,86,2],[80,83,4],[84,79,4],[88,83,4],[92,86,4],
        [96,84,4],[100,81,4],[104,79,4],[108,76,4],[112,78,6],[118,79,2],[120,75,8]
      ],
      arpInst: "harp", arpVol: 0.14, arpPat: [0,1,2,3,2,1,2,3],
      padInst: "strings", padVol: 0.08, bassVol: 0.25, bassStyle: "drive", drums: "battle"
    },

    // 9. Boss — "Wrath of the Flame Dragon King"
    boss: {
      bpm: 166, bars: 8, echoBeats: 0.375, echoWet: 0.18, echoFb: 0.22,
      chords: [
        [50,53,57,62],[46,50,53,58],[43,46,50,55],[45,49,52,57],
        [50,53,57,62],[48,52,55,60],[46,50,53,58],[45,49,52,57]
      ],
      melodyInst: "lead", melVol: 0.25,
      melody: [
        [0,74,4],[4,77,2],[6,76,2],[8,74,4],[12,81,4],[16,82,6],[22,81,2],[24,77,4],[28,74,4],
        [32,79,4],[36,77,4],[40,76,4],[44,74,4],[48,73,6],[54,74,2],[56,76,8],
        [64,86,4],[68,84,2],[70,82,2],[72,81,4],[76,77,4],[80,79,4],[84,84,4],[88,81,4],[92,79,4],
        [96,77,4],[100,76,4],[104,74,4],[108,77,4],[112,76,6],[118,79,2],[120,73,8]
      ],
      arpInst: "organ", arpVol: 0.14, arpPat: [0,2,1,3,0,2,3,2],
      padInst: "organ", padVol: 0.13, bassVol: 0.27, bassStyle: "boss", drums: "boss"
    }
  };

  const s = specs[name] || specs.town;
  const beat = 60 / s.bpm, step = beat / 4, bar = beat * 4;
  const out = mkBuf(s.bars * bar);

  s.chords.forEach((ch, bi) => {
    const tBar = bi * bar;
    if (s.padVol > 0) {
      renderVoice(out, tBar, bar * 0.98, midi(ch[0]), s.padInst, s.padVol * 0.7, true);
      renderVoice(out, tBar, bar * 0.98, midi(ch[1]), s.padInst, s.padVol * 0.65, true);
      renderVoice(out, tBar, bar * 0.98, midi(ch[2]), s.padInst, s.padVol * 0.6, true);
    }
    for (let i = 0; i < 8; i++) {
      const note = ch[s.arpPat[i % s.arpPat.length]] + 12;
      renderVoice(out, tBar + i * beat * 0.5, beat * 0.55, midi(note), s.arpInst, s.arpVol, true);
    }
    const root = ch[0] - 12, fifth = ch[2] - 12;
    if (s.bassStyle === "whole") {
      renderVoice(out, tBar, bar * 0.96, midi(root), "bass", s.bassVol, true);
    } else if (s.bassStyle === "walk") {
      renderVoice(out, tBar, beat * 1.8, midi(root), "bass", s.bassVol, true);
      renderVoice(out, tBar + beat * 2, beat * 0.95, midi(fifth), "bass", s.bassVol * 0.85, true);
      renderVoice(out, tBar + beat * 3, beat * 0.95, midi(ch[1] - 12), "bass", s.bassVol * 0.8, true);
    } else if (s.bassStyle === "march") {
      for (let i = 0; i < 4; i++) {
        renderVoice(out, tBar + i * beat, beat * 0.85, midi(i % 2 === 0 ? root : fifth), "bass", s.bassVol * (i % 2 === 0 ? 1 : 0.85), true);
      }
    } else if (s.bassStyle === "pulse") {
      renderVoice(out, tBar, beat * 1.4, midi(root), "bass", s.bassVol, true);
      renderVoice(out, tBar + beat * 2.5, beat * 1.3, midi(root), "bass", s.bassVol * 0.78, true);
    } else {
      for (let i = 0; i < 8; i++) {
        const m = (i % 2 === 0) ? root : (i === 7 ? fifth : root + 12);
        renderVoice(out, tBar + i * beat * 0.5, beat * 0.44, midi(m), "bass", s.bassVol * (i % 2 === 0 ? 1 : 0.76), true);
      }
    }

    if (s.drums === "soft") {
      addTom(out, tBar, 90, 0.12, true);
      addHat(out, tBar + beat * 2, 0.05, false, true);
    } else if (s.drums === "village") {
      addKick(out, tBar, 0.22, true);
      addKick(out, tBar + beat * 2, 0.16, true);
      for (let i = 0; i < 8; i++) addHat(out, tBar + i * beat * 0.5, i % 2 ? 0.04 : 0.07, false, true);
    } else if (s.drums === "march") {
      addKick(out, tBar, 0.34, true); addKick(out, tBar + beat * 2, 0.30, true);
      addSnare(out, tBar + beat, 0.20, true); addSnare(out, tBar + beat * 3, 0.22, true);
      if (bi % 2 === 1) addSnare(out, tBar + beat * 3.5, 0.14, true);
      for (let i = 0; i < 8; i++) addHat(out, tBar + i * beat * 0.5, i % 2 ? 0.05 : 0.08, false, true);
    } else if (s.drums === "cave") {
      addTom(out, tBar, 82, 0.24, true); addTom(out, tBar + beat * 1.5, 110, 0.14, true);
      addTom(out, tBar + beat * 3, 74, 0.18, true); addHat(out, tBar + beat * 2, 0.04, true, true);
    } else if (s.drums === "battle") {
      addKick(out, tBar, 0.42, true); addKick(out, tBar + beat * 1.5, 0.32, true); addKick(out, tBar + beat * 2, 0.40, true);
      addSnare(out, tBar + beat, 0.30, true); addSnare(out, tBar + beat * 3, 0.32, true);
      for (let i = 0; i < 8; i++) addHat(out, tBar + i * beat * 0.5, i % 2 ? 0.06 : 0.10, i === 7, true);
    } else if (s.drums === "boss") {
      for (let i = 0; i < 4; i++) addKick(out, tBar + i * beat, 0.44, true);
      addKick(out, tBar + beat * 3.5, 0.34, true);
      addSnare(out, tBar + beat, 0.36, true); addSnare(out, tBar + beat * 3, 0.38, true);
      addTom(out, tBar + beat * 2.5, 118, 0.22, true);
      if (bi === 3 || bi === 7) {
        addTom(out, tBar + beat * 3.25, 130, 0.24, true);
        addTom(out, tBar + beat * 3.75, 95, 0.28, true);
      }
      for (let i = 0; i < 8; i++) addHat(out, tBar + i * beat * 0.5, i % 2 ? 0.07 : 0.11, i % 4 === 3, true);
    }
  });

  for (const [st, m, len] of s.melody) {
    renderVoice(out, st * step, len * step * 0.94, midi(m), s.melodyInst, s.melVol, true);
    if (name === "field" || name === "boss") {
      renderVoice(out, st * step, len * step * 0.90, midi(m - 12), "strings", s.melVol * 0.32, true);
    } else if (name === "title" || name === "forest" || name === "cave" || name === "ruins") {
      renderVoice(out, st * step, len * step * 0.85, midi(m + 12), "bell", s.melVol * 0.22, true);
    }
  }

  applyLoopEchoAndMaster(out, s.echoBeats * beat, s.echoFb, s.echoWet, 1.28);
  return out;
}

function wavBuffer(pcm, sr) {
  const n = pcm.length;
  const ab = new ArrayBuffer(44 + n * 2);
  const v = new DataView(ab);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); ws(8, "WAVE"); ws(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  ws(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = clamp(pcm[i], -1, 1);
    v.setInt16(44 + i * 2, s < 0 ? s * 32768 : s * 32767, true);
  }
  return ab;
}

function wavURI(pcm, sr) {
  const ab = wavBuffer(pcm, sr);
  if (typeof Blob !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
    return URL.createObjectURL(new Blob([ab], { type: "audio/wav" }));
  }
  const bytes = new Uint8Array(ab);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return "data:audio/wav;base64," + btoa(bin);
}

const AudioSys = {
  enabled: true, mode: "none", unlocked: false,
  ctx: null, master: null, bgmGain: null, sfxGain: null,
  buffers: {}, audioBuffers: {}, howls: {},
  musicHowl: null, musicId: null, musicNode: null,
  musicName: null, playingName: null,

  init() {
    if (window.Howl && window.Howler) {
      this.mode = "howler";
      Howler.mute(!this.enabled);
    } else {
      this.initWebAudio();
    }
  },
  initWebAudio() {
    this.mode = "webaudio";
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.85 : 0;
      this.master.connect(this.ctx.destination);
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.46;
      this.bgmGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.master);
    } catch (e) { this.mode = "none"; }
  },
  unlock() {
    this.unlocked = true;
    if (this.mode === "howler" && window.Howler && Howler.ctx && Howler.ctx.state === "suspended") {
      try { Howler.ctx.resume(); } catch (e) {}
    } else if (this.mode === "webaudio" && this.ctx && this.ctx.state === "suspended") {
      try { this.ctx.resume(); } catch (e) {}
    }
    if (this.enabled && this.musicName && this.playingName !== this.musicName) {
      this._startMusicNow(this.musicName);
    }
  },
  getPCM(name) {
    if (this.buffers[name]) return this.buffers[name];
    const pcm = name.startsWith("bgm:") ? buildBGM(name.slice(4)) : makeSFX(name);
    this.buffers[name] = pcm;
    return pcm;
  },
  getHowl(name, loop) {
    if (this.howls[name]) return this.howls[name];
    const pcm = this.getPCM(name);
    const h = new Howl({
      src: [wavURI(pcm, SR)],
      format: ["wav"],
      loop: !!loop,
      volume: name.startsWith("bgm:") ? 0.44 : 0.72
    });
    this.howls[name] = h;
    return h;
  },
  getWebAudioBuf(name) {
    if (this.audioBuffers[name]) return this.audioBuffers[name];
    const pcm = this.getPCM(name);
    const ab = this.ctx.createBuffer(1, pcm.length, SR);
    ab.getChannelData(0).set(pcm);
    this.audioBuffers[name] = ab;
    return ab;
  },
  stopMusic(keepName) {
    if (this.musicHowl) {
      try {
        if (this.musicId !== null) this.musicHowl.stop(this.musicId);
        else this.musicHowl.stop();
      } catch (e) {}
      this.musicHowl = null;
      this.musicId = null;
    }
    if (this.musicNode) {
      try { this.musicNode.stop(); this.musicNode.disconnect(); } catch (e) {}
      this.musicNode = null;
    }
    this.playingName = null;
    if (!keepName) this.musicName = null;
  },
  _startMusicNow(name) {
    if (!this.enabled || !name) return;
    this.stopMusic(true);
    const key = "bgm:" + name;
    if (this.mode === "howler") {
      const h = this.getHowl(key, true);
      this.musicHowl = h;
      this.musicId = h.play();
      this.playingName = name;
    } else if (this.mode === "webaudio" && this.ctx) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.getWebAudioBuf(key);
      s.loop = true;
      s.connect(this.bgmGain);
      s.start();
      this.musicNode = s;
      this.playingName = name;
    }
  },
  setMusic(name) {
    if (!name) { this.musicName = null; this.stopMusic(); return; }
    if (this.musicName === name && this.playingName === name) return;
    this.musicName = name;
    if (!this.enabled || !this.unlocked) return;
    this._startMusicNow(name);
  },
  setEnabled(on) {
    this.enabled = !!on;
    if (this.mode === "howler" && window.Howler) Howler.mute(!this.enabled);
    else if (this.master) this.master.gain.value = this.enabled ? 0.85 : 0;
    if (!this.enabled) {
      this.stopMusic(true);
    } else if (this.musicName && this.unlocked) {
      this._startMusicNow(this.musicName);
    }
    saveSettings();
  },
  sfx(name) {
    if (!this.enabled || !this.unlocked) return;
    if (this.mode === "howler") {
      const h = this.getHowl(name, false);
      h.play();
    } else if (this.mode === "webaudio" && this.ctx) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.getWebAudioBuf(name);
      s.connect(this.sfxGain);
      s.start();
    }
  }
};
