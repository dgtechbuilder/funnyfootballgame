// ============================================================================
//  PENALTY SHOOTOUT: settles a match that ends level (Match Rules > If It's A Draw, and every cup tie).
//
//  Best of five each, then sudden death. Every kick is taken at the right-hand goal so the camera never
//  has to move. The kicker aims with the stick and uses the usual shot meter (green = perfect); the keeper
//  picks a side with the stick. The ball flies with the normal match physics (updateBall), so posts,
//  crossbar and net behave exactly as in open play. Tuning numbers: MECH.pens in js/config.js.
//
//  M.pens.stage: 'intro' -> 'ready' -> 'aim' -> 'run' -> 'flight' -> 'result' -> 'ready' ... -> full time
// ============================================================================

const PEN_X = FW - 180;     // the penalty spot painted on the pitch
const PEN_LINE = FW - 14;   // where the keeper stands

function startPens() {
  const b = M.ball;
  resetKickoff(0); // everybody up, ball free, hazards and projectiles gone
  M.hazards = []; M.projectiles = []; M.boxes = []; M.orb = null; M.hyper = null; M.notice = null; M.banner = null;
  if (M.chaos) { M.chaos.creatures = []; M.chaos.events = []; M.chaos.spits = []; }
  b.bank = null;
  M.phase = 'pens'; M.phaseT = 0; M.goalTeam = null;
  const first = Math.random() < 0.5 ? 0 : 1;
  M.pens = { stage: 'intro', t: 0, first, turn: first, kicks: [[], []], kicker: null, keeper: null, aim: 0, shot: null, sudden: false };
  M.teams.forEach((T, i) => {
    T.items = [];
    [...T.players, T.keeper].forEach((p, k) => {
      for (const f in p.fx) p.fx[f] = 0;
      p.hasOrb = false; p.antic = null; p.stretch = 0; p.oneTimer = 0; p.tCharging = false; p.bubble = null; p.z = p.vz = 0;
      // the two teams wait in a line each: left team on the far side, right team on the near side
      p.penHome = { x: FW - 410 - k * 62, y: i ? FH * 0.74 : FH * 0.26 };
      p.x = p.penHome.x; p.y = p.penHome.y; p.face = 0;
    });
  });
  penBallOnSpot();
  SFX.whistle(true); flash(0.6, '#ffd84a'); excite(1);
  M.bigText = { str: 'PENALTIES!', sub: `Best of ${MECH.pens.kicks}. ${M.teams[first].cap.short} kicks first!`, t: 0, life: 2.6, color: '#ffd84a' };
  say(COMMENTARY.pens, {}, 3);
}

function penBallOnSpot() {
  Object.assign(M.ball, { x: PEN_X, y: FH / 2, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, owner: null, shot: null, super: null, trail: [], offV: null, hopV: null, hopT: 0, roadT: 0 });
}

// goals scored by team i in the shootout
function penScore(i) { return M.pens.kicks[i].filter(Boolean).length; }

// The winning team once the shootout is decided, else null. During the first five kicks a team wins as soon as
// the other can't catch up; after that, whoever is ahead when both have kicked the same number of times.
function penWinner() {
  const n = MECH.pens.kicks, [a, b] = M.pens.kicks.map(k => k.length), sa = penScore(0), sb = penScore(1);
  if (a >= n && b >= n) return a === b && sa !== sb ? M.teams[sa > sb ? 0 : 1] : null;
  if (sa > sb + Math.max(0, n - b)) return M.teams[0];
  if (sb > sa + Math.max(0, n - a)) return M.teams[1];
  return null;
}

// hand a player to a human for this kick (team-mates sharing a side take turns), or to the CPU
function penControl(p, T, i) {
  for (const h of T.humans) { if (h.player) h.player.human = null; h.player = null; }
  p.human = null;
  if (!T.humans.length) return;
  const h = T.humans[i % T.humans.length];
  p.human = h.dev; p.humanH = h; h.player = p;
}

function penNextKick() {
  const P = M.pens, T = M.teams[P.turn], O = other(T), i = P.kicks[P.turn].length;
  const order = [...T.players, T.keeper]; // captain first, the keeper has to take the fifth
  for (const p of M.all) { p.state = 'normal'; p.stateT = 0; p.vx = p.vy = 0; p.expr = 'normal'; p.celebrate = p.armsUp = false; p.charging = false; p.abilityCD = 99; }
  P.stage = 'ready'; P.t = 0; P.aim = 0; P.shot = null;
  P.kicker = order[i % order.length]; P.keeper = O.keeper;
  penControl(P.kicker, T, i); penControl(P.keeper, O, i);
  penBallOnSpot();
  if (!P.sudden && P.kicks.every(k => k.length >= MECH.pens.kicks)) {
    P.sudden = true; SFX.whistle();
    M.bigText = { str: 'SUDDEN DEATH!', sub: 'Score and hope they miss!', t: 0, life: 1.8, color: '#ff8787' };
    say(COMMENTARY.penSudden, {}, 3);
  }
}

function updatePens(dt) { // dt is real time; the kick itself runs in slow motion
  const P = M.pens, C = MECH.pens;
  P.t += dt;
  const slow = P.stage === 'flight' ? C.slowScale : 1;
  M.slowmo += (slow - M.slowmo) * Math.min(1, dt * (slow < 1 ? 40 : 6));
  const sdt = dt * M.slowmo, k = P.keeper, p = P.kicker;

  for (const q of M.all) {
    if (q !== p && q !== k && q.state === 'normal') { // everybody else waits in line (and jogs back to it after a kick)
      moveToward(q, q.penHome.x, q.penHome.y, sdt, 300);
      const going = Math.hypot(q.vx, q.vy) > 40;
      q.face = going ? Math.atan2(q.vy, q.vx) : 0;
    }
  }

  switch (P.stage) {
    case 'intro':
      if (P.t > 2.6) penNextKick();
      break;

    case 'ready': { // kicker walks to the ball, keeper to the line
      moveToward(p, PEN_X - 62, FH / 2, dt, 560); moveToward(k, PEN_LINE, FH / 2, dt, 640);
      p.face = 0; k.face = Math.PI;
      const there = dist(p.x, p.y, PEN_X - 62, FH / 2) < 8 && dist(k.x, k.y, PEN_LINE, FH / 2) < 8;
      if ((there && P.t > 0.7) || P.t > 2.2) {
        p.x = PEN_X - 62; p.y = k.y = FH / 2; k.x = PEN_LINE; p.vx = p.vy = k.vx = k.vy = 0;
        P.stage = 'aim'; P.t = 0; SFX.whistle();
        P.cpu = p.human ? null : penCpuKick(p.team);
      }
      break;
    }

    case 'aim': {
      k.y = FH / 2 + Math.sin(M.time * 5) * 7; // bounces on the line, giving nothing away
      const dev = p.human && Input.devices[p.human];
      if (dev) {
        P.aim += (clamp(dev.my * 1.25, -1, 1) - P.aim) * Math.min(1, dt * 14);
        if (!p.charging && (dev.shoot.pressed || P.t > C.aimTime)) { p.charging = true; p.charge = 0; p.chargeT = 0; p.sweetT = -1; }
        else if (p.charging) {
          p.chargeT += dt; p.charge = Math.min(1, p.chargeT / MECH.charge.shotPerfectEnd);
          if (!dev.shoot.down || p.chargeT > C.maxHold) penRunUp(penQuality(p.chargeT));
        }
      } else if (P.t > P.cpu.wait) { P.aim = P.cpu.aim; penRunUp(P.cpu.quality); }
      break;
    }

    case 'run':
      p.vx = 230; p.vy = 0;
      if (p.x >= PEN_X - 26) penStrike();
      break;

    case 'flight':
      p.vx *= Math.exp(-6 * sdt);
      penKeeperMove(k, sdt);
      penBall(sdt);
      penJudge();
      break;

    case 'result': {
      p.vx *= Math.exp(-6 * sdt);
      if (P.held) { M.ball.x = k.x - 12; M.ball.y = k.y; M.ball.z = 22 + k.z; } else penBall(sdt);
      if (P.t > C.resultTime) {
        const w = penWinner();
        if (w) { P.winner = w; P.stage = 'done'; for (const T of M.teams) for (const h of T.humans) { if (h.player) h.player.human = null; h.player = null; } endMatch(); return; }
        P.turn = 1 - P.turn; P.held = false;
        penNextKick();
      }
      break;
    }
  }

  if (k && k.state === 'dive') {
    k.stateT -= sdt; k.vy *= Math.exp(-(P.stage === 'result' ? 5 : 0.6) * sdt);
    if (k.stateT <= 0) { k.state = 'down'; k.stateT = 0.5; }
  }
  for (const q of M.all) updatePlayer(q, sdt);
}

// how a human's hold of SHOOT turns into a strike
function penQuality(held) {
  const C = MECH.charge;
  return held < C.shotPerfectStart ? 'soft' : held <= C.shotPerfectEnd ? 'perfect' : 'wild';
}

// the CPU picks its spot before the run-up; better levels hit the corners and miss less
function penCpuKick(T) {
  const D = T.ai, r = Math.random();
  const side = Math.random() < 0.5 ? -1 : 1;
  const aim = Math.random() < 0.14 ? 0 : side * lerp(0.45, 1, clamp(D.aim + rand(-0.25, 0.25), 0, 1));
  const quality = r < 0.1 + D.acc * 0.45 ? 'perfect' : r > 0.84 + D.acc * 0.1 ? 'wild' : 'soft';
  return { aim, quality, wait: rand(0.9, 1.7) };
}

function penRunUp(quality) {
  const P = M.pens, p = P.kicker;
  P.stage = 'run'; P.t = 0; P.quality = quality;
  p.charging = false; p.charge = 0;
  if (!p.human) p.face = Math.atan2(P.aim * 120, 180); // a sharp-eyed keeper can read the CPU's body shape
}

function penStrike() {
  const P = M.pens, C = MECH.pens, p = P.kicker, k = P.keeper, b = M.ball, q = P.quality;
  const half = GOAL_W / 2;
  let ty = P.aim * C.reach[q], tz = q === 'perfect' ? rand(50, 76) : rand(14, 60), over = false;
  if (q === 'wild') { ty += rand(-C.wildSpread, C.wildSpread); over = Math.random() < C.overChance; }
  const T = C.flight[q], dx = FW + 4 - b.x, g = GRAV * M.stadium.grav;
  if (over) tz = BAR_Z + rand(60, 130);
  b.vx = dx / T; b.vy = ty / T; b.vz = tz / T + g * T / 2; b.z = 1; b.lastTouch = p;
  b.shot = { team: p.team, by: p, speed: b.vx, t: 0 };
  P.shot = { t: 0, over, ty: FH / 2 + ty, T, passed: false, onTarget: !over && Math.abs(ty) < half };
  P.stage = 'flight'; P.t = 0;
  p.kickAnim = 0.25; p.stats.shots++;
  M.slowmo = C.slowScale; shake(q === 'soft' ? 3 : 8);
  SFX.hit(q === 'soft' ? 0.6 : 1); SFX.whoosh(1);
  if (q === 'perfect') floatText(p.x, p.y, 100, 'PERFECT!', '#7CFC00', 26, 0.8);
  if (p.human) Input.rumble(p.human, 140, 0.5, 0.6);

  // CPU keeper: decides now whether it reads the kick
  if (!k.human) {
    const D = k.team.ai, off = P.shot.ty - k.y;
    const read = clamp((C.cpuRead + C.cpuReadSkill * D.keeper) * (q === 'perfect' ? C.perfectRead : 1), 0.05, 0.8);
    if (Math.random() < read) { if (Math.abs(off) > 24) penDive(k, Math.sign(off), Math.max(0, Math.abs(off) - 12) / T); }
    else penDive(k, Math.abs(off) > 60 && Math.random() < 0.3 ? Math.sign(off) * 0.01 : -Math.sign(off) || 1); // wrong way, or barely moves
  }
}

function penDive(k, dir, speed = MECH.pens.diveSpeed) {
  k.state = 'dive'; k.stateT = 0.5; k.lyingDir = dir > 0 ? 1 : -1; k.expr = 'grit';
  k.vy = clamp(dir, -1, 1) * Math.min(speed, MECH.pens.diveSpeed); k.vx = 0; k.vz = 150;
}

// a human keeper dives the moment the stick is pushed: hold it early to guess, or wait and react
function penKeeperMove(k) {
  const P = M.pens, dev = k.human && Input.devices[k.human];
  if (!dev || k.state !== 'normal' || P.shot.passed) return;
  if (Math.abs(dev.my) > 0.35) penDive(k, Math.sign(dev.my));
}

function penBall(dt) {
  const b = M.ball, S = M.pens.shot;
  S.t += dt;
  if (!S.over) { updateBall(dt, true); return; }
  // over the bar: no invisible wall above the goal line, it just keeps going
  b.vz -= GRAV * M.stadium.grav * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); b.rot += dt * 20;
  if (b.x > FW + GOAL_D + 25) b.vx = 0;
}

// goal, save or miss?
function penJudge() {
  const P = M.pens, S = P.shot, b = M.ball, k = P.keeper;
  if (!S.passed && !S.over && b.x >= k.x - 14) {
    S.passed = true;
    const gap = Math.abs(b.y - k.y), reach = MECH.pens.saveReach[k.state === 'dive' ? 'dive' : 'stand'] + BALL_R;
    if (S.onTarget && gap <= reach) { penResult('save', gap); return; }
  }
  const inMouth = b.y > GY0 && b.y < GY1 && b.z < BAR_Z;
  if (!S.over && b.x > FW + BALL_R * 0.6 && inMouth) penResult('goal');
  else if (S.over && b.x > FW + 30) penResult('over');
  else if (!S.over && b.vx < 0) penResult(b.shot ? 'wide' : 'post'); // the frame clears b.shot when it's hit hard
  else if (S.t > 1.5) penResult('wide');
}

function penResult(kind, gap = 0) {
  const P = M.pens, p = P.kicker, k = P.keeper, b = M.ball, T = p.team, goal = kind === 'goal';
  P.kicks[P.turn].push(goal);
  P.stage = 'result'; P.t = 0; P.held = false; b.shot = null;
  const winner = penWinner();
  if (goal) {
    SFX.netHit(1); SFX.cheer(1.2); excite(1.4); shake(12); flash(0.35);
    for (let i = 0; i < 34; i++) part({ x: FW + rand(-40, 60), y: FH / 2 + rand(-150, 150), z: rand(40, 140), vx: rand(-260, 260), vy: rand(-260, 260), vz: rand(200, 600), g: 500, life: rand(1, 2), max: 2, size: rand(5, 9), color: pick(['#ffd43b', '#ffffff', T.kit, T.kit2]), kind: 'confetti', rot: rand(0, TAU), vr: rand(-12, 12), drag: 1.5 });
    const w = pick(VOICE_LINES.goal); bubble(p, w, 1.5); VOX.say(p, w, 'goal', 0.1, true);
    p.expr = 'happy'; p.exprT = 3; p.armsUp = true; p.vz = 280;
    if (k.state === 'normal') { k.expr = 'hurt'; k.exprT = 3; }
  } else {
    if (kind === 'save') {
      k.stats.saves++;
      if (gap < 16 && P.quality !== 'perfect') { P.held = true; b.vx = b.vy = b.vz = 0; b.trail.length = 0; SFX.catchBall(1); }
      else { b.vx = -rand(260, 420); b.vy = (b.y < k.y ? -1 : 1) * rand(120, 320); b.vz = 260; SFX.parry(); }
      const w = pick(KEEPER_SAVE_WORDS); bubble(k, w, 1.5); VOX.say(k, w, 'save', 0.1, true);
      if (k.human) Input.rumble(k.human, 260, 0.8, 0.8);
      shake(9); SFX.cheer(0.9); excite(1.2);
    } else { SFX.crowdOoh(1); excite(0.8); k.expr = 'happy'; k.exprT = 3; }
    p.expr = 'hurt'; p.exprT = 3;
    const w = pick(VOICE_LINES.concede); VOX.say(p, w, 'sad', 0.8, true);
  }
  for (const q of M.all) if (q !== p && q !== k) { q.expr = (q.team === T) === goal ? 'happy' : 'hurt'; q.exprT = 1.5; if (q.expr === 'happy') q.vz = rand(180, 300); }
  const str = { goal: 'GOAL!', save: 'SAVED!', over: 'OVER THE BAR!', post: 'OFF THE FRAME!', wide: 'WIDE!' }[kind];
  M.bigText = { str, sub: winner ? `${winner.name} win the shootout!` : `${T.cap.short}: ${penScore(P.turn)} from ${P.kicks[P.turn].length}`, t: 0, life: 1.5, color: goal ? '#7CFC00' : '#ff8787' };
  say(COMMENTARY[{ goal: 'penGoal', save: 'penSave' }[kind] || 'penMiss'], { p: p.name, k: k.name }, 3);
}

// ---------------------------------------------------------------------------
//  Drawing
// ---------------------------------------------------------------------------
// on the pitch: where a human kicker is aiming. Hidden when the keeper is a human too, since they share the screen
function drawPensAim(c) {
  const P = M.pens;
  if (P.stage !== 'aim' || !P.kicker.human || P.keeper.human) return;
  const y = FH / 2 + P.aim * MECH.pens.reach.perfect, r = 17 * (1 + 0.1 * Math.sin(M.time * 9)) * KZ(y), x0 = PX(FW, y), y0 = PY(y, 58);
  c.save();
  c.setLineDash([9 * CZ, 8 * CZ]); c.lineDashOffset = -M.time * 80 * CZ; c.strokeStyle = 'rgba(255,224,102,0.75)'; c.lineWidth = 3 * CZ;
  c.beginPath(); c.moveTo(PX(PEN_X, FH / 2), PY(FH / 2, 8)); c.lineTo(x0, y0); c.stroke(); c.setLineDash([]);
  circle(c, x0, y0, r, 'rgba(255,224,102,0.25)', '#ffe066', 3 * CZ);
  c.beginPath(); c.moveTo(x0 - r * 1.5, y0); c.lineTo(x0 + r * 1.5, y0); c.moveTo(x0, y0 - r * 1.5); c.lineTo(x0, y0 + r * 1.5); c.stroke();
  c.restore();
}

// under the scoreboard: a row of kicks for each team (replaces the item slots during a shootout)
function drawPensRow(c, t, sd, x, y, w, h, u) {
  const P = M.pens, ks = P.kicks[t.side], n = MECH.pens.kicks;
  const from = ks.length > n || (P.sudden && P.kicks.some(k => k.length > n - 1)) ? Math.max(0, Math.max(P.kicks[0].length, P.kicks[1].length, n + (P.sudden ? 1 : 0)) - n) : 0;
  const pw = 206 * u, ph = 40 * u, px = sd < 0 ? x + 12 * u : x + w - 12 * u - pw, py = y + h + 6 * u;
  const on = P.kicker && P.kicker.team === t && P.stage !== 'done';
  c.fillStyle = 'rgba(8,10,28,0.88)'; rrect(c, px, py, pw, ph, 12 * u); c.fill();
  c.strokeStyle = on ? '#ffe066' : 'rgba(255,255,255,0.4)'; c.lineWidth = on ? 3 : 2; c.stroke();
  for (let i = 0; i < n; i++) {
    const r = ks[from + i], cx = px + (24 + i * 30) * u, cy = py + ph / 2, R = 10.5 * u;
    circle(c, cx, cy, R, r === true ? '#2f9e44' : r === false ? '#c92a2a' : 'rgba(255,255,255,0.12)', on && from + i === ks.length ? '#ffe066' : '#fff', 2 * u);
    c.strokeStyle = '#fff'; c.lineWidth = 3 * u; c.lineCap = 'round'; c.beginPath(); // tick or cross, not colour alone
    if (r === true) { c.moveTo(cx - R * 0.45, cy); c.lineTo(cx - R * 0.1, cy + R * 0.4); c.lineTo(cx + R * 0.5, cy - R * 0.4); }
    if (r === false) { c.moveTo(cx - R * 0.4, cy - R * 0.4); c.lineTo(cx + R * 0.4, cy + R * 0.4); c.moveTo(cx + R * 0.4, cy - R * 0.4); c.lineTo(cx - R * 0.4, cy + R * 0.4); }
    c.stroke();
  }
  text(c, String(penScore(t.side)), px + pw - 24 * u, py + ph * 0.54, 26 * u, '#ffe066', 'center', '#000', 4 * u);
}

// one line of instructions for each human in this kick, above the commentary
function drawPensHelp(c, u) {
  const P = M.pens;
  if (P.stage !== 'ready' && P.stage !== 'aim') return;
  const p = P.kicker, k = P.keeper, lines = [];
  const key = d => d === 'touch' ? 'SHOOT' : (Input.glyph(d, 'shoot') || actionLabel(d, 'shoot').split(' / ')[0]);
  const move = d => d === 'touch' ? 'Drag UP / DOWN' : 'UP / DOWN';
  if (p.human) lines.push([p.humanH, `${move(p.human)} to aim, hold ${key(p.human)}, let go in the GREEN`]);
  if (k.human) lines.push([k.humanH, `You're in goal! ${move(k.human)} to dive, or stay still for the middle`]);
  if (!lines.length) return;
  const freeW = Touch.active ? VW - Touch.layout(VW, VH).w - 24 : VW - 24, w = Math.min(freeW, 620 * u), lh = 30 * u, h = lines.length * lh + 10 * u;
  const x = Touch.active ? 12 : VW / 2 - w / 2, y = VH - h - 60 * u;
  c.fillStyle = 'rgba(8,10,28,0.86)'; rrect(c, x, y, w, h, 12 * u); c.fill(); c.strokeStyle = '#ffe066'; c.lineWidth = 2; c.stroke();
  lines.forEach(([H, s], i) => {
    const str = `${H.label}: ${s}`;
    text(c, str, x + w / 2, y + 5 * u + (i + 0.5) * lh, Math.min(18 * u, (w - 20 * u) / (str.length * 0.52)), H.color, 'center', '#000', 3 * u);
  });
}

// which on-screen buttons a touch player needs right now: only SHOOT, and only when taking the kick
function pensTouchButtons() {
  const h = touchHuman(), P = M.pens;
  return h && P.kicker && h.player === P.kicker && (P.stage === 'ready' || P.stage === 'aim') ? ['shoot'] : [];
}
