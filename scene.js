/* F.I.R.M.S — real-time architectural scene (WebGL2, no libraries).
   A residential tower assembles itself: foundation, columns, slabs, glazing, fins, crown, landscape.
   Usage: const s = FirmsScene(canvas, {view:'hero'|'facade'|'aerial', mode:'real'|'blueprint'}); s.set(t); */
(function () {
  'use strict';
  const M = {
    persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), r = 1 / (n - fa); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + fa) * r, -1, 0, 0, 2 * n * fa * r, 0]; },
    ortho(l, r, b, t, n, f) { return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]; },
    look(e, c, u) {
      let z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
    },
    mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
    inv(m) {
      const a = m, o = new Array(16);
      const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6],
        b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
      const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
      o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
      o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
      o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
      o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
      return o;
    }
  };
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  /* ---------- geometry ---------- */
  function cube() {
    const P = [], N = [];
    const f = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
    f.forEach(([a, b, c, s]) => {
      const q = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]];
      (s > 0 ? q : q.slice().reverse()).forEach(([u, v]) => { const p = [0, 0, 0], n = [0, 0, 0]; p[c] = .5 * s; p[a] = u; p[b] = v; n[c] = s; P.push(...p); N.push(...n); });
    });
    return { P: new Float32Array(P), N: new Float32Array(N), n: 36 };
  }
  function sphere(seg) {
    const P = [], N = [];
    for (let i = 0; i < seg; i++) for (let j = 0; j < seg * 2; j++) {
      const pt = (a, b) => { const th = a / seg * Math.PI, ph = b / (seg * 2) * Math.PI * 2; return [Math.sin(th) * Math.cos(ph) * .5, Math.cos(th) * .5, Math.sin(th) * Math.sin(ph) * .5]; };
      const A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1);
      [A, C, B, A, D, C].forEach(p => { P.push(...p); N.push(p[0] * 2, p[1] * 2, p[2] * 2); });
    }
    return { P: new Float32Array(P), N: new Float32Array(N), n: P.length / 3 };
  }

  /* ---------- scene content ---------- */
  function build(model) {
    let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const box = [], ball = [];
    // instance: off(3) size(3) col(3) mat, time(4) group
    const add = (L, o, s, c, mat, t0 = -1, dur = .001, end = -1, mode = 0, grp = 0) => L.push([o[0], o[1], o[2], s[0], s[1], s[2], c[0], c[1], c[2], mat, t0, dur, end, mode, grp]);
    const C = { conc: [.86, .85, .82], warm: [.93, .91, .86], glass: [.13, .2, .19], gold: [.74, .6, .36], pave: [.42, .41, .38], grass: [.26, .36, .2], dark: [.3, .31, .3], crane: [.85, .7, .28], earth: [.42, .36, .29], ctx: [.6, .59, .56] };
    // ground, site and context
    add(box, [0, -.25, 0], [900, .5, 900], C.pave, 3);
    for (let i = 0; i < 70; i++) { const an = rnd() * Math.PI * 2, r = 240 + rnd() * 300, w = 14 + rnd() * 26, h = 9 + rnd() * 30 * (rnd() < .25 ? 2 : 1); add(box, [Math.cos(an) * r, h / 2, Math.sin(an) * r], [w, h, 12 + rnd() * 20], [.5 + rnd() * .12, .5 + rnd() * .1, .48 + rnd() * .08], 7); }
    for (let i = 0; i < 40; i++) { const an = rnd() * Math.PI * 2, r = 100 + rnd() * 110; const x = Math.cos(an) * r, z = Math.sin(an) * r; if (Math.abs(x) < 50 && Math.abs(z) < 50) continue; const sc = .8 + rnd() * .5; add(ball, [x, 4 * sc, z], [5 * sc, 4.4 * sc, 5 * sc], [.17, .27, .13], 5); add(box, [x, 1.5 * sc, z], [.4, 3 * sc, .4], [.3, .24, .17], 6); }
    // trees and lamps
    const tree = (x, z, s) => {
      add(box, [x, 1.6 * s, z], [.3 * s, 3.2 * s, .3 * s], [.32, .25, .18], 6, .86 + rnd() * .06, .06, -1, 0);
      const t0 = .88 + rnd() * .07;
      add(ball, [x, 4 * s, z], [3.8 * s, 3.4 * s, 3.8 * s], [.16 + rnd() * .05, .27 + rnd() * .06, .13], 5, t0, .07, -1, 2);
      add(ball, [x + .9 * s, 4.9 * s, z - .5 * s], [2.6 * s, 2.4 * s, 2.6 * s], [.2, .32, .15], 5, t0 + .01, .07, -1, 2);
    };
    const crane = (cx, cz, mh, jib, t0, tEnd) => {
      add(box, [cx, mh / 2, cz], [1.6, mh, 1.6], C.crane, 8, t0, .08, tEnd, 0);
      for (let y = 2; y < mh; y += 2.4) add(box, [cx, y, cz], [1.75, .14, 1.75], [.55, .45, .2], 8, t0, .08, tEnd, 0);
      add(box, [cx, mh + 1, cz], [2.2, 2, 2.2], [.3, .3, .3], 7, t0 + .02, .05, tEnd, 0);
      add(box, [cx - jib / 2 + 4, mh + .3, cz], [jib, 1, 1], C.crane, 8, t0 + .03, .05, tEnd, 0, 1);
      add(box, [cx + 7, mh - .2, cz], [5, 2, 2], [.45, .45, .45], 7, t0 + .03, .05, tEnd, 0, 1);
      add(box, [cx + 1, mh + 4, cz], [.8, 6, .8], C.crane, 8, t0 + .03, .05, tEnd, 0, 1);
      add(box, [cx - jib + 14, mh - 8, cz], [.06, 16, .06], [.15, .15, .15], 7, t0 + .05, .05, tEnd, 0, 1);
      add(box, [cx - jib + 14, mh - 16.4, cz], [5, .5, .9], C.gold, 2, t0 + .05, .05, tEnd, 0, 1);
      craneC = [cx, cz];
    };
    let craneC = [0, 0], top = 0;
    if (model === 'tower' || !model) {
    add(box, [0, -.2, 0], [70, .5, 52], C.earth, 3, -1, .001, .84, 2);           // excavated site until landscaping
    add(box, [0, .02, 0], [70, .06, 52], [.74, .72, .67], 3, .82, .06, -1, 2);     // finished forecourt
    [[-27, 18, 14, 10], [24, -17, 16, 12], [-26, -16, 12, 14], [27, 17, 12, 12]].forEach(([x, z, w, d]) => add(box, [x, .08, z], [w, .14, d], C.grass, 4, .86, .06, -1, 2));
    add(box, [0, .03, 40], [300, .06, 12], [.35, .35, .34], 3);                     // road
    for (let i = 0; i < 22; i++) { const x = -150 + i * 14; add(box, [x, .08, 40], [6, .05, .25], [.9, .9, .85], 3); }
    // neighbourhood context, muted
    [[-95, -60, 20, 30, 18], [-60, -95, 26, 22, 22], [70, -90, 24, 48, 20], [110, -40, 18, 26, 26], [-120, 10, 20, 18, 30], [95, 55, 22, 14, 24], [20, -120, 34, 36, 24], [150, -100, 26, 60, 26], [-150, -90, 26, 40, 22]]
      .forEach(([x, z, w, h, d]) => { add(box, [x, h / 2, z], [w, h, d], C.ctx, 7); });
    // building parameters
    const H = 3.3, FL = 14, W = 26, D = 18, PW = 40, PD = 28, PF = 2;
    const tFloor = f => .1 + f * .02;
    // foundation & plinth
    add(box, [0, -.6, 0], [PW + 4, 1.4, PD + 4], C.dark, 7, .02, .06, -1, 0);
    // podium (2 floors)
    for (let f = 0; f < PF; f++) {
      const y = f * H;
      add(box, [0, y + H - .2, 0], [PW + .8, .4, PD + .8], C.conc, 0, tFloor(f), .05, -1, 1);
      for (let i = 0; i <= 8; i++) for (const z of [-PD / 2 + .4, PD / 2 - .4]) add(box, [-PW / 2 + .4 + i * (PW - .8) / 8, y + H / 2, z], [.6, H, .6], C.conc, 0, tFloor(f) - .02, .04, -1, 0);
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) add(box, [-PW / 2 + (i + .5) * PW / 8, y + H / 2 - .1, s * (PD / 2 - .1)], [PW / 8 - .2, H - .6, .12], C.glass, 1, .38 + f * .02, .06, -1, 2);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) add(box, [s * (PW / 2 - .1), y + H / 2 - .1, -PD / 2 + (i + .5) * PD / 6], [.12, H - .6, PD / 6 - .2], C.glass, 1, .38 + f * .02, .06, -1, 2);
    }
    // tower
    for (let f = PF; f < FL; f++) {
      const y = f * H, t = tFloor(f);
      add(box, [0, y + H - .17, 0], [W + 1.4, .34, D + 1.4], C.warm, 0, t, .045, -1, 1);                  // slab with balcony edge
      for (let i = 0; i <= 6; i++) for (const z of [-D / 2 + 1.2, D / 2 - 1.2]) add(box, [-W / 2 + 1.2 + i * (W - 2.4) / 6, y + H / 2, z], [.7, H, .7], C.conc, 0, t - .03, .04, -1, 0);
      const tg = .4 + (f - PF) * .022;
      // glazing between fins on all four faces
      const nx = 10, nz = 7;
      for (let i = 0; i < nx; i++) for (const s of [-1, 1]) add(box, [-W / 2 + (i + .5) * W / nx, y + H / 2, s * (D / 2 - .05)], [W / nx - .12, H - .34, .1], C.glass, 1, tg + i * .002, .04, -1, 2);
      for (let i = 0; i < nz; i++) for (const s of [-1, 1]) add(box, [s * (W / 2 - .05), y + H / 2, -D / 2 + (i + .5) * D / nz], [.1, H - .34, D / nz - .12], C.glass, 1, tg + i * .002, .04, -1, 2);
      // vertical gold fins
      const tf = .55 + (f - PF) * .016;
      for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) add(box, [-W / 2 + i * W / nx, y + H / 2, s * (D / 2 + .22)], [.14, H, .44], C.gold, 2, tf, .04, -1, 1);
      for (let i = 0; i <= nz; i++) for (const s of [-1, 1]) add(box, [s * (W / 2 + .22), y + H / 2, -D / 2 + i * D / nz], [.44, H, .14], C.gold, 2, tf, .04, -1, 1);
      // glass balustrade on the long faces
      for (const s of [-1, 1]) add(box, [0, y + H + .55, s * (D / 2 + .62)], [W + 1.2, 1.1, .05], [.55, .65, .62], 1, .66 + (f - PF) * .01, .04, -1, 2);
    }
    // crown
    top = FL * H;
    add(box, [0, top + 1.2, 0], [W + 2, .5, D + 2], C.gold, 2, .8, .05, -1, 1);
    add(box, [0, top + .5, 0], [W - 4, 1, D - 4], C.conc, 0, .79, .05, -1, 0);
    for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) add(box, [-W / 2 - 1 + i * (W + 2) / 12, top + 1.6, s * (D / 2 + 1)], [.12, 2.4, .12], C.gold, 2, .82, .05, -1, 0);
    add(box, [0, top + 3, 0], [W + 2.2, .18, D + 2.2], C.gold, 2, .84, .05, -1, 1);
    // entrance canopy
    add(box, [0, H - .4, PD / 2 + 3], [12, .3, 6], C.gold, 2, .8, .05, -1, 1);
    for (const x of [-5.5, 5.5]) add(box, [x, (H - .4) / 2, PD / 2 + 5.6], [.25, H - .4, .25], C.gold, 2, .8, .05, -1, 0);
    for (let i = 0; i < 9; i++) tree(-31 + i * 7.8, 32.5, .9 + rnd() * .25);
    for (let i = 0; i < 4; i++) { tree(-33, -20 + i * 11, 1 + rnd() * .2); tree(33, -20 + i * 11, 1 + rnd() * .2); }
    for (let i = 0; i < 6; i++) add(box, [-25 + i * 10, 2, 35.2], [.12, 4, .12], [.2, .2, .2], 7, .9, .05, -1, 0);
    crane(22, -14, top + 16, 40, .05, .9);
    }
    const plaster = [.93, .91, .87], stone = [.74, .68, .58], timber = [.52, .36, .22], deck = [.6, .45, .3], water = [.12, .42, .48], hedge = [.2, .3, .15];
    const road = (z, len) => { add(box, [0, .03, z], [len, .06, 12], [.35, .35, .34], 3); for (let i = 0; i < len / 14; i++) add(box, [-len / 2 + i * 14, .08, z], [6, .05, .25], [.9, .9, .85], 3); };

    /* ---- residences: two mid-rise blocks around a landscaped courtyard ---- */
    if (model === 'residences') {
      const H = 3.1, FL = 8, W = 46, D = 12, Z = 15, nb = 12, bw = W / nb;
      top = FL * H;
      add(box, [0, -.2, 0], [84, .5, 72], C.earth, 3, -1, .001, .84, 2);
      add(box, [0, .02, 0], [84, .06, 72], [.74, .72, .67], 3, .82, .06, -1, 2);
      road(44, 320);
      add(box, [0, -.6, 0], [W + 6, 1.4, 2 * Z + D + 6], C.dark, 7, .02, .06, -1, 0);
      for (const sb of [-1, 1]) {
        const zc = sb * Z;
        for (let f = 0; f < FL; f++) {
          const y = f * H, t = .1 + f * .042, tw = .4 + f * .028, tg = .5 + f * .028;
          add(box, [0, y + H - .15, zc], [W + .4, .3, D + .4], C.conc, 0, t, .045, -1, 1);
          for (let i = 0; i <= 8; i++) for (const dz of [-D / 2 + 1.4, D / 2 - 1.4]) add(box, [-W / 2 + 1.4 + i * (W - 2.8) / 8, y + H / 2, zc + dz], [.5, H, .5], C.conc, 0, t - .03, .04, -1, 0);
          for (const face of [-1, 1]) {
            const zf = zc + face * (D / 2 - .12), inner = face === -sb;
            for (let i = 0; i < nb; i++) {
              const x = -W / 2 + (i + .5) * bw, ww = bw - 1.3;
              add(box, [x - bw / 2 + .65, y + H / 2, zf], [1.3, H, .26], plaster, 0, tw, .04, -1, 0);
              add(box, [x + .65, y + .45, zf], [ww, .9, .26], plaster, 0, tw, .04, -1, 0);
              add(box, [x + .65, y + H - .22, zf], [ww, .44, .26], plaster, 0, tw, .04, -1, 0);
              add(box, [x + .65, y + .9 + (H - 1.34) / 2, zf - face * .06], [ww, H - 1.34, .08], C.glass, 1, tg + i * .002, .04, -1, 2);
              if (inner && (i + f) % 3 === 0 && i < nb - 1 && f > 0) {
                const bx = x + bw / 2 + .65;
                add(box, [bx, y + .1, zf + face * .9], [bw * 2 - .6, .2, 1.8], plaster, 0, .58 + f * .02, .04, -1, 1);
                add(box, [bx, y + .7, zf + face * 1.78], [bw * 2 - .6, 1.0, .05], [.55, .65, .62], 1, .62 + f * .02, .04, -1, 2);
              }
              if (!inner && i % 4 === 1) for (let k = 0; k < 7; k++) add(box, [x + .65 - ww / 2 + .2 + k * (ww - .4) / 6, y + H / 2, zf + face * .3], [.09, H - .3, .14], timber, 6, .66 + f * .02, .04, -1, 0);
            }
          }
          for (const ex of [-1, 1]) {
            add(box, [ex * (W / 2 - .13), y + H / 2, zc], [.26, H, D], plaster, 0, tw, .04, -1, 0);
            add(box, [ex * (W / 2 - .05), y + H / 2, zc], [.12, H - .6, 1.4], C.glass, 1, tg, .04, -1, 2);
          }
        }
        for (const [w, d, dx, dz] of [[W + .6, .3, 0, -D / 2 - .15], [W + .6, .3, 0, D / 2 + .15], [.3, D, -W / 2 - .15, 0], [.3, D, W / 2 + .15, 0]])
          add(box, [dx, top + .5, zc + dz], [w, 1, d], plaster, 0, .78, .05, -1, 0);
        for (let k = 0; k < 14; k++) add(box, [-12 + k * 1.2, top + 2.6, zc], [.18, .2, 6], timber, 6, .82, .04, -1, 1);
        for (const px of [-12, 4]) for (const pz of [-2.8, 2.8]) add(box, [px, top + 1.3, zc + pz], [.2, 2.6, .2], timber, 6, .81, .04, -1, 0);
      }
      add(box, [W / 2 - 4, H / 2, 0], [7, H, 2 * Z - D], C.glass, 1, .5, .05, -1, 2);
      add(box, [W / 2 - 4, H + .2, 0], [7.6, .4, 2 * Z - D + .6], plaster, 0, .48, .05, -1, 1);
      add(box, [-4, .12, 0], [26, .2, 9.5], deck, 3, .86, .05, -1, 2);
      add(box, [-4, .2, 0], [22, .14, 6], water, 9, .88, .05, -1, 2);
      add(box, [-26, .08, 0], [10, .14, 14], C.grass, 4, .86, .05, -1, 2);
      add(box, [14, .08, 0], [10, .14, 14], C.grass, 4, .86, .05, -1, 2);
      for (const x of [-27, -20, 15, 21]) tree(x, (x % 2 ? 4 : -4), .8 + rnd() * .2);
      for (let i = 0; i < 9; i++) tree(-36 + i * 9, 30, .9 + rnd() * .2);
      for (let i = 0; i < 9; i++) tree(-36 + i * 9, -30, .9 + rnd() * .2);
      crane(34, -2, top + 14, 40, .05, .86);
    }

    /* ---- villas: a row of contemporary townhouses, built one after another ---- */
    if (model === 'villas') {
      top = 7;
      add(box, [0, -.2, 2], [92, .5, 44], C.earth, 3, -1, .001, .8, 2);
      road(26, 320);
      add(box, [0, .03, 19.5], [92, .06, 3], [.78, .76, .7], 3);
      for (let u = 0; u < 6; u++) {
        const x0 = -37.5 + u * 15, z0 = (u % 2) * 1.6 - 1, tb = .08 + u * .06;
        add(box, [x0, .03, z0 + 3], [14.4, .06, 32], [.7, .68, .62], 3, .78, .05, -1, 2);
        add(box, [x0, -.3, z0], [11, .8, 13], C.dark, 7, tb, .03, -1, 0);
        // ground floor: stone walls, glass front
        add(box, [x0, 1.6, z0 - 5.6], [10, 3.2, .4], stone, 0, tb + .03, .04, -1, 0);
        for (const sx of [-1, 1]) add(box, [x0 + sx * 4.8, 1.6, z0], [.4, 3.2, 11.6], stone, 0, tb + .03, .04, -1, 0);
        add(box, [x0, 1.5, z0 + 5.6], [9.2, 3.0, .1], C.glass, 1, tb + .2, .04, -1, 2);
        for (const mx of [-1.6, 1.6]) add(box, [x0 + mx, 1.5, z0 + 5.62], [.08, 3.0, .14], [.2, .2, .2], 7, tb + .2, .04, -1, 0);
        add(box, [x0, 3.35, z0 + .6], [10.4, .3, 13.4], C.conc, 0, tb + .08, .04, -1, 1);
        // upper floor: white plaster box cantilevered towards the street
        const zu = z0 + 1.8;
        add(box, [x0, 5.15, zu - 5.2], [10.4, 3.3, .3], plaster, 0, tb + .12, .04, -1, 0);
        for (const sx of [-1, 1]) add(box, [x0 + sx * 5.05, 5.15, zu], [.3, 3.3, 10.7], plaster, 0, tb + .12, .04, -1, 0);
        add(box, [x0, 6.95, zu], [10.6, .4, 11], plaster, 0, tb + .16, .04, -1, 1);
        add(box, [x0, 3.85, zu + 5.25], [10.4, .7, .3], plaster, 0, tb + .12, .04, -1, 0);
        add(box, [x0 + 1.4, 5.25, zu + 5.2], [7.2, 2.4, .1], C.glass, 1, tb + .22, .04, -1, 2);
        for (let k = 0; k < 9; k++) add(box, [x0 - 4.6 + k * .3, 5.15, zu + 5.45], [.1, 3.0, .18], timber, 6, tb + .26, .03, -1, 0);
        add(box, [x0, 7.6, zu - 4.9], [10.6, .9, .25], plaster, 0, tb + .17, .04, -1, 0);
        // garden, driveway, boundary
        add(box, [x0 - 2.2, .08, z0 + 11.5], [5.6, .14, 9], C.grass, 4, .82 + u * .01, .05, -1, 2);
        add(box, [x0 + 3.3, .07, z0 + 11.5], [3.8, .1, 9], [.62, .6, .55], 3, .8, .05, -1, 2);
        add(box, [x0 - 2.2, .6, z0 + 16.2], [6.2, 1.2, .35], stone, 0, .8 + u * .01, .04, -1, 0);
        add(box, [x0 - 2.2, 1.35, z0 + 16.2], [6.2, .35, .6], hedge, 4, .86 + u * .01, .04, -1, 2);
        if (u < 5) add(box, [x0 + 7.5, .6, z0 + 6], [.3, 1.2, 20], stone, 0, .8, .04, -1, 0);
        tree(x0 - 3.3, z0 + 13, .7 + rnd() * .15);
        add(box, [x0 + 2, .9, z0 - 9], [9, .14, 4], C.grass, 4, .84, .05, -1, 2);
      }
      for (let i = 0; i < 12; i++) tree(-44 + i * 8, -16, .9 + rnd() * .3);
    }

    /* ---- terraces: stepped mixed-use building with planted terraces ---- */
    if (model === 'terraces') {
      const H = 3.4, FL = 13, PF = 2, PW = 50, PD = 34, D = 22, X0 = -19;
      const Wf = f => 38 - Math.floor((f - PF) / 3) * 6;
      top = FL * H;
      add(box, [0, -.2, 0], [80, .5, 60], C.earth, 3, -1, .001, .84, 2);
      add(box, [0, .02, 0], [80, .06, 60], [.74, .72, .67], 3, .82, .06, -1, 2);
      road(40, 320);
      add(box, [0, -.6, 0], [PW + 4, 1.4, PD + 4], C.dark, 7, .02, .06, -1, 0);
      for (let f = 0; f < PF; f++) {
        const y = f * H, t = .1 + f * .03;
        add(box, [0, y + H - .2, 0], [PW + .6, .4, PD + .6], C.conc, 0, t, .05, -1, 1);
        for (let i = 0; i <= 10; i++) for (const z of [-PD / 2 + 1, PD / 2 - 1]) add(box, [-PW / 2 + 1 + i * (PW - 2) / 10, y + H / 2, z], [.6, H, .6], C.conc, 0, t - .02, .04, -1, 0);
        if (f === 0) for (const s of [-1, 1]) { add(box, [0, H / 2 - .2, s * (PD / 2 - .1)], [PW - .4, H - .4, .1], C.glass, 1, .4, .05, -1, 2); add(box, [s * (PW / 2 - .1), H / 2 - .2, 0], [.1, H - .4, PD - .4], C.glass, 1, .4, .05, -1, 2); }
        else for (const s of [-1, 1]) {
          add(box, [0, y + 1.0, s * (PD / 2 - .15)], [PW, 2.0, .3], stone, 0, .38, .05, -1, 0);
          add(box, [0, y + 2.5, s * (PD / 2 - .1)], [PW - .4, .9, .1], C.glass, 1, .42, .05, -1, 2);
          add(box, [s * (PW / 2 - .15), y + 1.0, 0], [.3, 2.0, PD], stone, 0, .38, .05, -1, 0);
        }
      }
      for (let f = PF; f < FL; f++) {
        const y = f * H, t = .14 + (f - PF) * .028, W = Wf(f), cx = X0 + W / 2, tg = .46 + (f - PF) * .02;
        add(box, [cx, y + H - .18, 0], [W + .8, .36, D + .8], C.warm, 0, t, .045, -1, 1);
        for (let i = 0; i <= 5; i++) for (const z of [-D / 2 + 1.2, D / 2 - 1.2]) add(box, [X0 + 1.2 + i * (W - 2.4) / 5, y + H / 2, z], [.6, H, .6], C.conc, 0, t - .03, .04, -1, 0);
        for (const s of [-1, 1]) {
          add(box, [cx, y + .5, s * (D / 2 + .05)], [W + .2, 1.0, .3], plaster, 0, .4 + (f - PF) * .02, .04, -1, 0);
          add(box, [cx, y + 1 + (H - 1.36) / 2, s * (D / 2 - .05)], [W - .2, H - 1.36, .1], C.glass, 1, tg, .04, -1, 2);
          add(box, [X0 + (s < 0 ? .05 : W - .05), y + 1 + (H - 1.36) / 2, 0], [.1, H - 1.36, D - .4], C.glass, 1, tg, .04, -1, 2);
          add(box, [X0 + (s < 0 ? -.05 : W + .05), y + .5, 0], [.3, 1.0, D + .2], plaster, 0, .4 + (f - PF) * .02, .04, -1, 0);
        }
        for (let i = 1; i < 8; i++) for (const s of [-1, 1]) add(box, [X0 + i * W / 8, y + 1 + (H - 1.36) / 2, s * (D / 2 + .02)], [.12, H - 1.36, .16], [.2, .21, .2], 7, tg, .04, -1, 0);
        // terrace where the floor above steps back
        if (f > PF && (f - PF) % 3 === 0) {
          const Wp = Wf(f - 1), xa = X0 + W, w = Wp - W, xc = xa + w / 2;
          add(box, [xc, y + .5, D / 2 - .3], [w, 1, .6], plaster, 0, .7, .04, -1, 0);
          add(box, [xa + w - .3, y + .5, 0], [.6, 1, D], plaster, 0, .7, .04, -1, 0);
          add(box, [xc, y + .25, 0], [w - 1.6, .3, D - 3], deck, 3, .72, .04, -1, 2);
          for (let k = 0; k < 6; k++) add(ball, [xa + w - 1.1, y + 1.4, -D / 2 + 2 + k * (D - 4) / 5], [1.6, 1.2, 1.6], [.2 + rnd() * .05, .32, .15], 5, .76 + rnd() * .04, .05, -1, 2);
          for (let k = 0; k < 4; k++) add(ball, [xa + 1 + k * (w - 2) / 3, y + 1.4, D / 2 - .9], [1.4, 1.1, 1.4], [.2, .33 + rnd() * .04, .15], 5, .76 + rnd() * .04, .05, -1, 2);
        }
      }
      const Wt = Wf(FL - 1);
      add(box, [X0 + Wt / 2, top + .6, 0], [Wt + .6, 1.2, D + .6], plaster, 0, .78, .05, -1, 0);
      add(box, [X0 + Wt / 2, top + 1.25, 0], [Wt - 2, .2, D - 2], C.grass, 4, .84, .05, -1, 2);
      for (let k = 0; k < 10; k++) add(box, [X0 + 2 + k * (Wt - 4) / 9, top + 3.4, 0], [.2, .2, D - 6], timber, 6, .84, .04, -1, 1);
      add(box, [X0 + 2 + 32 - 12, H - .3, PD / 2 + 3], [14, .3, 6], plaster, 0, .78, .05, -1, 1);
      for (let i = 0; i < 4; i++) tree(-40 + i * 8, 26, .9 + rnd() * .2);
      for (let i = 0; i < 4; i++) tree(16 + i * 8, 26, .9 + rnd() * .2);
      for (let i = 0; i < 4; i++) { tree(-34, -22 + i * 11, 1); tree(34, -22 + i * 11, 1); }
      add(box, [28, .08, 0], [10, .14, 30], C.grass, 4, .86, .05, -1, 2);
      crane(25, -16, top + 16, 40, .05, .88);
    }
    return { box, ball, top, crane: craneC };
  }

  /* ---------- shaders ---------- */
  const SKY = `
  vec3 sky(vec3 d, vec3 sun){
    float h=clamp(d.y,-0.2,1.0);
    vec3 zen=vec3(0.13,0.3,0.6), hor=vec3(0.78,0.77,0.73);
    vec3 c=mix(hor,zen,pow(max(h,0.0),0.45));
    float s=max(dot(d,sun),0.0);
    c+=vec3(1.0,0.75,0.45)*(pow(s,8.0)*0.35+pow(s,600.0)*6.0);
    c=mix(c,vec3(0.5,0.48,0.44),smoothstep(0.0,-0.2,d.y));
    return c;
  }`;
  const VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
  layout(location=2) in vec3 aOff; layout(location=3) in vec3 aSize; layout(location=4) in vec3 aCol;
  layout(location=5) in float aMat; layout(location=6) in vec4 aTime; layout(location=7) in float aGrp;
  uniform mat4 uVP; uniform mat4 uLVP; uniform float uSP; uniform float uT; uniform float uCrane; uniform vec2 uCraneC;
  out vec3 vW; out vec3 vN; flat out vec3 vCol; flat out float vMat; out vec3 vL; flat out vec3 vSz; out vec4 vLS; flat out float vK;
  void main(){
    vec3 s=aSize, o=aOff; float k=1.0;
    if(aTime.x>=0.0){
      k=clamp((uT-aTime.x)/aTime.y,0.0,1.0); float e=1.0-pow(1.0-k,3.0);
      s*=step(0.0001,k);
      if(aTime.w<0.5){ s.y*=e; o.y-=(1.0-e)*aSize.y*0.5; }
      else if(aTime.w<1.5){ o.y+=(1.0-e)*(1.0-e)*9.0; s*=step(0.0001,k); }
      else { s*=mix(0.0,1.0,e); }
    }
    if(aTime.z>0.0){ float g=clamp((uT-aTime.z)/0.05,0.0,1.0); s*=1.0-g; }
    if(uSP>0.5 && min(aSize.x,min(aSize.y,aSize.z))<0.3) s=vec3(0.0);
    vec3 p=aPos*s+o, n=aNor;
    if(aGrp>0.5){ float c=cos(uCrane), sn=sin(uCrane); vec2 q=p.xz-uCraneC; p.xz=uCraneC+vec2(c*q.x-sn*q.y, sn*q.x+c*q.y); n.xz=vec2(c*n.x-sn*n.z, sn*n.x+c*n.z); }
    vW=p; vN=n; vCol=aCol; vMat=aMat; vL=aPos*aSize; vSz=aSize; vK=k;
    vLS=uLVP*vec4(p+n*0.3,1.0);
    gl_Position=uVP*vec4(p,1.0);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vW; in vec3 vN; flat in vec3 vCol; flat in float vMat; in vec3 vL; flat in vec3 vSz; in vec4 vLS; flat in float vK;
  uniform vec3 uEye; uniform vec3 uSun; uniform highp sampler2DShadow uShadow; uniform float uBlue; uniform float uDusk; uniform float uBias;
  out vec4 o;
  ${SKY}
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float shadow(){
    vec3 p=vLS.xyz/vLS.w*0.5+0.5; if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0) return 1.0;
    float sh=0.0; vec2 ts=1.0/vec2(textureSize(uShadow,0));
    for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ sh+=texture(uShadow,vec3(p.xy+vec2(x,y)*ts*1.2,p.z-uBias)); }
    return sh/9.0;
  }
  float edge(){
    vec3 a=abs(vN); vec3 h=vSz*0.5-abs(vL);
    float d = a.x>0.5? min(h.y,h.z) : a.y>0.5? min(h.x,h.z) : min(h.x,h.y);
    return d;
  }
  void main(){
    vec3 N=normalize(vN), V=normalize(uEye-vW), L=normalize(uSun);
    float dist=length(uEye-vW);
    if(uBlue>0.5){
      vec3 bg=vec3(0.085,0.19,0.115);
      float d=edge(); float w=0.035*(1.0+dist*0.02);
      float line=1.0-smoothstep(w*0.6,w,d);
      vec3 col=bg+vec3(0.02,0.03,0.02)*max(dot(N,L),0.0);
      if(vMat==3.0){ vec2 g=abs(fract(vW.xz/4.0)-0.5); float gl=1.0-smoothstep(0.0,0.03+dist*0.0004,min(g.x,g.y)*4.0/4.0); col=mix(bg,vec3(0.79,0.66,0.42),gl*0.22*exp(-dist*0.004)); line=0.0; }
      if(vMat==5.0||vMat==4.0) line*=0.6;
      col=mix(col,vec3(0.89,0.78,0.56),line*exp(-dist*0.002));
      o=vec4(col,1.0); return;
    }
    float sh=shadow(); float ndl=max(dot(N,L),0.0)*sh;
    vec3 sunC=mix(vec3(1.0,0.86,0.68),vec3(1.0,0.62,0.38),uDusk)*2.9;
    vec3 amb=mix(vec3(0.42,0.38,0.32),vec3(0.55,0.62,0.72),N.y*0.5+0.5)*mix(0.44,0.3,uDusk);
    float ed=smoothstep(0.0,0.09,edge());
    float ao=mix(0.78,1.0,ed);
    // contact darkening close to the ground
    ao*=mix(0.72,1.0,smoothstep(0.0,2.5,vW.y+0.3));
    vec3 col;
    if(vMat==9.0){
      vec3 R=reflect(-V,N); float fr=0.04+0.96*pow(1.0-max(dot(N,V),0.0),5.0);
      vec3 refl=sky(normalize(vec3(R.x,max(R.y,0.02),R.z)),L);
      col=mix(vec3(0.05,0.3,0.34)*(0.5+0.5*sh),refl,clamp(fr+0.15,0.0,0.9));
      col+=sunC*pow(max(dot(R,L),0.0),300.0)*sh;
    } else if(vMat==1.0){
      vec3 R=reflect(-V,N);
      float fr=0.06+0.94*pow(1.0-max(dot(N,V),0.0),5.0);
      vec3 Rn=normalize(R); vec3 refl=sky(normalize(vec3(Rn.x,max(Rn.y,0.02),Rn.z)),L);
      float az=atan(Rn.z,Rn.x); float sk=0.03+0.09*hash(vec2(floor(az*14.0),3.0))+0.04*hash(vec2(floor(az*41.0),7.0));
      refl=mix(refl,vec3(0.32,0.33,0.32),step(Rn.y,sk)*0.85);
      refl=mix(refl,vec3(0.22,0.22,0.2),smoothstep(0.0,-0.15,Rn.y));
      float pan=hash(floor(vec2(vW.x+vW.z,vW.y)/vec2(2.6,3.3))+11.0);
      refl*=0.86+0.22*pan;
      // interior: deep tint with a few lit rooms
      vec2 cell=floor(vec2(vW.x+vW.z,vW.y)/vec2(2.6,3.3));
      float lit=step(0.78,hash(cell))*(0.35+uDusk*1.4);
      vec3 inside=mix(vec3(0.015,0.03,0.03),vec3(0.95,0.72,0.42),lit*0.5);
      col=mix(inside,refl*vec3(0.62,0.74,0.72),clamp(fr+0.3,0.0,0.9));
      col+=sunC*pow(max(dot(R,L),0.0),120.0)*smoothstep(0.3,0.9,sh)*0.9;
      col*=mix(0.85,1.0,ed);
    } else {
      vec3 alb=vCol;
      if(vMat==3.0){ float n=hash(floor(vW.xz*1.5)); alb*=0.94+0.08*n; }
      if(vMat==7.0 && vSz.y>8.0){ float b=fract(vW.y/3.2); float win=smoothstep(0.25,0.3,b)*smoothstep(0.85,0.8,b); vec2 q=abs(N.x)>0.5?vW.zy:vW.xy; float m=step(0.25,fract(q.x/2.4)); alb=mix(alb,vec3(0.25,0.28,0.29),win*m*0.5); }
      if(vMat==4.0||vMat==5.0){ float n=hash(floor(vW.xz*3.0+vW.y*2.0)); alb*=0.85+0.25*n; }
      float rough= vMat==2.0?0.3:0.75;
      vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.0), vMat==2.0?90.0:18.0)*(vMat==2.0?0.9:0.06)*sh;
      col=alb*(sunC*ndl+amb)*ao + sunC*sp*(vMat==2.0?vec3(1.0,0.86,0.6):vec3(1.0));
      if(vMat==5.0) col+=vec3(0.05,0.09,0.02)*max(dot(N,L),0.0); // translucency of foliage
    }
    // aerial perspective
    vec3 hz=sky(normalize(vec3(-V.x,0.02,-V.z)),L);
    col=mix(col,hz,(1.0-exp(-dist*0.0016))*0.75);
    o=vec4(col,1.0);
  }`;
  const SVS = `#version 300 es
  layout(location=0) in vec2 aP; out vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,0.999,1.0); }`;
  const SFS = `#version 300 es
  precision highp float; in vec2 vP; uniform mat4 uInv; uniform vec3 uSun; uniform float uBlue; out vec4 o;
  ${SKY}
  void main(){
    if(uBlue>0.5){ o=vec4(0.085,0.19,0.115,1.0); return; }
    vec4 a=uInv*vec4(vP,-1.0,1.0), b=uInv*vec4(vP,1.0,1.0); vec3 d=normalize(b.xyz/b.w-a.xyz/a.w);
    o=vec4(sky(d,normalize(uSun)),1.0);
  }`;
  const POST = `
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }`;
  const QFS = `#version 300 es
  precision highp float; in vec2 vP; uniform sampler2D uTex; uniform float uBlue; out vec4 o;
  ${POST}
  void main(){ vec2 uv=vP*0.5+0.5; vec3 c=texture(uTex,uv).rgb;
    if(uBlue<0.5){ c=aces(c*1.05); c=pow(c,vec3(0.92)); float v=1.0-0.22*pow(length(vP)*0.72,2.4); c*=v; }
    o=vec4(c,1.0); }`;
  const QVS = `#version 300 es
  layout(location=0) in vec2 aP; out vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,0.0,1.0); }`;
  const DFS = `#version 300 es
  precision highp float; out vec4 o; void main(){ o=vec4(1.0); }`;

  function prog(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }

  const VIEWS = {
    hero: { eye: [-76, 13, 92], at: [-12, 26, 0], fov: 34, orbit: .12 },
    facade: { eye: [-14, 22, 70], at: [0, 24, 0], fov: 34, orbit: 0 },
    aerial: { eye: [-74, 58, 78], at: [2, 17, 0], fov: 34, orbit: 0 },
    close: { eye: [-30, 14, 34], at: [0, 30, 0], fov: 40, orbit: .06 },
    'residences:hero': { eye: [-70, 26, 78], at: [0, 10, 0], fov: 34, orbit: .12 },
    'residences:aerial': { eye: [-74, 46, 34], at: [2, 6, 0], fov: 36, orbit: .08 },
    'residences:court': { eye: [-38, 9, 6], at: [10, 10, 0], fov: 52, orbit: .05 },
    'villas:hero': { eye: [-46, 9, 58], at: [-6, 4, 2], fov: 36, orbit: .1 },
    'villas:facade': { eye: [-6, 6, 44], at: [-6, 4.5, 0], fov: 42, orbit: 0 },
    'villas:aerial': { eye: [-36, 34, 58], at: [2, 1, 4], fov: 44, orbit: 0 },
    'terraces:hero': { eye: [66, 16, 84], at: [-2, 22, 0], fov: 34, orbit: -.12 },
    'terraces:aerial': { eye: [74, 50, 74], at: [0, 18, 0], fov: 36, orbit: -.08 },
    'terraces:close': { eye: [40, 30, 36], at: [0, 36, 0], fov: 42, orbit: .05 }
  };

  window.FirmsScene = function (canvas, opt) {
    opt = opt || {};
    const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    const S = build(opt.model || 'tower');
    const P = prog(gl, VS, FS), D = prog(gl, VS, DFS), SK = prog(gl, SVS, SFS), Q = prog(gl, QVS, QFS);
    const geo = [cube(), sphere(10)], lists = [S.box, S.ball];
    const vaos = geo.map((g, gi) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const b0 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b0); gl.bufferData(gl.ARRAY_BUFFER, g.P, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      const b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, g.N, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      const inst = new Float32Array(lists[gi].flat()), bi = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bi); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
      const st = 15 * 4; [[2, 3, 0], [3, 3, 3], [4, 3, 6], [5, 1, 9], [6, 4, 10], [7, 1, 14]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, o * 4); gl.vertexAttribDivisor(l, 1); });
      return { vao, n: g.n, count: lists[gi].length };
    });
    const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // shadow map
    const SM = 2048, stex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, stex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    const sfb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, stex, 0);
    // render targets: try HDR + MSAA, then fall back step by step until the GPU accepts one
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('shadow framebuffer unsupported');
    const floatOK = !!gl.getExtension('EXT_color_buffer_float');
    const maxS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    const configs = [];
    if (floatOK) { if (maxS) configs.push([gl.RGBA16F, maxS]); configs.push([gl.RGBA16F, 0]); }
    if (maxS) configs.push([gl.RGBA8, maxS]); configs.push([gl.RGBA8, 0]);
    let cfg = 0, ctex, cfb, mfb, mrc, mrd, cw = 0, ch = 0;
    function free() { [ctex].forEach(t => t && gl.deleteTexture(t)); [cfb, mfb].forEach(f => f && gl.deleteFramebuffer(f)); [mrc, mrd].forEach(r => r && gl.deleteRenderbuffer(r)); ctex = cfb = mfb = mrc = mrd = null; }
    function build_(w, h, fmt, samples) {
      free();
      ctex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ctex); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      cfb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, cfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ctex, 0);
      let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      mfb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, mfb);
      mrc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, mrc);
      if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, mrc);
      mrd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, mrd);
      if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mrd);
      ok = ok && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      while (gl.getError() !== gl.NO_ERROR) ok = false;
      return ok;
    }
    function target(w, h) {
      if (w === cw && h === ch) return; cw = w; ch = h;
      while (cfg < configs.length && !build_(w, h, configs[cfg][0], configs[cfg][1])) cfg++;
      if (cfg >= configs.length) throw new Error('no usable render target');
    }
    const sun = norm([0.8, 0.38, 0.42]);
    const lvp = M.mul(M.ortho(-80, 80, -80, 80, 1, 400), M.look([sun[0] * 200, sun[1] * 200 + 20, sun[2] * 200], [0, 20, 0], [0, 1, 0]));
    let T = 1, blue = opt.mode === 'blueprint' ? 1 : 0, view = VIEWS[(opt.model || 'tower') + ':' + (opt.view || 'hero')] || VIEWS[opt.view || 'hero'], drift = 0, dusk = opt.dusk || 0;
    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, opt.maxDpr || 1.75), w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      target(w, h);
      // camera: slow cinematic orbit tied to build progress plus idle drift
      const ang = (view.orbit * (T - 1)) + drift, c = Math.cos(ang), s = Math.sin(ang);
      const e0 = sub(view.eye, view.at), eye = [view.at[0] + e0[0] * c - e0[2] * s, view.eye[1] + (1 - T) * -4, view.at[2] + e0[0] * s + e0[2] * c];
      const aspect = w / h; let fov = view.fov * Math.PI / 180; if (aspect < 1.1) fov *= 1.25;
      const vp = M.mul(M.persp(fov, aspect, 4, 1200), M.look(eye, view.at, [0, 1, 0]));
      const crane = -0.6 + Math.sin(T * 9.0) * .55;
      // shadow pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, sfb); gl.viewport(0, 0, SM, SM); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.5, 4.0);
      gl.useProgram(D.p); gl.uniformMatrix4fv(D.u.uVP, false, lvp); gl.uniformMatrix4fv(D.u.uLVP, false, lvp); gl.uniform1f(D.u.uSP, 1); gl.uniform1f(D.u.uT, T); gl.uniform1f(D.u.uCrane, crane); gl.uniform2f(D.u.uCraneC, S.crane[0], S.crane[1]);
      vaos.forEach(v => { gl.bindVertexArray(v.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, v.n, v.count); });
      gl.cullFace(gl.BACK); gl.disable(gl.POLYGON_OFFSET_FILL);
      // main pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, mfb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.useProgram(SK.p); gl.uniformMatrix4fv(SK.u.uInv, false, M.inv(vp)); gl.uniform3fv(SK.u.uSun, sun); gl.uniform1f(SK.u.uBlue, blue); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniformMatrix4fv(P.u.uLVP, false, lvp); gl.uniform1f(P.u.uSP, 0); gl.uniform1f(P.u.uT, T); gl.uniform1f(P.u.uCrane, crane); gl.uniform2f(P.u.uCraneC, S.crane[0], S.crane[1]);
      gl.uniform3fv(P.u.uEye, eye); gl.uniform3fv(P.u.uSun, sun); gl.uniform1f(P.u.uBlue, blue); gl.uniform1f(P.u.uDusk, dusk); gl.uniform1f(P.u.uBias, 0.0025);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, stex); gl.uniform1i(P.u.uShadow, 0);
      vaos.forEach(v => { gl.bindVertexArray(v.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, v.n, v.count); });
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, mfb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, cfb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      // tone map to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(Q.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ctex); gl.uniform1i(Q.u.uTex, 0); gl.uniform1f(Q.u.uBlue, blue);
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // self-test: draw once and make sure the GPU really produced an image (else the caller shows still images)
    function verify() {
      T = 1; draw();
      const px = new Uint8Array(4 * 9); const w = canvas.width, h = canvas.height; let lit = 0;
      [[.5, .5], [.2, .8], [.8, .2]].forEach(([x, y], i) => { gl.readPixels(Math.floor(w * x), Math.floor(h * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px.subarray(i * 4, i * 4 + 4)); });
      for (let i = 0; i < 12; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 12) lit++;
      if (gl.getError() !== gl.NO_ERROR || lit === 0) {
        if (cfg < configs.length - 1) { cfg++; cw = ch = 0; return verify(); }
        throw new Error('renderer produced no image');
      }
    }
    verify();
    let lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; if (opt.onLost) opt.onLost(); });
    const safeDraw = () => { if (!lost) draw(); };
    return {
      set(t) { T = Math.max(0, Math.min(1, t)); safeDraw(); },
      drift(a) { drift = a; safeDraw(); },
      mode(m) { blue = m === 'blueprint' ? 1 : 0; draw(); },
      view(v) { view = VIEWS[(opt.model || 'tower') + ':' + v] || VIEWS[v] || view; draw(); },
      dusk(d) { dusk = d; draw(); },
      draw: safeDraw,
      get lost() { return lost; },
      get t() { return T; }
    };
  };
})();
