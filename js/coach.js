// ============================================================================
//  Monate Cup — the coach: a guided first match for new players.
//  The first real match on a device shows one tip at a time (run, pass, shoot,
//  tackle, score) with the right buttons for the player's own controller. The
//  clock waits and the CPU goes easy until the first four are done. Once done
//  (or skipped from the pause menu) it never shows again on that device.
//  Loaded after main.js / cup.js; extends App the same way cup.js does.
// ============================================================================
const COACH_KEY = 'monate-coach';

const COACH_STEPS = [
  { id: 'move',   done: 'Nice moves!',       tip: d => d === 'touch' ? 'Run with your left thumb' : `Run with ${Input.help(d).move}` },
  { id: 'pass',   done: 'Lovely pass!',      tip: d => `With the ball, pass to a teammate: ${coachKey(d, 'pass')}` },
  { id: 'shoot',  done: 'What a hit!',       tip: d => `With the ball, hold ${coachKey(d, 'shoot')} to charge, let go to shoot` },
  { id: 'tackle', done: 'Strong tackle!',    tip: d => `Without the ball, tackle whoever has it: ${coachKey(d, 'tackle')}` },
  { id: 'goal',   done: "YOU'RE READY!",     tip: () => "The clock is running now. Score a goal!" },
];
// the CPU while you learn: rookie, but it never shoots, barely tackles and uses no items
const COACH_AI = Object.assign({}, DIFF.rookie, { noShots: true, tackle: 0.02, steal: 0.02, chasers: 0.8, item: 0, superAcc: 0 });
const COACH_PRACTICE = 4; // the first four steps stop the clock; the goal is played for real

function coachKey(dev, action) { return dev === 'touch' ? (TOUCH_HELP[action] || action.toUpperCase()) : actionLabel(dev, action); }

const Coach = {
  done() { try { return !!JSON.parse(localStorage.getItem(COACH_KEY) || 'null'); } catch (e) { return false; } },
  finish() { try { localStorage.setItem(COACH_KEY, JSON.stringify({ done: true })); } catch (e) { /* ignore */ } },

  // set up the coach for a freshly started match, if this device still needs it
  start(m) {
    if (!m || m.demo || this.done()) return null;
    const T = m.teams.find(t => t.humans.length);
    if (!T) return null;
    const O = other(T);
    const c = { T, dev: T.humans[0].dev, step: 0, got: {}, score0: T.score, prevHumans: [], prevP: null, prevState: null, prevPassT: 0, lastShot: null, ran: 0, last: null, t: 0, pop: 0, oppAi: null };
    if (!O.humans.length) { c.oppAi = O.ai; O.ai = COACH_AI; } // the CPU goes easy while you learn
    return c;
  },
  practising(c) { return c && COACH_STEPS.slice(0, COACH_PRACTICE).some(s => !c.got[s.id]); },
  current(c) { return COACH_STEPS.find(s => !c.got[s.id]) || null; },

  // after each frame: has the player just done one of the steps?
  watch(c, dt) {
    const T = c.T, b = M.ball, dev = c.dev;
    c.t += dt; c.pop = Math.max(0, c.pop - dt);
    if (M.phase === 'intro' || M.phase === 'pens' || M.phase === 'fulltime') return; // super-strike cut-scenes ('cine', 'hyper') still count
    const h = T.humans.find(x => x.dev === dev) || T.humans[0];
    const p = h && h.player;
    const d = Input.devices[h ? h.dev : dev];
    if (p) {
      if (c.last && d && Math.hypot(d.mx, d.my) > 0.3) c.ran += Math.hypot(p.x - c.last.x, p.y - c.last.y);
      c.last = { x: p.x, y: p.y };
    }
    if (c.ran > 350) this.tick(c, 'move');
    // a pass hands control to the receiver, so check who was human a frame ago
    if (b.passFrom && b.passFrom.team === T && (b.passFrom.human || c.prevHumans.includes(b.passFrom)) && b.passT > c.prevPassT + 0.3) this.tick(c, 'pass');
    c.prevPassT = b.passT || 0;
    c.prevHumans = T.players.filter(q => q.human);
    if (b.shot && b.shot !== c.lastShot && b.shot.by && b.shot.by.human && b.shot.team === T) { c.lastShot = b.shot; this.tick(c, 'shoot'); }
    // only a tackle the player started: switching onto a teammate who was already tackling doesn't count
    if (p && p === c.prevP && p.state === 'tackle' && c.prevState !== 'tackle') this.tick(c, 'tackle');
    c.prevP = p; c.prevState = p && p.state;
    if (T.score > c.score0) this.tick(c, 'goal');
  },
  tick(c, id) {
    if (c.got[id]) return;
    const wasPractising = this.practising(c);
    c.got[id] = true; c.pop = 0.6;
    const s = COACH_STEPS.find(x => x.id === id);
    SFX.uiConfirm();
    App.toast('✅ ' + s.done, '#7CFC00');
    if (wasPractising && !this.practising(c)) {
      this.finish(); this.release(c);
      if (!c.got.goal) App.toast('⏱ The clock is running. The CPU plays for real now!', '#ffe066');
    }
    if (!this.current(c)) this.finish();
  },
  release(c) { // give the CPU its real level back
    if (c.oppAi) { other(c.T).ai = c.oppAi; c.oppAi = null; }
  },
  skip(c) { if (!c) return; for (const s of COACH_STEPS) c.got[s.id] = true; this.finish(); this.release(c); },
};

(function () {
  const uMatch = App.uMatch;
  App.uMatch = function (dt) {
    if (M && M.coach === undefined) M.coach = Coach.start(M);
    const m = M, c = M && M.coach, tl = M ? M.timeLeft : 0;
    const warmUp = c && c.oppAi && Coach.practising(c), O = c && other(c.T), os = O ? O.score : 0;
    uMatch.call(this, dt);
    if (!c || m !== M) return;
    if ((M.golden || M.pens) && c.oppAi) Coach.release(c); // golden goal and penalties are always for real
    // a CPU goal (or an own goal) while you're still learning doesn't count
    if (warmUp && O.score > os) { O.score = os; const sc = M.lastScorer; if (sc && sc.team === O && sc.stats.goals > 0) sc.stats.goals--; this.toast('🎓 Warm-up goal. It doesn\'t count!', '#ffe066'); }
    if (this.paused || this.screen !== 'match') return;
    if (Coach.practising(c) && M.phase === 'play' && !M.golden) M.timeLeft = Math.max(M.timeLeft, tl); // the clock waits while you learn
    Coach.watch(c, dt);
  };

  const pauseItems = App.pauseItems;
  App.pauseItems = function () {
    const items = pauseItems.call(this);
    const c = M && M.coach;
    if (!c || !Coach.current(c)) return items;
    const at = Math.max(0, items.findIndex(([label]) => label === 'RESTART MATCH'));
    items.splice(at, 0, ['🎓  SKIP THE TIPS', () => { Coach.skip(c); this.paused = false; this.toast('Tips off. Have fun!', '#ffe066'); }]);
    return items;
  };

  const render = App.render;
  App.render = function () {
    render.call(this);
    const c = M && M.coach;
    if (this.screen !== 'match' || this.paused || !c || M.demo) return;
    if (Touch.active && this.H >= this.W * 1.05) return; // the rotate-your-phone screen is up
    if (M.phase === 'intro' || M.phase === 'pens' || M.phase === 'fulltime') return; // super-strike cut-scenes ('cine', 'hyper') still count
    const s = Coach.current(c);
    if (!s) return;
    this.rCoach(this.c, c, s);
  };

  Object.assign(App, {
    rCoach(ctx, c, s) {
      const u = hudU(), W = this.W;
      const n = COACH_STEPS.indexOf(s) + 1, practising = Coach.practising(c);
      const tip = s.tip(c.dev);
      // sits just above the commentary ticker, clear of the scoreboard's item cards; on touch, left of the buttons like the ticker
      const freeW = Touch.active ? VW - Touch.layout(VW, VH).w - 24 : W - 24 * u;
      const w = Math.min(freeW, 620 * u), h = 66 * u, x = Touch.active ? 12 : W / 2 - w / 2, cx = x + w / 2;
      let y = VH - h - 60 * u;
      if (Touch.active && !Touch.usedStick) y = Math.min(y, VH - Touch.layout(VW, VH).stickR * 2 - 24 - h - 10); // stay above the DRAG TO MOVE hint
      const bob = c.pop > 0 ? Math.sin(c.pop * 20) * 3 * u : 0;
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.t * 3);
      ctx.fillStyle = 'rgba(8,10,28,0.86)'; rrect(ctx, x, y + bob, w, h, 14 * u); ctx.fill();
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2; rrect(ctx, x, y + bob, w, h, 14 * u); ctx.stroke();
      text(ctx, `🎓 COACH · ${n} OF ${COACH_STEPS.length}`, x + 14 * u, y + bob + 17 * u, 12 * u, '#ffe066', 'left', '#000', 2);
      if (practising) text(ctx, 'The clock waits while you learn', x + w - 14 * u, y + bob + 17 * u, Math.min(11 * u, w / 50), 'rgba(255,255,255,0.75)', 'right', null, 0, FONT_UI);
      text(ctx, tip, cx, y + bob + 40 * u, Math.min(19 * u, (w - 24 * u) / (tip.length * 0.52)), '#fff', 'center', '#000', 3 * u);
      // progress dots
      COACH_STEPS.forEach((st, i) => {
        ctx.fillStyle = c.got[st.id] ? '#7CFC00' : st === s ? '#ffe066' : 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.arc(cx + (i - 2) * 14 * u, y + bob + h - 10 * u, 3.5 * u, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    },
  });
})();
