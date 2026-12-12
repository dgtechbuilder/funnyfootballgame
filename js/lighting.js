// ============================================================================
//  LIGHTING LOOKS: four selectable ways to light the match.
//
//    flat  Flat         even light: no face shading, no thrown shadows, no haze, no glow
//    key   Key light    one sun / floodlight from the upper left (the game's original look, the default)
//    rim   Fill + rim   softer shading (the dark sides are filled in) plus a bright edge light from
//                       behind on the right that outlines players, heads and the ball
//    glow  Glow + fog   the ball, goals and power-ups glow, and distance haze tints the far side of
//                       the pitch and the stands
//
//  The look is picked in the pause menu (LIGHTING row) and saved in localStorage as 'monate-lighting'.
//  The renderer reads the live numbers from LIT (filled in by Lighting.set / Lighting.apply), so the
//  hot paths (every face of every block avatar) read a few plain numbers and never allocate.
//  Glows are cached radial sprites drawn with 'lighter' blending (no shadowBlur); fog is one cached
//  gradient strip stretched over the far part of the screen. On LOW graphics the goal-post glow and the
//  glowing rings under power-ups are skipped.
// ============================================================================

// Parameter names are shared with the studio's other games: ambient, key {color,intensity,dir}, fill,
// rim {color,intensity,width}, glow {strength}, fog {color,near,far,density}. The rest is this game's own.
const LIGHTING_LOOKS = [
  { id: 'flat', label: 'Flat',
    ambient: 1, key: { color: '#ffffff', intensity: 0, dir: [-0.5, 0.55, 0.67] }, fill: 0,
    rim: { color: null, intensity: 0, width: 0 }, glow: { strength: 0 }, fog: { color: null, near: 0, far: 0, density: 0 },
    shadow: { soft: 0, contact: 1 }, haze: 0 },
  { id: 'key', label: 'Key light',
    ambient: 0.35, key: { color: '#ffffff', intensity: 1, dir: [-0.5, 0.55, 0.67] }, fill: 0,
    rim: { color: null, intensity: 0, width: 0 }, glow: { strength: 0 }, fog: { color: null, near: 0, far: 0, density: 0 },
    shadow: { soft: 1, contact: 1 }, haze: 1 },
  { id: 'rim', label: 'Fill + rim',
    ambient: 0.55, key: { color: '#ffffff', intensity: 0.75, dir: [-0.5, 0.55, 0.67] }, fill: 0.35,
    rim: { color: 'auto', intensity: 0.9, width: 1.5 }, glow: { strength: 0 }, fog: { color: null, near: 0, far: 0, density: 0 },
    shadow: { soft: 0.5, contact: 0.75 }, haze: 0.7 },
  { id: 'glow', label: 'Glow + fog',
    ambient: 0.35, key: { color: '#ffffff', intensity: 1, dir: [-0.5, 0.55, 0.67] }, fill: 0,
    rim: { color: null, intensity: 0, width: 0 }, glow: { strength: 1 }, fog: { color: 'auto', near: 0.55, far: 0, density: 0.42 },
    shadow: { soft: 1, contact: 1 }, haze: 0 },
];
const LIGHTING_DEFAULT = 'key';
const LIGHTING_KEY = 'monate-lighting';

// Live values the renderer reads. Key light (the default) reproduces the original drawing exactly.
const LIT = {
  id: LIGHTING_DEFAULT,
  shadeBase: 0, shadeRange: 8.5,       // block faces: shade step = round(base + range * (1 - light . normal))
  flat: false,                         // heads and ball drawn without light and dark sides
  headDark: -0.22,                     // shade of a head's dark side
  rimW: 0, rimCol: '', rimDir: [0.62, -0.62, 0.48], // edge light from behind on the right (sprite units)
  soft: 1, contact: 1,                 // thrown (soft) and contact shadow strength
  haze: 1,                             // the original far-side stand shadow
  glow: 0, fog: 0,
};

const Lighting = {
  looks: LIGHTING_LOOKS, KEY: LIGHTING_KEY, DEFAULT: LIGHTING_DEFAULT,
  id: LIGHTING_DEFAULT, L: LIGHTING_LOOKS[1],
  _sid: null, _fogStrip: null, _halos: new Map(),

  find(id) { return LIGHTING_LOOKS.find(l => l.id === id) || null; },
  get() { return this.id; },
  label(id = this.id) { return (this.find(id) || this.L).label; },
  // pick a look (unknown id -> default); saved unless `silent`
  set(id, silent) {
    const L = this.find(id) || this.find(LIGHTING_DEFAULT);
    this.id = L.id; this.L = L; LIT.id = L.id;
    LIT.shadeRange = 8.5 * L.key.intensity * (1 - L.fill);
    LIT.shadeBase = L.key.intensity ? L.fill * 4 : 2;
    LIT.flat = !L.key.intensity;
    LIT.headDark = L.key.intensity ? -0.22 * (1 - L.fill * 1.3) : 0;
    LIT.rimW = L.rim.width * L.rim.intensity;
    LIT.soft = L.shadow.soft; LIT.contact = L.shadow.contact; LIT.haze = L.haze;
    LIT.glow = L.glow.strength; LIT.fog = L.fog.density;
    this._sid = null; // stadium-dependent colours are rebuilt on the next frame
    if (!silent) try { localStorage.setItem(LIGHTING_KEY, L.id); } catch (e) { /* storage unavailable */ }
    return L.id;
  },
  cycle(dir = 1) {
    const i = LIGHTING_LOOKS.findIndex(l => l.id === this.id), n = LIGHTING_LOOKS.length;
    return this.set(LIGHTING_LOOKS[(i + dir + n) % n].id);
  },
  load() {
    let v = null;
    try { v = localStorage.getItem(LIGHTING_KEY); } catch (e) { /* storage unavailable */ }
    return this.set(v, true);
  },
  // low-cost phones: skip the extra glow passes (the cached halos on the ball and boxes stay)
  low() { return typeof Perf !== 'undefined' && Perf.level >= PERF_LOW; },

  // Called once per match frame by renderMatch (the apply hook). Only does work when the stadium or
  // the look changed: works out the rim and fog colours for this stadium and rebuilds the fog strip.
  apply(S) {
    const sid = S.id + '|' + this.id;
    if (sid === this._sid) return;
    this._sid = sid;
    const L = this.L;
    LIT.rimCol = L.rim.width ? (S.night ? 'rgba(168,216,255,0.95)' : 'rgba(255,242,200,0.95)') : '';
    if (L.fog.density) {
      const col = hexToRgb(S.night ? mix(S.bg2, '#5a6aa0', 0.45) : mix(S.bg2, '#ffffff', 0.4));
      let cv = this._fogStrip;
      if (!cv) { cv = this._fogStrip = document.createElement('canvas'); cv.width = 1; cv.height = 64; }
      const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 64), d = L.fog.density, rgb = col.join(',');
      c.clearRect(0, 0, 1, 64);
      g.addColorStop(0, `rgba(${rgb},${(d * 0.55).toFixed(3)})`);   // top of the stands
      g.addColorStop(0.45, `rgba(${rgb},${d.toFixed(3)})`);         // far touchline: thickest
      g.addColorStop(1, `rgba(${rgb},0)`);                          // fades out before midfield
      c.fillStyle = g; c.fillRect(0, 0, 1, 64);
    }
  },

  // ---- fog: one stretched strip from the top of the stands to the near edge of the haze.
  // Drawn into the backdrop (before players, ball and goals), so it never hides them.
  drawFog(c) {
    if (!LIT.fog || !this._fogStrip) return;
    const y0 = PY(-300, 330), y1 = PY(FH * this.L.fog.near);
    if (y1 > y0) c.drawImage(this._fogStrip, 0, y0, VW, y1 - y0);
  },

  // ---- glow: cached radial sprites, added with 'lighter'
  halo(col) {
    let cv = this._halos.get(col);
    if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32), rgb = hexToRgb(col).join(',');
    g.addColorStop(0, `rgba(${rgb},0.75)`); g.addColorStop(0.35, `rgba(${rgb},0.35)`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    this._halos.set(col, cv);
    return cv;
  },
  // a round halo of radius r around (x, y)
  haloAt(c, x, y, r, col) {
    if (!LIT.glow) return;
    r *= LIT.glow * (this.low() ? 0.8 : 1);
    const op = c.globalCompositeOperation;
    c.globalCompositeOperation = 'lighter';
    c.drawImage(this.halo(col), x - r, y - r, r * 2, r * 2);
    c.globalCompositeOperation = op;
  },
  // a halo lying on the grass (power-up rings): skipped on LOW graphics
  groundHalo(c, wx, wy, r, col, a = 1) {
    if (!LIT.glow || this.low()) return;
    const rx = r * KZ(wy) * LIT.glow, ry = rx * GT(wy), ga = c.globalAlpha, op = c.globalCompositeOperation;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = ga * a;
    c.drawImage(this.halo(col), PX(wx, wy) - rx, PY(wy) - ry, rx * 2, ry * 2);
    c.globalAlpha = ga; c.globalCompositeOperation = op;
  },
  // glow around the path about to be stroked (goal posts and crossbars): two wide soft strokes under it
  glowStroke(c, zoom) {
    if (!LIT.glow || this.low()) return;
    c.save();
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,250,210,0.10)'; c.lineWidth = 20 * zoom * LIT.glow; c.stroke();
    c.strokeStyle = 'rgba(255,250,210,0.18)'; c.lineWidth = 11 * zoom * LIT.glow; c.stroke();
    c.restore();
  },
};
function getLighting() { return Lighting.get(); }
function setLighting(id) { return Lighting.set(id); }
Lighting.load();
