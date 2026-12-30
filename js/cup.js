// ============================================================================
//  CUP MODE: an 8-team knockout cup against the CPU.
//
//  Quarter-final, semi-final, final. The CPU gets one level hotter every round
//  (the starting heat is picked on the bracket screen before the first match).
//  Every human who joins plays on YOUR team. Draws go to penalties.
//  The other ties are played "off camera" with a quick simulated scoreline.
//  The cup in progress and the trophy cabinet are saved on the device, so a
//  cup survives closing the game, going offline or a dropped connection.
// ============================================================================

const CUP_KEY = 'monate-cup', CUP_STATS_KEY = 'monate-cup-stats';
const CUP_ROUNDS = ['QUARTER-FINAL', 'SEMI-FINAL', 'FINAL'];
const CUP_ROUND_SHORT = ['QUARTERS', 'SEMIS', 'FINAL'];
const CUP_HEATS = [0, 1, 2]; // starting difficulty index in DIFF_KEYS: Plain Pap, Gentle or Pepper

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function capById(id) { return CAPTAINS.find(c => c.id === id) || CAPTAINS[0]; }

const Cup = {
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(CUP_KEY) || 'null');
      // a saved cup is only kept if every captain in it still exists
      if (s && s.v === 1 && s.rounds && s.rounds.flat().every(p => CAPTAINS.some(c => c.id === p.a) && CAPTAINS.some(c => c.id === p.b))) return s;
    } catch (e) { /* storage unavailable */ }
    return null;
  },
  save(cup) { try { if (cup) localStorage.setItem(CUP_KEY, JSON.stringify(cup)); else localStorage.removeItem(CUP_KEY); } catch (e) { /* ignore */ } },
  stats() {
    try { const s = JSON.parse(localStorage.getItem(CUP_STATS_KEY) || 'null'); if (s && typeof s.won === 'number') return Object.assign({ played: 0, caps: {} }, s); } catch (e) { /* ignore */ }
    return { won: 0, played: 0, caps: {} };
  },
  saveStats(s) { try { localStorage.setItem(CUP_STATS_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } },

  // a fresh draw: you, plus 7 other captains at random, in four quarter-finals
  create(you, base, minutes) {
    const others = shuffled(CAPTAINS.filter(c => c.id !== you).map(c => c.id)).slice(0, 7);
    const order = [you, ...others];
    const stad = shuffled(STADIUMS.map(s => s.id));
    const qf = [];
    for (let i = 0; i < 4; i++) qf.push(this.pair(order[i * 2], order[i * 2 + 1], stad[i % stad.length]));
    return { v: 1, you, base: CUP_HEATS.includes(base) ? base : 1, minutes: minutes || 3, round: 0, status: 'draw', rounds: [qf], champion: null };
  },
  pair(a, b, stadium) { return { a, b, stadium: stadium || pick(STADIUMS).id, sa: null, sb: null, w: null, pens: null }; },
  diffKey(cup, round = cup.round) { return DIFF_KEYS[Math.min(DIFF_KEYS.length - 1, cup.base + round)]; },
  myPair(cup) { const r = cup.rounds[cup.round]; return r && r.find(p => p.a === cup.you || p.b === cup.you); },
  played(p) { return p.w != null; },

  // a CPU-vs-CPU tie: a believable Monate Cup scoreline (plenty of goals), stronger captains win more often
  simulate(p, minutes) {
    const str = id => { const c = capById(id); return (c.speed || 1) + (c.power || 1) + (c.tackle || 1); };
    const pa = str(p.a) / (str(p.a) + str(p.b));
    const goals = Math.round(randi(5, 13) * Math.max(0.5, minutes / 3));
    let sa = 0, sb = 0;
    for (let i = 0; i < goals; i++) if (Math.random() < pa) sa++; else sb++;
    let aWins = sa > sb;
    if (sa === sb) { // shootout
      aWins = Math.random() < pa;
      const lose = randi(2, 4); p.pens = aWins ? [lose + 1, lose] : [lose, lose + 1];
    }
    p.sa = sa; p.sb = sb; p.w = aWins ? p.a : p.b;
  },
  // once every tie of the current round is played, draw the next round from the winners
  advance(cup) {
    const r = cup.rounds[cup.round];
    for (const p of r) if (!this.played(p)) this.simulate(p, cup.minutes);
    if (cup.round >= CUP_ROUNDS.length - 1) { cup.champion = r[0].w; return false; }
    const winners = r.map(p => p.w), stad = shuffled(STADIUMS.map(s => s.id)), next = [];
    for (let i = 0; i < winners.length; i += 2) next.push(this.pair(winners[i], winners[i + 1], stad[i / 2]));
    cup.rounds.push(next); cup.round++;
    return true;
  },
  // record the match you just played. Returns 'through', 'won' or 'out'.
  record(cup, match) {
    const p = this.myPair(cup);
    if (!p || this.played(p)) return null;
    const youLeft = p.a === cup.you;
    const yours = match.teams[0].score, theirs = match.teams[1].score; // you are always the left team
    p.sa = youLeft ? yours : theirs; p.sb = youLeft ? theirs : yours;
    p.golden = !!match.golden; // only when the shootout is switched off (?mech=-pens)
    if (match.pens) { const n = match.pens.kicks.map(k => k.filter(Boolean).length); p.pens = youLeft ? n : [n[1], n[0]]; }
    p.w = match.winner === match.teams[0] ? cup.you : (youLeft ? p.b : p.a);
    if (p.w !== cup.you) {
      cup.status = 'out';
      while (this.advance(cup)) { /* play out the rest of the cup */ }
      return 'out';
    }
    if (!this.advance(cup)) { cup.status = 'won'; return 'won'; }
    cup.status = 'playing';
    return 'through';
  },
};

Object.assign(App, {
  cup: null, cupFlow: false, cupSel: 0,

  // ---------------------------------------------------------------- entry
  openCup() {
    this.cup = this.cup || Cup.load();
    if (this.cup && (this.cup.status === 'draw' || this.cup.status === 'playing')) { this.cupSel = 0; this.go('cup'); return; }
    this.newCupFlow();
  },
  newCupFlow() {
    this.cupFlow = true;
    if (Touch.active) {
      this.sides.touch = -1;
      for (const k of ['kb1', 'kb2']) if (!Input.devices[k].lastActive) this.sides[k] = 0;
    }
    this.go('join');
  },
  /** Knocked out: the same captain, a fresh draw, no menus in between. */
  cupAgain() {
    this.cfg.capL = this.cup.you; this.cfg.minutes = this.cup.minutes;
    this.startDemo();
    this.makeCup();
  },
  makeCup() {
    const old = this.cup;
    this.cup = Cup.create(this.cfg.capL, old ? old.base : 1, this.cfg.minutes);
    Cup.save(this.cup);
    this.cupFlow = false; this.cupSel = 0;
    this.go('cup');
    this.toast(`🏆 The draw is made: ${capById(this.cup.rounds[0][0].b).short} in the quarter-final`, '#ffe066');
  },
  // every human who joined, whichever side they picked, plays on your team (the left)
  cupHumans() {
    const out = [];
    for (const id of Input.order) {
      const d = Input.devices[id];
      if (!d.connected && id !== 'kb1' && id !== 'kb2') continue;
      if (this.sides[id]) out.push(id);
    }
    if (!out.length) out.push(Touch.active ? 'touch' : 'kb1');
    return out;
  },
  startCupMatch() {
    const cup = this.cup, p = cup && Cup.myPair(cup);
    if (!p) return;
    if (cup.status === 'draw') { cup.status = 'playing'; Cup.save(cup); }
    if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* noop */ }
    newMatch(Object.assign({}, this.cfg, {
      capL: cup.you, capR: p.a === cup.you ? p.b : p.a, stadium: p.stadium, minutes: cup.minutes,
      difficulty: Cup.diffKey(cup), draw: 'pens', gearL: 'none', gearR: 'none',
      humansL: this.cupHumans(), humansR: [],
      cup: { round: cup.round, label: CUP_ROUNDS[cup.round] + '!', sub: `${capById(cup.you).short} vs ${capById(p.a === cup.you ? p.b : p.a).short}`.toUpperCase() },
    }));
    M.cupRecorded = false;
    this.screen = 'match'; this.paused = false;
    SFX.musicMode = 'match'; SFX.sfx && (SFX.sfx.gain.value = 0.9);
  },
  finishCupMatch() {
    if (!M || !M.cfg.cup || M.cupRecorded || !this.cup) return;
    M.cupRecorded = true;
    const res = Cup.record(this.cup, M);
    Cup.save(this.cup);
    this.cupResult = res;
    if (res === 'won' || res === 'out') {
      const st = Cup.stats();
      st.played++;
      if (res === 'won') { st.won++; st.caps[this.cup.you] = (st.caps[this.cup.you] || 0) + 1; }
      this.cupBest = Math.max(st.best || 0, res === 'won' ? 3 : M.cfg.cup.round);
      st.best = this.cupBest;
      Cup.saveStats(st);
    }
  },

  // ---------------------------------------------------------------- bracket screen
  cupItems() {
    const cup = this.cup;
    if (!cup) return [];
    const live = cup.status === 'draw' || cup.status === 'playing';
    const items = [];
    if (live) items.push({ label: `▶  PLAY THE ${CUP_ROUNDS[cup.round]}`, fn: () => { SFX.whistle(); this.startCupMatch(); }, main: true });
    if (cup.status === 'draw') {
      items.push({ label: `HEAT: ${DIFF_NAMES[DIFF_KEYS[cup.base]]}`, fn: () => this.cycleCupHeat(1), heat: true });
      items.push({ label: `LENGTH: ${cup.minutes} MIN`, fn: () => this.cycleCupLength(1), len: true });
    }
    if (!live) items.push({ label: `🔄  AGAIN WITH ${capById(cup.you).short.toUpperCase()}`, fn: () => this.cupAgain(), main: true });
    items.push({ label: live ? '🔄  NEW DRAW' : '🏆  NEW CUP', fn: () => this.newCupFlow() });
    items.push({ label: 'MAIN MENU', fn: () => this.back('title') });
    return items;
  },
  cycleCupHeat(dir) {
    const cup = this.cup; if (!cup || cup.status !== 'draw') return;
    cup.base = CUP_HEATS[(CUP_HEATS.indexOf(cup.base) + dir + CUP_HEATS.length) % CUP_HEATS.length];
    Cup.save(cup); SFX.ui();
  },
  cycleCupLength(dir) {
    const cup = this.cup; if (!cup || cup.status !== 'draw') return;
    const vals = [1, 2, 3, 5];
    cup.minutes = vals[(vals.indexOf(cup.minutes) + dir + vals.length) % vals.length];
    Cup.save(cup); SFX.ui();
  },
  uCup() {
    const items = this.cupItems();
    if (!items.length) { this.back('title'); return; }
    this.cupSel = Math.min(this.cupSel, items.length - 1);
    const ny = Input.navY(), nx = Input.navX();
    if (ny) { this.cupSel = (this.cupSel + ny + items.length) % items.length; SFX.ui(); }
    const it = items[this.cupSel];
    if (nx && it.heat) this.cycleCupHeat(nx);
    if (nx && it.len) this.cycleCupLength(nx);
    if (Input.back()) { this.back('title'); return; }
    if (Input.confirm()) { SFX.uiConfirm(); it.fn(); }
  },

  rCup(c) {
    const cup = this.cup, W = this.W, H = this.H, u = this.u(), K = this.compact();
    if (!cup) return;
    const won = cup.status === 'won', out = cup.status === 'out';
    if (won) { // confetti for the champions
      for (let i = 0; i < 70; i++) {
        const x = (i * 137.5 + this.t * 40 * (1 + i % 3)) % W, y = (i * 91 + this.t * 80 * (1 + i % 4)) % H;
        c.fillStyle = ['#e8433a', '#fcd116', '#1eb53a', '#ff7a00', '#ffffff'][i % 5]; c.save(); c.translate(x, y); c.rotate(this.t * 3 + i); c.fillRect(-5, -2.5, 10, 5); c.restore();
      }
    }
    const st = Cup.stats();
    const head = won ? 'CHAMPIONS OF THE MONATE CUP!' : out ? 'KNOCKED OUT!' : 'THE MONATE CUP';
    const sub = won ? `${capById(cup.you).team} lift the trophy!${st.won > 1 ? `  Cups won: ${st.won}` : ''}`
      : out ? `${capById(cup.champion).team} won the cup. Try again!`
        : 'Win three knockout matches to lift the trophy. The CPU gets hotter every round.';
    this.header(c, head, sub);

    // ---- the bracket (left two thirds)
    const top = (K ? 70 : 118) * u, bottom = H - (K ? 12 : 58) * u;
    const bx0 = 14 * u, bx1 = W * (K ? 0.64 : 0.66);
    const gap = (K ? 10 : 18) * u, colW = (bx1 - bx0 - 2 * gap) / 3;
    const boxH = Math.min((K ? 50 : 62) * u, (bottom - top - 3 * 8 * u) / 4);
    const centers = [];
    for (let r = 0; r < 3; r++) {
      const n = 4 >> r, x = bx0 + r * (colW + gap);
      text(c, CUP_ROUND_SHORT[r], x + colW / 2, top - (K ? 8 : 12) * u, (K ? 13 : 16) * u, r === cup.round && !won && !out ? '#ffe066' : 'rgba(255,255,255,0.75)', 'center', '#000', 3);
      centers[r] = [];
      for (let i = 0; i < n; i++) {
        // each box sits centred between the two boxes that feed it
        const cy = r === 0 ? top + (bottom - top) * (i + 0.5) / 4 : (centers[r - 1][i * 2] + centers[r - 1][i * 2 + 1]) / 2;
        centers[r].push(cy);
        const p = cup.rounds[r] && cup.rounds[r][i];
        this.cupBox(c, x, cy - boxH / 2, colW, boxH, p, cup, r);
        if (r > 0) { // connector lines from the two feeder ties
          c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
          const px = x - gap, mx = x - gap / 2;
          c.beginPath();
          for (const fy of [centers[r - 1][i * 2], centers[r - 1][i * 2 + 1]]) { c.moveTo(px, fy); c.lineTo(mx, fy); c.lineTo(mx, cy); }
          c.moveTo(mx, cy); c.lineTo(x, cy); c.stroke();
        }
      }
    }

    // ---- the right-hand panel: trophy / next match / buttons
    const rx = bx1 + gap, rw = W - 14 * u - rx;
    const cx = rx + rw / 2;
    let y = top;
    if (won || out) {
      const champ = capById(cup.champion);
      const ty = y + (K ? 46 : 80) * u;
      drawEmoji(c, '🏆', cx, ty + Math.sin(this.t * 4) * 6 * u, (K ? 62 : 100) * u, false, Math.sin(this.t * 2.5) * 0.12);
      const py = ty + (K ? 96 : 170) * u;
      ellipse(c, cx, py, 50 * u, 13 * u, 'rgba(0,0,0,0.4)');
      drawCharacter(c, portraitDesc(champ, 'captain', null, this.t, { face: 0.3, expr: 'happy', armsUp: true, dance: true }), cx, py, (K ? 1.5 : 2.6) * u);
      text(c, `${champ.flag} ${champ.short.toUpperCase()}`, cx, py + (K ? 16 : 24) * u, (K ? 15 : 20) * u, '#ffe066', 'center', '#000', 3 * u);
      y = py + (K ? 34 : 50) * u;
    } else {
      const p = Cup.myPair(cup), opp = capById(p.a === cup.you ? p.b : p.a), me = capById(cup.you);
      const stad = STADIUMS.find(s => s.id === p.stadium) || STADIUMS[0];
      const ph = (K ? 112 : 190) * u;
      this.panel(c, rx, y, rw, ph);
      const py = y + (K ? 84 : 134) * u, off = rw * 0.28, s = (K ? 0.95 : 1.55) * u;
      for (const [cap, sd] of [[me, -1], [opp, 1]]) {
        ellipse(c, cx + sd * off, py, 34 * s, 9 * s, 'rgba(0,0,0,0.35)');
        drawCharacter(c, portraitDesc(cap, 'captain', null, this.t, { face: sd < 0 ? 0.3 : Math.PI - 0.3, expr: sd < 0 ? 'happy' : 'grit' }), cx + sd * off, py, s);
        text(c, cap.short.toUpperCase(), cx + sd * off, py + (K ? 12 : 18) * u, Math.min((K ? 12 : 15) * u, rw / 16), '#fff', 'center', '#000', 3);
      }
      text(c, 'VS', cx, py - (K ? 24 : 40) * u, (K ? 18 : 26) * u, '#ff7a00', 'center', '#000', 4 * u);
      // the title goes on last so a tall captain's head never covers it
      text(c, 'NEXT UP: ' + CUP_ROUNDS[cup.round], cx, y + (K ? 14 : 22) * u, Math.min((K ? 15 : 20) * u, rw / 14), '#ffe066', 'center', '#000', 3 * u);
      text(c, `${stad.name}  ·  CPU ${DIFF_NAMES[Cup.diffKey(cup)]}`, cx, y + ph - (K ? 10 : 16) * u, Math.min((K ? 11 : 13) * u, (rw - 16 * u) / 30), 'rgba(255,255,255,0.85)', 'center', null, 0, FONT_UI);
      y += ph + (K ? 8 : 14) * u;
    }
    const items = this.cupItems();
    const bh = (K ? 34 : 44) * u, bgap = (K ? 6 : 10) * u;
    const room = bottom - y, need = items.length * (bh + bgap);
    const bh2 = need > room ? Math.max(26 * u, room / items.length - bgap) : bh;
    items.forEach((it, i) => {
      const yy = y + i * (bh2 + bgap);
      this.button(c, rx, yy, rw, bh2, it.label, () => { this.cupSel = i; it.fn(); }, {
        sel: this.cupSel === i, size: Math.min((it.main ? 18 : 15) * u * (K ? 0.85 : 1), rw / (it.label.length * 0.62), bh2 * 0.48),
        color: it.main ? 'rgba(30,140,60,0.92)' : undefined, hover: () => { this.cupSel = i; },
      });
    });
    if (cup.status === 'draw' && !K) text(c, 'HEAT goes up one level each round. Pick it before the first match.', W / 2, H - 46 * u, 13 * u, 'rgba(255,255,255,0.7)', 'center', null, 0, FONT_UI);
    if (!K) this.navButtons(c, () => this.back('title'), null);
  },
  cupBox(c, x, y, w, h, p, cup, r) {
    const u = this.u(), K = this.compact();
    const live = cup.status === 'draw' || cup.status === 'playing';
    const mine = p && (p.a === cup.you || p.b === cup.you);
    const now = mine && live && r === cup.round;
    this.panel(c, x, y, w, h, now ? 'rgba(78,66,14,0.92)' : 'rgba(10,12,34,0.82)', now ? '#ffe066' : 'rgba(255,255,255,0.35)');
    if (!p) { text(c, '?', x + w / 2, y + h / 2, h * 0.45, 'rgba(255,255,255,0.35)', 'center', null); return; }
    const done = p.w != null;
    const fs = Math.min(h * 0.3, (K ? 13 : 16) * u);
    [[p.a, p.sa], [p.b, p.sb]].forEach(([id, sc], k) => {
      const cap = capById(id), ly = y + h * (k ? 0.72 : 0.28);
      const you = id === cup.you, lost = done && p.w !== id;
      const col = lost ? 'rgba(255,255,255,0.4)' : you ? '#ffe066' : '#fff';
      drawEmoji(c, cap.flag, x + 14 * u, ly, fs * 1.1, false, 0, lost ? 0.45 : 1);
      text(c, (you ? '★ ' : '') + cap.short.toUpperCase(), x + 28 * u, ly, Math.min(fs, (w - 70 * u) / (cap.short.length * 0.6 + 1)), col, 'left', '#000', 2.5);
      if (done) text(c, String(sc), x + w - 12 * u, ly, fs * 1.05, col, 'right', '#000', 2.5);
    });
    if (done && p.pens) text(c, `PENS ${p.pens[0]}-${p.pens[1]}`, x + w - (K ? 26 : 12) * u, y + h / 2, fs * (K ? 0.7 : 0.55), '#ffd84a', 'right', null, 0, FONT_UI);
    else if (done && p.golden && !K) text(c, 'GG', x + w - 12 * u, y + h / 2, fs * 0.55, '#ffd84a', 'right', null, 0, FONT_UI);
  },
});

// ---------------------------------------------------------------- hooks into the main app
(function hookCup() {
  App.cup = Cup.load();

  const titleItems = App.titleItems;
  App.titleItems = function () {
    const items = titleItems.call(this);
    const playFn = items[0][1];
    items[0][1] = () => { this.cupFlow = false; playFn(); };
    const st = Cup.stats();
    items.splice(1, 0, [st.won ? `🏆  CUP MODE  ×${st.won}` : '🏆  CUP MODE', () => this.openCup()]);
    return items;
  };

  // after "who's playing?" the cup only needs YOUR captain; the draw picks the rest
  const pickCaptain = App.pickCaptain;
  App.pickCaptain = function () {
    if (this.cupFlow && this.screen === 'capL') { this.makeCup(); return; }
    pickCaptain.call(this);
  };
  const back = App.back;
  App.back = function (screen) {
    if (screen === 'title') this.cupFlow = false;
    back.call(this, screen);
  };
  const header = App.header;
  App.header = function (c, str, sub) {
    if (this.cupFlow && this.screen === 'join') sub = 'CUP MODE: everyone who joins plays on YOUR team against the CPU. The middle sits out.';
    if (this.cupFlow && this.screen === 'capL') { str = 'PICK YOUR CUP CAPTAIN'; sub = 'Your team for the whole cup. The draw picks your opponents.'; }
    header.call(this, c, str, sub);
  };

  const update = App.update;
  App.update = function (dt) {
    if (this.screen === 'cup') {
      // keep the menu music and the demo match running behind the bracket, like every other menu
      const s = this.screen; this.screen = 'cup-bg';
      try { update.call(this, dt); } finally { if (this.screen === 'cup-bg') this.screen = s; }
      if (this.screen === 'cup' && !this.cupClicked) this.uCup(dt);
      this.cupClicked = false;
      return;
    }
    update.call(this, dt);
  };
  const handlePointer = App.handlePointer;
  App.handlePointer = function () {
    const r = handlePointer.call(this);
    if (r) this.cupClicked = true; // a click on the bracket screen counts once, not also as a key press
    return r;
  };
  // in a cup match, a controller woken up mid-match always joins YOUR team, never the CPU's
  const autoJoin = App.autoJoin;
  App.autoJoin = function (id, announce = true) {
    if (this.screen === 'match' && M && M.cfg.cup) {
      this.sides[id] = -1;
      if (announce) this.toast(`🎮 P${Input.order.indexOf(id) + 1} joined your team`, '#7CFC00');
      return -1;
    }
    return autoJoin.call(this, id, announce);
  };

  const uMatch = App.uMatch;
  App.uMatch = function (dt) {
    uMatch.call(this, dt);
    if (this.screen === 'results' && M && M.cfg.cup) this.finishCupMatch();
  };
  const pauseItems = App.pauseItems;
  App.pauseItems = function () {
    const items = pauseItems.call(this);
    if (!M || !M.cfg.cup) return items;
    return items.map(([label, fn]) => {
      if (label === 'RESTART MATCH') return [label, () => this.startCupMatch()];
      if (label === 'QUIT TO MENU') return ['QUIT TO BRACKET', () => { this.paused = false; this.startDemo(); this.cupSel = 0; this.go('cup'); }];
      return [label, fn];
    });
  };
  const resultItems = App.resultItems;
  App.resultItems = function () {
    const R = this.resultMatch;
    if (!R || !R.cfg.cup) return resultItems.call(this);
    if (this.cupResult === 'out') return [
      ['🔄  NEW CUP', () => this.cupAgain()],
      ['🏆  SEE THE CUP', () => { this.startDemo(); this.cupSel = 0; this.go('cup'); }],
      ['MAIN MENU', () => { this.startDemo(); this.go('title'); }],
    ];
    return [
      [this.cupResult === 'through' ? 'NEXT ROUND  ▶' : '🏆  SEE THE CUP', () => { this.startDemo(); this.cupSel = 0; this.go('cup'); }],
      ['MAIN MENU', () => { this.startDemo(); this.go('title'); }],
    ];
  };
  // how close it was, only when it really was close
  const cupMargin = R => {
    if (R.pens) { const n = R.pens.kicks.map(k => k.filter(Boolean).length), d = Math.abs(n[0] - n[1]); return `: ${d === 1 ? 'ONE KICK' : d + ' KICKS'} SHORT`; }
    const d = Math.abs(R.teams[0].score - R.teams[1].score);
    return d === 1 ? ': ONE GOAL SHORT' : d === 2 ? ': TWO GOALS SHORT' : '';
  };
  const rResults = App.rResults;
  App.rResults = function (c) {
    rResults.call(this, c);
    const R = this.resultMatch;
    if (!R || !R.cfg.cup || !this.cupResult) return;
    const u = this.u(), K = this.compact(), round = CUP_ROUNDS[R.cfg.cup.round];
    const msg = this.cupResult === 'won' ? `🏆 YOU WON THE MONATE CUP! 🏆`
      : this.cupResult === 'through' ? `${round} WON: ON TO THE ${CUP_ROUNDS[R.cfg.cup.round + 1]}!`
        : `KNOCKED OUT IN THE ${round}${cupMargin(R)}`;
    const by = this.H - (K ? 60 : 94) * u;
    if (this.cupResult === 'out') { // rounds won on the way to the trophy, with a mark at your best cup
      const won = R.cfg.cup.round, n = CUP_ROUNDS.length, best = this.cupBest;
      const w = (K ? 200 : 300) * u, h = (K ? 7 : 10) * u, y = by - (K ? 32 : 58) * u;
      Feel.bar(c, { x: this.W / 2 - w / 2, y, w, h, value: won / n, best: best > won ? best / n : null, color: '#ffe066' });
      text(c, '🏆', this.W / 2 + w / 2 + 16 * u, y + h / 2, (K ? 14 : 20) * u, '#fff', 'center', null);
    }
    text(c, msg, this.W / 2, by - (K ? 8 : 20) * u, Math.min((K ? 13 : 20) * u, (this.W - 40) / (msg.length * 0.55)), this.cupResult === 'out' ? '#ff8787' : '#7CFC00', 'center', '#000', 4 * u);
  };

  const render = App.render;
  App.render = function () {
    if (this.screen !== 'cup') { render.call(this); return; }
    // draw like any other menu (demo match dimmed behind), then the bracket on top
    const c = this.c;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.imageSmoothingEnabled = true;
    this.hits = [];
    if (M && M.demo) renderMatch(c);
    c.fillStyle = 'rgba(6,8,26,0.82)'; c.fillRect(0, 0, this.W, this.H);
    this.rCup(c);
    this.rSoundButtons(c);
    this.rToasts(c);
    this.rRotate(c);
  };
})();
