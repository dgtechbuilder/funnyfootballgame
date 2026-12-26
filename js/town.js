// ============================================================================
//  TOWN AND TRAFFIC: the road along the far touchline, the small town behind it,
//  and the cars and buses that a ball can be bounced off.
//
//  From the pitch outwards: a low rail in the stadium's wall colour at the touchline
//  (it stops players, the ball rolls under it), two lanes of traffic, the sponsor
//  boards (the ball bounces off these when no vehicle is in the way), then the town.
//  Tunables: MECH.traffic in js/config.js. With it off, the boards stand on the
//  touchline as a plain wall and nothing drives past.
//
//  The look of each town (houses, trees, colours, vehicles) is `town` on the stadium
//  in js/data.js. Everything is drawn as flat vector shapes so it stays sharp.
// ============================================================================

const ROAD = {
  near: -14, far: -164,   // the tarmac, from the touchline side to the town side
  lanes: [-52, -122],     // middle of the near and far lane
  back: -172,             // sponsor boards: the far limit for the ball
  boardH: 34, railH: 30,
  halfW: 28,              // half the width of every vehicle
  end: 950,               // the road and town run this far past each end of the pitch
  shops: -212,            // front of the houses
};

const VEHICLES = {
  car:    { name: 'car',     len: 122, h: 50, hood: 0.27, tail: 0.17 },
  taxi:   { name: 'taxi',    len: 122, h: 50, hood: 0.27, tail: 0.17 },
  pickup: { name: 'pickup',  len: 136, h: 54, hood: 0.24, tail: 0.44 },
  van:    { name: 'minibus', len: 150, h: 70, hood: 0.1,  tail: 0 },
  bus:    { name: 'bus',     len: 240, h: 92, hood: 0,    tail: 0 },
};

function roadOpen() { return MECH.traffic.enabled; }

// ---------------------------------------------------------------------------
//  Traffic
// ---------------------------------------------------------------------------
function makeVehicle(lane, x) {
  const T = M.stadium.town, kind = pick(T.traffic), V = VEHICLES[kind], dir = (lane === 0) === !T.keepLeft ? 1 : -1;
  const livery = kind === 'van' ? T.van : kind === 'taxi' ? T.taxi : kind === 'bus' ? T.bus : null;
  const speed = rand(MECH.traffic.minSpeed, MECH.traffic.maxSpeed) * (kind === 'bus' ? 0.85 : 1);
  return {
    kind, len: V.len, h: V.h, lane, dir, y: ROAD.lanes[lane], x: x == null ? (dir > 0 ? -ROAD.end : FW + ROAD.end) : x,
    vx: speed * dir, cruise: speed, col: livery ? livery[0] : pick(['#d94841', '#3b82c4', '#f1f3f5', '#495057', '#2b8a3e', '#e8a33d']), stripe: livery ? livery[1] : null,
    ad: pick(SPONSORS), hit: 0, honkCD: 0,
  };
}
function buildTraffic() {
  const tr = M.traffic = { cars: [], next: [0, 0], aim: null };
  if (!roadOpen()) return;
  for (const lane of [0, 1]) { // the road is already busy at kick-off
    for (let x = -ROAD.end + rand(0, 400); x < FW + ROAD.end; x += rand(520, 950)) tr.cars.push(makeVehicle(lane, x));
    tr.next[lane] = rand(1, 2.5);
  }
}
function updateTraffic(dt) {
  const tr = M.traffic, C = MECH.traffic;
  if (!roadOpen()) return;
  for (const v of tr.cars) {
    // don't drive into the one in front: match its speed when close
    let sp = v.cruise;
    for (const o of tr.cars) {
      if (o === v || o.lane !== v.lane) continue;
      const gap = (o.x - v.x) * v.dir - (o.len + v.len) / 2;
      if ((o.x - v.x) * v.dir > 0 && gap < 110) sp = Math.min(sp, Math.abs(o.vx) * clamp(gap / 60, 0.6, 1));
    }
    v.vx += (sp * v.dir - v.vx) * Math.min(1, dt * 5);
    v.x += v.vx * dt;
    v.hit = Math.max(0, v.hit - dt); v.honkCD -= dt;
  }
  tr.cars = tr.cars.filter(v => v.dir > 0 ? v.x < FW + ROAD.end + 150 : v.x > -ROAD.end - 150);
  for (const lane of [0, 1]) {
    tr.next[lane] -= dt;
    if (tr.next[lane] > 0) continue;
    const v = makeVehicle(lane);
    if (tr.cars.some(o => o.lane === lane && Math.abs(o.x - v.x) < (o.len + v.len) / 2 + 60)) { tr.next[lane] = 0.4; continue; }
    tr.cars.push(v); tr.next[lane] = rand(C.minGap, C.maxGap);
  }
}

// Bank route off the far side: the first vehicle that will be in the way when the ball gets there, or else the
// boards behind the road. `speedFor(path)` is the speed the pass will be hit at.
function farSideRoute(sx, sy, tx, ty, e, speedFor) {
  if (!roadOpen()) return bankRoute(sx, sy, tx, ty, true, e);
  const k = 1.05 * M.stadium.ballFric;
  for (let lane = 0; lane < ROAD.lanes.length; lane++) {
    const r = bankRoute(sx, sy, tx, ty, true, e, ROAD.lanes[lane] + ROAD.halfW + BALL_R);
    if (!r) continue;
    const left = 1 - Math.hypot(r.hx - sx, r.hy - sy) * k / speedFor(r.path); // share of its speed left on arrival
    if (left <= 0.05) continue;
    const t = -Math.log(left) / k;
    r.v = M.traffic.cars.find(v => v.lane === lane && Math.abs(v.x + v.vx * t - r.hx) < v.len / 2 - 4);
    if (r.v) return r;
  }
  return bankRoute(sx, sy, tx, ty, true, e, ROAD.back + BALL_R);
}

// The ball is over the touchline on the road side: vehicles, boards, and the slope that rolls it back into play.
// Called after the ball has moved, in place of the normal wall checks.
function updateRoadBall(b, dt) {
  const R = BALL_R, sx = b.x - b.vx * dt, sy = b.y - b.vy * dt, sz = b.z - b.vz * dt;
  b.roadT = (b.roadT || 0) + dt;
  if (b.hopT > 0) { b.hopT -= dt; if (b.hopT <= 0) b.hopV = null; }
  // walk along this step's path so a hard shot can't skip through a car on a slow device
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - sx, b.y - sy) / 10)), ex = b.x, ey = b.y, ez = b.z;
  for (let i = 1; i <= n; i++) {
    const x = lerp(sx, ex, i / n), y = lerp(sy, ey, i / n), z = Math.max(0, lerp(sz, ez, i / n));
    const v = M.traffic.cars.find(q => q !== b.hopV && Math.abs(x - q.x) < q.len / 2 + R && Math.abs(y - q.y) < ROAD.halfW + R && z < q.h);
    if (!v) continue;
    b.x = x; b.y = y; b.z = z;
    hitVehicle(b, v, lerp(sy, ey, (i - 1) / n), lerp(sz, ez, (i - 1) / n));
    break;
  }
  if (b.y < ROAD.back + R) {
    b.y = ROAD.back + R;
    if (b.vy < 0) { if (!bankReturn(b)) b.vy = -b.vy * sideBounce(b); wallBallFx(b); }
  }
  if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.72; }
  if (b.x > FW - R) { b.x = FW - R; b.vx = -Math.abs(b.vx) * 0.72; }
  // the road slopes down to the pitch, more and more insistently, so the ball never stays out there
  if (!(b.bank && !b.bank.hit && b.roadT < 1.2) && b.vy > -250 && b.vy < 160 + 200 * b.roadT) b.vy += (500 + 500 * b.roadT) * dt;
}
// first bounce of a planned wall pass or bank pass: send it to the spot it was aimed at. True if it was one.
function bankReturn(b, v) {
  if (!b.bank || b.bank.hit) return false;
  const sp = Math.hypot(b.vx, b.vy) * sideBounce(b, v), dx = b.bank.tx - b.x, dy = b.bank.ty - b.y, d = Math.hypot(dx, dy) || 1;
  b.vx = dx / d * sp; b.vy = dy / d * sp;
  return true;
}
function hitVehicle(b, v, py, pz) {
  const C = MECH.traffic, sp = Math.hypot(b.vx, b.vy, b.vz);
  if (pz >= v.h - 6 && b.vz < 0) { // lands on the roof: bounces along with the traffic
    b.z = v.h; b.vz = Math.max(160, -b.vz * 0.6); b.vx += v.vx * 0.3; b.vy += 120;
  } else if (py >= v.y + ROAD.halfW + BALL_R - 1) { // the side facing the pitch
    b.y = v.y + ROAD.halfW + BALL_R;
    if (!bankReturn(b, v)) { b.vy = Math.max(240, -b.vy * C.bounce); b.vx += v.vx * C.carry; }
  } else if (py <= v.y - ROAD.halfW - BALL_R + 1) { // from behind, on its way back: hop over the roof
    b.vz = Math.max(b.vz, 420); b.z = Math.max(b.z, v.h * 0.6); b.hopV = v; b.hopT = 0.7;
  } else { // hit by the front (or runs into the back): knocked on and back towards the pitch
    b.vx = v.vx * 1.25; b.vy = Math.max(b.vy, 330); b.vz = Math.max(b.vz, 230); b.hopV = v; b.hopT = 0.5; b.bank = null;
  }
  b.offV = VEHICLES[v.kind].name;
  if (v.hit <= 0 && sp > 200) {
    SFX.thud(); burst(b.x, b.y, b.z + 14, 7, ['#ffffff', '#ffe066', v.col], 240, 'spark', 4, 0.35, 0);
    if (sp > 600) shake(4);
    if (v.honkCD <= 0) { v.honkCD = 1.5; SFX.horn(v.kind === 'bus'); floatText(v.x, v.y, v.h + 34, pick(['BEEP BEEP!', 'HOOOT!', 'MY PAINT!', 'WHO WILL PAY?!']), '#ffe066', 20); }
  }
  v.hit = 0.45;
}

// ---------------------------------------------------------------------------
//  Drawing: town, road, boards (backdrop), then rail and vehicles (sorted with the players)
// ---------------------------------------------------------------------------
// a solid box with its near face at y1; only the faces the camera can see
function box3(c, x0, x1, y0, y1, z0, z1, col, top = shade(col, 0.18)) {
  if (x0 > CX || x1 < CX) { const x = x0 > CX ? x0 : x1; quad(c, [P3(x, y0, z0), P3(x, y1, z0), P3(x, y1, z1), P3(x, y0, z1)], shade(col, -0.28)); }
  quad(c, [P3(x0, y0, z1), P3(x1, y0, z1), P3(x1, y1, z1), P3(x0, y1, z1)], top);
  face(c, x0, x1, y1, z0, z1, col);
}
// an upright rectangle facing the camera
function face(c, x0, x1, y, z0, z1, col) {
  const k = KZ(y), top = PY(y, z1);
  c.fillStyle = col; c.fillRect(PX(x0, y), top, (x1 - x0) * k, PY(y, z0) - top);
}
function onScreen(x0, x1, y) { return PX(x1, y) > -60 && PX(x0, y) < VW + 60; }

let _town = null; // the current stadium's houses and trees (same every time: seeded by the stadium's name)
function townData(S) {
  if (_town && _town.id === S.id) return _town;
  let seed = 7; for (const ch of S.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const T = S.town, houses = [], trees = [], hills = [], from = -ROAD.end - 300, to = FW + ROAD.end + 300;
  const any = a => a[Math.floor(rnd() * a.length)];
  let sign = Math.floor(rnd() * SHOP_SIGNS.length), last = null;
  for (let x = from; x < to;) {
    const w = 105 + rnd() * 90, h = T.minH + rnd() * (T.maxH - T.minH), shop = rnd() < 0.7;
    let col = any(T.walls); if (col === last) col = any(T.walls); last = col;
    houses.push({ x, w, h, col, roof: any(T.roofs), rcol: any(T.roofCols), sign: shop ? SHOP_SIGNS[sign++ % SHOP_SIGNS.length] : null,
      awn: any(['#d94841', '#2f7fc1', '#2b8a3e', '#e8a33d']), door: rnd() < 0.5 ? 0.12 : 0.66, lit: [rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd()].map(v => v < 0.65) });
    x += w + (rnd() < 0.35 ? 26 + rnd() * 30 : 3);
  }
  for (let x = from; x < to; x += 210 + rnd() * 260) trees.push({ x, y: ROAD.back - 22, s: 0.8 + rnd() * 0.35 });
  for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) // a few trees on the open ground behind each goal
    trees.push({ x: sd < 0 ? -GOAL_D - 130 - rnd() * 260 : FW + GOAL_D + 130 + rnd() * 260, y: 40 + i * 165 + rnd() * 60, s: 0.9 + rnd() * 0.5 });
  trees.sort((a, b) => a.y - b.y);
  for (let x = from - 400; x < to + 400; x += 170) hills.push({ x: x + rnd() * 60, z: 95 + rnd() * 85 });
  return (_town = { id: S.id, houses, trees, hills });
}

function drawTown(c) {
  const S = M.stadium, T = S.town, D = townData(S), detail = Perf.q.town, xa = -ROAD.end - 700, xb = FW + ROAD.end + 700;
  // far skyline, then the ground everything stands on
  c.fillStyle = T.skyline; c.beginPath(); c.moveTo(...P3(D.hills[0].x, -400, 0));
  D.hills.forEach((h, i) => { if (T.blocks && i) c.lineTo(...P3(h.x, -400, D.hills[i - 1].z)); c.lineTo(...P3(h.x, -400, h.z)); });
  c.lineTo(...P3(D.hills[D.hills.length - 1].x, -400, 0)); c.fill();
  quad(c, [P3(xa, -400), P3(xb, -400), P3(xb, FH + 420), P3(xa, FH + 420)], T.ground);
  for (const h of D.houses) if (onScreen(h.x - 10, h.x + h.w + 10, ROAD.shops)) drawHouse(c, S, h, detail);
  // pavements, tarmac, lane markings
  const strip = (y0, y1, col) => quad(c, [P3(xa, y0), P3(xb, y0), P3(xb, y1), P3(xa, y1)], col);
  strip(ROAD.shops, ROAD.far, T.pavement); strip(ROAD.far, ROAD.near, T.road); strip(ROAD.near, 0, T.pavement);
  strip(ROAD.near - 5, ROAD.near - 2, T.lines);
  c.fillStyle = T.lines; c.beginPath();
  const mid = (ROAD.lanes[0] + ROAD.lanes[1]) / 2;
  for (let x = -ROAD.end; x < FW + ROAD.end; x += 90) {
    if (!onScreen(x, x + 46, mid)) continue;
    const p = [P3(x, mid - 3), P3(x + 46, mid - 3), P3(x + 46, mid + 3), P3(x, mid + 3)];
    c.moveTo(...p[0]); c.lineTo(...p[1]); c.lineTo(...p[2]); c.lineTo(...p[3]); c.closePath();
  }
  c.fill();
  for (const t of D.trees) if (t.y < 0 && onScreen(t.x - 60, t.x + 60, t.y)) drawTree(c, T, t);
  // street lights
  for (let x = -ROAD.end + 60; x < FW + ROAD.end; x += 420) {
    if (!onScreen(x - 40, x + 40, ROAD.back)) continue;
    face(c, x - 2.5, x + 2.5, ROAD.back - 8, 0, 128, '#5c6470'); face(c, x - 2.5, x + 30, ROAD.back - 8, 124, 129, '#5c6470');
    face(c, x + 16, x + 34, ROAD.back - 8, 118, 125, S.night ? '#fff3b0' : '#dfe4ea');
    if (S.night && detail < 3) circle(c, PX(x + 25, ROAD.back - 8), PY(ROAD.back - 8, 119), 26 * CZ, 'rgba(255,236,150,0.16)');
  }
}
// trees behind the goals stand in front of the run-off grass
function drawSideTrees(c) {
  const T = M.stadium.town;
  for (const t of townData(M.stadium).trees) if (t.y > 0 && onScreen(t.x - 70, t.x + 70, t.y)) drawTree(c, T, t);
}

function drawHouse(c, S, h, detail) {
  const y = ROAD.shops, back = y - 90, x0 = h.x, x1 = h.x + h.w, night = S.night, col = night ? shade(h.col, -0.3) : h.col, rcol = night ? shade(h.rcol, -0.25) : h.rcol;
  box3(c, x0, x1, back, y, 0, h.h, col, h.roof === 'flat' || h.roof === 'fort' ? shade(col, -0.12) : rcol);
  if (h.roof === 'tin') { // sloping roof, hanging a little over the front
    const f = [P3(x0 - 6, y + 10, h.h - 6), P3(x1 + 6, y + 10, h.h - 6), P3(x1 + 2, back + 40, h.h + 34), P3(x0 - 2, back + 40, h.h + 34)];
    quad(c, f, rcol);
    if (detail < 2) { c.strokeStyle = shade(rcol, -0.2); c.lineWidth = Math.max(0.7, CZ); c.beginPath(); for (let i = 1; i < 9; i++) { const u = i / 9; c.moveTo(lerp(f[0][0], f[1][0], u), f[0][1]); c.lineTo(lerp(f[3][0], f[2][0], u), f[3][1]); } c.stroke(); }
    face(c, x0 - 6, x1 + 6, y + 10, h.h - 10, h.h - 6, shade(rcol, -0.3));
  } else if (h.roof === 'dome') {
    const k = KZ(y), r = Math.min(h.w * 0.36, 48);
    c.fillStyle = rcol; c.beginPath(); c.ellipse(PX(x0 + h.w / 2, y - 30), PY(y - 30, h.h - 2), r * k, r * 0.95 * k, 0, Math.PI, TAU); c.fill();
  } else if (h.roof === 'fort') { // crenellated mud-brick
    for (let x = x0; x < x1 - 6; x += 22) face(c, x, Math.min(x1, x + 12), y, h.h, h.h + 10, col);
  } else {
    face(c, x0 - 2, x1 + 2, y, h.h - 3, h.h + 5, shade(col, -0.2)); // parapet
    if (detail < 3) { box3(c, x0 + h.w * 0.62, x0 + h.w * 0.62 + 26, y - 60, y - 36, h.h + 5, h.h + 34, '#2d3b45'); } // water tank
  }
  // upstairs windows
  const lit = night ? '#ffdf80' : '#cfe8f5', dark = night ? '#1b2440' : '#5d7f93', n = Math.max(2, Math.floor(h.w / 44)), step = h.w / n;
  let k = 0;
  for (let z = 78; z + 26 < h.h - 8; z += 46) for (let i = 0; i < n; i++) face(c, x0 + step * (i + 0.5) - 9, x0 + step * (i + 0.5) + 9, y, z, z + 24, h.lit[k++ % 8] ? lit : dark);
  // ground floor: door, shop window, awning and sign
  const dx = x0 + h.w * h.door;
  face(c, dx, dx + 22, y, 0, 42, shade(col, -0.55));
  const wx = h.door < 0.5 ? x0 + h.w * 0.12 + 32 : x0 + 12, ww = h.w * 0.88 - 48;
  if (ww > 14) face(c, wx, wx + ww, y, 14, 40, night ? '#ffe9a8' : '#bfe0ee');
  if (h.sign) {
    quad(c, [P3(x0 + 4, y, 54), P3(x1 - 4, y, 54), P3(x1 - 2, y + 20, 43), P3(x0 + 2, y + 20, 43)], h.awn);
    face(c, x0 + 6, x1 - 6, y, 54, 74, '#1f2933');
    if (detail < 3) text(c, h.sign, PX(x0 + h.w / 2, y), PY(y, 63), Math.min(15, (h.w - 18) / (h.sign.length * 0.56)) * KZ(y), '#fff', 'center', null);
  }
}

function drawTree(c, T, t) {
  const k = KZ(t.y) * t.s, x = PX(t.x, t.y), y = PY(t.y), night = M.stadium.night, leaf = night ? shade(T.leaf, -0.35) : T.leaf, trunk = night ? '#3a2a1c' : '#6b4a2b';
  ellipse(c, x, y, 26 * k, 8 * k, 'rgba(0,0,0,0.18)');
  c.fillStyle = trunk; c.fillRect(x - 3.5 * k, y - 74 * k, 7 * k, 74 * k);
  if (T.tree === 'pine') {
    for (let i = 0; i < 3; i++) { const w = (36 - i * 8) * k, by = y - (24 + i * 26) * k; c.fillStyle = i === 2 ? '#ffffff' : leaf; c.beginPath(); c.moveTo(x - w, by); c.lineTo(x, by - 40 * k); c.lineTo(x + w, by); c.fill(); }
  } else if (T.tree === 'palm') {
    c.strokeStyle = leaf; c.lineWidth = 6 * k; c.lineCap = 'round'; c.beginPath();
    for (const [dx, dy] of [[-42, 8], [-34, -16], [-12, -28], [14, -28], [35, -15], [42, 9]]) { c.moveTo(x, y - 74 * k); c.quadraticCurveTo(x + dx * 0.55 * k, y - (92 - dy * 0.4) * k, x + dx * k, y - (74 - dy) * k); }
    c.stroke(); c.lineCap = 'butt';
  } else if (T.tree === 'antenna') {
    circle(c, x, y - 80 * k, 13 * k, shade(T.leaf, -0.2)); circle(c, x, y - 80 * k, 6 * k, T.leaf);
  } else if (T.tree === 'acacia') {
    ellipse(c, x, y - 76 * k, 50 * k, 13 * k, shade(leaf, -0.18)); ellipse(c, x - 5 * k, y - 82 * k, 40 * k, 9 * k, leaf);
  } else {
    circle(c, x - 15 * k, y - 72 * k, 21 * k, shade(leaf, -0.18)); circle(c, x + 15 * k, y - 74 * k, 20 * k, shade(leaf, -0.1)); circle(c, x, y - 88 * k, 23 * k, leaf);
  }
}

// sponsor boards: behind the road, or on the touchline when there is no traffic
function drawBoards(c) {
  const S = M.stadium, y = roadOpen() ? ROAD.back : 0, h = roadOpen() ? ROAD.boardH : WALL_H, xa = roadOpen() ? -ROAD.end - 300 : -GOAL_D - 40, xb = FW - xa;
  face(c, xa, xb, y, 0, h, S.wallDark); face(c, xa, xb, y, h - 5, h, S.wall);
  const sw = FW / 6;
  for (let i = -3; i < 9; i++) {
    const cx = sw * (i + 0.5);
    if (cx < xa + 100 || cx > xb - 100 || !onScreen(cx - 170, cx + 170, y)) continue;
    text(c, SPONSORS[(i + 12 + Math.floor(M.time / 6)) % SPONSORS.length], PX(cx, y), PY(y, h * 0.42), 24 * KZ(y), i % 2 ? '#ffffff' : S.wall, 'center', 'rgba(0,0,0,0.5)', 3);
  }
}
// the touchline rail: players stop at it, the ball goes underneath
function drawRail(c) {
  const S = M.stadium, xa = -GOAL_D - 40, xb = FW + GOAL_D + 40;
  for (let x = xa; x <= xb; x += (xb - xa) / 18) if (onScreen(x, x, 0)) face(c, x - 3, x + 3, 0, 0, ROAD.railH, S.wallDark);
  face(c, xa, xb, 0, ROAD.railH - 7, ROAD.railH, S.wallDark); face(c, xa, xb, 0, ROAD.railH - 3, ROAD.railH + 1, S.wall);
}

function drawVehicle(c, v) {
  const T = M.stadium.town, V = VEHICLES[v.kind], hw = ROAD.halfW, y0 = v.y - hw, y1 = v.y + hw, x0 = v.x - v.len / 2, x1 = v.x + v.len / 2, night = M.stadium.night;
  if (!onScreen(x0, x1, v.y)) return;
  const lift = (T.hover ? 9 + Math.sin(M.time * 5 + v.cruise) * 2 : 0) + Math.abs(Math.sin(v.hit * 21)) * v.hit * 16;
  // x at a share of the length measured from the front bumper
  const X = f => v.dir > 0 ? x1 - v.len * f : x0 + v.len * f;
  const span = (f0, f1) => [Math.min(X(f0), X(f1)), Math.max(X(f0), X(f1))];
  const glass = night ? '#ffe9a8' : '#bfe3f2', dark = '#23272e', low = v.kind === 'bus' ? 34 : v.kind === 'van' ? 36 : 30, base = 9 + lift;
  quad(c, [P3(x0 - 4, y0), P3(x1 + 4, y0), P3(x1 + 4, y1 + 6), P3(x0 - 4, y1 + 6)], 'rgba(0,0,0,0.3)');
  if (night) quad(c, [P3(X(0), y0 + 8), P3(X(0) + v.dir * 130, y0 - 6), P3(X(0) + v.dir * 130, y1 + 6), P3(X(0), y1 - 8)], 'rgba(255,240,170,0.16)');
  box3(c, x0, x1, y0, y1, base, low + lift, v.col);
  const [a, b] = span(V.hood, 1 - V.tail);
  box3(c, a, b, y0 + 3, y1 - (v.kind === 'bus' || v.kind === 'van' ? 0 : 3), low + lift, v.h + lift, v.col);
  // windows along the side, with pillars between them
  const n = v.kind === 'bus' ? 6 : v.kind === 'van' ? 4 : v.kind === 'pickup' ? 1 : 2, yf = v.kind === 'bus' || v.kind === 'van' ? y1 : y1 - 3, w = (b - a - 8) / n, zt = v.h - (v.kind === 'bus' ? 16 : 6);
  for (let i = 0; i < n; i++) face(c, a + 5 + w * i, a + 3 + w * (i + 1), yf, low + (v.kind === 'bus' ? 14 : 3) + lift, zt + lift, glass);
  if (v.stripe) {
    face(c, x0, x1, y1, low - 11 + lift, low - 4 + lift, v.stripe);
    if (v.kind === 'van') face(c, x0, x1, y1, low - 20 + lift, low - 15 + lift, v.stripe);
  }
  if (v.kind === 'taxi') box3(c, v.x - 11, v.x + 11, v.y - 6, v.y + 6, v.h + lift, v.h + 9 + lift, '#ffe066');
  // painted advert: only when the scene runs at full sharpness (scaled-down scenes draw their words on top of the players)
  if (v.kind === 'bus' && !Scene.on) textNow(c, v.ad, PX(v.x, y1), PY(y1, low + 6 + lift), 13 * KZ(y1), '#fff', 'center', 'rgba(0,0,0,0.55)', 2.5 * CZ);
  const [l0, l1] = span(0, 0.045), [t0, t1] = span(0.965, 1);
  face(c, l0, l1, y1, 20 + lift, 28 + lift, '#fff6c9'); face(c, t0, t1, y1, 20 + lift, 28 + lift, '#e03131');
  const k = KZ(y1);
  for (const f of [0.2, 0.8]) {
    const x = PX(X(f), y1), y = PY(y1, 11 + (T.hover ? lift - 6 : 0));
    if (T.hover) ellipse(c, x, y, 17 * k, 5 * k, '#7cf3ff');
    else { circle(c, x, y, 12 * k, dark); circle(c, x, y, 5 * k, '#adb5bd'); }
  }
  if (M.traffic.aim === v) { // the wall pass guide is pointing at this one
    c.strokeStyle = 'rgba(165,255,214,0.95)'; c.lineWidth = 3 * CZ;
    c.strokeRect(PX(x0 - 3, y1), PY(y1, v.h + 3 + lift), (v.len + 6) * k, (v.h - 4) * k);
  }
}
