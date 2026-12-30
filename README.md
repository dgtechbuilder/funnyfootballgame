# ⚽🏆 MONATE CUP: Africa's Most Ridiculous Football Tournament

*"Monate" means fun (also nice, enjoyable) in Sesotho, Setswana and Sepedi.*

Monate Cup is a chaotic, arcade-style football game for 1–6 players that runs in the browser.

- **Teams:** 4 outfield players plus a goalkeeper, led by larger-than-life captains from across Africa.
- **View:** a low, side-on broadcast camera.
- **Characters:** every team is drawn in its own 3D style (blocky, anime, claymation, realistic, voxel, low-poly, painted streetwear, papercraft, chibi and retro pixel), and the players turn to face where they run. The animals are light 2D anime-style sprites. See [Team art styles](#team-art-styles).
- **Almost no assets:** everything in play is drawn and synthesized in code, including the amapiano soundtrack (log drums, shakers and jazzy piano chords), the vuvuzelas and the players' voices. The only images are two small menu portraits (Amara and Tendai, in `art/`), fetched the first time their menu is shown.
- **Players talk back:** they yelp "EISH!", "CHAI!" and "HAIBO!" when flattened, shout "E DON ENTER!" and ululate after goals, and sulk "WAHALA..." when they lose. Tackles thump, the net swishes and rattles, keeper gloves smack and the crowd goes "OOOH" at the woodwork.
- **No build step to play:** just open the page. The published site is bundled and minified automatically.
- **Built for slow connections and old phones:** about 200 KB on the first visit, then it **plays fully offline** and adjusts its graphics to the device. See [Slow connections and slow devices](#slow-connections-and-slow-devices).

**Play online:** https://dgtechbuilder.github.io/funnyfootballgame/

---

## Quick start

1. Open the game, either online or locally (see below).
2. Click the page once to enable sound.
3. Press **▶ PLAY**, or Enter, or A on a controller.
4. **Who's Playing?** Each keyboard or controller picks a team: move it left or right, or click the arrows. A controller joins a team automatically the first time you press one of its buttons.
5. Pick each team's **captain**, then a **stadium**, then set the **Match Rules** and press **KICK OFF!**

Everything can be done with the mouse, keyboard, controller or touch.

### Cup mode

**🏆 CUP MODE** on the title screen is a knockout cup against the CPU: eight teams, a quarter-final, a semi-final and a final.

1. **Who's Playing?** works as usual, except that everyone who joins plays on *your* team.
2. Pick **your captain**. The draw picks seven other captains and a stadium for every tie.
3. On the bracket, set the **heat** (the CPU level for the quarter-final: 1 Plain Pap, 2 Gentle or 3 Pepper) and the match length, then press **PLAY**. The CPU gets one level hotter every round, so a Gentle start means Pepper in the semi-final and Scotch Bonnet in the final.
4. Draws go to a [penalty shootout](#penalty-shootouts). Lose once and you're out; the rest of the cup is played out so you see who lifts the trophy.

The other ties are played off camera with a quick simulated score. The cup in progress is saved on the device, so you can close the game and carry on later (even offline). Cups won are counted on the **CUP MODE** button. Knocked out? The result screen shows how many rounds you won, your best cup and the real margin when it was close, and **NEW CUP** starts a fresh draw with the same captain straight away. Quitting a match from the pause menu goes back to the bracket without counting it.

### First match: the coach

The first real match on a device comes with a coach. A card under the scoreboard shows one tip at a time, with the buttons for the controller you're holding: run, pass, shoot, tackle, then score a goal. Until the first four are done the clock waits and the CPU plays at its easiest, so you can practise without falling behind. After that the clock runs and the CPU plays at the level you picked. **🎓 SKIP THE TIPS** in the pause menu turns the coach off. Once finished or skipped it doesn't come back on that device (it's remembered in `localStorage` as `monate-coach`).

### Play locally

Open `index.html` in a modern browser. Double-clicking the file works, and so does serving the folder (for example `python3 -m http.server`).

### Deployment

The game is a static site. Every push to `main` builds it (`npm ci && npm run build`, output in `dist/`) and redeploys it to GitHub Pages automatically. Pull requests run the same build as a check.

Players get new versions on their own: the game downloads an update in the background and uses it the next time it is opened (a toast says when one is ready). A running match is never interrupted.

### Crash reports (Sentry)

The published game can send its errors to Sentry, so a crash on a player's device reaches the team with the game version and the device's connection. It stays off until the repository has these settings (*Settings → Secrets and variables → Actions*):

- variable `SENTRY_DSN`: the Sentry project's DSN (*Project settings → Client Keys*);
- variables `SENTRY_ORG` and `SENTRY_PROJECT`, and secret `SENTRY_AUTH_TOKEN` (an organization token): the deploy then sends source maps to Sentry and deletes them, so reports show the real code and players never download the maps.

With `SENTRY_DSN` set, the build adds a tiny `js/monitor.js` before the game script; the Sentry SDK (`tools/sentry-sdk.mjs`) is a separate file that downloads after the game has loaded, so the first visit stays fast. Reports carry no name, cookies, query string or console messages; in the Sentry project's *Security & Privacy* settings, turn on **Data Scrubber** and **Prevent Storing of IP Addresses**. Reports made offline wait on the device (up to 30) and go when the signal returns; at most 25 go per visit. Errors the game catches and logs (a frame that fails) are reported too. Playing from the source folder, pull-request builds and `?nosentry` send nothing.

---

## Slow connections and slow devices

Monate Cup is meant to work for players with a weak or patchy connection and a modest phone, for example in remote areas.

### Loading and offline play

- **One trip for the code:** the build joins the 19 game scripts into one minified file (622 KB of source becomes about 146 KB gzipped). The first visit is about 215 KB in 8 requests, all from the game's own site, with no third-party domains to look up.
- **Fonts are self-hosted:** no Google Fonts round trips. If they are slow, the game starts with a system font and swaps them in when they arrive.
- **A loading screen straight away:** it is plain HTML in the page, so it shows before the game script arrives. After 4 seconds it explains the wait, and if the download fails it says so and offers **Try again**.
- **Plays offline after the first visit:** a service worker (`sw.js`) stores everything the game needs on the device. Later launches start from the device without touching the network, including in airplane mode. The game can also be installed to the home screen (it has a web app manifest).
- **Safe updates:** each build gets its own version and cache, and an update is only used once every file of it has downloaded. A half-finished download on a dropped connection is never used.
- **Nothing in play needs the internet:** matches, music and voices are generated on the device. The only online action is sending a character suggestion. When offline, the suggestion is saved, and the game reminds you to send it when the connection is back.

### Adaptive graphics

Almost all of the frame cost is filling pixels. Blur is the most visible loss, so the game drops decoration first and resolution last:

| Level | Canvas resolution | What changes |
|---|---|---|
| HIGH | up to 2× (sharp on high-DPI screens) | everything |
| SHARP | up to 2× | plainer roofs on the town, no soft grass patches, fewer particles, no glow |
| MEDIUM | up to 1.5× | as SHARP |
| LOW | 1× | no shop signs or water tanks in the town, plain grass, fewest particles |
| LOWEST | 0.75× | as LOW |

The resolution steps only apply to the match scene (pitch, town, players). All words, menus and the HUD are always drawn as real text at the screen's full sharpness (up to 2×), so they never go blurry or pixelated on the lower levels.

- **AUTO (the default)** measures the real frame rate. It steps down when the game runs below about 45 fps and steps back up after a stretch of smooth play. If a step down does not help (for example a 30 Hz screen or battery saver), it undoes it and keeps the nicer picture. The level that worked is remembered for the next launch (as `monate-gfx-level2` in `localStorage`).
- **Choose it yourself** with the **🖥** button on the title screen and the pause menu (AUTO → HIGH → LOW), or from the URL: `index.html?gfx=low`, `?gfx=high`, `?gfx=auto`.
- **The game keeps real speed on slow devices:** the simulation runs in fixed steps of at most 50 ms. A device that only draws 12 to 20 frames a second runs two or three steps per frame, so matches don't turn into slow motion and the physics behaves the same as on a fast machine.

### Lighting looks

Pause a match and use the **💡 LIGHTING** row (click it, press confirm, or LEFT / RIGHT on it) to switch between four looks. The choice is saved in this browser as `monate-lighting` in `localStorage`; an unknown or missing value means Key light.

| Look | What you see |
|---|---|
| **Flat** | Even light: the block avatars, heads and ball have no light and dark sides, no thrown shadows, no shadow over the far side, no glow. Only the small dark spots under players, the ball and the power-up boxes stay, because they show where things in the air are. |
| **Key light** (default) | The original look: one sun / floodlight from the upper left lights one side of every block and leaves the other darker, players throw a soft shadow, and the town shades the far side of the pitch. Drawing is exactly the same as before the looks were added. |
| **Fill + rim** | Softer shading (the dark sides are filled in, shadows are lighter) plus a back light from behind on the right that draws a bright edge, warm by day and cool at night, along the outline of each block avatar, its head and the ball. |
| **Glow + fog** | The ball, the goal posts and crossbars, the power-up boxes, the hyper orb and the magnet and shockwave rings glow, and distance haze in the stadium's sky colour tints the town and the far side of the pitch. The haze is drawn behind the players, ball and goals, so it never hides them. |

The looks live in `js/lighting.js` (`LIGHTING_LOOKS`, `getLighting()`, `setLighting(id)`, and `Lighting.apply(stadium)`, which the renderer calls each frame). Glows are cached radial sprites added with `lighter` blending, and the fog is one cached gradient strip, so a look costs no `shadowBlur` and allocates nothing per frame. On LOW graphics the goal-post glow and the glowing rings under power-ups are skipped. The other team art styles (anime, clay, comic and so on) keep their own painted shading; the voxel style and the original blocky avatars follow the looks.

### Developing

- `index.html` in the source folder loads the separate scripts, so edits show on reload. When served from `localhost`, the service worker runs in a network-first mode that never serves stale files. Add `?nosw` to the URL to skip it entirely.
- `npm ci && npm run build` produces `dist/`. Serve that folder (for example `cd dist && python3 -m http.server`) to test the real offline behaviour.
- A new script file must be added to the scripts block in `index.html`. The build reads the list from there.

---

## Controls

### Keyboard and controllers

|                 | Move           | Pass / Switch | Shoot (hold) | Tackle (hold) / Juke | Item       | Power      | Dodge      | Slow-mo skill |
|-----------------|----------------|---------------|--------------|----------------------|------------|------------|------------|---------------|
| Keyboard 1      | `W A S D`      | `F` / `J`     | `G` / `K` / `Space` | `H` / `L`     | `R` / `I`  | `Q` / `U`  | `E` / `O`  | `T` / `Y`     |
| Keyboard 2      | Arrows         | `,` / Num1    | `.` / Num2   | `/` / Num3           | `'` / Num0 | `;` / Num4 | `]` / Num5 | `\` / Num6    |
| Xbox            | Stick / D-pad  | A             | B / RT       | X / LT               | Y          | LB         | Right stick flick / RB | Click right stick (RS) / View |
| PlayStation     | Stick / D-pad  | ✕             | ○ / R2       | □ / L2               | △          | L1         | Right stick flick / R1 | R3 / Share |
| Switch / 8BitDo | Stick / D-pad  | B             | A / ZR       | Y / ZL               | X          | L          | Right stick flick / R | Click right stick / − |
| Touch           | Drag left side | PASS          | SHOOT        | TACKLE               | USE (only while carrying an item) | POWER | DODGE (tap or swipe) | SKILL (only while you have the ball) |

**Touch screens:** drag anywhere on the left half to run; the buttons sit in the bottom-right corner. The item button only appears while your team is carrying an item, and shows which one (for example 🍌 PEEL). The POWER button fills up like a clock and glows when your power is ready. The camera frames the action slightly left of centre, so the goal you're attacking isn't hidden behind the buttons. Phones in landscape get a compact menu layout with bigger buttons. For a full-screen game on iPhone, use Share → Add to Home Screen.

Other keys:

- `Esc`, `P` or Start: pause.
- `N`: mute.
- `M`: music on or off.

**Pause menu → 🎮 CONTROLS:** shows the controls for every keyboard and controller in the game, with a tab per device. Pick an action and press the new key or button to change it. If that key was already in use, the two actions swap. Each tab has **Reset to default**. Keyboard layouts are saved in the browser; controller layouts are saved per controller, and the stick and D-pad keep working after a button change. `Esc`, `P`, `N`, `M`, `Tab`, `Backspace` and `Enter` stay reserved for menus.

**Pause menu → ❓ HOW TO PLAY:** every special move (perfect shots, super strikes, one-timers, power tackles, jukes, dodges, powers, items, the hyper strike) written with *your* buttons, plus your captain's signature and squad powers.

### Mouse

You can click everything in the menus: buttons, captains, stadiums and option arrows.

- Click a captain or stadium once to select it, then click it again (or press **NEXT**) to confirm.
- Every screen has **BACK** / **NEXT** buttons.
- During a match, a **❚❚ PAUSE** button appears in the top-left corner.

### Controllers in the browser

Controllers work through the browser's Gamepad API. Up to **4 controllers plus 2 keyboard players** can play at once.

- **Press a button first.** Browsers hide a controller until you press one of its buttons, for privacy reasons. After that, the game puts the controller on a team automatically:
  - a second controller joins the other team;
  - a controller woken up mid-match joins straight away.
- **Use Chrome or Edge for the best support.** Firefox and Safari also work, using built-in layouts for non-standard controllers.
- **Open the game in its own tab** (https:// or a local file). Embedded frames can block controllers.
- **Windows:** fake "virtual controllers" (Steam Input, vJoy, some RGB keyboards and headsets) are ignored, and real controllers always get a player slot.

The game recognises each controller family and shows its own button labels:

- Xbox (360, One, Series)
- PlayStation (DualShock 3/4, DualSense)
- Nintendo Switch Pro and Joy-Con
- 8BitDo
- Logitech F310/F710
- Steam Controller / Deck
- phone controllers (Backbone, Razer Kishi, GameSir)
- retro USB / SNES-style pads
- any generic gamepad

**🎮 CONTROLLERS screen** (on the title screen, the Who's Playing? screen and the pause menu):

- **Live test:** every button, the stick, and the raw button and axis numbers exactly as the browser reports them. If nothing appears there, the browser can't see the controller.
- **REMAP:** a 12-step wizard that works for any controller. You can also hold any button on the controller for 2 seconds to start it. Remaps are saved in your browser for that controller.
- **RUMBLE:** test vibration. Rumble on tackles, shots, goals and super strikes can be switched off in Match Rules (**Rumble / Phone Buzz**). On Android phones the same moments give a short buzz; iPhones don't allow it.

---

## How it plays

### Shooting

- Shots always fly at the goal. Hold the stick up or down to pick a corner.
- The wind-up is very short: **tap** Shoot for a quick shot, or **hold** it briefly for full power.
- **Perfect shot:** hold Shoot and release while the needle is in the **green** part of the meter under your player. A perfect shot is faster and *goalie-breaking*: the keeper is much less likely to save it, and gets knocked over if they do.
- **Passing flow:** every pass that finds a teammate lights a blue pip under the player on the ball, up to five. Each one adds 3% speed to your next shot. A shot, a goal or losing the ball starts it again. Both teams follow the same rule.
- **One-timer:** press Shoot while a pass is on its way to you for an instant **PERFECT** volley.

### Super strikes (captains)

With your **captain** near the opponent's goal, hold Shoot to full charge. A ring then shrinks towards a green circle: release when they line up.

| Captain | From | Super strike |
|---|---|---|
| Oga Dayo Danfo | 🇳🇬 Nigeria | **Danfo Dash:** the ball becomes a yellow Lagos bus |
| Kip "The Wind" Kiprotich | 🇰🇪 Kenya | **Rift Valley Lightning:** zig-zag lightning |
| Auntie Ama Makola | 🇬🇭 Ghana | **Market Day Madness:** splits into three balls, and only one is real |
| Uncle Hamada | 🇪🇬 Egypt | **Pyramid Punt:** drops from the sky |
| Doctor Wahala | 🇨🇲 Cameroon | **Wahala Warp:** teleports |
| Madame Fatou Ataya | 🇸🇳 Senegal | **Ataya Twister:** a huge curve with a teapot |
| Sipho Vuvuzela | 🇿🇦 South Africa | **Amapiano Blast:** the keeper can't stop dancing |
| Ranger Juma | 🇹🇿 Tanzania | **Kilimanjaro Cannon:** fired from a cannon |
| Little Amara Afropuff | 🇺🇬 Uganda | **Puff Puff Parachute:** floats down from the sky |
| Tendai "Turbo" Moyo | 🇿🇼 Zimbabwe | **Home Time Hurricane:** zig-zags like a boy late for dinner |

### Tackles, jukes and dodges

- **Tackle:** slide into a player to knock them down. A tackled player **stays down for 1.5 s**.
- **Perfect tackle:** hold Tackle and release in the green part of the meter. It slides further and hits harder. A quick tap gives a normal tackle.
- **Off-ball foul:** tackling someone who is more than **5 m from the ball**, and isn't the player a pass is heading to, gives the victim's team a **free item**. If their item slots are already full, it's used straight away. A red **OFF-BALL FOUL!** banner shows who did it and what was given.
- **Juke:** press Tackle while you have the ball to spin away from defenders.
- **Dodge:** dodge in any direction (2 s cooldown).
  - **Controller:** flick the **right stick** the way you want to go (works on controllers the browser reads with the standard layout, which covers Xbox, PlayStation and most modern pads). RB / R1 + the left stick also works.
  - **Keyboard:** press DODGE and a direction, in either order. Holding a direction while you press DODGE goes that way at once; pressing DODGE first waits 0.15 s for a direction.
  - **Touch:** tap DODGE while steering with your left thumb to dodge that way, or swipe across the DODGE button to dodge the way you swipe.
  - With no direction at all you sidestep.
  - Dodge just as an enemy tackle arrives for a **PERFECT DODGE**: +30% speed for 1.5 s. A mistimed dodge still moves you but gives no boost.

### Feints and slow-motion skill moves

- **Feint (foot to foot):** press **Dodge while you have the ball**. Your player shimmies the ball from one foot to the other with a big, over-the-top lean and steps sideways, ball glued to their feet. Press it again to go back the other way (it alternates feet; a direction on the right stick or swipe picks the side). It also dodges tackles like a normal dodge, PERFECT DODGE included, and a defender right in front can buy it and spin the wrong way ("WRONG-FOOTED!").
- **Slow-mo skill move:** press **Slow-mo skill** with the ball and a defender in front of you (a **⏱ SLOW-MO** prompt under your player shows the button when one is on). Time drops to a quarter speed, cinema bars slide in, the camera pushes in and the move's name slams onto the screen. What your player does depends on where the defender is:
  - **Defender off to one side:** an elastico / side switch. A huge fake one way, then a whip round the other side; the defender lunges at the fake and spins.
  - **Defender straight in front and close, sliding in, or the keeper:** the ball is flicked over their head (rainbow flick, sombrero, over the keeper) and your player hops round them to collect it as it lands.
  - The move recharges in 10 s for the whole team. With nobody in front it just says so and costs nothing. Touch players get a **SKILL** button above POWER while they have the ball; it fills like a clock while recharging.
- The CPU uses both too, more often at higher levels.

The tuning numbers (feint distance, wrong-foot chance, slow-motion speed, recharge, CPU chance) live in `skill` in `js/config.js`; `?mech=-skill` turns both off and gives Dodge its old behaviour with the ball.

### Penalty shootouts

A match that ends level goes to penalties: best of five each, then sudden death. It stops as soon as one team can't catch up. Captains kick first and keepers take the fifth. Change it with **If It's A Draw** in Match Rules (Penalties, Golden Goal or Leave It); cup ties always go to penalties.

- **Taking one:** push up or down to aim, hold **Shoot** and let go in the **green** for a fast kick right into the corner. Let go early and it's slow and easier to reach; hold too long and it goes wild, sometimes over the bar.
- **In goal:** push up or down to dive, or stay still for the middle. The kick flies in slow motion, so you can react to an ordinary one, but you have to guess early to reach a perfect one.
- **Two players on one screen:** the aim marker is hidden when a human is in goal. Team-mates sharing a side take turns.

The tuning numbers live in `pens` in `js/config.js`; the code is in `js/penalties.js`. `?mech=-pens` turns shootouts off (level matches then go to golden goal).

### Wall passes

The side walls are part of the pitch, like in five-a-side. Use them to get the ball round a defender.

- **Wall pass (a one-two with the wall):** with the ball, near a side wall, point the stick at the wall (straight at it or diagonally forward) and press **Pass**. The ball bounces off the wall and comes back onto your line further up the pitch, timed for you to run onto it. A dotted line and a ring on the grass show where it will go before you press. Press **Shoot** as it comes back to you for a first-time volley.
- **Bank pass:** if a defender blocks a pass to a teammate and the wall is free, the pass goes off the wall around them instead of being lobbed.
- A planned wall pass comes back livelier than an ordinary bounce, and on the thorn-bush walls of the Maasai Mara it keeps its aim instead of springing off.
- The CPU uses wall passes too when it gets squeezed against a wall.

The tuning numbers (bounce, range, how far ahead it comes back, CPU chance) live in `wall` in `js/config.js`.

### Road, town and traffic

There are no stands. A road runs along the far touchline with a small town behind it, and each stadium has its own houses, trees and vehicles (danfos in Lagos, snowy roofs on Kilimanjaro, hover-buses at the Launchpad).

- The low rail stops players, but the ball rolls under it onto the road.
- **Cars, taxis, pickups, minibuses and buses bounce the ball back.** A loose ball picks up some of the vehicle's speed, can bounce off a roof, and gets knocked on if it is run into. When nothing is passing, it comes back off the sponsor boards behind the road.
- **Wall passes and bank passes on that side use the traffic:** the dotted line works out which vehicle will be there when the ball arrives and outlines it.
- The road slopes towards the pitch, so the ball always rolls back into play.

The tuning numbers (bounce, vehicle speeds, how busy the road is) live in `traffic` in `js/config.js`; `?mech=-traffic` puts a plain wall back on the touchline and empties the road. The towns are set per stadium in `town` in `js/data.js`.

### Special powers

Every player has a silly power on the **POWER** button:

- **Captains** have a signature power that recharges in 13 s.
- **Teammates** have a squad power that recharges in 9 s.

The orange meter beside your items shows when your power is ready, and an icon pops up next to your player tag.

| Team | Captain's signature power | Squad power (all teammates) |
|---|---|---|
| Danfo Demolition FC | 📯 **HONK HONK!** The danfo horn blows everyone in front away | 💨 **OSHOFREE!** A speed burst and a shoulder barge |
| Rift Valley Rockets | 🌪️ **SECOND WIND:** huge speed, and nobody can tackle you | 👟 **SPRINT:** a burst of Kenyan pace |
| Black Star Bandits | 🥄 **WOODEN SPOON:** a spin that whacks everyone nearby and steals the ball | 💰 **LAST PRICE!** A haggle shield; tackles bounce off |
| Nile Crocodiles | 🎳 **BELLY BOWLING:** inflates and rolls through defenders | 🫃 **BELLY BUMP:** knocks over anyone close |
| Wahala Labs United | 🌀 **PORTAL GUN:** teleports far ahead, ball and all | 💨 **SMOKE BOMB:** poof, reappears to the side |
| Teranga Tea Party | 🫖 **TEA BREAK:** nearby rivals must stop for tea | ☕ **TEA SPLASH:** hot tea makes a rival slip and spin |
| Soweto Groove Machine | 📢 **VUVUZELA BLAST:** rivals in front, keepers included, cover their ears | 🕺 **GWARA GWARA:** a dance-spin dodge; anyone close starts dancing |
| Serengeti Stampede | 🦓 **STAMPEDE!** A herd of zebras and wildebeest charges across the pitch | 🦁 **LION ROAR:** nearby rivals panic and flee |

### Hyper strike (ultimate)

A glowing 🔮 **hyper orb** drops onto the pitch every 35 s. Run over it to grab it, then:

1. Get the **ball** and move within range of the goal.
2. Make sure no defenders are in the **zone in front of the goal**. While you hold the orb, the zone is outlined in **green** when it's clear and **red** when it's blocked.
3. **Hold POWER** to charge it up.
4. Press the **3 button prompts** in time.

Success plays a cutscene and an arcing power kick into the net worth **1 goal**. Failure loses the orb and gives the ball to the other team. While you hold both the orb and the ball, POWER triggers the hyper strike instead of your normal power.

### Goalkeepers

- **Distribution:** after a catch, the keeper doesn't just hoof it. A teammate makes a run to an open spot in midfield, marked **GET OPEN!** on the pitch for human teams. If you're playing, control switches to that teammate. The keeper passes to their feet as soon as they're open, or after about 2 seconds at the latest.
- When the ball is far away, keepers get distracted by 📱 phone calls, 🍢 suya, 🤳 selfies and 💤 naps, so they react late when it comes back.
- Now and then they grow **STRETCHY ARMS** to reach a shot they otherwise couldn't.

### Power-ups

Grab the `?` crates. Each team can hold two items. They show under the scoreboard, and a card pops up for a few seconds saying what you picked up, what it does and which button uses it.

- 🍌 **Plantain Peel:** dropped behind you; whoever steps on it spins out.
- 🐔 **Market Chicken:** a homing chicken.
- 🥥 **Coconut Bomb:** thrown ahead; the blast hits both teams.
- 🌶️ **Scotch Bonnet:** fire feet that knock opponents over.
- 🍩 **Puff-Puff Power:** you grow huge and flatten whoever you touch.
- ❄️ **Harmattan Freeze:** turns nearby rivals to ice.
- 🧪 **Tiny Tonic:** makes the whole rival team tiny.
- 🐝 **Killer Bees:** chase down the ball carrier.
- 🧲 **Scrapyard Magnet:** for **5 seconds** the ball is pulled to your feet from across the pitch. A loose ball bends towards you (it can even drag a rival's shot off course), and if a rival is dribbling close to you, the magnet tugs for a moment and then rips the ball off their boots. While it's on, rivals can't pick the ball off your feet (a hard tackle still knocks it loose, but the magnet pulls it straight back). Rivals can't grab the ball while it's flying to you. The magnet cuts out while you're knocked down, spun round or stunned (for example by Tendai's tag), and comes back on when you're up again. Keepers and giant Puff-Puff players are too heavy to rob. The tuning numbers (time, pull range and speed, yank range) live in `MAGNET` in `js/config.js`.
- 🥁 **Talking Drum Shockwave:** a BOOM that throws every nearby rival back and knocks them over, then a glowing force field around you for **3 seconds** that nobody can step into. Rivals can't tackle you or steal the ball while it's up, so you get time to line up a shot, scope a pass or run at goal. The tuning numbers (blast radius, push, field size and time) live in `SHOCKWAVE` in `js/config.js`.

The team that concedes a goal gets an item to help it catch up.

The CPU uses everything above: powers, items, dodges, super strikes and hyper strikes.

### Pitch chaos: animals, obstacles and helpers

With **Stadium Hazards** on, the pitch gets busier as the match goes on.

**Walking animals.** These are 2D anime-style animals (clean ink outlines, one cel-shade tone, big sparkly eyes that blink, and a blush) with proper walk cycles. They're solid, so players bump into them and the ball bounces off. Each one does something to the game:

| Animal | Where | What it does |
|---|---|---|
| 🐘 Elephant | Maasai Mara | Sprays water from its trunk. Players in front slip, and the ball gets blasted away. |
| 🦒 Giraffe | Maasai Mara | Heads any ball that comes within reach, including high lobs. |
| 🦓 Zebra | Maasai Mara | Chases loose balls and hoofs them anywhere. It barges ball carriers too. |
| 🐪 Camel | Sahara | Sits down in the way, and spits at the nearest player, who spins out. |
| 🐐 Goat | Every stadium | Charges and headbutts the nearest player. |
| 🐧 Penguins | Kilimanjaro | Belly-slide across the pitch in a group, scattering players. |

A hard shot that hits an animal can knock a **? crate** loose. Juma's Stampede power uses the same anime zebras and wildebeest.

**Random events.** One pops up every 11–17 seconds.

| Event | Type | What happens |
|---|---|---|
| 🍢 Snack vendor | Helper | The first player to reach her gets a **free power-up**, or a speed boost if their item slots are already full. |
| 🛩️ Supply drop | Helper | A plane drops three **? crates** across the pitch. |
| ☀️ Sunshine zone | Helper | Stand in it for a speed boost. |
| 🔴 Springboard | Helper | Launches the ball high, and bounces players with a speed boost. |
| 🏃 Pitch invader | Obstacle | A fan runs on, **steals the ball** and runs off with it. Tackle him to win it back and earn a **free power-up**. |
| 🌪️ Dust devil | Obstacle | Spins players around, and swirls the ball up before flinging it out. |
| 🌧️ Mud puddle | Obstacle | A rain cloud leaves mud that slows players down and stops the ball. |

These all sit on top of each stadium's own hazards: lightning, power cuts, meteors and UFOs.

---

## Stadiums

| Stadium | Walls | Hazard |
|---|---|---|
| Lagos Power Arena | Electric fence (players tackled into it are shown as skeletons) | Lightning, and NEPA power cuts that black out the pitch |
| Nyiragongo Bowl | Lava rock | Meteor showers |
| Kilimanjaro Summit | Snowbanks, on an ice pitch | Penguin belly-slides (Cape Town penguins who took a wrong turn) |
| Maasai Mara Savannah | Thorn bushes that bounce you back | Elephants, giraffes and zebras walking the pitch |
| Sahara Oasis | Sand dunes, on a slow sandy pitch | Camels and goats |
| Afronaut Launchpad | Force field, with low gravity | Alien abductions |

## Characters

**👥 CHARACTERS** on the title screen shows every captain: country, team, backstory, stats, super strike, signature and squad powers, squad names and catchphrases.

### Team art styles

Each team plays in its own 3D look, worn by the captain, the squad and the keeper. The style is shown on a purple tag on the captain screen and in the Characters gallery.

| Team | Captain | Style |
|---|---|---|
| Danfo Demolition FC | Dayo | **Blocky:** chunky Roblox-style blocks |
| Rift Valley Rockets | Kip | **Anime:** spiky hair, big shiny eyes, cel shading |
| Black Star Bandits | Auntie Ama | **Claymation:** squishy, glossy plasticine |
| Nile Crocodiles | Hamada | **Realistic:** life-like proportions and soft light |
| Wahala Labs United | Dr Wahala | **Voxel:** Minecraft-style cubes and pixel faces |
| Teranga Tea Party | Madame Fatou | **Low-poly:** sharp faceted polygons |
| Soweto Groove Machine | Sipho | **Painted:** loose brushwork, oversized jacket, rolled trousers, hi-tops |
| Serengeti Stampede | Juma | **Papercraft:** cut-out paper with a white edge |
| Kampala Kids XI | Amara | **Chibi:** huge heads, tiny bodies, blushing cheeks |
| Bulawayo Bolts | Tendai | **Retro pixel:** a chunky 16-bit sprite |

To change a team's style, set `style` on its captain in `js/data.js` (the names are the keys of `CHAR_STYLES` in `js/styles.js`). Fan-suggested captains use the blocky style. The comic book style (`comic`) is not worn by any team at the moment.

The painted style lives in `js/painted.js`. It has an outfit ready for every captain (`PT_FITS`, with hats and hair in `PT_GEAR`), so setting `style: 'painted'` is all it takes to paint another team.

**💡 Suggest a character:** a form for a new captain (name and country, plus nickname, team, backstory, power idea, super strike name, catchphrase, look, kit colour and skin tone). Saved suggestions appear in the gallery with their own blocky portrait. **Send** opens a pre-filled GitHub issue on this repository (needs a free GitHub account); **Copy** puts the text on the clipboard instead.

---

## Match Rules

| Option | Choices |
|---|---|
| Match length | 1, 2, 3 or 5 minutes |
| CPU difficulty | Five levels: **1 Plain Pap** (training: the CPU is slow, almost never tackles, rarely steals and its keeper lets plenty in), **2 Gentle** (the default), **3 Pepper**, **4 Scotch Bonnet**, **5 Peri-Peri** (no mercy). A card beside the list shows the CPU's speed, shooting, tackling, keeper, pressing and brains for the chosen level |
| Power-ups | On / off |
| Stadium hazards | On / off |
| If it's a draw | Penalties (default) / Golden goal / Leave it |
| Commentator voice | Off / on (uses the browser's text-to-speech, preferring a Nigerian, South African, Kenyan, Ghanaian or Tanzanian English voice when the device has one) |
| Player voices | On (built-in synth voices with tonal, sing-song African intonation) / Accent (the device's African-English text-to-speech voices, e.g. in Edge on Windows; falls back to the synth) / Off |
| Screen effects | Full / Gentle / Off: shake and flashes (also in the pause menu; remembered on the device) |
| Rumble / phone buzz | On / off (controllers, and Android phones in touch play) |
| Left / right team gear | No Gear, Heavy Boots, Feather Sandals, Shin Armour, Lucky Socks |

**Gear** raises some stats and lowers others for a team's outfield players (not the keeper):

| Gear | Speed | Power | Tackle |
|---|---|---|---|
| Heavy Boots | −12% | +20% | +10% |
| Feather Sandals | +15% | −15% | −10% |
| Shin Armour | −8% | −5% | +30% |
| Lucky Socks | +5% | +10% | −20% |

---

## Tuning and testing the mechanics

**CPU difficulty** lives in the `DIFF` table at the top of `js/game.js`. Every factor steps up at every level:

| Factor | 1 Plain Pap | 2 Gentle | 3 Pepper | 4 Scotch Bonnet | 5 Peri-Peri |
|---|---|---|---|---|---|
| Run speed | 0.74 | 0.86 | 1.0 | 1.06 | 1.12 |
| Shot accuracy | 0.3 | 0.5 | 0.75 | 0.9 | 1.0 |
| Shot power | 0.62 | 0.78 | 0.92 | 1.0 | 1.08 |
| Shooting range | 0.62 | 0.76 | 0.9 | 1.0 | 1.12 |
| Corner aim | 0.35 | 0.55 | 0.75 | 0.9 | 1.0 |
| Keeper reaction (s) | 0.6 | 0.38 | 0.2 | 0.11 | 0.06 |
| Keeper saves | 0.38 | 0.6 | 0.9 | 1.05 | 1.18 |
| Tackle rate | 0.07 | 0.22 | 0.32 | 0.52 | 0.8 |
| Steal rate | 0.08 | 0.3 | 0.6 | 0.9 | 1.2 |
| Your knockdown time | 0.5 | 0.65 | 0.8 | 0.9 | 1.0 |
| Players pressing you | 1.0 | 1.4 | 1.8 | 2.2 | 2.6 |
| Decision time | 1.8 | 1.4 | 1.0 | 0.85 | 0.7 |
| Passing under pressure | 0.2 | 0.35 | 0.5 | 0.65 | 0.8 |
| Dodge rate | 0.04 | 0.12 | 0.24 | 0.34 | 0.45 |
| Super-strike timing | 0.2 | 0.38 | 0.6 | 0.8 | 0.95 |
| Item and power use | 0.15 | 0.4 | 0.85 | 1.25 | 1.7 |
| Marking radius | 120 | 200 | 300 | 380 | 460 |

Ten systems can each be switched off. All their numbers and on/off flags live in **`js/config.js`**:

- timed dodge
- charged tackles and shots
- tackle immobilize
- off-ball foul
- hyper strike
- gear
- pitch chaos (animals and events)
- keeper distribution
- wall play (wall passes and bank passes)
- traffic (cars and buses the ball bounces off)

To test one mechanic on its own without editing code, add it to the URL:

| URL | Effect |
|---|---|
| `index.html?mech=dodge` | only the dodge is on |
| `index.html?mech=dodge,hyper` | only dodge and hyper strike are on |
| `index.html?mech=-hyper,-gear` | everything except hyper strike and gear is on |

Names: `dodge`, `charge`, `immobilize`, `offBall`, `hyper`, `gear`, `chaos`, `keeperPass`, `wall`, `traffic`.

**Balance note:** with everything on, a 3-minute match has around 15–19 goals. The main things to change in `js/config.js`:

- `immobilize.duration`: how long a tackled player stays down (default 1.5 s).
- `hyper.points`: goals per hyper strike (default 1).
- `hyper.spawnEvery`: seconds between orbs (default 35).
- `chaos.interval` and `chaos.weights`: how often each animal and event appears. Set a weight to 0 to remove that event.

**Adding a character's own hyper strike:** add an entry to `HYPER_STRIKES` in `js/game.js` (the existing `powerKick` is the template), then set `hyper: '<key>'` on that captain in `js/data.js`. Captains without one use the power kick.

---

## Code layout

| File | What it holds |
|---|---|
| `index.html` | Page shell, loading screen, self-hosted fonts and service-worker registration; loads the scripts in order |
| `sw.js` | Service worker: stores the game for offline play and handles updates |
| `tools/build.mjs` | Build for the published site: one minified, content-hashed script, plus the service worker's file list |
| `js/perf.js` | Adaptive graphics quality (resolution, town detail, grass, particles), driven by the measured frame rate |
| `js/lighting.js` | The four lighting looks (Flat, Key light, Fill + rim, Glow + fog): the look table, the saved choice and the glow and fog helpers the renderer uses |
| `js/config.js` | Tunable numbers and on/off flags for the add-on mechanics, gear definitions, `?mech=` URL toggles |
| `js/data.js` | Captains, signature and squad powers, stadiums, items, names, keeper antics and commentary |
| `js/feel.js` | Screen effects setting (Full, Gentle, Off) and progress bars, shared with Kunta's other web games |
| `js/audio.js` | WebAudio sound effects (body hits, net, glove catches, post clangs, crowd), vuvuzelas and the amapiano music sequencer (log-drum bass, swung shakers, Rhodes chords, pad, flute lead) |
| `js/voice.js` | Player voices: a formant speech synth that sings the speech-bubble words with tonal melodies, rolled R's and ululation, plus optional African-English text-to-speech |
| `js/input.js` | Keyboard, mouse, touch and gamepads: controller-family detection, player slots, raw button layouts, D-pads that report as one "hat" axis, custom remaps, per-action key and button remapping, rumble |
| `js/creatures.js` | 2D anime-style animals (elephant, giraffe, zebra, camel, goat, penguin, wildebeest) with walk cycles, and the pitch NPCs |
| `js/draw.js` | Drawing helpers, the ball, and the blocky Roblox-style characters (flat-shaded 3D boxes that turn with the player) |
| `js/painted.js` | The painted streetwear style: brushes, outfits, hair and headgear |
| `js/styles.js` | The team art styles: a light 3D rig (hips, knees, feet, shoulders, elbows, hands) projected with the camera, and how each style paints limbs, torso and head |
| `js/game.js` | Match simulation: physics, AI, keepers, tackles, dodges, shots, super and hyper strikes, powers, items, hazards, gear |
| `js/town.js` | The road, traffic and town: vehicle movement, the ball bouncing off cars, buses and boards, and drawing the houses, trees and vehicles |
| `js/chaos.js` | Animal behaviours and the random obstacle and helper events, tied into power-ups |
| `js/render.js` | Perspective camera, stadiums, pitch, entities, effects, meters and HUD |
| `js/main.js` | Clickable menus, controller setup and remap wizard, pause (controls remapping and How to Play), results, and the main loop |
| `js/characters.js` | The Characters gallery and the suggest-a-character form |
| `js/cup.js` | Cup mode: the draw, the bracket screen, rising CPU heat per round, simulated CPU ties, and the saved cup and trophy count |
| `js/coach.js` | The coach for a first match: one tip at a time for the player's own controller, clock paused and CPU eased while practising, Skip the tips in pause |
