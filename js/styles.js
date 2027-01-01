// ============================================================================
//  TEAM ART STYLES
//  Every team is drawn in its own 3D style. The captain sets it (CAPTAINS[].style) and the whole squad,
//  keeper included, wears it. 'blocky' is the original Roblox-style box avatar (drawCharacter in draw.js).
//  The others share one light rig: a few 3D joints (hips, knees, feet, shoulders, elbows, hands) are turned
//  with the player's facing and projected with the same camera as the blocks, then each style paints the
//  limbs, torso and head its own way. No images, no per-frame canvases (except the pixel style's tiny
//  sprite), a handful of fills per body part.
// ============================================================================

const CHAR_STYLES = {
  blocky:    { name: 'BLOCKY',     desc: 'Chunky Roblox-style blocks' },
  anime:     { name: 'ANIME',      desc: 'Big shiny eyes, spiky hair, cel shading',
    rig: { hip: 21, sh: 39, tw: 16, legR: [3.4, 2.6], armR: [2.6, 2.1], head: 1.04, neck: 3 },
    outline: '#241433', ol: 1.1, shade: 'cel', eyes: 'anime', hair: 'spiky', headShape: 'anime' },
  clay:      { name: 'CLAYMATION', desc: 'Squishy, glossy plasticine toys',
    rig: { hip: 15, sh: 34, tw: 23, legR: [5.4, 5], armR: [4.4, 4], head: 1.08, neck: 0 },
    outline: null, ol: 0, shade: 'clay', eyes: 'bead', headShape: 'round', squish: true },
  realistic: { name: 'REALISTIC',  desc: 'Life-like proportions and soft light',
    rig: { hip: 26, sh: 46, tw: 20, legR: [5, 3.3], armR: [3.5, 2.5], head: 0.74, neck: 4 },
    outline: 'rgba(20,12,8,0.55)', ol: 0.6, shade: 'soft', eyes: 'real', headShape: 'oval' },
  voxel:     { name: 'VOXEL',      desc: 'Minecraft-style cubes and pixel faces', voxel: true,
    rig: { hip: 18, sh: 38, tw: 16, legR: [4, 4], armR: [4, 4], head: 1, neck: 0 } },
  lowpoly:   { name: 'LOW-POLY',   desc: 'Sharp faceted polygons',
    rig: { hip: 20, sh: 39, tw: 19, legR: [4, 3], armR: [3.2, 2.6], head: 0.98, neck: 2 },
    outline: null, ol: 0, shade: 'facet', eyes: 'bead', headShape: 'gem' },
  comic:     { name: 'COMIC BOOK', desc: 'Thick ink lines and halftone dots',
    rig: { hip: 19, sh: 38, tw: 20, legR: [4, 3.4], armR: [3.4, 3], head: 1.02, neck: 1 },
    outline: '#000', ol: 2.2, shade: 'halftone', eyes: 'comic', headShape: 'round' },
  paper:     { name: 'PAPERCRAFT', desc: 'Cut-out paper with a white edge',
    rig: { hip: 18, sh: 37, tw: 19, legR: [3.8, 3.4], armR: [3.2, 3], head: 1, neck: 0 },
    outline: '#ffffff', ol: 2.4, shade: 'flat', eyes: 'bead', headShape: 'round', paper: true },
  chibi:     { name: 'CHIBI',      desc: 'Huge heads, tiny bodies, blushing cheeks',
    rig: { hip: 10, sh: 25, tw: 16, legR: [3.8, 3.4], armR: [3, 2.8], head: 1.42, neck: 0 },
    outline: '#3a2030', ol: 1.3, shade: 'cel', eyes: 'anime', hair: 'fluffy', headShape: 'round', blush: true },
  pixel:     { name: 'RETRO PIXEL', desc: 'A chunky 16-bit sprite', pixel: true,
    rig: { hip: 13, sh: 30, tw: 18, legR: [4.2, 4], armR: [3.4, 3.2], head: 1.2, neck: 0 },
    outline: '#140c1c', ol: 1.6, shade: 'flat', eyes: 'square', headShape: 'round' },
};

// ---- shared paint helpers ---------------------------------------------------
let _halftone = null;
function halftonePattern(c) {
  if (_halftone) return _halftone;
  const cv = document.createElement('canvas'); cv.width = cv.height = 8;
  const q = cv.getContext('2d');
  q.fillStyle = 'rgba(0,0,0,0.42)';
  for (const [x, y] of [[2, 2], [6, 6]]) { q.beginPath(); q.arc(x, y, 1.45, 0, TAU); q.fill(); }
  _halftone = c.createPattern(cv, 'repeat');
  if (_halftone && _halftone.setTransform) _halftone.setTransform(new DOMMatrix().scale(0.55));
  return _halftone;
}

// A capsule (rounded, optionally tapered limb) from (x0,y0) radius r0 to (x1,y1) radius r1.
function capsulePath(c, x0, y0, r0, x1, y1, r1) {
  const dx = x1 - x0, dy = y1 - y0, a = Math.atan2(dy, dx), H = Math.PI / 2;
  if (dx * dx + dy * dy < 0.01) { c.moveTo(x0 + r0, y0); c.arc(x0, y0, Math.max(r0, r1), 0, TAU); return; }
  c.moveTo(x0 + Math.cos(a + H) * r0, y0 + Math.sin(a + H) * r0);
  c.arc(x0, y0, r0, a + H, a + 3 * H);
  c.lineTo(x1 + Math.cos(a - H) * r1, y1 + Math.sin(a - H) * r1);
  c.arc(x1, y1, r1, a - H, a + H);
  c.closePath();
}
// A faceted (low-poly) limb: a long hexagon split into a lit and a shaded half.
function facetLimb(c, x0, y0, r0, x1, y1, r1, col) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 0.01, ux = dx / L, uy = dy / L;
  let nx = -uy, ny = ux; if (nx > 0) { nx = -nx; ny = -ny; }        // n points to the lit (left) side
  const e0x = x0 - ux * r0 * 0.7, e0y = y0 - uy * r0 * 0.7, e1x = x1 + ux * r1 * 0.7, e1y = y1 + uy * r1 * 0.7;
  c.beginPath(); c.moveTo(e0x, e0y); c.lineTo(x0 + nx * r0, y0 + ny * r0); c.lineTo(x1 + nx * r1, y1 + ny * r1); c.lineTo(e1x, e1y); c.closePath();
  c.fillStyle = shade(col, 0.12); c.fill();
  c.beginPath(); c.moveTo(e0x, e0y); c.lineTo(x0 - nx * r0, y0 - ny * r0); c.lineTo(x1 - nx * r1, y1 - ny * r1); c.lineTo(e1x, e1y); c.closePath();
  c.fillStyle = shade(col, -0.2); c.fill();
}

// Paint one limb segment in the current style. bands = [[frac, colour], ...] from the START (x0) end.
function styleSeg(c, st, x0, y0, r0, x1, y1, r1, bands) {
  if (st.shade === 'facet') {
    let lo = 0;
    for (const [hi, col] of bands) {
      const ax = lerp(x0, x1, lo), ay = lerp(y0, y1, lo), bx = lerp(x0, x1, hi), by = lerp(y0, y1, hi);
      facetLimb(c, ax, ay, lerp(r0, r1, lo), bx, by, lerp(r0, r1, hi), col); lo = hi;
    }
    return;
  }
  // outline pass: the whole limb a little fatter, in the outline colour
  if (st.outline) {
    const o = st.ol;
    if (st.paper) { c.beginPath(); capsulePath(c, x0 + 1.3, y0 + 1.3, r0 + o, x1 + 1.3, y1 + 1.3, r1 + o); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fill(); }
    c.beginPath(); capsulePath(c, x0, y0, r0 + o, x1, y1, r1 + o); c.fillStyle = st.outline; c.fill();
  }
  // colour bands: each band is its own capsule piece; the last one keeps the round end
  let lo = 0;
  for (let i = 0; i < bands.length; i++) {
    const [hi, col] = bands[i];
    const ax = lerp(x0, x1, lo), ay = lerp(y0, y1, lo), bx = lerp(x0, x1, hi), by = lerp(y0, y1, hi);
    c.beginPath(); capsulePath(c, ax, ay, lerp(r0, r1, lo), bx, by, lerp(r0, r1, hi)); c.fillStyle = col; c.fill();
    lo = hi;
  }
  // light: the screen-right side is in shade, the left catches the light
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 0.01;
  let nx = -dy / L, ny = dx / L; if (nx < 0) { nx = -nx; ny = -ny; }   // n points into the shade
  const rm = (r0 + r1) / 2;
  if (st.shade === 'cel' || st.shade === 'halftone' || st.shade === 'soft') {
    const k = st.shade === 'soft' ? 0.5 : 0.42;
    c.beginPath(); capsulePath(c, x0 + nx * r0 * 0.55, y0 + ny * r0 * 0.55, r0 * k, x1 + nx * r1 * 0.55, y1 + ny * r1 * 0.55, r1 * k);
    c.fillStyle = st.shade === 'halftone' ? halftonePattern(c) : st.shade === 'soft' ? 'rgba(20,10,30,0.2)' : 'rgba(40,20,70,0.26)'; c.fill();
  }
  if (_stLod) return;
  if (st.shade === 'soft' || st.shade === 'clay') {
    c.beginPath(); capsulePath(c, x0 - nx * r0 * 0.45, y0 - ny * r0 * 0.45, r0 * 0.28, x1 - nx * r1 * 0.45, y1 - ny * r1 * 0.45, r1 * 0.28);
    c.fillStyle = st.shade === 'clay' ? 'rgba(255,255,255,0.3)' : 'rgba(255,245,230,0.14)'; c.fill();
  }
  if (st.shade === 'clay' && rm > 3) circle(c, lerp(x0, x1, 0.3) - nx * rm * 0.45, lerp(y0, y1, 0.3) - ny * rm * 0.45, rm * 0.22, 'rgba(255,255,255,0.55)');
}
let _stShadow = 1.5;

// ---- the rig ------------------------------------------------------------------
// local space as in rbBlock: a = lateral, f = forward, h = up; projected with the player's yaw (_rbV)
function rigP(a, f, h) {
  const sa = _rbV.sa, ca = _rbV.ca, gy = -a * sa + f * ca;
  return [a * ca + f * sa, gy * RB_K - h, gy];
}
// the end of a hanging segment of length L from (a,f,h), splayed by roll and swung forward by pitch
function rigEnd(a, f, h, L, roll, pitch) {
  const cr = Math.cos(roll), sr = Math.sin(roll);
  return [a + L * sr, f + L * cr * Math.sin(pitch), h - L * cr * Math.cos(pitch)];
}

// Draw the figure. E carries what drawCharacter already worked out (palette, pose, facing).
let _stLod = false; // small on screen: skip the finest touches nobody can see
function drawStyledFigure(c, o, st, E) {
  { const m = c.getTransform(); _stLod = Math.hypot(m.a, m.b) < 1.9; }
  const R = st.rig, { sa, ca, bob, ph, run, t, keeper, look, P, back, vfx, fy } = E;
  const HIP = R.hip, SH = R.sh, hw = R.tw / 2 * (look ? look.bodyW : keeper ? 1.12 : 1), hd = R.tw * 0.28;
  const belly = look && look.belly;
  const squish = st.squish ? 1 + Math.sin(ph * 2) * 0.03 * run : 1;

  if (st.painted) return drawPaintedFigure(c, o, st, E);
  if (st.voxel) return drawVoxelFigure(c, o, st, E, hw);

  // ---- legs: thigh + shin with a knee that folds back on the stride, and a foot pointing forward
  const legX = hw * 0.52, legP0 = Math.sin(ph) * 0.62 * run;
  const kickSide = sa >= 0 ? 1 : -1, kickP = o.kick > 0 ? Math.sin(o.kick * Math.PI) * 1.25 : 0;
  const thigh = HIP * 0.52, shin = HIP * 0.5;
  const legs = [];
  for (const sd of [-1, 1]) {
    const p = kickP && sd === kickSide ? kickP : sd * legP0;
    const bend = kickP && sd === kickSide ? 0.2 : Math.max(0, Math.sin(ph * sd + 1.2)) * 0.9 * run;
    const hip = [sd * legX, 0, HIP + bob];
    const knee = rigEnd(hip[0], hip[1], hip[2], thigh, 0, p);
    const ank = rigEnd(knee[0], knee[1], knee[2], shin, 0, p - bend);
    legs.push({ sd, hip, knee, ank, d: rigP(...knee)[2] });
  }
  legs.sort((a, b) => a.d - b.d);
  const [lr0, lr1] = R.legR;
  for (const L of legs) {
    const H = rigP(...L.hip), K = rigP(...L.knee), A = rigP(...L.ank);
    const toe = rigP(L.ank[0], L.ank[1] + lr1 * 2.2, L.ank[2] + 0.5);
    const shortsCol = E.shorts, sockCol = E.sock, skin = E.skin;
    styleSeg(c, st, H[0], H[1], lr0, K[0], K[1], (lr0 + lr1) / 2, [[0.7, shortsCol], [1, skin]]);
    styleSeg(c, st, K[0], K[1], (lr0 + lr1) / 2, A[0], A[1], lr1, [[0.35, skin], [1, sockCol]]);
    styleSeg(c, st, A[0], A[1] + 0.6, lr1 * 1.05, toe[0], toe[1] + 0.6, lr1 * 0.95, [[1, E.shoe]]);
  }

  // ---- arms: upper arm + forearm with an elbow that bends forward while running
  const armR0 = R.armR[0] * (keeper ? 1.15 : 1), armR1 = R.armR[1] * (keeper ? 1.15 : 1);
  const armX = hw + armR0 * 0.6;
  const armLen = o.stretch ? 64 : (SH - HIP) * 0.98 + 2;
  const nearSide = sa > 0 ? -1 : 1;
  const raised = o.armsUp || o.dance || o.ears;
  const drawArm = sd => {
    const [roll, pitch] = E.armPose(sd);
    const elbow = o.stretch || raised || o.ears ? 0 : 0.35 + 0.6 * run;
    const sh = [sd * armX, 0, SH - 2 + bob];
    const el = rigEnd(sh[0], sh[1], sh[2], armLen * 0.5, roll, pitch);
    const hd2 = rigEnd(el[0], el[1], el[2], armLen * 0.5, roll, pitch + elbow);
    const S0 = rigP(...sh), E0 = rigP(...el), W = rigP(...hd2);
    const sleeve = keeper ? E.bodyCol : look && look.labcoat ? E.bodyCol : E.bodyCol;
    styleSeg(c, st, S0[0], S0[1], armR0, E0[0], E0[1], (armR0 + armR1) / 2, [[look && look.labcoat ? 1 : 0.6, sleeve], [1, look && look.labcoat ? sleeve : E.skin]]);
    styleSeg(c, st, E0[0], E0[1], (armR0 + armR1) / 2, W[0], W[1], armR1, [[1, look && look.labcoat ? sleeve : E.skin]]);
    // hand (keepers: big white gloves)
    const hr = armR1 * (keeper ? 1.5 : 1.15), hc = keeper ? P('#ffffff') : E.skin;
    if (st.shade === 'facet' || !st.outline) circle(c, W[0], W[1], hr, st.shade === 'facet' ? shade(hc, -0.05) : hc);
    else circle(c, W[0], W[1], hr + st.ol * 0.5, hc, st.outline, st.ol);
  };
  drawArm(-nearSide);

  // ---- torso
  const yHip = -(HIP - 1 + bob), ySh = -(SH + bob);
  const ac = Math.abs(ca), as = Math.abs(sa);
  const wS = (hw * ac + hd * as) * squish, wW = wS * (st.shade === 'clay' ? 0.98 : st.rig.hip > 24 ? 0.78 : 0.88);
  drawStyledTorso(c, st, o, E, wS, wW, ySh, yHip, belly ? (hd * 0.9) : 0);
  if (!raised) drawArm(nearSide);

  // ---- head
  drawStyledHead(c, st, o, E, ySh);
  if (raised) drawArm(nearSide);
}

function torsoPath(c, wS, wW, y0, y1, r) {
  c.moveTo(-wS + r, y0); c.lineTo(wS - r, y0); c.quadraticCurveTo(wS, y0, wS, y0 + r);
  c.lineTo(wW, y1 - r * 0.6); c.quadraticCurveTo(wW, y1, wW - r * 0.6, y1);
  c.lineTo(-wW + r * 0.6, y1); c.quadraticCurveTo(-wW, y1, -wW, y1 - r * 0.6);
  c.lineTo(-wS, y0 + r); c.quadraticCurveTo(-wS, y0, -wS + r, y0); c.closePath();
}

function drawStyledTorso(c, st, o, E, wS, wW, y0, y1, bellyF) {
  const { sa, ca, keeper, look, P, back } = E;
  const h = y1 - y0, rr = st.shade === 'clay' || st.headShape === 'round' && st.rig.hip < 14 ? Math.min(wS, h) * 0.45 : st.shade === 'facet' ? 0.01 : Math.min(wS, h) * 0.28;
  const body = E.bodyCol;
  if (st.shade === 'facet') {
    // a faceted chest: four triangles around a ridge
    const mx = sa * 2, my = y0 + h * 0.45;
    const tri = (ax, ay, bx, by, col) => { c.beginPath(); c.moveTo(mx, my); c.lineTo(ax, ay); c.lineTo(bx, by); c.closePath(); c.fillStyle = col; c.fill(); };
    tri(-wS, y0, wS, y0, shade(body, 0.16));
    tri(-wS, y0, -wW, y1, shade(body, 0.04));
    tri(wS, y0, wW, y1, shade(body, -0.22));
    tri(-wW, y1, wW, y1, shade(body, -0.1));
  } else {
    if (st.outline) {
      if (st.paper) { c.save(); c.translate(1.3, 1.3); c.beginPath(); torsoPath(c, wS + st.ol, wW + st.ol, y0 - st.ol, y1 + st.ol, rr + st.ol); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fill(); c.restore(); }
      c.beginPath(); torsoPath(c, wS + st.ol, wW + st.ol, y0 - st.ol, y1 + st.ol, rr + st.ol); c.fillStyle = st.outline; c.fill();
    }
    c.beginPath(); torsoPath(c, wS, wW, y0, y1, rr); c.fillStyle = body; c.fill();
  }
  if (bellyF) { // a round belly pushing forward
    const bx = sa * bellyF, by = y0 + h * 0.62 + Math.abs(ca) * 1;
    if (st.outline) ellipse(c, bx, by, wS * 0.8 + st.ol, h * 0.36 + st.ol, st.outline);
    ellipse(c, bx, by, wS * 0.8, h * 0.36, st.shade === 'facet' ? shade(body, 0.05) : body);
  }
  // kit details on the side facing the camera
  // (no clip(): it is slow on phones; everything below is kept inside the torso by its own shape)
  const side = (f, col) => { const r = rr * 0.35; c.beginPath(); c.moveTo(wS * f, y0); c.lineTo(wS - r, y0); c.lineTo(wS, y0 + r); c.lineTo(wW, y1 - r); c.lineTo(wW - r, y1); c.lineTo(wW * f, y1); c.closePath(); c.fillStyle = col; c.fill(); };
  const band = (yy, hh) => { const t0 = (yy - y0) / h, t1 = (yy + hh - y0) / h, a = lerp(wS, wW, t0) - rr * 0.3, b = lerp(wS, wW, t1) - rr * 0.3; c.beginPath(); c.moveTo(-a, yy); c.lineTo(a, yy); c.lineTo(b, yy + hh); c.lineTo(-b, yy + hh); c.closePath(); c.fill(); };
  c.save();
  if (!back) {
    const cx = sa * wS * 0.25;
    if (keeper) { c.fillStyle = P(o.kit); band(y0 + h * 0.34, 3.5); }
    else if (look && look.labcoat) {
      c.fillStyle = P(o.kit); c.fillRect(cx - 3, y0, 6, h);
    } else {
      c.fillStyle = P(o.kit2); c.beginPath(); c.moveTo(cx - 4.5, y0); c.lineTo(cx + 4.5, y0); c.lineTo(cx, y0 + 5); c.closePath(); c.fill();
      band(y1 - 2.6 - rr * 0.2, 2.6);
    }
    if (look && look.towel) { c.fillStyle = P('#ffffff'); rrect(c, cx - wS * 0.8, y0 - 1, 6, 13, 2.5); c.fill(); }
    if (look && look.chain) { c.strokeStyle = P('#ffd43b'); c.lineWidth = 2; c.beginPath(); c.arc(cx, y0, 6.5, 0.25, Math.PI - 0.25); c.stroke(); }
    if (o.role === 'captain') {
      const bx = cx + wS * 0.45 * Math.sign(ca || 1), by = y0 + h * 0.38;
      circle(c, bx, by, 3.4, P(o.kit2), '#111', 0.9);
      c.fillStyle = '#111'; c.font = 'bold 5.5px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('C', bx, by + 0.4);
    }
  } else if (o.number) {
    c.fillStyle = P(keeper ? o.kit : o.kit2); c.font = `bold ${Math.round(Math.min(11, h * 0.62))}px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(o.number, 0, y0 + h * 0.48);
  }
  // shading over the kit
  if (st.shade === 'cel') { side(0.32, 'rgba(40,20,70,0.24)'); c.fillStyle = 'rgba(40,20,70,0.24)'; band(y1 - h * 0.18, h * 0.18 - rr * 0.3); }
  else if (st.shade === 'halftone') side(0.2, halftonePattern(c));
  else if (st.shade === 'soft') {
    side(0.3, 'rgba(10,5,20,0.24)');
    c.fillStyle = 'rgba(255,245,230,0.12)'; c.beginPath(); c.moveTo(-wS + rr * 0.3, y0 + 1); c.lineTo(-wS * 0.35, y0 + 1); c.lineTo(-wW * 0.35, y1 - 1); c.lineTo(-wW + rr * 0.3, y1 - 1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 0.8; // shirt folds
    c.beginPath(); c.moveTo(-wS * 0.5, y1 - 1); c.quadraticCurveTo(-wS * 0.2, y0 + h * 0.55, wS * 0.1, y0 + h * 0.35); c.moveTo(wS * 0.55, y1 - 1); c.quadraticCurveTo(wS * 0.35, y0 + h * 0.6, wS * 0.5, y0 + h * 0.3); c.stroke();
  } else if (st.shade === 'clay') {
    ellipse(c, -wS * 0.45, y0 + h * 0.3, wS * 0.28, h * 0.18, 'rgba(255,255,255,0.3)');
    circle(c, -wS * 0.5, y0 + h * 0.25, Math.max(1, wS * 0.1), 'rgba(255,255,255,0.6)');
    side(0.45, 'rgba(30,10,0,0.16)');
  }
  c.restore();
}

// Style eyes for the calm and determined faces; other expressions (hurt, happy, panic) use the shared ones.
function drawStyledEyes(c, st, E, o, fx, fy) {
  const ex = fx * 5.5, ey = -2 + fy * 1.5;
  const expr = o.expr;
  if (st.eyes === 'bead' || expr === 'hurt' || expr === 'happy' || (expr === 'panic' && st.eyes !== 'anime')) { drawEyes(c, E.P, fx, fy, expr); return; }
  const P = E.P;
  if (st.eyes === 'anime') {
    const iris = P(st.blush ? '#7a3cff' : mix(o.kit2 || '#3aa0ff', '#3a7bff', 0.5));
    for (const s of [-1, 1]) {
      const x = ex + s * 6, big = expr === 'panic' ? 1.15 : 1;
      ellipse(c, x, ey, 4.2 * big, 5.6 * big, '#ffffff', st.outline || '#222', 1.1);
      ellipse(c, x + fx * 0.9, ey + 0.8, 3 * big, 4.3 * big, iris);
      ellipse(c, x + fx * 0.9, ey + 1.2, 1.6 * big, 2.4 * big, '#120a1e');
      circle(c, x + fx * 0.9 - 1.3, ey - 1.6, 1.3, '#ffffff');
      if (_stLod) continue;
      circle(c, x + fx * 0.9 + 1.1, ey + 2.4, 0.6, '#ffffff');
      c.strokeStyle = '#1a1020'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 4.6, ey - 4.6); c.quadraticCurveTo(x, ey - 6.8, x + 4.6, ey - 4.8); c.stroke();
    }
    if (expr === 'grit' || expr === 'angry') { c.strokeStyle = '#1a1020'; c.lineWidth = 2; c.beginPath(); c.moveTo(ex - 10, ey - 9); c.lineTo(ex - 3, ey - 6.5); c.moveTo(ex + 10, ey - 9); c.lineTo(ex + 3, ey - 6.5); c.stroke(); }
    if (st.blush) for (const s of [-1, 1]) ellipse(c, ex + s * 9.5, ey + 6.5, 3, 1.6, 'rgba(255,110,140,0.55)');
    return;
  }
  if (st.eyes === 'real') {
    for (const s of [-1, 1]) {
      const x = ex + s * 4.6;
      ellipse(c, x, ey, 2.6, 1.6, '#f4ece4');
      circle(c, x + fx * 0.7, ey, 1.25, '#2b1a10');
      circle(c, x + fx * 0.7 - 0.4, ey - 0.5, 0.4, 'rgba(255,255,255,0.8)');
      c.strokeStyle = 'rgba(0,0,0,0.65)'; c.lineWidth = 1.5; c.beginPath();
      if (expr === 'grit' || expr === 'angry') { c.moveTo(x - s * 3.2, ey - 4.5); c.lineTo(x + s * 2.4, ey - 2.6); }
      else { c.moveTo(x - 3, ey - 3.2); c.quadraticCurveTo(x, ey - 4.4, x + 3, ey - 3.4); }
      c.stroke();
    }
    // nose shadow and ear
    c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(ex + fx * 1.6 + 0.8, ey + 4.6, 1.8, 1.1, 0, 0, TAU); c.fill();
    return;
  }
  if (st.eyes === 'comic') {
    for (const s of [-1, 1]) {
      const x = ex + s * 5.3;
      ellipse(c, x, ey, 3.4, 4.4, '#ffffff', '#000', 1.6);
      circle(c, x + fx * 1.2, ey + 0.4, 1.7, '#000');
    }
    if (expr === 'grit' || expr === 'angry' || expr === 'normal') { c.strokeStyle = '#000'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(ex - 9.5, ey - 6.5 - (expr === 'normal' ? 1 : 0)); c.lineTo(ex - 2.5, ey - (expr === 'normal' ? 6.5 : 4.5)); c.moveTo(ex + 9.5, ey - 6.5 - (expr === 'normal' ? 1 : 0)); c.lineTo(ex + 2.5, ey - (expr === 'normal' ? 6.5 : 4.5)); c.stroke(); }
    return;
  }
  if (st.eyes === 'square') {
    for (const s of [-1, 1]) { c.fillStyle = '#fff'; c.fillRect(ex + s * 5.5 - 3, ey - 3, 6, 6); c.fillStyle = '#140c1c'; c.fillRect(ex + s * 5.5 - 1 + fx * 1.5, ey - 3, 3, 6); }
    if (expr === 'grit' || expr === 'angry') { c.fillStyle = '#140c1c'; c.fillRect(ex - 9, ey - 7, 6, 2); c.fillRect(ex + 3, ey - 7, 6, 2); }
  }
}

function drawStyledHead(c, st, o, E, ySh) {
  const { sa, keeper, look, P, back, vfx, fy, t } = E;
  const skin = E.skin, k = st.rig.head;
  c.save();
  c.translate(sa * 1.5, ySh - st.rig.neck - HEAD_H / 2 * k + 2);
  c.scale(k, k);
  if (st.rig.neck > 1) styleSeg(c, st, 0, HEAD_H / 2 - 1, 4.2 / k, 0, HEAD_H / 2 + st.rig.neck / k + 1, 4.4 / k, [[1, skin]]);
  // anime hair: a spiky silhouette behind the head (skipped under tall hats)
  const hatCovers = look && (o.look === 'ama' || o.look === 'ataya');
  const hairCol = P(st.hair === 'fluffy' ? '#2a1418' : '#1d1430');
  if (st.hair && !hatCovers) {
    c.fillStyle = st.outline; c.beginPath(); animeHairPath(c, st.hair, t, 1.2); c.fill();
    c.fillStyle = hairCol; c.beginPath(); animeHairPath(c, st.hair, t, 0); c.fill();
  }
  if (look && look.behind) look.behind(c, P, vfx, fy, back, t, o);
  styledHeadShape(c, st, skin);
  if (st.hair && !hatCovers && !keeper) { // a fringe over the forehead
    c.fillStyle = hairCol; c.beginPath();
    if (st.hair === 'spiky') { c.moveTo(-15, -6); c.lineTo(-11, -15); c.lineTo(11, -15); c.lineTo(15, -5); c.lineTo(9, -9); c.lineTo(6, -3); c.lineTo(2, -9); c.lineTo(-3, -3); c.lineTo(-6, -9); c.lineTo(-10, -4); c.closePath(); }
    else { c.ellipse(0, -10, 16, 7.5, 0, Math.PI, TAU); c.ellipse(-8 + vfx * 3, -8, 7, 5, 0, 0, Math.PI); c.ellipse(6 + vfx * 3, -8, 7, 4, 0, 0, Math.PI); }
    c.fill();
    if (!back) { c.strokeStyle = 'rgba(160,150,255,0.55)'; c.lineWidth = 1.4; c.beginPath(); c.arc(-3, -9, 7, Math.PI * 1.1, Math.PI * 1.5); c.stroke(); }
  }
  if (!back) {
    if (!(look && look.hideEyes && o.expr !== 'hurt')) drawStyledEyes(c, st, E, o, vfx, fy);
    if (st.eyes === 'square' && o.expr !== 'happy' && o.expr !== 'hurt' && o.expr !== 'panic') { c.fillStyle = '#6a1b2a'; c.fillRect(vfx * 6 - 4, 6, 8, 2); }
    else if (st.eyes === 'anime' && (o.expr === 'normal' || o.expr === 'grit')) { c.strokeStyle = '#3a1a24'; c.lineWidth = 1.2; c.beginPath(); c.arc(vfx * 6, 5, 2.2, 0.3, Math.PI - 0.3); c.stroke(); }
    else if (st.eyes === 'real' && o.expr === 'normal') { c.strokeStyle = 'rgba(70,20,20,0.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(vfx * 5 - 3, 7.5); c.quadraticCurveTo(vfx * 5, 8.6, vfx * 5 + 3, 7.5); c.stroke(); }
    else drawMouth(c, P, vfx, fy, o.expr, look && look.mouthOffset ? look.mouthOffset : 0);
  }
  if (st.headShape === 'oval' && !(look && look.front)) hairCap(c, P('#16100c'), 7); // short real hair
  _noHairCap = !!st.hair && !hatCovers;
  if (look && look.front) look.front(c, P, vfx, fy, back, t, o);
  _noHairCap = false;
  if (!look && o.role === 'sidekick' && SIDEKICK_HATS[o.hat] && !(st.hair && (o.hat === 'afro' || o.hat === 'puffs'))) SIDEKICK_HATS[o.hat](c, P, vfx, fy, back, o);
  if (keeper) {
    hairCap(c, P(o.kit), 10);
    c.fillStyle = P(shade(o.kit, -0.3)); c.beginPath(); c.ellipse(vfx * 11, -4, 9 * Math.max(0.3, Math.abs(vfx)), 3, 0, 0, TAU); c.fill();
  }
  c.restore();
}

function animeHairPath(c, kind, t, grow) {
  const g = grow;
  if (kind === 'spiky') {
    const sway = Math.sin(t * 6) * 1.2;
    const pts = [[-17, 2], [-23, -6], [-18, -10], [-24, -18], [-14, -17], [-15, -28], [-5, -21], [0, -32 + sway], [5, -21], [15, -27], [14, -17], [24, -17], [18, -10], [23, -4], [17, 2]];
    c.moveTo(pts[0][0] * (1 + g * 0.04), pts[0][1]);
    for (const [x, y] of pts) c.lineTo(x * (1 + g * 0.05), y - (y < -5 ? g : 0));
    c.closePath();
  } else { // fluffy chibi hair: a soft round cloud
    c.ellipse(0, -4, 18.5 + g, 17 + g, 0, 0, TAU);
  }
}

function styledHeadShape(c, st, skin) {
  const sh = st.headShape, ol = st.outline;
  const path = () => {
    c.beginPath();
    if (sh === 'anime') { c.moveTo(-14.5, -4); c.bezierCurveTo(-15, -18, 15, -18, 14.5, -4); c.bezierCurveTo(14, 6, 6, 13.5, 0, 14.5); c.bezierCurveTo(-6, 13.5, -14, 6, -14.5, -4); c.closePath(); }
    else if (sh === 'oval') c.ellipse(0, 0, 13.2, 15, 0, 0, TAU);
    else if (sh === 'gem') { c.moveTo(-9, -14); c.lineTo(9, -14); c.lineTo(15, -4); c.lineTo(13, 7); c.lineTo(5, 14); c.lineTo(-5, 14); c.lineTo(-13, 7); c.lineTo(-15, -4); c.closePath(); }
    else c.ellipse(0, 0, 15.5, 14.5, 0, 0, TAU);
  };
  if (sh === 'gem') {
    path(); c.fillStyle = skin; c.fill();
    const f = (pts, col) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = col; c.fill(); };
    f([[-9, -14], [9, -14], [0, -5]], shade(skin, 0.2)); f([[-15, -4], [-9, -14], [0, -5]], shade(skin, 0.12));
    f([[15, -4], [9, -14], [0, -5]], shade(skin, -0.08)); f([[13, 7], [15, -4], [0, -5], [5, 14]], shade(skin, -0.2));
    f([[-13, 7], [-5, 14], [5, 14], [0, -5], [-15, -4]], skin);
    return;
  }
  if (ol) {
    if (st.paper) { c.save(); c.translate(1.3, 1.3); c.lineWidth = st.ol * 2; c.strokeStyle = c.fillStyle = 'rgba(0,0,0,0.25)'; path(); c.fill(); c.stroke(); c.restore(); }
    c.lineWidth = st.ol * 2; c.strokeStyle = ol; path(); c.stroke();
  }
  path();
  if (st.shade === 'soft') {
    c.fillStyle = shade(skin, -0.22); c.fill();                                   // shaded rim
    ellipse(c, -1.2, -1.2, 11.6, 13.4, skin);                                      // lit face
    ellipse(c, -4, -6, 5.5, 4.5, shade(skin, 0.1));                                // forehead light
    ellipse(c, 13, 1, 2.2, 3.6, shade(skin, -0.12)); ellipse(c, -13, 1, 2.2, 3.6, shade(skin, -0.05)); // ears
    return;
  }
  c.fillStyle = skin; c.fill();
  if (st.shade === 'cel') { c.fillStyle = 'rgba(40,20,70,0.22)'; c.beginPath(); c.ellipse(8, 3, 6, 10, 0.15, 0, TAU); c.fill(); }
  else if (st.shade === 'halftone') { c.fillStyle = halftonePattern(c); c.beginPath(); c.ellipse(8.5, 1, 6, 11, 0.1, 0, TAU); c.fill(); }
  else if (st.shade === 'clay') { ellipse(c, -6, -8, 6, 3.6, 'rgba(255,255,255,0.32)'); circle(c, -7.5, -9, 1.6, 'rgba(255,255,255,0.7)'); }
}

// ---- voxel (Minecraft-style): every part is a cube, the face is an 8x8 pixel grid -------------------
const VOX_FACE = [ // 8x8: h = hair, s = skin, w = eye white, e = eye, m = mouth, d = darker skin
  'hhhhhhhh',
  'hhhhhhhh',
  'hsssssh_',
  'ssssssss',
  'swessews',
  'ssssssss',
  'ssdmmdss',
  'ssssssss',
];
function drawVoxelFigure(c, o, st, E, hw) {
  const { sa, ca, bob, ph, run, keeper, look, P, back } = E;
  const R = st.rig, HIP = R.hip, SH = R.sh, lw = 4;
  const legP0 = Math.sin(ph) * 0.7 * run;
  const kickSide = sa >= 0 ? 1 : -1, kickP = o.kick > 0 ? Math.sin(o.kick * Math.PI) * 1.25 : 0;
  const legDepth = sd => -sd * lw * sa + HIP * Math.sin(sd * legP0) * ca;
  const order = legDepth(-1) < legDepth(1) ? [-1, 1] : [1, -1];
  const legSegs = [[0.22, E.shoe], [0.5, E.sock], [1, E.shorts]];
  for (const sd of order) {
    const p = kickP && sd === kickSide ? kickP : sd * legP0;
    rbBlock(c, sd * lw, 0, HIP + bob, -lw, lw, -lw, lw, -HIP, 1, 0, p, legSegs, RB_OUTLINE | RB_NOTOP);
  }
  const armX = hw + lw, nearSide = sa > 0 ? -1 : 1, raised = o.armsUp || o.dance || o.ears;
  const armLen = o.stretch ? 64 : SH - HIP + 2;
  const armSegs = keeper ? [[0.25, P('#ffffff')], [1, E.bodyCol]] : [[0.62, E.skin], [1, E.bodyCol]];
  const arm = sd => { const [roll, pitch] = E.armPose(sd); rbBlock(c, sd * armX, 0, SH - 2 + bob, -lw, lw, -lw, lw, 2 - armLen, 2, roll, pitch, armSegs); };
  arm(-nearSide);
  const th = SH - HIP + 1;
  const tv = rbBlock(c, 0, 0, HIP - 1 + bob, -hw, hw, -lw, lw, 0, th, 0, 0, [[1, E.bodyCol]]);
  if (tv[3]) {
    const amt = _rbShade[3], S = col => rbShadeCol(P(col), amt);
    c.save(); rbFaceSpace(c, 6, 7, 2, hw * 2, th);
    c.fillStyle = S(keeper ? o.kit : o.kit2);
    // pixel kit: a collar and a hem stripe in chunky squares
    for (let i = 0; i < 4; i++) c.fillRect(hw - 4 + i * 2, i < 2 ? i * 2 : (3 - i) * 2, 2, 2);
    c.fillRect(0, th - 3, hw * 2, 3);
    if (o.role === 'captain') { c.fillStyle = S('#ffd43b'); c.fillRect(hw * 1.3, th * 0.3, 4, 4); }
    c.restore();
  } else if (tv[2] && o.number) {
    const amt = _rbShade[2];
    c.save(); rbFaceSpace(c, 5, 4, 1, hw * 2, th);
    c.fillStyle = rbShadeCol(P(keeper ? o.kit : o.kit2), amt); c.font = `bold 10px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.number, hw, th * 0.5);
    c.restore();
  }
  if (!raised) arm(nearSide);
  // the cube head
  const HS = 10.5, hz = SH + bob;
  const hair = P(keeper ? o.kit : o.look === 'wahala' ? '#d9d9d9' : '#1b120d');
  const hv = rbBlock(c, 0, 0, hz, -HS, HS, -HS, HS, 0, HS * 2, 0, 0, [[0.72, E.skin], [1, hair]]);
  if (hv[3]) {
    const amt = _rbShade[3];
    c.save(); rbFaceSpace(c, 6, 7, 2, 8, 8);
    const pal = { h: rbShadeCol(hair, amt), s: null, w: '#ffffff', e: o.expr === 'hurt' ? '#c0392b' : '#3b2a6b', m: rbShadeCol('#5a1a1a', amt), d: rbShadeCol(shade(E.skin, -0.2), amt) };
    for (const want of 'hwemd') {               // one fill per colour, not 64 little ones
      c.beginPath(); let any = false;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        let ch = VOX_FACE[y][x];
        if (o.expr === 'happy' && y === 6 && (x === 2 || x === 5)) ch = 'm';
        if (o.expr === 'happy' && y === 4 && (ch === 'w')) ch = 's';
        if (look && look.hideEyes && y === 4 && x > 0 && x < 7) ch = 'h';
        if (ch === want) { c.rect(x, y, 1.04, 1.04); any = true; }
      }
      if (any) { c.fillStyle = pal[want]; c.fill(); }
    }
    c.restore();
  }
  // captain headwear on top of the cube
  if (look && look.front) {
    c.save(); c.translate(sa * 1.5, -(hz + HS * 1.25)); c.scale(0.78, 0.78);
    look.front(c, P, clamp(sa * 1.5, -1, 1), E.fy, back, E.t, Object.assign({}, o, { expr: 'hurt' }));
    c.restore();
  } else if (keeper) {
    c.save(); c.translate(sa * 1.5, -(hz + HS * 1.25)); c.scale(0.8, 0.8); hairCap(c, P(o.kit), 8); c.restore();
  }
  if (raised) arm(nearSide);
}

// ---- retro pixel: draw the figure into a tiny sprite, then blow it up with no smoothing ----------------
const _pixSprite = { cv: null, c: null };
const PIX_UNIT = 2.4;                            // character units per sprite pixel
function drawPixelCharacter(c, o, x, y, s) {
  if (!_pixSprite.cv) { _pixSprite.cv = document.createElement('canvas'); _pixSprite.c = _pixSprite.cv.getContext('2d', { willReadFrequently: true }); }
  const W = 120, Hu = 150, top = 120;           // sprite box in character units: x -60..60, y -120..30
  const pw = Math.ceil(W / PIX_UNIT), ph = Math.ceil(Hu / PIX_UNIT);
  const cv = _pixSprite.cv, q = _pixSprite.c;
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, pw, ph);
  q.setTransform(1 / PIX_UNIT, 0, 0, 1 / PIX_UNIT, pw / 2, top / PIX_UNIT);
  drawCharacter(q, Object.assign({}, o, { style: 'pixelInner' }), 0, 0, 1);
  // hard pixel edges: every sprite pixel is either solid or empty (the soft, half-covered edge pixels are
  // what made the sprite look blurry once blown up). The sprite is tiny and kept on the CPU, so this is cheap.
  q.setTransform(1, 0, 0, 1, 0, 0);
  const img = q.getImageData(0, 0, pw, ph), d = img.data;
  for (let i = 3; i < d.length; i += 4) {
    const a = d[i];
    if (a === 0 || a === 255) continue;
    if (a < 110) d[i] = 0;
    else { const k = 255 / a; d[i - 3] = Math.min(255, d[i - 3] * k); d[i - 2] = Math.min(255, d[i - 2] * k); d[i - 1] = Math.min(255, d[i - 1] * k); d[i] = 255; }
  }
  q.putImageData(img, 0, 0);
  const sm = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(cv, x - (W / 2) * s, y - top * s, pw * PIX_UNIT * s, ph * PIX_UNIT * s);
  c.imageSmoothingEnabled = sm;
}
CHAR_STYLES.pixelInner = Object.assign({}, CHAR_STYLES.pixel, { pixel: false });

// A small right-aligned tag naming the team's art style (captain select)
const stylesDiffer = () => CAPTAINS.some(k => k.style !== CAPTAINS[0].style); // no point naming the style when every team wears the same one
function styleBadge(c, cap, right, y, size) {
  const st = CHAR_STYLES[cap.style || 'blocky'];
  if (!st || !stylesDiffer()) return;
  const label = `🎨 ${st.name}`;
  c.font = `${size}px ${FONT}`;
  const w = c.measureText(label).width + size * 1.2, h = size * 1.6;
  c.fillStyle = 'rgba(120,70,220,0.85)'; rrect(c, right - w, y - h / 2, w, h, h / 2); c.fill();
  text(c, label, right - w / 2, y + size * 0.05, size, '#fff', 'center', null);
}
