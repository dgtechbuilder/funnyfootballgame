// ============================================================================
//  PAINTED STREETWEAR STYLE
//  Loose digital-painting figures: long legs, an oversized open jacket in the team colour over a cream tee,
//  rolled trousers and chunky hi-tops. No outlines: every shape is a flat plane of colour with a rough,
//  brush-cut edge, a pale light plane on the left, a cool dark plane on the right, near-black crease strokes
//  and dry-brush bristles on the silhouette. Standing still, the players put their hands in their pockets.
//  It uses the 3D rig in styles.js (rigP / rigEnd). The roughness comes from a fixed table, so edges stay
//  put from frame to frame. Paths and flat fills only: no gradients, clips, filters or offscreen canvases.
// ============================================================================

CHAR_STYLES.painted = { name: 'PAINTED', desc: 'Loose brushwork and oversized streetwear', painted: true,
  rig: { hip: 36, sh: 58, tw: 21 } };

const isPainted = style => !!(CHAR_STYLES[style] && CHAR_STYLES[style].painted);  // painted figures stand taller than the others

// Outfits. w: body width, hip/sh/head: proportions, coat: how far the jacket hangs below the hip,
// legs: trouser colour, cuff: rolled hem, shoe, baggy: trouser width, gear: headgear (PT_GEAR)
const PT_FITS = {
  base:   { w: 1, head: 1.02, coat: 2, legs: '#34343c', cuff: '#a79c8d', shoe: '#e2792b', baggy: 1, hair: '#14151f' },
  dayo:   { w: 1.2, legs: '#2c2b33', shoe: '#23232b', gear: 'flatcap', shades: '#15151b', towel: true, jaw: 1.12 },
  kip:    { w: 0.9, legs: '#2b2d3b', cuff: '#d9d4c8', shoe: '#7fd42a', baggy: 0.82, gear: 'headband' },
  ama:    { w: 1, coat: 6, legs: '#b8482c', cuff: '#f0bb2d', shoe: '#8a3b22', baggy: 1.2, gear: 'headwrap', hoops: true, lips: '#a8332e', soft: true, jaw: 0.9 },
  hamada: { w: 1.2, belly: true, coat: 2, legs: '#4a4038', cuff: '#c9b48f', shoe: '#7a4a2a', baggy: 1.1, gear: 'fez', tache: true, hair: '#77716c', jaw: 1.12 },
  wahala: { w: 1, coat: 11, legs: '#3b4038', shoe: '#5cb85c', gear: 'wild', goggles: true, hair: '#c9c8cc' },
  ataya:  { w: 0.9, coat: 13, legs: '#4a2230', cuff: '#e9b84a', shoe: '#c9952c', gear: 'tallwrap', hoops: true, lips: '#a02a34', soft: true, jaw: 0.84 },
  sipho:  { w: 1, legs: '#26345f', cuff: '#8fa3cf', shoe: '#f0ede4', baggy: 1.15, gear: 'bucket', shades: '#f07a1c', chain: true },
  juma:   { w: 1.12, legs: '#8a7347', cuff: '#c9b27c', shoe: '#5b3a22', gear: 'safari', beard: true, jaw: 1.08 },
  amara:  { w: 0.86, hip: 23, sh: 43, head: 1.36, legs: '#48689e', cuff: '#a9c2e6', shoe: '#c23a26', shorts: true, gear: 'puffs', kid: true, soft: true, hair: '#33161a', jaw: 1.04 },
  tendai: { w: 0.86, hip: 24, sh: 44, head: 1.34, legs: '#66803f', cuff: '#a9ba78', shoe: '#3f9a55', shorts: true, gear: 'afro', kid: true, jaw: 1.04 },
};
for (const k in PT_FITS) if (k !== 'base') PT_FITS[k] = Object.assign({}, PT_FITS.base, PT_FITS[k]);
const PT_KEEPER = Object.assign({}, PT_FITS.base, { w: 1.08, legs: '#26262e', cuff: '#26262e', shoe: '#e2792b', gear: 'keeper' });
const _ptSquad = {};   // squad outfits: the default clothes with the captain's sidekick headgear
function ptSquadFit(hat) { return _ptSquad[hat] || (_ptSquad[hat] = Object.assign({}, PT_FITS.base, { gear: hat || 'locs', shorts: hat === 'puffs' || hat === 'afro', legs: hat === 'puffs' ? '#48689e' : hat === 'afro' ? '#66803f' : '#34343c' })); }

// ---- brushes ------------------------------------------------------------------
const PT_J = (() => { let s = 7; return Float32Array.from({ length: 97 }, () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; }); })();
const ptJ = i => PT_J[((i % 97) + 97) % 97];
let _ptLod = false, _ptFine = true; // _ptLod: tiny on screen, planes only. _ptFine: big enough to see rough edges and grain

// Dry-brush grain: streaks of lighter and darker paint, laid over the big planes as a repeating pattern.
let _ptGrain = null;
function ptGrain(c) {
  if (_ptGrain) return _ptGrain;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const q = cv.getContext('2d'); q.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const x = (ptJ(i * 3) + 1) * N / 2, y = (ptJ(i * 5 + 1) + 1) * N / 2, L = 26 + 44 * Math.abs(ptJ(i * 7)), a = 1.15 + ptJ(i * 11) * 0.5, lit = ptJ(i * 13 + 4) > 0;
    const hairs = 3 + Math.floor(Math.abs(ptJ(i * 17)) * 6);
    for (let h = 0; h < hairs; h++) {
      const o = (h - hairs / 2) * 2.6, l = L * (0.6 + 0.4 * ptJ(i + h * 9)), sx = x - Math.sin(a) * o, sy = y + Math.cos(a) * o;
      q.strokeStyle = lit ? 'rgba(255,246,228,0.085)' : 'rgba(18,12,44,0.095)'; q.lineWidth = 1.2 + 1.3 * Math.abs(ptJ(i * 2 + h));
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { // wrap round, so the tile has no seams
        if (sx + ox < -80 || sx + ox > N + 80 || sy + oy < -80 || sy + oy > N + 80) continue;
        q.beginPath(); q.moveTo(sx + ox, sy + oy); q.lineTo(sx + ox + Math.cos(a) * l, sy + oy + Math.sin(a) * l); q.stroke();
      }
    }
  }
  _ptGrain = c.createPattern(cv, 'repeat');
  _ptGrain.setTransform(new DOMMatrix().scale(0.2));
  return _ptGrain;
}
// a flat plane of paint; amp > 0 breaks up every edge the way a loaded brush does
function ptPlane(c, col, pts, seed = 0, amp = 0, grain = false) {
  c.beginPath();
  const n = pts.length;
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    if (amp && _ptFine) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), m = L > 3 ? Math.min(4, Math.ceil(L / 4.5)) : 0;
      for (let q = 0; q < m; q++) {
        const e = seed + i * 11 + q * 3, k = (q + 0.5 + 0.3 * ptJ(e)) / m, o = ptJ(e + 1) * amp * 0.8 / L, k2 = k + (0.25 + 0.5 * Math.abs(ptJ(e + 2))) / L;
        c.lineTo(a[0] + dx * k - dy * o, a[1] + dy * k + dx * o);
        c.lineTo(a[0] + dx * k2 + dy * o * 0.4, a[1] + dy * k2 - dx * o * 0.4);
      }
    }
    if (i < n - 1) c.lineTo(b[0], b[1]);
  }
  c.closePath(); c.fillStyle = col; c.fill();
  if (grain && _ptFine) { c.fillStyle = ptGrain(c); c.fill(); }
}
// one tapered stroke: fat at the start, a dry point at the end
function ptStroke(c, col, x0, y0, x1, y1, w) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  c.beginPath(); c.moveTo(x0 + nx, y0 + ny); c.lineTo(x0 + dx * 0.55 + nx * 0.8, y0 + dy * 0.55 + ny * 0.8); c.lineTo(x1, y1);
  c.lineTo(x0 + dx * 0.5 - nx, y0 + dy * 0.5 - ny); c.lineTo(x0 - nx * 0.8, y0 - ny * 0.8); c.closePath();
  c.fillStyle = col; c.fill();
}
// dry-brush bristles: thin hairs of paint dragged off an edge towards (ox, oy), in uneven clumps
function ptBristles(c, col, a, b, ox, oy, n, seed) {
  if (_ptLod) return;
  const ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey) || 1, ux = ex / L, uy = ey / L;
  c.beginPath();
  for (let i = 0, m = _ptFine ? n * 2 : n; i < m; i++) {
    const k = clamp(0.5 + ptJ(seed + i * 4) * 0.5, 0.02, 0.98), q = Math.abs(ptJ(seed + i * 5 + 2)), l = 0.2 + q * q * 1.1, w = 0.22 + 0.3 * Math.abs(ptJ(seed + i * 7)), drag = 0.8 + 1.8 * ptJ(seed + i * 3);
    const x = a[0] + ex * k, y = a[1] + ey * k;
    c.moveTo(x - ux * w, y - uy * w); c.lineTo(x + ox * l + ux * drag, y + oy * l + uy * drag); c.lineTo(x + ux * w, y + uy * w);
  }
  c.fillStyle = col; c.fill();
}
// cloth / skin tones from one colour
const ptLight = col => mix(col, '#e4ecff', 0.55), ptUp = col => mix(col, '#fff4e2', 0.16);
const ptDark = col => mix(col, '#17132e', 0.36), ptLine = col => mix(col, '#0d0b1c', 0.76);

// A limb of cloth or skin through [x, y, halfWidth] points: base, shaded right side, lit left side.
function ptLimb(c, col, pts, seed, o = {}) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d * pts[i][2], ny = dx / d * pts[i][2];
    L.push([pts[i][0] + nx, pts[i][1] + ny]); R.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  const flip = pts[n - 1][1] < pts[0][1], lit = flip ? R : L, dim = flip ? L : R;
  const between = (k, i) => [lerp(lit[i][0], dim[i][0], k), lerp(lit[i][1], dim[i][1], k)];
  if (o.fray) { ptBristles(c, o.light || ptUp(col), lit[0], lit[1], -2.4, -0.4, 4, seed); ptBristles(c, ptDark(col), dim[n - 2], dim[n - 1], 2.2, 0.8, 4, seed + 9); }
  ptPlane(c, col, L.concat(R.slice().reverse()), seed, o.amp == null ? 0.8 : o.amp);
  const sh = []; for (let i = 0; i < n; i++) sh.push(between(o.sh || 0.62, i));
  ptPlane(c, ptDark(col), sh.concat(dim.slice().reverse()), seed + 5, 0.6);
  if (o.light) {
    const m = Math.min(n - 1, 1), e = between(0.34, m);
    ptPlane(c, o.light, [lit[0], lit[m], [lerp(e[0], lit[m][0], 0.3), lerp(e[1], lit[m][1], 0.3) - 1], between(0.42, 0)], seed + 11, 0.7);
  }
  if (o.fray && _ptFine) { c.beginPath(); c.moveTo(L[0][0], L[0][1]); for (const p of L) c.lineTo(p[0], p[1]); for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]); c.closePath(); c.fillStyle = ptGrain(c); c.fill(); }
}

// ---- the figure -----------------------------------------------------------------
function drawPaintedFigure(c, o, st, E) {
  { const m = c.getTransform(); const z = Math.hypot(m.a, m.b); _ptLod = z < 1.15; _ptFine = z > 2; }
  const { sa, ca, bob, ph, run, t, keeper, P, back, vfx } = E;
  const cap = o.role === 'captain', fit = keeper ? PT_KEEPER : cap ? (PT_FITS[o.look] || PT_FITS.base) : ptSquadFit(o.hat);
  const HIP = fit.hip || st.rig.hip, SH = fit.sh || st.rig.sh, k = SH / 58;
  const hw = st.rig.tw / 2 * fit.w, hd = 5.5;
  const ac = Math.abs(ca), as = Math.abs(sa), w = hw * ac + hd * as;
  const G = { c, o, E, P, fit, back, t, f: back ? 0 : vfx, cap, skin: P(mix(o.skin, '#c8703c', 0.2)), jacket: P(mix(keeper ? o.kit2 : fit === PT_FITS.wahala ? '#eceaf0' : o.kit, '#5b6478', 0.1)),
    trim: P(mix(keeper || fit === PT_FITS.wahala ? o.kit : o.kit2, '#5b6478', 0.08)) };
  const plain = !(o.ears || o.dance || o.stretch || o.armsUp || o.spin || o.kick > 0);
  const idle = plain && !keeper ? clamp(1 - run * 2.6, 0, 1) : 0;
  const breathe = Math.sin(t * 2.4) * 0.35 * (1 - run);

  // ---- legs, farther one first
  const legX = hw * 0.5, swing = Math.sin(ph) * 0.62 * run, kickSide = sa >= 0 ? 1 : -1;
  const kickP = o.kick > 0 ? Math.sin(o.kick * Math.PI) * 1.25 : 0, thigh = (HIP - 3) * 0.5, shin = (HIP - 3) * 0.5;
  const legs = [-1, 1].map(sd => {
    const kicking = kickP && sd === kickSide, p = kicking ? kickP : sd * swing;
    const bend = kicking ? 0.2 : Math.max(0, Math.sin(ph * sd + 1.2)) * 0.9 * run;
    const hip = [sd * legX, 0, HIP + bob], knee = rigEnd(hip[0], hip[1], hip[2], thigh, sd * 0.05, p), ank = rigEnd(knee[0], knee[1], knee[2], shin, sd * 0.03, p - bend);
    return { sd, H: rigP(...hip), K: rigP(...knee), A: rigP(...ank), T: rigP(ank[0] + sd * 2.6, ank[1] + 6.5, ank[2]) };
  }).sort((a, b) => a.K[2] - b.K[2]);
  const legCol = P(fit.legs), bg = fit.baggy * k;
  for (const L of legs) {
    const { H, K, A, sd } = L, at = q => [lerp(K[0], A[0], q), lerp(K[1], A[1], q)], seed = 20 + sd * 7;
    const hem = at(fit.shorts ? 0.1 : 0.7), low = at(0.92);
    if (fit.shorts) ptLimb(c, G.skin, [[K[0], K[1] - 2, 2.9 * k], [low[0], low[1], 2.3 * k]], seed, { amp: 0.3 });
    const sock = at(fit.shorts ? 0.62 : 0.66);
    ptLimb(c, P(keeper ? mix(o.kit, '#5b6478', 0.1) : '#efe9dc'), [[sock[0], sock[1], 2.5 * k], [A[0], A[1], 2.4 * k]], seed + 2, { amp: 0.2 });
    ptShoe(c, G, A, L.T, k);
    if (fit.shorts) ptLimb(c, legCol, [[H[0], H[1] - 2, 5.6 * k], [hem[0], hem[1], 5.4 * k]], seed, { sh: 0.6 });
    else ptLimb(c, legCol, [[H[0], H[1] - 2, 5.3 * bg], [K[0], K[1], 4.9 * bg], [hem[0], hem[1], 4.1 * bg]], seed, { sh: 0.58, fray: true });
    // the rolled hem
    const he2 = at(fit.shorts ? 0.24 : 0.82), hr = (fit.shorts ? 5.8 : 4.5 * fit.baggy) * k;
    ptLimb(c, P(fit.cuff), [[hem[0], hem[1] - 0.6, hr], [he2[0], he2[1], hr * 0.95]], seed + 3, { amp: 0.4 });
    if (_ptLod) continue;
    ptStroke(c, ptLine(legCol), K[0] - 3.5 * bg, K[1] - 1.5, K[0] + 2 * bg, K[1] + 1.2, 1);               // knee fold
    ptStroke(c, ptUp(legCol), H[0] - 3.4 * bg, H[1] + 4, K[0] - 3.2 * bg, K[1] - 3, 1.5);
    if (sd < 0 && !fit.shorts) ptStroke(c, P('#b8a06a'), H[0] - 2.6, H[1] + 1, H[0] - 4 + Math.sin(ph) * run, H[1] + 13, 1.7); // the hanging strap
  }

  // ---- arms
  const armLen = o.stretch ? 64 : 25.5 * k, raised = o.armsUp || o.dance || o.ears;
  const drawArm = sd => {
    const [roll, pitch] = E.armPose(sd);
    const S = [sd * hw * 0.9, 0, SH - 4 + bob];
    let el = rigEnd(S[0], S[1], S[2], armLen * 0.5, roll + sd * 0.16, pitch);
    let wr = rigEnd(el[0], el[1], el[2], armLen * 0.46, roll - (plain ? sd * 0.1 : 0), pitch + (o.stretch || raised ? 0 : 0.3 + 0.7 * run));
    if (idle) { // hands in the pockets, elbows out
      const e2 = [sd * (hw + 4.4 * k), -0.5, HIP + 8.5 * k + bob], w2 = [sd * hw * 0.86, back ? 0 : hd, HIP + 0.5 * k + bob];
      el = el.map((v, i) => lerp(v, e2[i], idle)); wr = wr.map((v, i) => lerp(v, w2[i], idle));
    }
    const a = rigP(...S), b = rigP(...el), d = rigP(...wr), L = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1, ux = (d[0] - b[0]) / L, uy = (d[1] - b[1]) / L;
    if (idle < 0.6) ptHand(c, G, d[0] + ux * 1.6, d[1] + uy * 1.6, ux, uy, k * (keeper ? 1.55 : 1), keeper ? P('#f4f1ea') : G.skin);
    const g = fit.w > 1.1 ? 1.1 : 1, lit = a[0] < 0;
    const mid = (p, q, z, r) => [lerp(p[0], q[0], z), lerp(p[1], q[1], z), r * k * g];
    ptLimb(c, G.jacket, [[a[0], a[1], 4.3 * k * g], mid(a, b, 0.62, 5.9), [lerp(b[0], (a[0] + d[0]) / 2, 0.16), b[1], 6.5 * k * g], mid(b, d, 0.42, 6.1), [d[0], d[1], 4 * k * g]], 40 + sd * 5, { fray: true, sh: lit ? 0.72 : 0.6, light: lit ? ptLight(G.jacket) : ptUp(G.jacket) });
    if (idle < 0.6) ptLimb(c, G.trim, [[d[0] - ux * 1.8, d[1] - uy * 1.8, 4 * k], [d[0] + ux * 0.6, d[1] + uy * 0.6, 3.8 * k]], 47, { amp: 0.3 });
    if (_ptLod) return;
    const ln = ptLine(G.jacket);
    ptStroke(c, ln, b[0] - sd * 4.6 * k, b[1] - 1, b[0] + sd * 2.5 * k, b[1] + 1.8, 1.2);                   // elbow creases
    ptStroke(c, ln, b[0] - sd * 4 * k, b[1] + 1.4, b[0] + sd * 0.5, b[1] + 4, 0.8);
    ptStroke(c, ln, a[0] - sd * 3.6 * k, a[1] + 1.5, b[0] - sd * 4.8 * k, b[1] - 3, 0.9);                    // sleeve seam
    if (cap && sd > 0) { // the captain's patch, sewn on the sleeve
      const x = lerp(a[0], b[0], 0.5) + 0.6, y = lerp(a[1], b[1], 0.5), r = 2.7;
      ptPlane(c, G.trim, [[x - r, y - r], [x + r, y - r * 0.8], [x + r * 0.9, y + r], [x - r * 0.9, y + r * 0.9]], 75, 0.3);
      const [cr, cg, cb] = hexToRgb(G.trim); c.fillStyle = cr * 0.3 + cg * 0.6 + cb * 0.1 < 95 ? '#f4f1ea' : '#15131f'; c.font = 'bold 4.8px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('C', x, y + 0.3);
    }
    if (sd > 0) ptPlane(c, P('#e39a4c'), [[b[0] - 0.6, b[1] + 3], [b[0] + 1, b[1] + 2.7], [b[0] + 0.8, b[1] + 4.6], [b[0] - 0.4, b[1] + 4.4]]);
  };
  const near = sa > 0 ? -1 : 1;
  const yS = -(SH + bob) - breathe, yH = -(HIP + bob) + fit.coat * k;
  if (back) { drawArm(-near); if (!raised) drawArm(near); } else if (o.stretch) { drawArm(-1); drawArm(1); }
  ptJacket(c, G, w, yS, yH, k, Math.sin(ph) * run);
  if (!back && !o.stretch && !raised) { drawArm(-near); drawArm(near); }
  ptHead(c, G, w, yS, k);
  if (raised) { if (!back) drawArm(-near); drawArm(near); }
}

function ptShoe(c, G, A, T, k) {
  const s = T[0] < A[0] ? -1 : 1, x = A[0], y = A[1], tx = Math.abs(T[0] - A[0]), ty = Math.max(0, T[1] - A[1]) * 0.8, col = G.P(G.fit.shoe), q = 1.12 * k;
  const p = (px, py) => [x + s * px * q, y + py * q], cream = G.P('#f3ead9');
  ptPlane(c, col, [p(-3, -4.4), p(2.7, -4.6), p(3.4 + tx * 0.4, -1.4), p(tx + 3.6, ty + 0.2), p(tx + 3.8, ty + 2.4), p(-3.4, 2.6), p(-3.6, -0.6)], 3, 0.4);
  ptPlane(c, ptDark(col), s > 0 ? [p(-3, -4.4), p(-0.8, -4.5), p(-1, 2.4), p(-3.4, 2.4), p(-3.6, -0.6)] : [p(1.6, -3), p(3.4 + tx * 0.4, -1.4), p(tx + 3.6, ty + 0.2), p(tx + 1, ty + 2)], 5, 0.3);
  ptPlane(c, cream, [p(-3.7, 1.6), p(tx + 0.6, ty + 1.5), p(tx + 2, ty - 0.4), p(tx + 4, ty + 0.6), p(tx + 4.2, ty + 3.1), p(-3.7, 3.2)], 7, 0.3);
  if (_ptLod) return;
  ptStroke(c, cream, ...p(0.4, -3.4), ...p(3.2, -2.6), 0.9); ptStroke(c, cream, ...p(0.9, -1.9), ...p(3.9, -1), 0.9);
}

function ptHand(c, G, x, y, ux, uy, k, col) {
  const p = (a, b) => [x + (ux * a - uy * b) * k, y + (uy * a + ux * b) * k];
  ptPlane(c, col, [p(-2, -2), p(1.6, -2.4), p(3.8, -1.2), p(4, 1.2), p(1.8, 2.3), p(-2, 2)], 9, 0.3);
  if (!_ptLod) ptPlane(c, ptDark(col), [p(0.6, 0.6), p(4, 0.6), p(3.2, 1.8), p(1.8, 2.3), p(-1, 2)], 2, 0.2);
}

function ptJacket(c, G, w, y0, y1, k, sway) {
  const { P, fit, back, f, o, E } = G, col = G.jacket, h = y1 - y0, ym = y0 + h * 0.52, dk = ptDark(col), ln = ptLine(col), bw = fit.belly ? 1.24 : 1.12, sx = sway * 1.2;
  const cream = P(fit === PT_FITS.wahala || E.keeper ? mix(o.kit, '#5b6478', 0.1) : '#ece3d3'), cx = f * w * 0.3;
  // trouser seat, then the tee hanging out below the jacket
  ptPlane(c, ptDark(P(fit.legs)), [[-w * 0.86, y1 - 4], [w * 0.86, y1 - 4], [w * 0.8, y1 + 4.5], [-w * 0.8, y1 + 4.5]], 60, 0.5);
  if (!back) ptPlane(c, mix(cream, '#5a4a50', 0.42), [[cx - w * 0.74, y1 - 2], [cx + w * 0.8, y1 - 2], [cx + w * 0.5, y1 + 3.6], [cx - w * 0.4, y1 + 4]], 61, 0.9);
  ptBristles(c, dk, [w * bw, ym + 2], [w * bw, y1], 2.6, 1, 6, 12);
  ptPlane(c, col, [[-w * 0.5, y0 - 1.6], [w * 0.5, y0 - 1.6], [w * 0.98, y0 + 3], [w * 1.06, ym], [w * bw + sx, y1 - 3], [w * (bw - 0.06) + sx, y1 + 0.4], [-w * (bw - 0.06) + sx, y1 + 0.8], [-w * bw + sx, y1 - 3], [-w * 1.06, ym], [-w * 0.98, y0 + 3]], 63, 0.9);
  ptPlane(c, dk, [[w * 0.62, y0 + 2], [w * 0.98, y0 + 3], [w * 1.06, ym], [w * bw + sx, y1 - 3], [w * (bw - 0.06) + sx, y1], [w * 0.52 + sx, y1], [w * 0.7, ym + 2]], 66, 0.8);
  ptPlane(c, ptUp(col), [[-w * 0.92, y0 + 3], [-w * 0.3, y0 + 2], [-w * 0.42, ym], [-w * 0.8, ym + 3]], 67, 0.9);
  if (_ptFine) ptPlane(c, 'rgba(0,0,0,0)', [[-w * 0.98, y0 + 2], [w * 0.98, y0 + 2], [w * bw + sx, y1 - 1], [-w * bw + sx, y1 - 1]], 0, 0, true);
  // hem band in the second team colour
  ptPlane(c, G.trim, [[-w * bw + sx, y1 - 3.2], [w * bw + sx, y1 - 3.4], [w * (bw - 0.05) + sx, y1 + 0.4], [-w * (bw - 0.05) + sx, y1 + 0.8]], 68, 0.5);
  ptPlane(c, ptDark(G.trim), [[w * 0.5 + sx, y1 - 3.3], [w * bw + sx, y1 - 3.4], [w * (bw - 0.05) + sx, y1 + 0.4], [w * 0.44 + sx, y1 + 0.5]], 69, 0.4);
  if (back) {
    ptPlane(c, ptUp(col), [[-w * 0.8, y0 + 1], [w * 0.7, y0 + 0.6], [w * 0.5, y0 + 5], [-w * 0.7, y0 + 5.4]], 70, 0.8);
    if (!_ptLod) { ptStroke(c, ln, -w * 0.8, ym + 4, -w * 0.1, ym + 6.5, 0.9); ptStroke(c, ln, w * 0.85, ym + 2, w * 0.2, ym + 5.5, 0.9); }
    if (o.number) {
      c.fillStyle = G.trim; c.font = `bold ${Math.round(Math.min(13, h * 0.6))}px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.number, 0, y0 + h * 0.5);
    }
    return;
  }
  // open front: the tee, brighter on the lit side
  const tw = fit.belly ? 5.8 : 3.7 * k;
  ptPlane(c, cream, [[cx - tw * 0.95, y0 - 1], [cx + tw * 0.95, y0 - 1], [cx + tw * (fit.belly ? 1.35 : 0.95), ym + 2], [cx + tw * 1.15 + sx, y1 + 3.6], [cx - tw * 0.9 + sx, y1 + 4.4], [cx - tw * (fit.belly ? 1.35 : 1.05), ym + 1]], 72, 0.6);
  ptPlane(c, mix(cream, '#6a5f66', 0.24), [[cx + tw * 0.4, y0 + 3], [cx + tw * 0.95, y0], [cx + tw * (fit.belly ? 1.35 : 0.95), ym + 2], [cx + tw * 1.15 + sx, y1 + 3.6], [cx + tw * 0.3 + sx, y1 + 4]], 73, 0.5);
  if (E.keeper) ptPlane(c, G.trim, [[-w * 0.98, y0 + h * 0.36], [w * 0.98, y0 + h * 0.34], [w * 1.02, y0 + h * 0.54], [-w * 1.02, y0 + h * 0.55]], 74, 0.5);
  if (_ptLod) return;
  // creases, pockets, stitches
  ptStroke(c, ln, cx - tw - 0.4, y0 + 7, cx - tw * 1.2 - 0.6, ym + 5, 1);
  ptStroke(c, ln, cx + tw + 0.8, y0 + 8, cx + tw * 1.1 + 1.2, y1 - 2, 1);
  ptStroke(c, ln, -w * 0.86, ym - 1, -w * 0.42, ym + 0.8, 0.8);
  ptStroke(c, ln, w * 0.9, ym, w * 0.5, ym + 3, 0.9);
  ptStroke(c, ptLight(col), cx - tw - 2, ym + 3, cx - tw - 2.4, y1 - 4, 0.7);
  const dab = (x, y, a, b, cl) => ptPlane(c, cl, [[x, y], [x + a, y - 0.3], [x + a * 0.9, y + b], [x + 0.2, y + b * 0.9]]);
  dab(cx - tw - 2.6, y1 - 2.6, 1.7, 1.7, P('#e39a4c')); dab(cx + tw + 1.8, ym - 2, 1.3, 1.5, P('#e39a4c')); dab(cx + tw + 1.4, ym + 4.4, 1, 1, P('#dfe7f6'));
  // loose threads
  c.strokeStyle = dk; c.lineWidth = 0.35; c.beginPath();
  c.moveTo(w * bw, y1 - 1); c.quadraticCurveTo(w * bw + 2.6, y1 + 3, w * bw + 0.8 + sway, y1 + 6.5); c.moveTo(-w * 0.7, y1); c.lineTo(-w * 0.76 + sway, y1 + 5); c.stroke();
}

function ptHead(c, G, w, y0, k) {
  const { P, fit, back, f, o, E, t } = G, col = G.jacket, sk = G.skin, cx = f * w * 0.3, HS = fit.head;
  const ln = ptLine(col), up = ptUp(col), neck = mix(sk, '#b8420f', 0.34);
  // stand-up collar behind the neck, neck, collar flaps
  if (!back) {
    ptPlane(c, ln, [[cx - 5.6, y0 - 4.6], [cx + 5.4, y0 - 4.8], [cx + 6, y0 + 3], [cx - 6, y0 + 3]], 80, 0.4);
    ptPlane(c, neck, [[cx - 3 + f, y0 - 9], [cx + 3.2 + f, y0 - 9], [cx + 3.1, y0 + 1.2], [cx + 0.6, y0 + 4], [cx - 3.1, y0 + 1]], 81, 0.3);
    ptPlane(c, sk, [[cx - 3 + f, y0 - 6], [cx - 1.4 + f, y0 - 5], [cx - 0.6, y0 + 2.6], [cx - 3.1, y0 + 1]], 82, 0.2);
    if (fit.chain) { c.strokeStyle = P('#ffcf3a'); c.lineWidth = 1.3; c.beginPath(); c.moveTo(cx - 3.4, y0); c.lineTo(cx - 1.6, y0 + 6); c.lineTo(cx + 1.2, y0 + 6.4); c.lineTo(cx + 3.4, y0); c.stroke(); }
    ptPlane(c, up, [[cx - 4.2, y0 - 6.4], [cx - 3.2, y0 - 1], [cx - 3.8 * k, y0 + 8 * k], [cx - 7.4 * k, y0 + 4.6], [cx - 9.4 * k, y0 + 2.4], [cx - 7, y0 - 3]], 83, 0.5);
    ptPlane(c, ptLight(col), [[cx - 4.2, y0 - 6.4], [cx - 7, y0 - 3], [cx - 9.4 * k, y0 + 2.4], [cx - 7.6, y0 + 1.6], [cx - 5.4, y0 - 2.6]], 84, 0.4);
    ptPlane(c, mix(col, '#17132e', 0.12), [[cx + 4.2, y0 - 6.6], [cx + 3.2, y0 - 1], [cx + 3.9 * k, y0 + 9 * k], [cx + 7 * k, y0 + 5.4], [cx + 10.4 * k, y0 + 3.4], [cx + 7.4, y0 - 2.6]], 85, 0.5);
    if (!_ptLod) { ptStroke(c, ln, cx - 7.4 * k, y0 + 4.8, cx - 3.9 * k, y0 + 8.4 * k, 0.9); ptStroke(c, ln, cx + 9.8 * k, y0 + 3.9, cx + 4 * k, y0 + 9 * k, 1); }
    if (fit.towel) {
      ptPlane(c, P('#f1ede4'), [[cx - 9.6, y0 - 1.4], [cx - 5, y0 - 3], [cx - 5.2, y0 + 13], [cx - 10.2, y0 + 12]], 86, 0.7);
      ptPlane(c, P('#b9b6bd'), [[cx - 6.6, y0 - 1], [cx - 5, y0 - 3], [cx - 5.2, y0 + 13], [cx - 7, y0 + 12.6]], 87, 0.5);
    }
  } else {
    ptPlane(c, neck, [[-3, y0 - 9], [3.2, y0 - 9], [3.6, y0], [-3.6, y0]], 81, 0.3);
    ptPlane(c, up, [[-6, y0 - 5], [5.8, y0 - 5.2], [8, y0 + 1.6], [-8, y0 + 2]], 83, 0.5);
    ptPlane(c, ptDark(col), [[1, y0 - 5], [5.8, y0 - 5.2], [8, y0 + 1.6], [2, y0 + 1.8]], 84, 0.4);
  }
  c.save();
  c.translate(E.sa * 1.8 + cx * 0.5, y0 - 3.4 - 9.4 * HS); c.scale(HS, HS);
  G.hair = P(E.keeper || !G.cap ? '#14151f' : fit.hair); G.hi = mix(G.hair, '#7f9ad0', 0.3);
  const gear = PT_GEAR[fit.gear] || PT_GEAR.locs, j = fit.jaw || 1;
  if (gear.behind) gear.behind(c, G);
  // ears glow warm, as if the light came through them
  const ear = mix(sk, '#ff6a1c', 0.5);
  for (const s of [-1, 1]) {
    const vis = 1 - Math.max(0, f * s) * 0.75, ex = s * 7.6 - f * 1.2, ew = s * 3.1 * vis;
    ptPlane(c, s > 0 ? mix(ear, '#5a1c10', 0.25) : ear, [[ex, -2.6], [ex + ew * 0.7, -3.1], [ex + ew, -0.8], [ex + ew * 0.6, 2.2], [ex, 2.8]], 90, 0.3);
    if (fit.hoops) { c.strokeStyle = P('#f3bd3c'); c.lineWidth = 1.1; c.beginPath(); c.arc(ex + ew * 0.5, 5.2, 2.6, 0, TAU); c.stroke(); }
  }
  const jf = f * 1.3;
  ptPlane(c, sk, [[-8, -6], [-6, -11], [6, -11], [8, -6], [7.9 * Math.min(j, 1.06), 1], [(fit.kid ? 6.6 : 5.7) * j + jf, fit.kid ? 6.4 : 7], [2.7 * j + jf, fit.kid ? 9 : 9.6], [-2.7 * j + jf, fit.kid ? 9 : 9.6], [-(fit.kid ? 6.6 : 5.7) * j + jf, fit.kid ? 6.4 : 7], [-7.9 * Math.min(j, 1.06), 1]], 91, 0.3);
  if (back) ptPlane(c, G.hair, [[-8.3, -6], [-6, -11], [6, -11], [8.3, -6], [7.8, 1.5], [4.6, 5.6], [-4.4, 5.8], [-7.9, 1.6]], 92, 0.7);
  else ptFace(c, G, jf, j);
  if (gear.front) gear.front(c, G);
  c.restore();
}

function ptFace(c, G, jf, j) {
  const { fit, f, o, P } = G, sk = G.skin, dk = mix(sk, '#2a0d1e', 0.38), e = o.expr, ink = '#120d18', X = f * 2.7;
  ptPlane(c, dk, [[5 + f * 1.4, -9], [8, -6], [7.9, 1], [5.7 * j + jf, 7], [2.7 * j + jf, 9.6], [0.6 + jf, 9.6], [4 + f * 1.8, 4]], 93, 0.4);
  ptPlane(c, mix(sk, '#ffb27a', 0.24), [[-7.4, -5], [-4.4 + X, -6], [-1.4 + X, 0.6], [-3 + X, 5], [-6.4, 3]], 94, 0.5);
  if (!_ptLod) { ptStroke(c, mix(sk, '#ffd0a0', 0.34), -6.6, -4, -5.2, 3, 1.3); ptStroke(c, mix(sk, '#8a2a1c', 0.3), 6.4, 1, 3 + jf, 7.4, 1.6); }
  if (fit.beard) ptPlane(c, G.hair, [[-7.7, 0], [-5.4 + X, 3.4], [X - 2.4, 3.6], [X + 2.4, 3.6], [5.4 + X, 3.2], [7.8, 0], [6.4 + jf, 8], [jf + 2, 12], [jf - 2, 12], [-6.4 + jf, 8]], 95, 0.7);
  // eyes and heavy brows
  const shades = fit.shades && e !== 'hurt';
  if (!shades && !(fit.goggles && e !== 'hurt')) for (const s of [-1, 1]) {
    const x = X + s * 3.5, y = -1.2;
    if (e === 'hurt') { ptStroke(c, ink, x - 2, y - 1.7, x + 2, y + 1.5, 1.2); ptStroke(c, ink, x - 2, y + 1.7, x + 2, y - 1.3, 1.2); continue; }
    if (e === 'happy') { c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 2.1, y + 0.9); c.lineTo(x, y - 0.9); c.lineTo(x + 2.1, y + 0.9); c.stroke(); }
    else {
      const op = e === 'panic' ? 2.5 : fit.kid ? 1.9 : 1.35;
      ptPlane(c, P('#f3ece2'), [[x - 2.2, y - op * 0.4], [x, y - op], [x + 2.2, y - op * 0.5], [x + 1.8, y + op * 0.7], [x - 1.6, y + op * 0.8]]);
      const pr = e === 'panic' ? 0.9 : fit.kid ? 1.35 : 1.15, px = x + f * 0.7;
      ptPlane(c, ink, [[px - pr, y - op * 0.9], [px + pr, y - op * 0.9], [px + pr * 0.9, y + op * 0.75], [px - pr * 0.8, y + op * 0.75]]);
      ptStroke(c, ink, x - s * 2.5, y - op * 0.75, x + s * (fit.soft ? 3.7 : 2.7), y - op * (fit.soft ? 1.1 : 0.55), fit.soft ? 1.2 : 0.9);
    }
    const mad = e === 'grit' || e === 'angry', by = y - (e === 'panic' ? 4.8 : e === 'happy' ? 3.9 : fit.kid ? 3.8 : 2.9), brow = P(fit.gear === 'fez' || fit.gear === 'wild' ? mix(fit.hair, '#30303a', 0.45) : '#17131c');
    ptPlane(c, brow, [[x - s * 2.6, by + (mad ? 1.5 : 0.1)], [x + s * 2.2, by - (mad ? 0.8 : 0.5)], [x + s * 3.2, by + 0.5], [x - s * 2.4, by + (mad ? 2.7 : 1.3) - (fit.soft ? 0.5 : 0)]], 96, 0.2);
  }
  if (fit.kid && !_ptLod) for (const s of [-1, 1]) ptPlane(c, mix(sk, '#ff5a3c', 0.32), [[X + s * 5 - 1.4, 2], [X + s * 5 + 1.2, 1.8], [X + s * 5 + 1, 3.2], [X + s * 5 - 1, 3.4]]);
  // nose: a warm dab with a shadow under it
  const nx = X + f * 1.1;
  ptPlane(c, mix(sk, '#ff6a2a', 0.36), [[nx - 0.6, 0], [nx + 0.7, 0], [nx + 1.7, 2.7], [nx - 1.5, 2.8]]);
  ptPlane(c, dk, [[nx - 1.4, 2.8], [nx + 1.8, 2.6], [nx + 0.8, 3.5], [nx - 0.8, 3.5]]);
  // mouth
  const mx = X + jf * 0.4, my = 5.9;
  if (e === 'happy') { ptPlane(c, '#4a1420', [[mx - 3, my - 0.8], [mx + 3.2, my - 1], [mx + 1.7, my + 1.7], [mx - 1.4, my + 1.8]]); ptPlane(c, '#fbf4ea', [[mx - 2.6, my - 0.7], [mx + 2.8, my - 0.9], [mx + 2.1, my + 0.3], [mx - 1.9, my + 0.4]]); }
  else if (e === 'grit' || e === 'angry') { ptPlane(c, '#3a1018', [[mx - 2.6, my - 0.9], [mx + 2.8, my - 1], [mx + 2.4, my + 1.2], [mx - 2.3, my + 1.3]]); ptPlane(c, '#fbf4ea', [[mx - 2.1, my - 0.5], [mx + 2.2, my - 0.6], [mx + 1.9, my + 0.7], [mx - 1.8, my + 0.8]]); }
  else if (e === 'panic' || e === 'hurt') ptPlane(c, '#3a1018', [[mx - 1.8, my - 1], [mx + 1.8, my - 1.2], [mx + 1.5, my + 2], [mx - 1.4, my + 2]]);
  else if (fit.lips) ptPlane(c, P(fit.lips), [[mx - 2.2, my], [mx - 0.4, my - 0.9], [mx + 0.4, my - 0.9], [mx + 2.3, my - 0.2], [mx + 0.2, my + 1.1]]);
  else if (fit.kid) { c.strokeStyle = mix(sk, '#2a0d14', 0.72); c.lineWidth = 0.8; c.beginPath(); c.moveTo(mx - 2, my - 0.4); c.lineTo(mx, my + 0.4); c.lineTo(mx + 2.3, my - 0.8); c.stroke(); }
  else ptStroke(c, mix(sk, '#2a0d14', 0.72), mx - 1.9, my, mx + 2.2, my - 0.4, 0.8);
  if (fit.tache) for (const s of [-1, 1]) ptPlane(c, P('#2a2320'), [[mx, 3.3], [mx + s * 4, 3.4], [mx + s * 8.2, 5.8], [mx + s * 8.6, 4], [mx + s * 7, 7.2], [mx + s * 3, 6.2], [mx, 5.2]], 97, 0.3);
  if (shades) {
    const g = P(fit.shades);
    for (const s of [-1, 1]) ptPlane(c, g, [[X + s * 0.7, -3.2], [X + s * 6.4, -3.4], [X + s * 6, 0.6], [X + s * 1.6, 1]], 98 + s, 0.2);
    ptStroke(c, g, X - 8, -2.8, X + 8.4, -2.8, 0.9);
    ptPlane(c, 'rgba(255,240,210,0.6)', [[X - 5.6, -2.6], [X - 3.6, -2.7], [X - 4.8, -0.4], [X - 5.8, -0.4]]);
  }
  if (fit.goggles && e !== 'hurt') {
    ptPlane(c, P('#2c2a35'), [[-8.3, -2.8], [8.3, -3], [8.2, -0.8], [-8.2, -0.6]], 99, 0.2);
    for (const s of [-1, 1]) {
      const x = X + s * 3.7;
      ptPlane(c, P('#2c2a35'), [[x - 3.2, -3.8], [x + 2.8, -4.1], [x + 3.4, -0.4], [x + 1.6, 1.8], [x - 2.2, 1.7], [x - 3.5, -0.4]]);
      ptPlane(c, P('#8fdc6a'), [[x - 2.2, -2.9], [x + 1.9, -3.1], [x + 2.3, -0.5], [x + 1, 0.8], [x - 1.5, 0.7], [x - 2.4, -0.6]]);
      ptPlane(c, '#e8ffd8', [[x - 1.7, -2.4], [x - 0.2, -2.6], [x - 1.2, -0.6], [x - 1.9, -0.8]]);
    }
  }
}

// ---- hair and headgear (head space: the skull is about 16 wide and 20 tall, the brow sits at y = -4) ------------
// leaf-shaped dabs fanning out from (x, y), all in one fill
function ptTufts(c, col, x, y, a0, a1, n, r0, r1, wd, seed, sway = 0) {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = lerp(a0, a1, (i + 0.5) / n) + ptJ(seed + i) * 0.16 + sway, r = lerp(r0, r1, 0.5 + 0.5 * ptJ(seed + i * 5 + 3)), ux = Math.cos(a), uy = Math.sin(a), q = wd * (0.8 + 0.3 * ptJ(seed + i * 2));
    c.moveTo(x + ux * 3 - uy * q, y + uy * 3 + ux * q); c.lineTo(x + ux * r * 0.8 - uy * q, y + uy * r * 0.8 + ux * q); c.lineTo(x + ux * r, y + uy * r); c.lineTo(x + ux * r * 0.84 + uy * q, y + uy * r * 0.84 - ux * q); c.lineTo(x + ux * 3 + uy * q, y + uy * 3 - ux * q); c.closePath();
  }
  c.fillStyle = col; c.fill();
}
function ptHairline(c, G, top = -12.5) { // short sides and a rough fringe
  const h = G.hair;
  if (G.back) { ptPlane(c, h, [[-8.4, -3], [-7.6, -10], [0, top], [7.6, -10], [8.4, -3]], 101, 0.6); return; }
  const f = G.f * 1.6;
  ptPlane(c, h, [[-8.4, -2], [-8.2, -9], [-3, top], [3.4, top], [8.2, -9], [8.4, -2], [7 + f * 0.4, -5.6], [4.4 + f, -6.4], [3 + f, -4.8], [1.6 + f, -7.4], [-0.6 + f, -5.6], [-2.4 + f, -7.6], [-4 + f, -5.4], [-6.8 + f * 0.4, -6]], 102, 0.3);
}
function ptCloud(c, G, x, y, rx, ry, seed) { // afro: a rough round mass, broken edge, cool light on the left
  const n = 12, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1 + ptJ(seed + i) * 0.07; pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); }
  if (!_ptLod) ptTufts(c, G.hair, x, y, 0, TAU, 26, rx * 1.02, rx * 1.16, 0.9, seed);
  ptPlane(c, G.hair, pts, seed, 1.1);
  ptPlane(c, G.hi, [[x - rx * 0.72, y - ry * 0.1], [x - rx * 0.5, y - ry * 0.66], [x - rx * 0.02, y - ry * 0.8], [x - rx * 0.24, y - ry * 0.42], [x - rx * 0.46, y - ry * 0.02]], seed + 4, 1);
}
function ptBrim(c, G, col, y, rx, ry, crownH, band) { // bucket and safari hats
  const f = G.f, dk = ptDark(col);
  ptPlane(c, col, [[-7.8, y], [-6.8, y - crownH * 0.8], [-3.6, y - crownH], [4, y - crownH], [7, y - crownH * 0.78], [8, y]], 110, 0.4);
  ptPlane(c, dk, [[2.6, y], [3, y - crownH * 0.96], [4, y - crownH], [7, y - crownH * 0.78], [8, y]], 111, 0.4);
  ptPlane(c, ptLight(col), [[-6.8, y - 3], [-6.4, y - crownH * 0.78], [-3.6, y - crownH * 0.96], [-4.6, y - 3.4]], 112, 0.4);
  ptPlane(c, band, [[-7.9, y - 3], [8, y - 3.2], [8.2, y], [-8, y]], 113, 0.3);
  ptPlane(c, col, [[-rx, y + ry * 0.7], [-7, y - 1.2], [7, y - 1.4], [rx, y + ry * 0.5], [7 + f, y + ry * 1.2], [-6 + f, y + ry * 1.3]], 114, 0.5);
  ptPlane(c, dk, [[-6 + f, y + ry * 1.3], [7 + f, y + ry * 1.2], [rx, y + ry * 0.5], [4, y + ry * 0.3], [-8, y + ry * 0.7]], 115, 0.4);
}
const PT_GEAR = {
  locs: { // the default squad look: short sides, a shock of locs on top
    behind(c, G) { ptTufts(c, G.hair, 0, -8, -Math.PI * 1.02, 0.02 * Math.PI, 13, 9.5, 14, 1.5, 3, Math.sin(G.t * 5) * 0.02); },
    front(c, G) { ptHairline(c, G); if (!_ptLod) ptTufts(c, G.hi, -1, -8, -Math.PI * 0.95, -Math.PI * 0.45, 5, 8, 11.5, 0.6, 9); },
  },
  headband: {
    behind(c, G) { ptTufts(c, G.hair, 0, -8, -Math.PI, 0, 11, 7.5, 11, 1.7, 5, Math.sin(G.t * 7) * 0.03); },
    front(c, G) {
      ptHairline(c, G, -13);
      const a = G.cap ? G.P('#f4f1ea') : G.trim;
      ptPlane(c, a, [[-8.6, -8.4], [8.5, -8.8], [8.5, -5], [-8.5, -4.6]], 120, 0.3);
      ptPlane(c, G.cap ? G.P('#1d7a34') : ptDark(a), [[-8.5, -7], [8.5, -7.4], [8.5, -6.1], [-8.5, -5.7]], 121, 0.2);
      if (G.back) { ptStroke(c, a, 0, -6, -4, 3, 2); ptStroke(c, a, 1, -6, 3.4, 2, 1.8); }
    },
  },
  flatcap: { front(c, G) {
    const a = G.P(G.cap ? '#2b2a33' : '#3a3843'), f = G.f; ptHairline(c, G, -11);
    ptPlane(c, a, [[-9, -6.4], [-9.6, -10.4], [-4, -14.4], [5, -14], [9.8, -10], [9, -6.2]], 122, 0.6);
    ptPlane(c, mix(a, '#aab8dc', 0.3), [[-8.8, -9.6], [-4, -13.6], [1, -13.4], [-3, -10.6]], 123, 0.6);
    if (!G.back) ptPlane(c, ptLine(a), [[-7 + f * 3, -7], [7 + f * 3, -7.4], [9 + f * 3, -4.6], [-7.6 + f * 3, -4]], 124, 0.4);
  } },
  headwrap: { front(c, G) {
    const P = G.P, gold = G.cap ? P('#efb92c') : G.trim, k = [gold, P('#1f7a42'), P('#bf2f2a'), P('#1c1a24')], q = G.cap ? 1 : 0.74;
    ptPlane(c, k[1], [[-8, -9], [-10.6 * q, -17 * q], [-3, -23 * q - 1], [8 * q, -22 * q], [10.6 * q, -14 * q], [8, -8]], 130, 0.7);
    ptPlane(c, k[2], [[-9 * q, -13], [-3, -23 * q - 1], [2, -22 * q], [-5, -10]], 131, 0.7);
    ptPlane(c, k[3], [[-1, -10], [3, -22 * q], [6.4 * q, -21 * q], [3, -9]], 132, 0.5);
    ptPlane(c, k[0], [[4, -9], [8 * q, -20 * q], [12 * q, -24 * q], [13.4 * q, -18 * q], [8, -8]], 133, 0.7);
    ptPlane(c, k[0], [[-8.8, -5], [-8.6, -10], [0, -12.6], [8.6, -10.4], [8.8, -5], [3, -8.2], [-3, -8]], 134, 0.5);
    if (_ptLod) return;
    for (let i = -2; i <= 2; i++) ptStroke(c, k[i & 1 ? 2 : 3], i * 3.2, -11, i * 3.4 + 0.6, -7.8, 0.9);
    ptStroke(c, '#fff0b8', -7.4, -9, -2, -11.6, 1);
  } },
  tallwrap: { front(c, G) {
    const a = G.trim, dk = ptDark(a), gold = G.P('#efbe46');
    ptPlane(c, a, [[-8.8, -5], [-10, -14], [-6, -24], [2, -28], [9, -25], [10.6, -15], [8.8, -5.4], [3, -8.2], [-3, -8]], 140, 0.8);
    ptPlane(c, dk, [[3, -8.4], [6, -17], [4, -26], [9, -25], [10.6, -15], [8.8, -5.4]], 141, 0.8);
    ptPlane(c, ptLight(a), [[-9, -13], [-5.6, -22.6], [-1, -25.6], [-4.4, -17], [-7, -11]], 142, 0.8);
    ptStroke(c, ptLine(a), -8.6, -8, 7, -17, 1.3); ptStroke(c, ptLine(a), -8.4, -15, 5, -24, 1.1);
    if (!_ptLod) for (let i = 0; i < 6; i++) { const x = -5 + (i % 3) * 5 + (i > 2 ? 1.6 : 0), y = -11.6 - (i % 3) * 1.8 - (i > 2 ? 7 : 0); ptPlane(c, gold, [[x - 0.9, y - 0.8], [x + 0.9, y - 1], [x + 0.8, y + 0.9], [x - 0.8, y + 0.8]]); }
  } },
  fez: { front(c, G) {
    const a = G.P('#c4222f'), sw = Math.sin(G.t * 7) * 1.6; ptHairline(c, G, -11.5);
    ptPlane(c, a, [[-7.4, -8], [-5.8, -20], [5.6, -20.4], [7.6, -8.2]], 150, 0.4);
    ptPlane(c, ptDark(a), [[1.8, -8], [2, -20.2], [5.6, -20.4], [7.6, -8.2]], 151, 0.5);
    ptPlane(c, ptLight(a), [[-6.8, -9.6], [-5.6, -19], [-3.4, -19.2], [-4.8, -10]], 152, 0.4);
    c.strokeStyle = '#17131c'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -20.4); c.lineTo(6 + sw * 0.5, -18.6); c.lineTo(7.4 + sw, -12); c.stroke();
    ptStroke(c, '#17131c', 7.4 + sw, -12.6, 7.6 + sw * 1.3, -7.6, 2);
  } },
  wild: { // Dr Wahala's electrified grey hair
    behind(c, G) { ptTufts(c, ptDark(G.hair), 0, -5, -Math.PI * 1.2, Math.PI * 0.2, 17, 13, 18, 2, 21, Math.sin(G.t * 9) * 0.02); ptTufts(c, G.hair, -0.6, -5, -Math.PI * 1.18, Math.PI * 0.12, 15, 11, 16.5, 1.7, 33, Math.sin(G.t * 9) * 0.03); },
    front(c, G) { if (G.back) ptHairline(c, G); else ptPlane(c, G.hair, [[-8.4, -5], [-7.6, -11], [0, -12.6], [7.6, -11], [8.4, -5], [5, -9], [0, -8.4], [-5, -9]], 103, 0.6); },
  },
  goggles: {
    behind(c, G) { PT_GEAR.locs.behind(c, G); },
    front(c, G) {
      ptHairline(c, G); const d = G.P('#2c2a35'); ptPlane(c, d, [[-8.5, -9.4], [8.5, -9.8], [8.4, -7.6], [-8.4, -7.2]], 104, 0.2);
      if (!G.back) for (const s of [-1, 1]) { const x = s * 3.3 + G.f * 2; ptPlane(c, d, [[x - 2.8, -11], [x + 2.8, -11.2], [x + 2.6, -6.4], [x - 2.6, -6.2]]); ptPlane(c, G.P('#8fdc6a'), [[x - 1.8, -10.1], [x + 1.7, -10.3], [x + 1.6, -7.3], [x - 1.7, -7.1]]); }
    },
  },
  kufi: { front(c, G) {
    const a = G.trim; ptHairline(c, G, -11);
    ptPlane(c, a, [[-8.4, -7], [-7.8, -13], [-3, -16], [4, -16], [8, -12.6], [8.4, -7.4]], 105, 0.4); ptPlane(c, ptDark(a), [[3, -7.2], [4, -16], [8, -12.6], [8.4, -7.4]], 106, 0.4);
    if (!_ptLod) for (let i = -2; i <= 2; i++) ptPlane(c, G.P('#efbe46'), [[i * 3 - 0.8, -10.4], [i * 3 + 0.8, -10.6], [i * 3 + 0.7, -9], [i * 3 - 0.7, -8.9]]);
  } },
  bucket: {
    behind(c, G) { ptTufts(c, G.hair, 0, -6, Math.PI * 0.72, Math.PI * 1.12, 4, 10, 13, 1.4, 8); ptTufts(c, G.hair, 0, -6, -Math.PI * 0.12, Math.PI * 0.28, 4, 10, 13, 1.4, 14); },
    front(c, G) { if (G.back) ptHairline(c, G); ptBrim(c, G, G.trim, -7.4, 12, 3, 10, G.P('#f2b92c')); },
  },
  safari: { front(c, G) { ptHairline(c, G, -10); ptBrim(c, G, G.P('#c2a36b'), -7.4, 15.5, 2.4, 11, G.P('#5f4522')); } },
  puffs: {
    behind(c, G) { const b = Math.sin(G.t * 15) * 1.2 * clamp(G.o.moving, 0, 1), r = G.cap ? 1 : 0.78; ptCloud(c, G, -11 * r - 1, -11 + b, 8 * r, 7.6 * r, 31); ptCloud(c, G, 11 * r + 1, -11 - b, 8 * r, 7.6 * r, 52); },
    front(c, G) { ptHairline(c, G, -12); for (const s of [-1, 1]) ptPlane(c, G.P('#f2bb35'), [[s * 5.6, -12.6], [s * 7.6, -13.2], [s * 8.8, -8.6], [s * 7, -8]], 107, 0.2); },
  },
  afro: {
    behind(c, G) { const r = G.cap ? 1 : 0.84; ptCloud(c, G, 0, -8, 13.5 * r, 11 * r, 61); },
    front(c, G) { ptHairline(c, G, -14); },
  },
  keeper: { front(c, G) { // a cap in the team's outfield colour, so the keeper stands out
    const a = G.trim, f = G.f; ptHairline(c, G, -11);
    ptPlane(c, a, [[-8.7, -6.6], [-8.2, -12], [-3.6, -15], [4, -15], [8.4, -11.6], [8.7, -6.8]], 108, 0.4); ptPlane(c, ptDark(a), [[3.4, -6.8], [4, -15], [8.4, -11.6], [8.7, -6.8]], 109, 0.4);
    if (!G.back) ptPlane(c, ptDark(a), [[-6 + f * 4, -7.4], [6 + f * 4, -7.6], [7.4 + f * 5, -5], [-6.6 + f * 5, -4.6]], 116, 0.3);
  } },
};
