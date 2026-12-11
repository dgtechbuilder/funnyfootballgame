// ============================================================================
//  CREATURES: the pitch animals, drawn as light 2D anime-style sprites (clean ink outlines, one cel-shade
//  tone, big sparkly eyes and a blush), with walk cycles. Each is a dozen or so flat fills; no gradients,
//  no images. Pitch NPCs (vendor, invader) reuse the player avatar.
//  drawAnimal(c, kind, x, y, s, dir, t, gait, opts)
//    dir: +1 faces right, -1 faces left; t: animation time; gait: 0..1 walk speed
//    opts: { spray, sit, charge, slide, kick, tint }
// ============================================================================

const ANIMAL_LOOKS = {
  elephant:  { col: '#a3b1c2', dark: '#7d8ba0', ink: '#3a4256' },
  giraffe:   { col: '#ffd36b', dark: '#c0702e', ink: '#6b3a16' },
  zebra:     { col: '#fbfbff', dark: '#24222e', ink: '#24222e' },
  camel:     { col: '#e0b878', dark: '#b88a4a', ink: '#5e4220' },
  goat:      { col: '#fafafa', dark: '#c9c4bd', ink: '#4a4540' },
  penguin:   { col: '#2b2d42', dark: '#ffffff', ink: '#14141f' },
  wildebeest:{ col: '#7a6c5e', dark: '#4a3f36', ink: '#241d18' },
};

// ---- tiny anime toolkit (local units: +x = forward, -y = up, ground at y = 0) ----
const AN = {
  ink: '#222', lw: 1.6,
  // filled shape with an ink outline: path(c) builds the path
  blob(c, path, col) { c.beginPath(); path(c); c.fillStyle = col; c.fill(); c.strokeStyle = AN.ink; c.lineWidth = AN.lw; c.stroke(); },
  ell(c, x, y, rx, ry, col, rot = 0) { AN.blob(c, q => q.ellipse(x, y, rx, ry, rot, 0, TAU), col); },
  // a cel-shade band: the lower part of a shape, clipped to it
  cel(c, path, col, cut) { c.save(); c.beginPath(); path(c); c.clip(); c.fillStyle = col; c.fillRect(-200, cut, 400, 300); c.restore(); },
  // a rounded limb from (x0,y0) through a joint to the foot; w = thickness
  limb(c, pts, w, col, foot) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.strokeStyle = AN.ink; c.lineWidth = w + AN.lw * 2; c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
    if (foot) { const [fx, fy] = pts[pts.length - 1]; c.beginPath(); c.ellipse(fx + w * 0.1, fy - w * 0.15, w * 0.62, w * 0.38, 0, 0, TAU); c.fillStyle = foot; c.fill(); c.strokeStyle = AN.ink; c.lineWidth = AN.lw * 0.8; c.stroke(); }
  },
  // the sparkly anime eye; blinks now and then
  eye(c, x, y, r, t, iris = '#5a3a24', mood = 0) {
    r *= 1.25;
    const blink = (t * 0.7) % 4 < 0.12;
    if (blink) { c.strokeStyle = AN.ink; c.lineWidth = AN.lw * 1.1; c.beginPath(); c.arc(x, y, r * 0.9, 0.2, Math.PI - 0.2); c.stroke(); return; }
    c.beginPath(); c.ellipse(x, y, r * 0.86, r * 1.08, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = AN.ink; c.lineWidth = AN.lw; c.stroke();
    c.beginPath(); c.ellipse(x + r * 0.18, y + r * 0.12, r * 0.62, r * 0.85, 0, 0, TAU); c.fillStyle = iris; c.fill();
    c.beginPath(); c.ellipse(x + r * 0.22, y + r * 0.2, r * 0.34, r * 0.5, 0, 0, TAU); c.fillStyle = '#120a14'; c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.08, y - r * 0.32, r * 0.3, 0, TAU); c.fill();
    c.beginPath(); c.arc(x + r * 0.42, y + r * 0.5, r * 0.13, 0, TAU); c.fill();
    c.strokeStyle = AN.ink; c.lineWidth = AN.lw * 1.3; c.beginPath();            // lash flick
    c.moveTo(x - r * 0.7, y - r * 0.85); c.quadraticCurveTo(x + r * 0.2, y - r * 1.35, x + r * 0.95, y - r * 0.9); c.lineTo(x + r * 1.25, y - r * 1.15); c.stroke();
    if (mood > 0) { c.beginPath(); c.moveTo(x - r * 0.9, y - r * 1.5); c.lineTo(x + r * 0.9, y - r * 1.05); c.stroke(); } // cross brow
  },
  blush(c, x, y, r) { c.fillStyle = 'rgba(255,120,150,0.55)'; c.beginPath(); c.ellipse(x, y, r, r * 0.5, 0, 0, TAU); c.fill(); },
};

function drawAnimal(c, kind, x, y, s, dir, t, gait = 1, opts = {}) {
  const L = ANIMAL_LOOKS[kind] || ANIMAL_LOOKS.goat;
  const tint = opts.tint ? (col => tintCol(col, opts.tint)) : (col => col);
  const col = tint(L.col), dk = tint(L.dark);
  AN.ink = L.ink; AN.lw = 1.6;
  const ph = t * 9, bob = Math.abs(Math.sin(ph)) * 1.4 * gait, sway = Math.sin(t * 4.5);
  // leg pose: hip (x, y) -> knee -> foot on the ground. off = phase offset; len = total length
  const legPts = (hx, hy, len, off, front) => {
    const sw = Math.sin(ph + off) * 0.34 * gait, lift = Math.max(0, Math.cos(ph + off)) * 0.6 * gait;
    const up = len * 0.52, lo = len * 0.5;
    const kx = hx + Math.sin(sw) * up, ky = hy + Math.cos(sw) * up;
    const bend = front ? -lift : lift * 0.7 + 0.15;
    const fx = kx + Math.sin(sw + bend) * lo, fy = Math.min(0, ky + Math.cos(sw + bend) * lo);
    return [[hx, hy], [kx, ky], [fx, fy]];
  };
  const legs4 = (fx0, bx0, hy, len, w, cFar, cNear, foot) => {
    // far pair first (darker), then near pair
    AN.limb(c, legPts(fx0 - 3, hy, len, Math.PI, true), w, cFar, foot);
    AN.limb(c, legPts(bx0 - 3, hy, len, 0, false), w, cFar, foot);
    return () => { AN.limb(c, legPts(fx0, hy, len, 0, true), w, cNear, foot); AN.limb(c, legPts(bx0, hy, len, Math.PI, false), w, cNear, foot); };
  };

  c.save();
  c.translate(x, y); c.scale(s * (dir < 0 ? -1 : 1), s);
  c.lineJoin = 'round'; c.lineCap = 'round';

  switch (kind) {
    case 'elephant': {
      const by = -40 - bob, nail = '#f3ead8';
      const near = legs4(18, -18, by + 12, 30 + bob, 13, dk, col, nail);
      // tail
      AN.limb(c, [[-32, by - 6], [-38, by + 4 + sway * 2], [-37, by + 12]], 2.4, col);
      const body = q => q.ellipse(0, by, 35, 25, 0, 0, TAU);
      AN.blob(c, body, col); AN.cel(c, body, dk, by + 8);
      near();
      // head, ear, trunk
      const hx = 30, hy = by - 10;
      const flap = Math.sin(t * 3) * 0.12;
      AN.ell(c, hx - 8, hy - 2, 14, 18, dk, -0.25 + flap);
      c.beginPath(); c.ellipse(hx - 8, hy - 1, 9, 12.5, -0.25 + flap, 0, TAU); c.fillStyle = '#f4a6b8'; c.fill();
      const head = q => q.ellipse(hx + 2, hy, 17, 16, 0, 0, TAU);
      AN.blob(c, head, col); AN.cel(c, head, dk, hy + 9);
      const tr = opts.spray ? [[hx + 15, hy + 4], [hx + 26, hy - 6], [hx + 30, hy - 26]] : [[hx + 15, hy + 4], [hx + 22, hy + 18 + sway], [hx + 20 + sway * 2, hy + 32]];
      AN.limb(c, tr, 8.5, col);
      if (opts.spray) { c.fillStyle = '#9ee6ff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(hx + 32 + i * 6, hy - 30 - Math.sin(t * 20 + i) * 3, 2.6 - i * 0.4, 0, TAU); c.fill(); } }
      AN.limb(c, [[hx + 12, hy + 9], [hx + 19, hy + 12], [hx + 24, hy + 9]], 2.6, '#fffaf0');   // tusk
      AN.eye(c, hx + 6, hy - 4, 4.6, t, '#3a5a8a');
      AN.blush(c, hx + 9, hy + 5, 3.2);
      break;
    }
    case 'giraffe': {
      const by = -60 - bob, hoof = '#5a3a1a';
      const near = legs4(14, -14, by + 8, 52 + bob, 5.5, dk, col, hoof);
      AN.limb(c, [[-24, by - 4], [-29, by + 8 + sway * 2], [-28, by + 18]], 1.8, col);
      const body = q => q.ellipse(0, by, 26, 15, -0.12, 0, TAU);
      AN.blob(c, body, col);
      c.save(); c.beginPath(); body(c); c.clip();
      c.fillStyle = dk; for (const [px, py, r] of [[-14, -4, 5], [-3, -8, 5.5], [9, -5, 5], [-8, 5, 4.5], [4, 4, 4.5], [17, 3, 3.5], [-19, 5, 3.5]]) { c.beginPath(); c.ellipse(px, by + py, r, r * 0.8, 0.3, 0, TAU); c.fill(); }
      c.restore();
      AN.cel(c, body, 'rgba(120,50,0,0.22)', by + 6);
      near();
      // neck: bends forward to head the ball on a kick
      const k = opts.kick ? Math.sin(opts.kick * Math.PI) : 0;
      const nb = [16, by - 6], nt = [32 + k * 18, by - 58 + k * 22 + Math.sin(t * 3) * 2];
      AN.limb(c, [nb, [(nb[0] + nt[0]) / 2 + 2, (nb[1] + nt[1]) / 2], nt], 10, col);
      c.fillStyle = dk; for (const f of [0.3, 0.55, 0.8]) { c.beginPath(); c.arc(lerp(nb[0], nt[0], f) + 1, lerp(nb[1], nt[1], f), 2.4, 0, TAU); c.fill(); }
      AN.limb(c, [[nb[0] - 4, nb[1] - 4], [nt[0] - 6, nt[1] + 2]], 2.4, '#a0522d');  // mane
      const [hx, hy] = nt;
      for (const ox of [-3, 2]) { AN.limb(c, [[hx + ox, hy - 6], [hx + ox - 1, hy - 14]], 2, col); AN.ell(c, hx + ox - 1, hy - 15, 2.2, 2.2, '#7a3d12'); }
      AN.ell(c, hx - 7, hy - 5, 4.5, 2.2, col, -0.5);                                   // ear
      const head = q => { q.ellipse(hx + 2, hy, 9, 7.5, 0.15, 0, TAU); };
      AN.blob(c, head, col);
      AN.ell(c, hx + 10, hy + 3, 6, 4.6, '#f2c48a', 0.2);                              // muzzle
      AN.eye(c, hx + 1, hy - 1.5, 3.6, t, '#6b3a16');
      AN.blush(c, hx + 6, hy + 3, 2.2);
      break;
    }
    case 'zebra': case 'wildebeest': {
      const zebra = kind === 'zebra', by = -36 - bob, hoof = '#222';
      const near = legs4(16, -16, by + 6, 30 + bob, 5.5, zebra ? '#dcdce6' : dk, col, hoof);
      AN.limb(c, [[-24, by - 4], [-29, by + 6 + Math.sin(t * 6) * 3], [-28, by + 15]], 1.8, col);
      const body = q => q.ellipse(0, by, 25, 13.5, 0, 0, TAU);
      AN.blob(c, body, col);
      if (zebra) {
        c.save(); c.beginPath(); body(c); c.clip(); c.strokeStyle = dk; c.lineWidth = 3.2;
        for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 5.5 - 3, by - 16); c.quadraticCurveTo(i * 5.5 + 3, by - 2, i * 5.5 - 2, by + 16); c.stroke(); }
        c.restore();
      } else { AN.ell(c, 10, by - 6, 14, 10, col); }
      AN.cel(c, body, zebra ? 'rgba(60,60,110,0.18)' : 'rgba(0,0,0,0.22)', by + 5);
      near();
      const charge = opts.charge ? 1 : 0, k = opts.kick ? Math.sin(opts.kick * Math.PI) : 0;
      const nb = [17, by - 4], nt = [30 + charge * 6, by - 20 + charge * 16 + k * 8 + sway];
      AN.limb(c, [nb, nt], 9, col);
      // mane: a spiky crest
      c.fillStyle = zebra ? dk : dk; c.strokeStyle = AN.ink; c.lineWidth = 1.2; c.beginPath();
      for (let i = 0; i <= 5; i++) { const f = i / 5, mx = lerp(nb[0] - 4, nt[0] - 4, f), my = lerp(nb[1] - 4, nt[1] - 4, f); c.lineTo(mx - 2, my - 4); c.lineTo(mx + 1, my); }
      c.stroke(); c.fill();
      const [hx, hy] = nt;
      AN.ell(c, hx - 4, hy - 7, 2.2, 4.6, col, -0.4);                                   // ear
      const head = q => { q.moveTo(hx - 6, hy - 5); q.quadraticCurveTo(hx + 4, hy - 9, hx + 14, hy + 1 + charge * 3); q.quadraticCurveTo(hx + 17, hy + 8 + charge * 3, hx + 9, hy + 8 + charge * 2); q.quadraticCurveTo(hx - 3, hy + 9, hx - 6, hy - 5); };
      AN.blob(c, head, col);
      if (zebra) { c.save(); c.beginPath(); head(c); c.clip(); c.strokeStyle = dk; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(hx - 3 + i * 4, hy - 8); c.lineTo(hx - 1 + i * 4, hy + 8); c.stroke(); } c.restore(); }
      AN.ell(c, hx + 13, hy + 4 + charge * 2.5, 4, 3.6, zebra ? '#3a3a46' : '#2a2420');   // nose
      if (!zebra) {
        for (const ox of [0, -3]) AN.limb(c, [[hx - 2 + ox, hy - 5], [hx - 9 + ox, hy - 9], [hx - 6 + ox, hy - 15]], 2.2, '#efe6d6');  // horns
        AN.limb(c, [[hx + 6, hy + 8], [hx + 5, hy + 14]], 3, dk);                     // beard
      }
      AN.eye(c, hx + 2, hy - 1, 3.4, t, zebra ? '#4a3a6a' : '#6b4a2a', charge);
      AN.blush(c, hx + 6, hy + 4, 2.2);
      break;
    }
    case 'camel': {
      const sit = opts.sit, by = (sit ? -17 : -46) - (sit ? 0 : bob), pad = '#8a6a40';
      let near = () => {};
      if (!sit) near = legs4(16, -16, by + 8, 38 + bob, 6, dk, col, pad);
      else for (const fx0 of [-16, 14]) AN.ell(c, fx0, -6, 11, 5, dk);
      AN.limb(c, [[-24, by - 4], [-29, by + 6 + sway * 2], [-28, by + 15]], 1.8, col);
      const body = q => { q.ellipse(0, by, 26, 14, 0, 0, TAU); q.moveTo(14, by - 8); q.ellipse(-3, by - 13, 14, 12, 0, 0, TAU); };
      AN.blob(c, q => q.ellipse(-3, by - 13, 14, 12, 0, 0, TAU), col);            // hump
      const torso = q => q.ellipse(0, by, 26, 14, 0, 0, TAU);
      AN.blob(c, torso, col); AN.cel(c, torso, dk, by + 5);
      c.beginPath(); c.ellipse(-3, by - 12, 13, 10.5, 0, Math.PI * 1.05, Math.PI * 1.95); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); // blend hump into body
      if (sit) for (const fx0 of [-12, 18]) AN.ell(c, fx0, -5, 10, 4.5, col);
      near();
      // S-shaped neck; spits with the head thrown up
      const up = opts.spray ? 1 : 0;
      const nb = [20, by - 2], nm = [32, by + 4 - up * 10], nt = [36 + up * 2, by - 18 - up * 12 + sway];
      AN.limb(c, [nb, nm, nt], 8.5, col);
      const [hx, hy] = nt;
      AN.ell(c, hx - 3, hy - 7, 2, 3.4, col, -0.3);
      const head = q => { q.ellipse(hx + 5, hy, 10, 6.5, 0.15 - up * 0.3, 0, TAU); };
      AN.blob(c, head, col);
      c.strokeStyle = AN.ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx + 10, hy + 4); c.quadraticCurveTo(hx + 13, hy + 6 + up * 2, hx + 15, hy + 3); c.stroke();
      if (up) { c.fillStyle = '#c0eb75'; c.beginPath(); c.arc(hx + 18, hy + 2, 2.2, 0, TAU); c.fill(); }
      AN.eye(c, hx + 3, hy - 1.5, 3.2, t, '#5e4220');
      c.strokeStyle = AN.ink; c.lineWidth = 1.1; c.beginPath(); c.moveTo(hx + 0.5, hy - 4.8); c.lineTo(hx + 6, hy - 4.2); c.stroke(); // sleepy lid
      AN.blush(c, hx + 7, hy + 2.5, 2.2);
      break;
    }
    case 'goat': {
      const by = -20 - bob, hoof = '#5a5a5a';
      const near = legs4(9, -9, by + 4, 16 + bob, 3.6, dk, col, hoof);
      AN.limb(c, [[-14, by - 3], [-17, by - 8 + Math.sin(t * 12) * 2]], 2.4, col);   // flicking tail
      const body = q => q.ellipse(0, by, 15, 9, 0, 0, TAU);
      AN.blob(c, body, col); AN.cel(c, body, dk, by + 3);
      near();
      const ch = opts.charge ? 1 : 0;
      const [hx, hy] = [16 + ch * 3, by - 9 + ch * 9 + Math.sin(t * 5) * 0.8];
      AN.limb(c, [[11, by - 3], [hx - 2, hy + 2]], 6, col);
      for (const ox of [-2, 1]) AN.limb(c, [[hx - 3 + ox, hy - 5], [hx - 8 + ox, hy - 10 - ch * 2], [hx - 13 + ox, hy - 7 - ch * 3]], 2.2, '#8a7f72');  // horns
      AN.ell(c, hx - 6, hy - 1, 4, 1.8, col, 0.5);                                      // floppy ear
      const head = q => { q.ellipse(hx + 2, hy, 6.5, 5.5, 0.3 + ch * 0.4, 0, TAU); };
      AN.blob(c, head, col);
      AN.ell(c, hx + 7, hy + 3 + ch * 1.5, 2.6, 2, '#f2b8c0');
      AN.limb(c, [[hx + 3, hy + 5], [hx + 3, hy + 9]], 2.2, '#dedede');                 // beard
      AN.eye(c, hx + 1, hy - 1, 2.6, t, '#8a6a2a', ch);
      AN.blush(c, hx + 4.5, hy + 2.2, 1.6);
      break;
    }
    case 'penguin': {
      const wob = Math.sin(t * 14) * 0.06;
      c.rotate(wob);
      for (const sd of [-1, 1]) AN.limb(c, [[-14, -4 + sd], [-22, -2 + sd * 2]], 3, '#ffa94d');       // feet
      const body = q => q.ellipse(0, -9, 20, 9.5, 0, 0, TAU);
      AN.blob(c, body, col);
      c.save(); c.beginPath(); body(c); c.clip(); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(2, -2, 18, 6, 0, 0, TAU); c.fill(); c.restore();
      AN.limb(c, [[0, -12], [-8, -18 + Math.sin(t * 18) * 3]], 3.6, col);                     // flipper
      const head = q => q.ellipse(19, -12, 8.5, 8, 0, 0, TAU);
      AN.blob(c, head, col);
      c.beginPath(); c.ellipse(22, -10, 5, 5, 0, 0, TAU); c.fillStyle = '#fff'; c.fill();
      AN.blob(c, q => { q.moveTo(26, -12); q.lineTo(33, -9.5); q.lineTo(26, -7.5); q.closePath(); }, '#ffa94d');
      AN.eye(c, 22, -12, 2.6, t, '#2a3a6a');
      AN.blush(c, 24.5, -7.5, 1.6);
      break;
    }
  }
  c.restore();
}

// Pitch NPCs reuse the blocky player avatar with their own outfits.
const NPC_LOOKS = {
  vendor:  { kit: '#f59f00', kit2: '#7a2e8e', skin: '#5a3825', hat: 'headwrap' },
  invader: { kit: '#ffffff', kit2: '#e8433a', skin: '#8d5a3b', hat: 'headband' },
};
function drawNPC(c, kind, x, y, s, face, t, moving, opts = {}) {
  const L = NPC_LOOKS[kind];
  drawCharacter(c, {
    look: kind, role: 'sidekick', kit: L.kit, kit2: L.kit2, skin: L.skin, hat: L.hat, number: '',
    face, anim: t, moving, expr: opts.expr || 'happy', tint: null, lying: !!opts.down, lyingDir: 1, armsUp: !!opts.armsUp,
  }, x, y, s);
  if (kind === 'vendor' && !opts.down) { // a tray of snacks on her head
    c.save(); c.translate(x, y - 76 * s); c.scale(s, s);
    c.fillStyle = '#c8a165'; rrect(c, -18, -3, 36, 6, 2); c.fill(); c.strokeStyle = RB_EDGE; c.lineWidth = 1.2; c.stroke();
    drawEmoji(c, '🍢', -8, -10, 16); drawEmoji(c, '🍩', 8, -10, 15);
    c.restore();
  }
}
