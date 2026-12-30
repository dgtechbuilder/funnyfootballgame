// ============================================================================
//  MECHANICS CONFIG: every tunable number for the add-on mechanics lives here.
//  Each mechanic has its own `enabled` flag so it can be tested alone.
//
//  Quick toggles from the URL (no code edits needed):
//    index.html?mech=dodge            -> ONLY the dodge mechanic is on
//    index.html?mech=dodge,hyper      -> only dodge + hyper strike
//    index.html?mech=-hyper,-gear     -> everything EXCEPT hyper strike and gear
//  Names: dodge, charge, immobilize, offBall, hyper, gear, chaos, keeperPass, wall, skill, traffic, pens
//
//  Distances are in game units. The pitch is 2070 x 1150 units (FW x FH in game.js); 45 units ~ 1 metre.
// ============================================================================

const MECH = {
  // 1. TIMED DODGE BOOST
  dodge: {
    enabled: true,
    cooldown: 2.0,          // seconds between dodges
    dashTime: 0.22,         // how long the sidestep lasts
    dashSpeedMult: 1.9,     // sidestep speed vs normal run speed
    invulnTime: 0.3,        // tackles pass through you during this time
    perfectRadius: 150,     // an enemy tackle this close and closing in at the moment you press = perfect
    boostMult: 1.3,         // +30% speed after a perfect dodge
    boostTime: 1.5,         // seconds of boost
    dirBuffer: 0.15,        // DODGE pressed with no direction waits this long for one before sidestepping
  },

  // 2. CHARGEABLE TACKLES AND SHOTS (hold time in seconds)
  charge: {
    enabled: true,
    shotPerfectStart: 0.28, // releasing SHOOT between these hold times = perfect shot
    shotPerfectEnd: 0.42,
    shotPerfectPower: 1.2,  // shot speed multiplier for a perfect shot
    keeperSaveMult: 0.4,    // keeper save chance multiplier vs a perfect shot ("goalie-breaking")
    tackleMaxHold: 0.8,     // tackle auto-fires (normal) after this long
    tacklePerfectStart: 0.22,
    tacklePerfectEnd: 0.4,
    tacklePerfectSpeed: 1.35, // longer, faster slide
    tacklePerfectForce: 1.6,  // knock-back force multiplier
    meterMax: 0.6,          // the indicator shows hold time from 0 to this many seconds
  },

  // PASSING FLOW: passes that find a teammate, one after another, charge the next shot
  flow: {
    enabled: true,
    max: 5,                 // passes that count
    powerPer: 0.03,         // extra shot speed for each one (5 passes = +15%)
  },

  // 3. TACKLE IMMOBILIZE
  immobilize: {
    enabled: true,
    duration: 1.5,          // seconds a tackled player stays down
  },

  // 4. OFF-BALL TACKLE PENALTY
  offBall: {
    enabled: true,
    unitsPerMetre: 45,
    distMetres: 5,          // victim further than this from the ball (and not the pass receiver) = foul
    noticeTime: 2.6,        // seconds the on-screen notice stays up
  },

  // 5. HYPER STRIKE (ULTIMATE)
  hyper: {
    enabled: true,
    firstSpawn: 20,         // seconds into a match before the first orb
    spawnEvery: 35,         // seconds between orbs (only one orb exists at a time)
    pickupRadius: 30,
    maxGoalDist: 950,       // holder must be at most this far from the goal to try
    zoneDepth: 420,         // defender-free zone in front of the goal: depth from the goal line...
    zoneHalfWidth: 300,     // ...and half-width around the centre line
    chargeTime: 0.7,        // hold POWER this long to charge
    chargeTimeout: 3.0,     // fail if not fully charged by then
    qteSteps: 3,            // button prompts to complete
    qteStepTime: 1.1,       // seconds per prompt
    points: 1,              // goals awarded on success
    cutsceneTime: 1.2,
    aiSuccess: { rookie: 0.15, easy: 0.35, normal: 0.6, hard: 0.8, insane: 0.9 }, // CPU chance to pass the whole quick-time event
  },

  // 6. GEAR STAT TRADE-OFFS (applied to every outfield player of a team)
  gear: {
    enabled: true,
  },

  // 7. PITCH CHAOS: walking animals + random obstacles and helpers (needs "Stadium Hazards" ON in Match Rules)
  chaos: {
    enabled: true,
    firstEvent: 9,                 // seconds into a match before the first chaos event
    interval: [11, 17],            // seconds between chaos events (random in this range)
    maxEvents: 2,                  // obstacle/helper events on the pitch at once
    maxCreatures: 3,               // walking animals on the pitch at once (penguin slides don't count)
    weights: { animal: 3, vendor: 2, invader: 1.5, dustdevil: 1.5, boostzone: 2, cratedrop: 1.5, puddle: 1.5, springboard: 1.5 },
    creatureLife: [14, 20],        // seconds an animal stays before wandering off
    shotDropChance: 0.35,          // a hard shot that hits an animal knocks a ? crate loose
    elephant:  { speed: 55, r: 56, sprayEvery: [5, 7], sprayRange: 270 },   // trunk spray: rivals slip, ball blasted
    giraffe:   { speed: 70, r: 30, reach: 95, headerSpeed: 780 },           // heads any ball (even lobs) within reach
    zebra:     { speed: 140, chaseSpeed: 180, r: 28, chaseRange: 450, kickSpeed: 900 }, // chases and hoofs the ball
    camel:     { speed: 45, r: 42, spitEvery: [4, 6], spitRange: 330 },     // sits down, spits at players
    goat:      { speed: 115, r: 20, chargeSpeed: 420, chargeEvery: [3, 5], chargeRange: 380 }, // headbutts players
    penguin:   { speed: 470, r: 18 },                                        // belly-slide stampede
    vendor:    { speed: 75 },                                                // helper: touch her for a free item
    invader:   { speed: 250, carryTime: 4 },                                 // obstacle: steals the ball; tackle him for an item
    dustdevil: { r: 75, life: 7, speed: 120 },                               // obstacle: spins players, swirls the ball
    boostzone: { r: 110, life: 8 },                                          // helper: speed boost while inside
    puddle:    { r: 120, life: 10, slow: 0.6 },                              // obstacle: mud slows players and the ball
    springboard: { life: 10, r: 38, launch: 520 },                           // helper: launches the ball and players
    cratedrop: { count: 3 },                                                 // helper: a plane drops ? crates
  },

  // 8. KEEPER DISTRIBUTION: after a catch, pass to an open teammate around midfield
  keeperPass: {
    enabled: true,
    bandStart: 0.33,   // midfield band, as a fraction of the pitch from the keeper's own goal
    bandEnd: 0.68,
    openRadius: 110,   // a receiver counts as open if no rival is this close
    minHold: 0.5,      // keeper holds at least this long
    maxHold: 2.2,      // ...and passes to the best option after this long even if nobody is open
  },

  // 9. WALL PLAY: use the side walls to bounce the ball around opponents
  wall: {
    enabled: true,
    bounce: 0.72,      // share of its speed into the wall a loose ball keeps when it bounces off (ordinary bounces)
    bankBounce: 0.9,   // ...the same for a deliberate wall pass or bank pass, so it comes back lively
    selfRange: 330,    // stick pointed at a side wall this close + PASS = a wall pass to yourself
    selfAhead: 260,    // the ball comes back this far ahead of you (plus a bit more the further you are from the wall)
    selfMinSpeed: 700, // wall pass kick speed range (units per second)
    selfMaxSpeed: 1150,
    bankMaxDetour: 1.7, // a blocked pass to a teammate goes off the wall if that path is at most this many times longer
    aiChance: 0.35,    // CPU: chance to try a wall pass when pressed near a side wall (scaled by its difficulty accuracy)
  },

  // 11. TRAFFIC: cars and buses on the road along the far touchline; the ball bounces off them (js/town.js)
  traffic: {
    enabled: true,
    bounce: 0.95,      // share of its speed a loose ball keeps when it hits the side of a vehicle (livelier than the boards)
    carry: 0.25,       // share of the vehicle's own speed the ball picks up along the road
    minSpeed: 230,     // vehicle speeds (units per second; buses are a little slower)
    maxSpeed: 360,
    minGap: 1.6,       // seconds between vehicles entering each lane
    maxGap: 3.6,
  },

  // 10. SKILL MOVES: a foot-to-foot dribble feint (DODGE with the ball) and a slow-motion highlight move (SKILL)
  skill: {
    enabled: true,
    feintTime: 0.3,     // how long the foot-to-foot shimmy lasts
    feintCD: 0.5,       // seconds before the next feint (press again to go back the other way)
    feintSide: 1.35,    // sideways speed of the shimmy vs run speed (exaggerated on purpose)
    feintForward: 0.8,  // forward speed kept during the shimmy
    wrongFootRange: 150, // a defender in front and this close can be sent the wrong way...
    wrongFootChance: 0.55, // ...with this chance per feint
    wrongFootTime: 0.45, // seconds the wrong-footed defender spins
    cooldown: 10,       // seconds between slow-motion skill moves (shared by the team)
    range: 320,         // a defender must be in front of you and this close to pull one off
    chipRange: 170,     // a defender straight in front and this close (or sliding in, or the keeper) gets the ball chipped over them
    slowScale: 0.25,    // game speed during the move (0.25 = four times slower)
    moveTime: 0.42,     // length of the move in game time (about 1.7 real seconds at 0.25)
    beatenTime: 1.1,    // seconds the beaten defender spins or sits on the floor
    aiChance: { rookie: 0.03, easy: 0.08, normal: 0.15, hard: 0.22, insane: 0.3 }, // CPU: chance per decision to try one when a defender is close
  },

  // 12. PENALTY SHOOTOUT when a match ends level (js/penalties.js). Off = golden goal instead.
  // A kick is 'soft' (let go too early), 'perfect' (let go in the green, same window as open-play shots) or 'wild' (held too long).
  pens: {
    enabled: true,
    kicks: 5,            // kicks each before sudden death
    aimTime: 9,          // seconds a human may wait before the kick starts charging by itself
    maxHold: 0.9,        // SHOOT held this long fires on its own (wild)
    flight: { soft: 0.29, perfect: 0.21, wild: 0.22 }, // game seconds from the spot to the goal line
    slowScale: 0.4,      // game speed while the ball flies, so a human keeper can react
    reach: { soft: 92, perfect: 113, wild: 108 },      // how far from the middle full stick aims (the post is at 135)
    wildSpread: 38,      // a wild kick lands up to this far from the aim...
    overChance: 0.25,    // ...or goes over the bar this often
    diveSpeed: 430,      // keeper dive speed: reaches a perfect corner only by guessing early
    saveReach: { stand: 30, dive: 36 },                // the keeper stops a ball this close
    cpuRead: 0.12, cpuReadSkill: 0.3, // CPU keeper: chance to go the right way = cpuRead + cpuReadSkill x its keeper skill
    perfectRead: 0.5,    // ...times this against a perfect kick
    resultTime: 1.7,     // seconds to enjoy (or not) each result
  },
};

// 🥁 SHOCKWAVE power-up: a blast that throws rivals back, then a force field that keeps them away
const SHOCKWAVE = {
  blastRadius: 480,   // rivals this close get thrown back the moment you use it
  blastPush: 1100,    // throw speed right next to you (fades to about half at the edge)
  blastDown: 0.9,     // seconds the blasted rivals stay down
  fieldTime: 3.0,     // seconds the force field lasts after the blast
  fieldRadius: 230,   // rivals can't get closer than this while the field is up
  fieldPush: 900,     // how fast the field shoves rivals back out (units per second)
};

// 🧲 MAGNET power-up: the ball is pulled to your feet from across the pitch, and rivals get it yanked off them
const MAGNET = {
  time: 5.0,          // seconds the magnet stays switched on
  pullRadius: 950,    // a loose ball this close gets dragged towards you
  pullSpeed: 1150,    // how fast the ball flies to you when pulled (units per second)
  grip: 4.5,          // how quickly the ball bends towards you (higher = snappier)
  yankRadius: 300,    // a rival with the ball this close gets it pulled off their feet...
  yankTime: 0.4,      // ...after the magnet tugs on it for this many seconds
};

// Gear: multipliers on the existing character stats (speed, power, tackle). 1 = unchanged.
const GEAR = {
  none:    { name: 'No Gear',          speed: 1,    power: 1,    tackle: 1 },
  boots:   { name: 'Heavy Boots',      speed: 0.88, power: 1.2,  tackle: 1.1 },
  sandals: { name: 'Feather Sandals',  speed: 1.15, power: 0.85, tackle: 0.9 },
  armour:  { name: 'Shin Armour',      speed: 0.92, power: 0.95, tackle: 1.3 },
  socks:   { name: 'Lucky Socks',      speed: 1.05, power: 1.1,  tackle: 0.8 },
};
const GEAR_KEYS = Object.keys(GEAR);
function gearLabel(k) {
  const g = GEAR[k]; if (!g) return '';
  const f = (n, v) => v === 1 ? '' : `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}% ${n}`;
  return [f('SPD', g.speed), f('PWR', g.power), f('TKL', g.tackle)].filter(Boolean).join(' ');
}

// URL overrides: ?mech=a,b (only these) or ?mech=-a,-b (all except these)
(function applyMechUrl() {
  try {
    const q = new URLSearchParams(location.search).get('mech');
    if (!q) return;
    const parts = q.split(',').map(s => s.trim()).filter(Boolean);
    const only = parts.filter(s => !s.startsWith('-'));
    if (only.length) for (const k in MECH) MECH[k].enabled = only.includes(k);
    for (const s of parts.filter(s => s.startsWith('-'))) if (MECH[s.slice(1)]) MECH[s.slice(1)].enabled = false;
  } catch (e) { /* no URL access: keep defaults */ }
})();
