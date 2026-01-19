// game.js — Full rebuild (NO getImageData, NO auto-crop, NO cross-origin pixel reads)
// Works even when you open index.html via file://
// Player sprite: uses your 3x3 sheet with manual frame positions + manual crop + desired height.
//
// REQUIREMENTS in your HTML:
// <canvas id="game"></canvas>
// <div id="overlay" class="overlay hidden"></div>
// <button id="musicBtn" class="musicBtn">🔊 Music</button>
//
// FILES expected (same as before):
// images/player_sprite.png
// images/p01.jpg/jpeg ... p30.jpg/jpeg
// music/world.mp3, music/gallery.mp3, music/park.mp3, music/letters.mp3
//
// If your CSS hides the canvas or overlay, fix CSS. This JS does not use getImageData at all.

(() => {
  // ===========================
  // Canvas setup
  // ===========================
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: true });

  const overlay = document.getElementById("overlay");
  let overlayOpen = false;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // ===========================
  // Music System
  // ===========================
  const Music = {
    enabled: false,
    current: null,
    tracks: {},
    volume: 0.45,
    fadeTime: 900,
  };

  function loadMusic() {
    Music.tracks.world = new Audio("music/world.mp3");
    Music.tracks.gallery = new Audio("music/gallery.mp3");
    Music.tracks.park = new Audio("music/park.mp3");
    Music.tracks.letters = new Audio("music/letters.mp3");

    for (const k in Music.tracks) {
      const a = Music.tracks[k];
      a.loop = true;
      a.volume = 0;
    }
  }
  loadMusic();

  function fadeVolume(audio, from, to, duration, done) {
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      audio.volume = from + (to - from) * t;
      if (t < 1) requestAnimationFrame(step);
      else done && done();
    }
    requestAnimationFrame(step);
  }

  function stopAllMusic() {
    for (const k in Music.tracks) {
      const a = Music.tracks[k];
      a.pause();
      a.currentTime = 0;
      a.volume = 0;
    }
    Music.current = null;
  }

  function playMusic(name) {
    if (!Music.enabled) return;
    if (Music.current === name) return;
    const next = Music.tracks[name];
    if (!next) return;

    if (Music.current) {
      const cur = Music.tracks[Music.current];
      fadeVolume(cur, cur.volume, 0, Music.fadeTime, () => cur.pause());
    }

    next.currentTime = 0;
    next.play().catch(() => {});
    fadeVolume(next, next.volume, Music.volume, Music.fadeTime);

    Music.current = name;
  }

  const musicBtn = document.getElementById("musicBtn");
  if (musicBtn) {
    musicBtn.addEventListener("click", () => {
      if (!Music.enabled) {
        Music.enabled = true;
        musicBtn.textContent = "🔇 Music";
        playMusic("world");
      } else {
        Music.enabled = false;
        musicBtn.textContent = "🔊 Music";
        stopAllMusic();
      }
    });
  }

  // ===========================
  // Memory Gallery Data
  // ===========================
  const memoryPhotos = Array.from({ length: 30 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    const ext =
      i + 1 <= 3 || i + 1 === 6 || i + 1 === 9 || i + 1 >= 11 ? "jpeg" : "jpg";
    return { src: `images/p${n}.${ext}`, caption: `Memory #${i + 1} 💗` };
  });

  // ===========================
  // World + Zones
  // ===========================
  const world = { w: 2600, h: 1600 };
  const cam = { x: 0, y: 0 };

  const ZONES = {
    gallery: { x: 500, y: 360, w: 280, h: 180, label: "Memory Gallery", hint: "Press E" },
    park: { x: 1750, y: 420, w: 320, h: 200, label: "Mini-Game Park", hint: "Press E" },
    letters: { x: 1200, y: 1150, w: 360, h: 220, label: "Love Letters Room", hint: "Press E" },
    cat: {
  x: 60,
  y: world.h - 400,
  w: 260,
  h: 180,
  label: "Cat Corner 🐾",
  hint: "Press E"
},

  };

  const ZONE_LABEL_POS = {
  gallery: { x: 650, y: 400 }, // roof position (world coords)
};

  // ===========================
// Image Assets (PNG overlays)
// ===========================
const Assets = {};
function loadImage(key, src) {
  const img = new Image();
  img.src = src;
  Assets[key] = img;
  return img;
}

// Place backdrops (big aesthetic PNGs)
loadImage("place_gallery", "images/places/gallery.png");
loadImage("place_park", "images/places/park.png");
loadImage("place_letters", "images/places/letters.png");
loadImage("place_cat", "images/places/memo.png");


// Props (optional examples)
loadImage("prop_bench", "images/props/bench.png");
loadImage("prop_lantern", "images/props/lantern.png");
loadImage("prop_tree1", "images/props/tree1.png");
loadImage("prop_flowers", "images/props/flowers.png");


// Cat game images
loadImage("cat_idle", "images/cat/cat_idle.png");
loadImage("cat_happy", "images/cat/cat_happy.png");
loadImage("cat_angry", "images/cat/cat_angry.png");
loadImage("cat_bowl", "images/cat/bowl.png");

loadImage("cat_fish", "images/cat/fish.png");
loadImage("cat_chicken", "images/cat/chicken.png");
loadImage("cat_milk", "images/cat/milk.png");
loadImage("cat_chocolate", "images/cat/chocolate.png");
loadImage("cat_chili", "images/cat/chili.png");
loadImage("cat_yarn", "images/cat/yarn.png");

const PLACES = [
  {
    key: "gallery",
    zone: ZONES.gallery,
    imgKey: "place_gallery",
    // tweak until it fits perfectly:
    offsetX: -40,
    offsetY: -90,
    scale: 1.0,
  },
  {
    key: "park",
    zone: ZONES.park,
    imgKey: "place_park",
    offsetX: -60,
    offsetY: -110,
    scale: 1.0,
  },
  {
    key: "letters",
    zone: ZONES.letters,
    imgKey: "place_letters",
    offsetX: -70,
    offsetY: -120,
    scale: 1.0,
  },

  {
  key: "cat",
  zone: ZONES.cat,
  imgKey: "place_cat",
  offsetX: -60,
  offsetY: -110,
  scale: 1.0,
},

];



  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function rand(min, max) { return min + Math.random() * (max - min); }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }
  function getActiveZone() {
    for (const k in ZONES) {
      if (pointInRect(player.x, player.y, ZONES[k])) return ZONES[k];
    }
    return null;
  }
  function isNearZone(zone) {
    const cx = zone.x + zone.w / 2;
    const cy = zone.y + zone.h / 2;
    return dist(player.x, player.y, cx, cy) < 220;
  }

  // ===========================
  // Input
  // ===========================
  const keys = new Set();

// ===========================
// Mobile Controls (D-pad + E)
// ===========================
function isTouchDevice() {
  return (("ontouchstart" in window) || navigator.maxTouchPoints > 0);
}

function pressKey(k) {
  keys.add(k);
}
function releaseKey(k) {
  keys.delete(k);
}

function bindHold(el, downFn, upFn) {
  const onDown = (e) => {
    e.preventDefault();
    downFn();
  };
  const onUp = (e) => {
    e.preventDefault();
    upFn();
  };

  el.addEventListener("touchstart", onDown, { passive: false });
  el.addEventListener("touchend", onUp, { passive: false });
  el.addEventListener("touchcancel", onUp, { passive: false });

  el.addEventListener("mousedown", onDown);
  window.addEventListener("mouseup", onUp);
}

function installMobileControls() {
  if (!isTouchDevice()) return;

  const ui = document.createElement("div");
  ui.className = "mobileControls";
  ui.innerHTML = `
    <div class="dpad">
      <div></div>
      <button class="dpadBtn" id="btnUp">▲</button>
      <div></div>

      <button class="dpadBtn" id="btnLeft">◀</button>
      <div></div>
      <button class="dpadBtn" id="btnRight">▶</button>

      <div></div>
      <button class="dpadBtn" id="btnDown">▼</button>
      <div></div>
    </div>

    <div class="actionPad">
      <button class="actionBtn" id="btnE">E<small>Interact</small></button>
    </div>
  `;
  document.body.appendChild(ui);

  // D-pad maps to WASD so it works everywhere (overworld + park + cat bowl)
  bindHold(document.getElementById("btnUp"),   () => pressKey("w"), () => releaseKey("w"));
  bindHold(document.getElementById("btnDown"), () => pressKey("s"), () => releaseKey("s"));
  bindHold(document.getElementById("btnLeft"), () => pressKey("a"), () => releaseKey("a"));
  bindHold(document.getElementById("btnRight"),() => pressKey("d"), () => releaseKey("d"));

  // E is a TAP, not hold
  const eBtn = document.getElementById("btnE");
  eBtn.addEventListener("touchstart", (ev) => {
    ev.preventDefault();
    // trigger same behavior as keyboard E
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }));
  }, { passive: false });

  eBtn.addEventListener("mousedown", (ev) => {
    ev.preventDefault();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }));
  });
}

// Prevent iOS page scroll bounce during play
window.addEventListener("touchmove", (e) => {
  if (!overlayOpen) e.preventDefault();
}, { passive: false });

installMobileControls();


  window.addEventListener("keydown", (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

  // Interact with E
  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() !== "e") return;
    if (overlayOpen) return;

    const zone = getActiveZone();
    if (!zone) return;

    if (zone === ZONES.gallery) openGallery();
    else if (zone === ZONES.park) openParkGame();
    else if (zone === ZONES.letters) openLettersRoom();
    else if (zone === ZONES.cat) openCatGame();

  });

  // Close overlay with ESC
  window.addEventListener("keydown", (e) => {
    if (!overlayOpen) return;
    if (e.key.toLowerCase() === "escape") closeOverlay();
  });

  // ===========================
  // Player
  // ===========================
  const player = {
    x: world.w / 2,
    y: world.h / 2,
    r: 18,
    speed: 260,
    vx: 0,
    vy: 0,
  };

// ===========================
// Player Sprite (separate PNGs per direction)
// Folder: sprites/down|up|left|right/walk_0.png etc
// ===========================
const playerSprite = {
  dirs: ["down", "up", "left", "right"],
  frames: 3,
  images: {},

  loaded: false,
  dir: "down",
  frame: 0,
  fps: 10,
  time: 0,

  desiredHeightPx: 86, // tweak 70–95

baseH: null,
scale: 1,



};

function loadPlayerSprites() {
  let total = 0;
  let loaded = 0;

  for (const dir of playerSprite.dirs) {
    playerSprite.images[dir] = [];
    for (let i = 0; i < playerSprite.frames; i++) {
      total++;
      const img = new Image();
      img.onload = () => {
        loaded++;

if (playerSprite.baseH == null) {
  playerSprite.baseH = img.height;
  playerSprite.scale = playerSprite.desiredHeightPx / playerSprite.baseH;
}



        if (loaded === total) {
          playerSprite.loaded = true;
          console.log("✅ Direction sprites loaded");
        }
      };
      img.onerror = () => console.warn("❌ Missing sprite:", img.src);

      // IMPORTANT: matches your folder layout
      img.src = `sprites/${dir}/walk_${i}.png`;

      playerSprite.images[dir].push(img);
    }
  }
}
loadPlayerSprites();


  // ===========================
  // Particles
  // ===========================
  const Particles = {
    petals: [],
    sparkles: [],
    petalTarget: 120,
    spawnPadding: 220,
    windX: 18,
    windY: 6,
    petalMinSpeed: 18,
    petalMaxSpeed: 42,
    sparkleLife: 0.55,
  };

  function spawnPetal() {
    const left = cam.x - Particles.spawnPadding;
    const right = cam.x + canvas.width + Particles.spawnPadding;
    const top = cam.y - Particles.spawnPadding;
    const bottom = cam.y + canvas.height + Particles.spawnPadding;

    const side = Math.floor(Math.random() * 3);
    let x, y;
    if (side === 0) { x = rand(left, right); y = top; }
    else if (side === 1) { x = left; y = rand(top, bottom); }
    else { x = right; y = rand(top, bottom); }

    return {
      x, y,
      r: rand(6, 14),
      vx: Particles.windX + rand(Particles.petalMinSpeed, Particles.petalMaxSpeed),
      vy: Particles.windY + rand(Particles.petalMinSpeed * 0.2, Particles.petalMaxSpeed * 0.6),
      wobble: rand(0.8, 2.3),
      wobbleT: rand(0, Math.PI * 2),
      rot: rand(0, Math.PI * 2),
      rotSpd: rand(-1.2, 1.2),
      kind: Math.random() < 0.65 ? "petal" : "heart",
      alpha: rand(0.10, 0.22),
    };
  }

  function ensurePetals() {
    while (Particles.petals.length < Particles.petalTarget) {
      Particles.petals.push(spawnPetal());
    }
  }

  function spawnSparkle(x, y, strength = 1) {
    Particles.sparkles.push({
      x, y,
      vx: rand(-40, 40) * strength,
      vy: rand(-60, 20) * strength,
      r: rand(2.0, 4.5) * strength,
      life: Particles.sparkleLife,
    });
  }

  function updateParticles(dt) {
    ensurePetals();

    for (let i = Particles.petals.length - 1; i >= 0; i--) {
      const p = Particles.petals[i];
      p.wobbleT += dt * p.wobble;
      p.rot += dt * p.rotSpd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x += Math.sin(p.wobbleT) * 12 * dt;

      const pad = Particles.spawnPadding + 250;
      if (
        p.x < cam.x - pad || p.x > cam.x + canvas.width + pad ||
        p.y < cam.y - pad || p.y > cam.y + canvas.height + pad
      ) {
        Particles.petals[i] = spawnPetal();
      }
    }

    for (let i = Particles.sparkles.length - 1; i >= 0; i--) {
      const s = Particles.sparkles[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 90 * dt;
      if (s.life <= 0) Particles.sparkles.splice(i, 1);
    }
  }

  function drawPetalShape(r) {
    ctx.fillStyle = "#ff7aa6";
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.9, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTinyHeartShape(r) {
    ctx.fillStyle = "#ff5a8b";
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.05, r * 0.35, 0, Math.PI * 2);
    ctx.arc( r * 0.35, -r * 0.05, r * 0.35, 0, Math.PI * 2);
    ctx.lineTo(0, r * 0.75);
    ctx.closePath();
    ctx.fill();
  }

  function drawPetals() {
    for (const p of Particles.petals) {
      const sx = p.x - cam.x;
      const sy = p.y - cam.y;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;

      if (p.kind === "petal") drawPetalShape(p.r);
      else drawTinyHeartShape(p.r);

      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawSparkles() {
    for (const s of Particles.sparkles) {
      const sx = s.x - cam.x;
      const sy = s.y - cam.y;
      const fade = Math.max(0, Math.min(1, s.life / Particles.sparkleLife));
      ctx.globalAlpha = 0.6 * fade;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ===========================
  // NPC Hearts (wander + message)
  // ===========================
  const NPC = {
    hearts: [],
    count: 8,
    messages: [
      "I’m proud of you 💗",
      "You make my world softer 🌸",
      "Come here 🫶",
      "You’re my favorite person 😭❤️",
      "Forever us ✨",
      "I love you more every day 💌",
      "You’re doing amazing 🥰",
      "Kiss tax: pay now 😘",
    ],
    msg: { text: "", t: 0, dur: 1.6 },
  };

  function spawnNPCHeart() {
    const margin = 120;
    return {
      x: rand(margin, world.w - margin),
      y: rand(margin, world.h - margin),
      r: rand(14, 18),
      vx: rand(-45, 45),
      vy: rand(-45, 45),
      wob: rand(0.8, 1.8),
      wobT: rand(0, Math.PI * 2),
    };
  }

  function initNPCHearts() {
    NPC.hearts = [];
    for (let i = 0; i < NPC.count; i++) NPC.hearts.push(spawnNPCHeart());
  }

  function popNPCMessage() {
    NPC.msg.text = NPC.messages[Math.floor(Math.random() * NPC.messages.length)];
    NPC.msg.t = 0;
  }
  initNPCHearts();

  function updateNPCHearts(dt) {
    if (NPC.msg.t < NPC.msg.dur) NPC.msg.t += dt;

    for (const h of NPC.hearts) {
      h.wobT += dt * h.wob;
      h.x += (h.vx + Math.sin(h.wobT) * 12) * dt;
      h.y += (h.vy + Math.cos(h.wobT) * 12) * dt;

      const pad = 70;
      if (h.x < pad || h.x > world.w - pad) h.vx *= -1;
      if (h.y < pad || h.y > world.h - pad) h.vy *= -1;

      if (dist(player.x, player.y, h.x, h.y) < (player.r + h.r + 8)) {
        for (let i = 0; i < 18; i++) spawnSparkle(h.x, h.y, 1.25);
        popNPCMessage();
        Object.assign(h, spawnNPCHeart());
      }
    }
  }

  function drawTinyHeartAt(x, y, r) {
    ctx.fillStyle = "#ff5a8b";
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.05, r * 0.35, 0, Math.PI * 2);
    ctx.arc(x + r * 0.35, y - r * 0.05, r * 0.35, 0, Math.PI * 2);
    ctx.lineTo(x, y + r * 0.75);
    ctx.closePath();
    ctx.fill();
  }

  function drawNPCHearts() {
    for (const h of NPC.hearts) {
      const sx = h.x - cam.x;
      const sy = h.y - cam.y;

      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(sx, sy, h.r * 2.3, 0, Math.PI * 2);
      ctx.fillStyle = "#ff5a8b";
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.95;
      drawTinyHeartAt(sx, sy, h.r);
      ctx.restore();
    }
  }

  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawNPCMessage() {
    if (!NPC.msg.text) return;
    const fade = 1 - Math.min(1, NPC.msg.t / NPC.msg.dur);
    if (fade <= 0) return;

    const w = 420, h = 56;
    const x = (canvas.width - w) / 2;
    const y = 120;

    ctx.save();
    ctx.globalAlpha = 0.75 * fade;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    roundRect(x, y, w, h, 16);
    ctx.fill(); ctx.stroke();

    ctx.globalAlpha = 1 * fade;
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.font = "16px Segoe UI, sans-serif";
    ctx.fillText(NPC.msg.text, x + 18, y + 35);
    ctx.restore();
  }

  // ===========================
  // Day/Night + Stars
  // ===========================
  const Magic = { t: 0, cycle: 70, stars: [], starCount: 160 };

  function lerp(a, b, t) { return a + (b - a) * t; }

  function initMagic() {
    Magic.stars = [];
    for (let i = 0; i < Magic.starCount; i++) {
      Magic.stars.push({
        x: Math.random() * world.w,
        y: Math.random() * world.h,
        r: 0.7 + Math.random() * 1.8,
        tw: 0.6 + Math.random() * 1.8,
        p: Math.random() * Math.PI * 2,
      });
    }
  }
  initMagic();

  function updateMagic(dt) {
    Magic.t += dt;
    for (const s of Magic.stars) s.p += dt * s.tw;
  }

  function nightAmount() {
    const u = (Magic.t % Magic.cycle) / Magic.cycle;
    return (1 - Math.cos(u * Math.PI * 2)) / 2;
  }

  function drawStars(n) {
    const a = Math.min(1, (n - 0.15) / 0.85);
    ctx.save();
    for (const s of Magic.stars) {
      const sx = s.x - cam.x;
      const sy = s.y - cam.y;
      if (sx < -20 || sy < -20 || sx > canvas.width + 20 || sy > canvas.height + 20) continue;
      const tw = 0.6 + 0.4 * Math.sin(s.p);
      ctx.globalAlpha = a * tw * 0.75;
      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ===========================
  // Decorations
  // ===========================
  const Deco = { trees: [], bushes: [], benches: [], balloons: [], fountain: { x: 0, y: 0, t: 0 } };

  function initDecorations() {
    Deco.fountain.x = world.w / 2;
    Deco.fountain.y = world.h / 2 + 120;

    Deco.trees = [];
    for (let i = 0; i < 28; i++) {
      Deco.trees.push({ x: rand(120, world.w - 120), y: rand(120, world.h - 120), s: rand(0.8, 1.5) });
    }

    Deco.bushes = [];
    for (let i = 0; i < 40; i++) {
      Deco.bushes.push({ x: rand(80, world.w - 80), y: rand(80, world.h - 80), r: rand(12, 26) });
    }

    Deco.benches = [{ x: 430, y: 700 }, { x: 1500, y: 980 }, { x: 2100, y: 680 }];

    Deco.balloons = [];
    for (let i = 0; i < 14; i++) {
      Deco.balloons.push({ x: rand(200, world.w - 200), y: rand(200, world.h - 200), bob: rand(0.8, 1.8), t: rand(0, Math.PI * 2), r: rand(10, 16) });
    }
  }
  initDecorations();

  function updateDecorations(dt) {
    Deco.fountain.t += dt;
    for (const b of Deco.balloons) b.t += dt * b.bob;
  }

  function drawTree(x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    ctx.fillStyle = "rgba(120,70,40,0.55)";
    ctx.fillRect(-10, 10, 20, 42);

    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#33c06e";
    ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-22, 10, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(22, 10, 26, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawBench(x, y) {
    ctx.save();
    ctx.globalAlpha = 0.20;
    ctx.fillStyle = "rgba(120,70,40,0.7)";
    ctx.fillRect(x - 34, y - 10, 68, 14);
    ctx.fillRect(x - 34, y - 26, 68, 10);
    ctx.fillRect(x - 28, y + 2, 8, 16);
    ctx.fillRect(x + 20, y + 2, 8, 16);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFountain(x, y, t) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, 48, 0, Math.PI * 2);
    ctx.fill();

    const ripple = (Math.sin(t * 2.2) + 1) / 2;
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = "rgba(80,160,255,0.8)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 12 + ripple * 20 + i * 10;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (Math.random() < 0.03) spawnSparkle(Deco.fountain.x, Deco.fountain.y - 10, 1.4);

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawBalloon(x, y, r) {
    ctx.save();
    ctx.globalAlpha = 0.22;

    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + r);
    ctx.lineTo(x, y + r + 28);
    ctx.stroke();

    ctx.fillStyle = "rgba(255,90,139,0.9)";
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.12;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.25, r * 0.25, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFlower(x, y) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 5; i++) {
      const a = i * (Math.PI * 2 / 5);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,200,0,0.9)";
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawDecorations() {
    for (const b of Deco.bushes) {
      const sx = b.x - cam.x, sy = b.y - cam.y;
      if (sx < -60 || sy < -60 || sx > canvas.width + 60 || sy > canvas.height + 60) continue;
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = "#38b26b";
      ctx.beginPath();
      ctx.arc(sx, sy, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const t of Deco.trees) {
      const sx = t.x - cam.x, sy = t.y - cam.y;
      if (sx < -120 || sy < -220 || sx > canvas.width + 120 || sy > canvas.height + 220) continue;
      drawTree(sx, sy, t.s);
    }

    for (const bench of Deco.benches) drawBench(bench.x - cam.x, bench.y - cam.y);

    drawFountain(Deco.fountain.x - cam.x, Deco.fountain.y - cam.y, Deco.fountain.t);

    for (const b of Deco.balloons) {
      const sx = b.x - cam.x;
      const sy = (b.y - cam.y) + Math.sin(b.t) * 10;
      drawBalloon(sx, sy, b.r);
    }

    for (let i = 0; i < 45; i++) {
      const x = (i * 57) % world.w;
      const y = (i * 93) % world.h;
      const sx = x - cam.x, sy = y - cam.y;
      if (sx < -30 || sy < -30 || sx > canvas.width + 30 || sy > canvas.height + 30) continue;
      drawFlower(sx, sy);
    }
  }


function glow(x, y, r, a=0.25) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,200,140,${a})`);
  g.addColorStop(1, `rgba(255,200,140,0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI*2);
  ctx.fill();
}



  // ===========================
  // Draw helpers
  // ===========================
  function drawGrid() {
    ctx.globalAlpha = 0.15;
    ctx.lineWidth = 1;
    const step = 80;
    const startX = Math.floor(cam.x / step) * step;
    const startY = Math.floor(cam.y / step) * step;

    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    for (let x = startX; x < cam.x + canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x - cam.x, 0);
      ctx.lineTo(x - cam.x, canvas.height);
      ctx.stroke();
    }
    for (let y = startY; y < cam.y + canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y - cam.y);
      ctx.lineTo(canvas.width, y - cam.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawLandmark(zone) {
 let sx = zone.x - cam.x;
let sy = zone.y - cam.y;

if (zone === ZONES.gallery) {
  sx = ZONE_LABEL_POS.gallery.x - cam.x;
  sy = ZONE_LABEL_POS.gallery.y - cam.y;
}


    if (isNearZone(zone)) {
      const n = nightAmount();
      ctx.save();
      ctx.globalAlpha = 0.35 + n * 0.25;
      ctx.fillStyle = "rgba(255,120,200,0.35)";
      ctx.beginPath();
      ctx.arc(sx + zone.w / 2, sy + zone.h / 2, Math.max(zone.w, zone.h) * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.lineWidth = 3;

    roundRect(sx, sy, zone.w, zone.h, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.font = "16px Segoe UI, sans-serif";
    ctx.fillText(zone.label, sx + 18, sy + 34);

    if (isNearZone(zone)) {
      ctx.fillStyle = "rgba(255,90,139,0.95)";
      ctx.font = "14px Segoe UI, sans-serif";
      ctx.fillText(zone.hint, sx + 18, sy + 58);
      if (Math.random() < 0.06) spawnSparkle(zone.x + zone.w / 2, zone.y + zone.h / 2, 1.2);
    }
  }


function drawPlaces() {
  for (const p of PLACES) {
    const z = p.zone;
    const img = Assets[p.imgKey];
    if (!img || !img.complete) continue;

    const x = z.x + p.offsetX - cam.x;
    const y = z.y + p.offsetY - cam.y;

    const w = img.width * p.scale;
    const h = img.height * p.scale;

    ctx.imageSmoothingEnabled = true; // PNG art looks nicer smoothed
    ctx.drawImage(img, x, y, w, h);
    ctx.imageSmoothingEnabled = false;
  }
}




  // ===========================
  // World drawing
  // ===========================
  function drawWorld() {
    const n = nightAmount();

    const r = Math.floor(lerp(253, 20, n));
    const g = Math.floor(lerp(231, 25, n));
    const b = Math.floor(lerp(239, 45, n));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (n > 0.15) drawStars(n);

    drawPetals();
    drawPlaces();
    drawDecorations();

    // ===========================
// Night glows for places 🌙✨
// ===========================
if (n > 0.25) {
  for (const p of PLACES) {
    const z = p.zone;
    glow(
      z.x + z.w / 2 - cam.x,
      z.y + 20 - cam.y,
      220,
      0.18 + n * 0.18
    );
  }
}

    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 6;
    ctx.strokeRect(-cam.x + 20, -cam.y + 20, world.w - 40, world.h - 40);

    drawGrid();

    drawLandmark(ZONES.gallery);
    drawLandmark(ZONES.park);
    drawLandmark(ZONES.letters);
    drawLandmark(ZONES.cat);

  }

  // ===========================
  // Player drawing (manual crop + foot anchor)
  // ===========================
function drawPlayer() {
  const px = player.x - cam.x;
  const py = player.y - cam.y;

  if (!playerSprite.loaded) {
    ctx.fillStyle = "#ff5a8b";
    ctx.beginPath();
    ctx.arc(px, py, player.r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const img = playerSprite.images[playerSprite.dir][playerSprite.frame];

  const scale = playerSprite.scale;
  const w = img.width * scale;
  const h = img.height * scale;

  const dx = px - w / 2;
  const dy = py - h * 0.85; // foot anchor

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, dx, dy, w, h);
}


  // ===========================
  // HUD
  // ===========================
  function drawHUD() {
    ctx.fillStyle = "rgba(255,255,255,0.70)";
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;

    roundRect(18, 18, 440, 92, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.font = "16px Segoe UI, sans-serif";
    ctx.fillText("A Little World Made Just For You 💗", 36, 50);

    ctx.fillStyle = "rgba(0,0,0,0.60)";
    ctx.font = "14px Segoe UI, sans-serif";
    ctx.fillText("Move: WASD / Arrow keys", 36, 74);
    ctx.fillText("Go to a place → Press E", 36, 94);

    const zone = getActiveZone();
    if (zone && zone.hint) {
      const boxW = 260, boxH = 52;
      const x = (canvas.width - boxW) / 2;
      const y = canvas.height - boxH - 28;

      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = 2;

      roundRect(x, y, boxW, boxH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.font = "15px Segoe UI, sans-serif";
      ctx.fillText(zone.hint, x + 18, y + 32);
    }
  }

  // ===========================
  // Overlay: Gallery
  // ===========================
  let galleryIndex = 0;

  function openGallery() {
    playMusic("gallery");
    overlayOpen = true;
    overlay.classList.remove("hidden");

    overlay.innerHTML = `
      <div class="galleryModal">
        <div class="galleryHeader">
          <div class="galleryTitle">Memory Gallery 💗</div>
          <button class="galleryClose" id="galClose">✕</button>
        </div>

        <div class="galleryBody">
          <button class="galleryNav" id="galPrev">‹</button>

          <div>
            <div class="galleryImgWrap">
              <img class="galleryImg" id="galImg" alt="memory"/>
            </div>
            <div class="galleryCaption" id="galCap"></div>
          </div>

          <button class="galleryNav" id="galNext">›</button>
        </div>
      </div>
    `;

    document.getElementById("galClose").onclick = closeOverlay;
    document.getElementById("galPrev").onclick = () => showGallery(galleryIndex - 1);
    document.getElementById("galNext").onclick = () => showGallery(galleryIndex + 1);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeOverlay();
    }, { once: true });

    showGallery(galleryIndex);
  }

  function showGallery(i) {
    if (!memoryPhotos.length) return;
    galleryIndex = (i + memoryPhotos.length) % memoryPhotos.length;

    const img = document.getElementById("galImg");
    const cap = document.getElementById("galCap");
    if (!img || !cap) return;

    img.src = memoryPhotos[galleryIndex].src;
    cap.textContent = memoryPhotos[galleryIndex].caption || "";

    img.onerror = () => {
      cap.textContent = `Couldn’t load: ${memoryPhotos[galleryIndex].src}`;
    };
  }

  // ===========================
  // Overlay: Letters
  // ===========================
  const LETTER = {
    text: `My love,

Happy Birthday, my love 🎂💗

Happy birthday to the most beautiful soul I know. Today isn’t just the day you were born it’s the day the world got a little brighter, softer, and kinder, because you exist. I wish I could be right next to you right now, holding your hands, looking into your eyes, and telling you all of this in person… but until that day comes, I hope my words can wrap around you like a hug.

It’s honestly crazy to think that we met almost three months ago, and yet it feels like you’ve been part of my life for so much longer. From the very beginning, something about you, felt different familiar, comforting, safe. We started talking, and suddenly hours didn’t feel like hours anymore. We stayed on call for so long that time just disappeared, like the world paused just for us. Late nights, early mornings, quiet moments, loud laughter… all of it felt so natural with you.

I love how we studied together, even from miles apart. Just knowing you were there on the other side of the screen made everything feel easier. We didn’t just study we motivated each other, supported each other, and turned something ordinary into something special which has stumbbled to what we are right now, cause if i told my past self that i will be with such a wonderfull person like you, never in my life I'd belive myself. Even silence with you feels warm. Even doing “nothing” with you feels like everything.

And oh, the laughter. I’ll never get tired of hearing you laugh. It’s one of my favourite sounds in the world. The way we joke, tease each other, and laugh until our cheeks hurt — those moments are my comfort. You make me smile in ways I didn’t even know I needed. On hard days, thinking about you makes things lighter. On good days, you make them even better.

Being in a long-distance relationship isn’t always easy, but with you, it’s worth it. Every call, every message, every “good morning” and “good night” reminds me why we’re doing this. Distance has never made me feel far from you if anything, it’s shown me how strong our connection really is. No matter how many miles are between us, my heart always feels close to yours.

You mean more to me than I can ever fully put into words. You inspire me. You calm me. You make me feel understood and cared for in a way that’s rare and beautiful. I’m so grateful for you — for your kindness, your patience, your smile, your heart, and the way you choose me every day.

On your birthday, I want you to know how deeply loved you are. I hope this year brings you happiness that makes your heart feel full, dreams that slowly turn into reality, and moments that remind you how special you are. I hope you never forget how amazing, strong, and beautiful you are inside and out.

One day, we won’t have to count the distance. One day, birthdays won’t be messages on a screen but candles we blow out together. Until then, I promise to keep choosing you, loving you, supporting you, and building this “us” — one call, one laugh, one memory at a time.

Happy birthday, my girlfriend, my best friend, my favourite person 💕
I’m so proud to be yours, and I can’t wait to create so many more memories together.

I love you — today, tomorrow, and always. 💗✨`,
    speed: 22,
    typing: false,
    timer: null,
  };

  function stopTyping() {
    LETTER.typing = false;
    if (LETTER.timer) clearTimeout(LETTER.timer);
    LETTER.timer = null;
  }

  function typeLetter(text, el) {
    stopTyping();
    LETTER.typing = true;
    el.textContent = "";

    let i = 0;
    const step = () => {
      if (!LETTER.typing) return;
      el.textContent += text[i] || "";
      i++;
      if (i <= text.length) LETTER.timer = setTimeout(step, LETTER.speed);
      else LETTER.typing = false;
    };
    step();
  }

  function openLettersRoom() {
    playMusic("letters");
    overlayOpen = true;
    overlay.classList.remove("hidden");

    overlay.innerHTML = `
      <div class="galleryModal">
        <div class="galleryHeader">
          <div class="galleryTitle">Love Letters Room 💌</div>
          <button class="galleryClose" id="lettersClose">✕</button>
        </div>

        <div style="padding:18px 18px 22px;">
          <div style="display:flex; gap:12px; flex-wrap:wrap; justify-content:center; margin-bottom:14px;">
            <button class="parkBtn" id="lettersPlay">▶ Type it</button>
            <button class="parkBtn" id="lettersInstant">⚡ Show all</button>
            <button class="parkBtn" id="lettersClear">🧽 Clear</button>
          </div>

          <div style="
            max-width:820px;
            margin:0 auto;
            background:rgba(255,255,255,0.92);
            border:2px solid rgba(0,0,0,0.10);
            border-radius:18px;
            padding:18px 18px 16px;
            box-shadow:0 20px 40px rgba(0,0,0,0.12);
            text-align:left;">
            <div id="letterText" style="font: 16px/1.6 'Segoe UI', sans-serif; color:rgba(0,0,0,0.78); white-space:pre-wrap;"></div>
          </div>

      
        </div>
      </div>
    `;

    document.getElementById("lettersClose").onclick = closeOverlay;

    const out = document.getElementById("letterText");

    document.getElementById("lettersPlay").onclick = () => typeLetter(LETTER.text, out);
    document.getElementById("lettersInstant").onclick = () => { stopTyping(); out.textContent = LETTER.text; };
    document.getElementById("lettersClear").onclick = () => { stopTyping(); out.textContent = ""; };

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeOverlay();
    }, { once: true });

    typeLetter(LETTER.text, out);
  }

  // ===========================
  // Park mini-game
  // ===========================
  let park = null;

  function openParkGame() {
    playMusic("park");
    overlayOpen = true;
    overlay.classList.remove("hidden");

    overlay.innerHTML = `
      <div class="galleryModal">
        <div class="galleryHeader">
          <div class="galleryTitle">Mini-Game Park 🎡 (Catch the Hearts)</div>
          <button class="galleryClose" id="parkClose">✕</button>
        </div>

        <div class="parkWrap">

          <div class="parkHUD">
  <div><b>Score:</b> <span id="parkScore">0</span></div>
  <div><b>Combo:</b> <span id="parkCombo">0</span> <span id="parkMult"></span></div>
  <div><b>Best:</b> <span id="parkBest">0</span></div>
  <div><b>Time:</b> <span id="parkTime">30</span>s</div>
</div>


          <canvas id="parkCanvas" width="900" height="520"></canvas>

          <div class="parkBtns">
            <button class="parkBtn" id="parkStart">Start</button>
            <button class="parkBtn" id="parkRetry" disabled>Retry</button>
          </div>

          <div class="parkTip">Move with <b>WASD / Arrow keys</b>. Collect hearts 💗. Avoid the sad cloud ☁️.</div>
        </div>
      </div>
    `;

    document.getElementById("parkClose").onclick = closeOverlay;

    const c = document.getElementById("parkCanvas");
    const g = c.getContext("2d");

    park = {
  c, g,
  running: false,
  score: 0,

  timeLeft: 30,
  totalTime: 30,
  last: performance.now(),

  combo: 0,
  bestCombo: 0,
  freezeLeft: 0,

  popups: [],

  player: { x: 450, y: 260, r: 18, speed: 320 },
  hearts: [],
  cloud: { x: 120, y: 120, r: 26, vx: 140, vy: 110, baseVx: 140, baseVy: 110 },
};


    document.getElementById("parkStart").onclick = () => startParkGame();
    document.getElementById("parkRetry").onclick = () => resetParkGame(true);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeOverlay();
    }, { once: true });

    drawPark();
  }


// ===========================
// Cat Mini-Game 🐱
// ===========================
let catGame = null;

function openCatGame() {
  playMusic("park"); // reuse cozy track
  overlayOpen = true;
  overlay.classList.remove("hidden");

  overlay.innerHTML = `
    <div class="galleryModal">
      <div class="galleryHeader">
        <div class="galleryTitle">Cozy Cat Corner 🐾</div>
        <button class="galleryClose" id="catClose">✕</button>
      </div>

      <div class="parkWrap">
        <div class="parkHUD">
  <div><b>Score:</b> <span id="catScore">0</span></div>
  <div><b>Streak:</b> <span id="catStreak">0</span></div>
  <div><b>Lives:</b> <span id="catLives">3</span></div>
  <div><b>Time:</b> <span id="catTime">30</span>s</div>
  <div><b>Best:</b> <span id="catBest">0</span></div>
</div>


        <canvas id="catCanvas" width="900" height="520"></canvas>

        <div class="parkBtns">
          <button class="parkBtn" id="catStart">Start</button>
          <button class="parkBtn" id="catRetry" disabled>Retry</button>
        </div>

        <div class="parkTip">
          Move bowl with <b>A/D</b> or <b>←/→</b>. Catch good food 🐟🍗🥛. Avoid bad ☠️.
        </div>
      </div>
    </div>
  `;

  document.getElementById("catClose").onclick = closeOverlay;

  const c = document.getElementById("catCanvas");
  const g = c.getContext("2d");

  catGame = {
    c, g,
    running: false,
    last: performance.now(),

    score: 0,
    streak: 0,
    bestStreak: 0,


timeLeft: 30,     // seconds
lives: 3,
bestScore: Number(localStorage.getItem("cat_bestScore") || 0),

spawnEvery: 0.70, // starts easy
minSpawn: 0.35,   // hardest speed



    mood: "idle",      // idle | happy | angry
    moodLeft: 0,       // seconds remaining for mood

    bowl: { x: c.width / 2, y: c.height - 70, w: 120, h: 40, speed: 520 },
    items: [],
    spawnT: 0,

    popups: [],
  };

  document.getElementById("catStart").onclick = () => startCatGame();
  document.getElementById("catRetry").onclick = () => resetCatGame(true);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeOverlay();
  }, { once: true });

  drawCatGame();
}

function updateCatHUD() {
  const s = document.getElementById("catScore");
  const st = document.getElementById("catStreak");
  const l = document.getElementById("catLives");
  const t = document.getElementById("catTime");
  const b = document.getElementById("catBest");

  if (s) s.textContent = String(catGame.score);
  if (st) st.textContent = String(catGame.streak);
  if (l) l.textContent = String(catGame.lives);
  if (t) t.textContent = String(Math.max(0, Math.ceil(catGame.timeLeft)));
  if (b) b.textContent = String(catGame.bestScore);
}

function catPopup(text, x, y) {
  catGame.popups.push({ text, x, y, vy: -40, life: 1.0 });
}

function resetCatGame(autostart = false) {
  if (!catGame) return;
  catGame.running = false;
  catGame.last = performance.now();

  catGame.score = 0;
  catGame.streak = 0;
  catGame.bestStreak = 0;

  catGame.mood = "idle";
  catGame.moodLeft = 0;

  catGame.items = [];
  catGame.spawnT = 0;
  catGame.popups = [];

  catGame.bowl.x = catGame.c.width / 2;

  updateCatHUD();
  drawCatGame();

  document.getElementById("catRetry").disabled = true;
  document.getElementById("catStart").disabled = false;

  if (autostart) startCatGame();
}

function startCatGame() {
  if (!catGame) return;
  resetCatGame(false);
  catGame.running = true;
  catGame.last = performance.now();

  document.getElementById("catStart").disabled = true;
  document.getElementById("catRetry").disabled = true;

  requestAnimationFrame(tickCat);
}

function endCatGame() {
  catGame.running = false;

  // save best score
  if (catGame.score > catGame.bestScore) {
    catGame.bestScore = catGame.score;
    localStorage.setItem("cat_bestScore", String(catGame.bestScore));
  }

  document.getElementById("catRetry").disabled = false;
  updateCatHUD();
  drawCatGame();
}


function setCatMood(mood, seconds = 0.8) {
  catGame.mood = mood;
  catGame.moodLeft = seconds;
}

function spawnCatItem() {
  const c = catGame.c;

  // weights (tweak if you want)
  const roll = Math.random();
  let type = "fish";
  if (roll < 0.35) type = "fish";
  else if (roll < 0.60) type = "chicken";
  else if (roll < 0.78) type = "milk";
  else if (roll < 0.90) type = "yarn";
  else if (roll < 0.96) type = "chocolate";
  else type = "chili";

  const speed = 140 + Math.random() * 220;

  return {
    type,
    x: 40 + Math.random() * (c.width - 80),
    y: -30,
    r: 18,
    vy: speed,
  };
}

function isGood(type) {
  return type === "fish" || type === "chicken" || type === "milk" || type === "yarn";
}

function pointsFor(type) {
  if (type === "fish") return 2;
  if (type === "chicken") return 1;
  if (type === "milk") return 1;
  if (type === "yarn") return 0; // special effect
  return 0;
}

function rectCircleHit(rect, circ) {
  const cx = Math.max(rect.x - rect.w / 2, Math.min(circ.x, rect.x + rect.w / 2));
  const cy = Math.max(rect.y - rect.h / 2, Math.min(circ.y, rect.y + rect.h / 2));
  return Math.hypot(circ.x - cx, circ.y - cy) < circ.r;
}

function tickCat(now) {
  if (!catGame || !catGame.running) return;
  const dt = (now - catGame.last) / 1000;
  catGame.timeLeft -= dt;
if (catGame.timeLeft <= 0) {
  catGame.timeLeft = 0;
  endCatGame();
  return;
}

// difficulty ramp: slowly spawn faster
catGame.spawnEvery = Math.max(catGame.minSpawn, catGame.spawnEvery - dt * 0.005);

  catGame.last = now;

  // bowl movement
  let ax = 0;
  if (keys.has("a") || keys.has("arrowleft")) ax -= 1;
  if (keys.has("d") || keys.has("arrowright")) ax += 1;

  catGame.bowl.x += ax * catGame.bowl.speed * dt;
  catGame.bowl.x = Math.max(catGame.bowl.w / 2, Math.min(catGame.c.width - catGame.bowl.w / 2, catGame.bowl.x));

  // mood timer
  catGame.moodLeft = Math.max(0, catGame.moodLeft - dt);
  if (catGame.moodLeft <= 0) catGame.mood = "idle";

  // spawn items
  catGame.spawnT += dt;
while (catGame.spawnT >= catGame.spawnEvery) {
  catGame.spawnT -= catGame.spawnEvery; // ✅ correct
  catGame.items.push(spawnCatItem());
}


  // update items
  for (let i = catGame.items.length - 1; i >= 0; i--) {
    const it = catGame.items[i];
    it.y += it.vy * dt;

    // hit bowl?
    if (rectCircleHit(catGame.bowl, it)) {
      if (isGood(it.type)) {
        catGame.streak++;
        catGame.bestStreak = Math.max(catGame.bestStreak, catGame.streak);

        const pts = pointsFor(it.type);
        const mult = 1 + Math.min(3, Math.floor(catGame.streak / 4)); // 1..4
        const gain = pts * mult;

        catGame.score += gain;

        setCatMood("happy", 0.7);
        catPopup(`+${gain} 😻`, it.x, it.y);

        // yarn = cute bonus: clears screen
        if (it.type === "yarn") {
          catPopup("Yarn party! 🧶✨", catGame.bowl.x, catGame.bowl.y - 30);
          catGame.items = [];
        }
      } else {
       // bad item
catGame.streak = 0;
catGame.score = Math.max(0, catGame.score - 1);
catGame.lives -= 1;

setCatMood("angry", 0.9);
catPopup("Nooo! 😾", it.x, it.y);

if (catGame.lives <= 0) {
  catGame.lives = 0;
  endCatGame();
  return;
}

      }

      catGame.items.splice(i, 1);
      continue;
    }

    // missed (fell off)
    if (it.y > catGame.c.height + 40) {
      if (isGood(it.type)) catGame.streak = 0; // missing good breaks streak
      catGame.items.splice(i, 1);
    }
  }

  // popups
  for (let i = catGame.popups.length - 1; i >= 0; i--) {
    const p = catGame.popups[i];
    p.life -= dt;
    p.y += p.vy * dt;
    if (p.life <= 0) catGame.popups.splice(i, 1);
  }

  updateCatHUD();
  drawCatGame();

  requestAnimationFrame(tickCat);
}

function drawCatGame() {
  if (!catGame) return;
  const { g, c } = catGame;

  g.fillStyle = "#fff6fb";
  g.fillRect(0, 0, c.width, c.height);

  // draw cat
  const catImg =
    catGame.mood === "happy" ? Assets.cat_happy :
    catGame.mood === "angry" ? Assets.cat_angry :
    Assets.cat_idle;

  if (catImg && catImg.complete && catImg.naturalWidth > 0) {
    const w = 240, h = 240;
    g.drawImage(catImg, c.width / 2 - w / 2, 40, w, h);
  } else {
    g.font = "120px serif";
    g.fillText("🐱", c.width / 2 - 60, 180);
  }

  // draw bowl
  const bowlImg = Assets.cat_bowl;
 if (bowlImg && bowlImg.complete && bowlImg.naturalWidth > 0) {
    g.drawImage(bowlImg, catGame.bowl.x - catGame.bowl.w / 2, catGame.bowl.y - catGame.bowl.h / 2, catGame.bowl.w, catGame.bowl.h);
  } else {
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(catGame.bowl.x - catGame.bowl.w / 2, catGame.bowl.y - catGame.bowl.h / 2, catGame.bowl.w, catGame.bowl.h);
  }

  // draw items
  for (const it of catGame.items) {
    let img = null;
    if (it.type === "fish") img = Assets.cat_fish;
    if (it.type === "chicken") img = Assets.cat_chicken;
    if (it.type === "milk") img = Assets.cat_milk;
    if (it.type === "chocolate") img = Assets.cat_chocolate;
    if (it.type === "chili") img = Assets.cat_chili;
    if (it.type === "yarn") img = Assets.cat_yarn;

    if (img && img.complete && img.naturalWidth > 0) {
      g.drawImage(img, it.x - 22, it.y - 22, 44, 44);
    } else {
      g.fillStyle = isGood(it.type) ? "#ff5a8b" : "#444";
      g.beginPath();
      g.arc(it.x, it.y, it.r, 0, Math.PI * 2);
      g.fill();
    }
  }

  // popups
  for (const p of catGame.popups) {
    const a = Math.max(0, Math.min(1, p.life));
    g.globalAlpha = a;
    g.fillStyle = "rgba(0,0,0,0.75)";
    g.font = "18px Segoe UI, sans-serif";
    g.fillText(p.text, p.x - 30, p.y);
    g.globalAlpha = 1;
  }

  // if not running show hint
  if (!catGame.running) {
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.font = "22px Segoe UI, sans-serif";
    g.fillText("Press Start to play 🐾", 330, 470);
  }

if (!catGame.running && (catGame.timeLeft === 0 || catGame.lives === 0)) {
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillRect(0, 0, c.width, c.height);

  g.fillStyle = "white";
  g.font = "40px Segoe UI, sans-serif";
  g.fillText("Meow!", 395, 240);

  g.font = "22px Segoe UI, sans-serif";
  g.fillText(`Final score: ${catGame.score}`, 365, 285);

  g.font = "18px Segoe UI, sans-serif";
  g.fillText("Press Retry to play again 🐾", 325, 325);
}


}



  function drawHeart(g, x, y, r, color) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x - r * 0.55, y - r * 0.15, r * 0.55, 0, Math.PI * 2);
    g.arc(x + r * 0.55, y - r * 0.15, r * 0.55, 0, Math.PI * 2);
    g.lineTo(x, y + r * 0.95);
    g.closePath();
    g.fill();
  }

 function spawnHeart() {
  const pad = 40;

  const roll = Math.random();
  let type = "normal";
  if (roll < 0.10) type = "gold";        // 10%
  else if (roll < 0.16) type = "burst";  // 6%

  return {
    x: pad + Math.random() * (park.c.width - pad * 2),
    y: pad + Math.random() * (park.c.height - pad * 2),
    r: type === "gold" ? 18 : 16,
    type,
    life: type === "normal" ? 999 : 5.0, // specials disappear after 5s
  };
}
function parkPopup(text, x, y) {
  park.popups.push({ text, x, y, vy: -30, life: 1.0 });
}


  function circleHit(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r);
  }

 function updateParkHUD() {
  const s = document.getElementById("parkScore");
  const t = document.getElementById("parkTime");
  const c = document.getElementById("parkCombo");
  const b = document.getElementById("parkBest");
  const m = document.getElementById("parkMult");

  if (s) s.textContent = String(park.score);
  if (t) t.textContent = String(Math.max(0, Math.ceil(park.timeLeft)));
  if (c) c.textContent = String(park.combo);
  if (b) b.textContent = String(park.bestCombo);

  const mult = 1 + Math.min(3, Math.floor(park.combo / 3)); // 1..4
  if (m) m.textContent = mult > 1 ? ` (x${mult})` : "";
}


  function resetParkGame(autostart = false) {
    if (!park) return;
    park.running = false;
    park.score = 0;
    park.timeLeft = 30;
    park.totalTime = 30;
park.combo = 0;
park.bestCombo = 0;
park.freezeLeft = 0;
park.popups = [];

    park.player.x = park.c.width / 2;
    park.player.y = park.c.height / 2;
    park.hearts = [];
    for (let i = 0; i < 9; i++) park.hearts.push(spawnHeart());

   park.cloud.x = 120; park.cloud.y = 120;
park.cloud.baseVx = 140; park.cloud.baseVy = 110;
park.cloud.vx = park.cloud.baseVx;
park.cloud.vy = park.cloud.baseVy;


    updateParkHUD();
    drawPark();

    document.getElementById("parkRetry").disabled = true;
    document.getElementById("parkStart").disabled = false;

    if (autostart) startParkGame();
  }

  function startParkGame() {
    if (!park) return;
    resetParkGame(false);
    park.running = true;
    park.last = performance.now();

    document.getElementById("parkStart").disabled = true;
    document.getElementById("parkRetry").disabled = true;

    requestAnimationFrame(tickPark);
  }

  function endParkGame() {
    if (!park) return;
    park.running = false;
    document.getElementById("parkRetry").disabled = false;

    park.g.fillStyle = "rgba(0,0,0,0.45)";
    park.g.fillRect(0, 0, park.c.width, park.c.height);

    park.g.fillStyle = "white";
    park.g.font = "34px Segoe UI, sans-serif";
    park.g.fillText("Time!", 410, 235);

    park.g.font = "22px Segoe UI, sans-serif";
    park.g.fillText(`Final score: ${park.score}`, 390, 275);

    park.g.font = "18px Segoe UI, sans-serif";
park.g.fillText(`Best combo: ${park.bestCombo}`, 390, 305);

  }

  function tickPark(now) {
    if (!park || !park.running) return;
    const dt = (now - park.last) / 1000;
    park.last = now;

const progress = 1 - (park.timeLeft / park.totalTime); // 0 -> 1
const speedBoost = 1 + progress * 0.9; // up to ~1.9x by end



    park.timeLeft -= dt;
    park.freezeLeft = Math.max(0, park.freezeLeft - dt);
    if (park.timeLeft <= 0) {
      park.timeLeft = 0;
      updateParkHUD();
      drawPark();
      endParkGame();
      return;
    }

    let ax = 0, ay = 0;
    if (keys.has("a") || keys.has("arrowleft")) ax -= 1;
    if (keys.has("d") || keys.has("arrowright")) ax += 1;
    if (keys.has("w") || keys.has("arrowup")) ay -= 1;
    if (keys.has("s") || keys.has("arrowdown")) ay += 1;

    const len = Math.hypot(ax, ay) || 1;
    ax /= len; ay /= len;

    park.player.x += ax * park.player.speed * dt;
    park.player.y += ay * park.player.speed * dt;

    park.player.x = Math.max(park.player.r, Math.min(park.c.width - park.player.r, park.player.x));
    park.player.y = Math.max(park.player.r, Math.min(park.c.height - park.player.r, park.player.y));

  if (park.freezeLeft <= 0) {
  park.cloud.x += park.cloud.vx * dt * speedBoost;
  park.cloud.y += park.cloud.vy * dt * speedBoost;

  if (park.cloud.x < park.cloud.r || park.cloud.x > park.c.width - park.cloud.r) park.cloud.vx *= -1;
  if (park.cloud.y < park.cloud.r || park.cloud.y > park.c.height - park.cloud.r) park.cloud.vy *= -1;
}

for (let i = 0; i < park.hearts.length; i++) {
  const h = park.hearts[i];
  if (h.type !== "normal") {
    h.life -= dt;
    if (h.life <= 0) park.hearts[i] = spawnHeart();
  }
}


for (let i = 0; i < park.hearts.length; i++) {
  const h = park.hearts[i];
  if (circleHit(park.player, h)) {
    park.combo++;
    park.bestCombo = Math.max(park.bestCombo, park.combo);

    const mult = 1 + Math.min(3, Math.floor(park.combo / 3)); // 1..4
    let gain = 1;
    if (h.type === "gold") gain = 5;

    park.score += gain * mult;

    parkPopup(`+${gain * mult} ${h.type === "gold" ? "💛" : h.type === "burst" ? "💜" : "💗"}`, h.x, h.y);

    if (h.type === "burst") {
      park.freezeLeft = 3.0;
      parkPopup("Cloud frozen! ❄️", park.player.x, park.player.y - 20);
    }

    park.hearts[i] = spawnHeart();
  }
}


    if (park.freezeLeft <= 0 && circleHit(park.player, park.cloud)) {
  park.score = Math.max(0, park.score - 1);
  if (park.combo > 0) parkPopup("Combo broken 💔", park.player.x, park.player.y - 20);
  park.combo = 0;
}
for (let i = park.popups.length - 1; i >= 0; i--) {
  const p = park.popups[i];
  p.life -= dt;
  p.y += p.vy * dt;
  if (p.life <= 0) park.popups.splice(i, 1);
}


    updateParkHUD();
    drawPark();
    requestAnimationFrame(tickPark);
  }

  function drawPark() {
    if (!park) return;
    const { g, c } = park;

    g.fillStyle = "#fff6fb";
    g.fillRect(0, 0, c.width, c.height);

   for (const h of park.hearts) {
  if (h.type === "gold") drawHeart(g, h.x, h.y, h.r, "#ffd34d");
  else if (h.type === "burst") drawHeart(g, h.x, h.y, h.r, "#b66bff");
  else drawHeart(g, h.x, h.y, h.r, "#ff5a8b");
}


    g.font = "28px Segoe UI, sans-serif";
    g.fillText("☁️", park.cloud.x - 14, park.cloud.y + 12);

    drawHeart(g, park.player.x, park.player.y, park.player.r, "#ff5a8b");

    for (const p of park.popups) {
  const a = Math.max(0, Math.min(1, p.life));
  g.globalAlpha = a;
  g.fillStyle = "rgba(0,0,0,0.75)";
  g.font = "18px Segoe UI, sans-serif";
  g.fillText(p.text, p.x - 30, p.y);
  g.globalAlpha = 1;
}

if (park.freezeLeft > 0) {
  g.globalAlpha = 0.22;
  g.fillStyle = "#9ad6ff";
  g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 1;
}

  }

  // ===========================
  // Overlay close
  // ===========================
  function closeOverlay() {
    overlayOpen = false;
    overlay.classList.add("hidden");
    overlay.innerHTML = "";
    stopTyping && stopTyping();
    playMusic("world");
  }

  // ===========================
  // Movement + Animation
  // ===========================
  function updateMovement(dt) {
    let ax = 0, ay = 0;
    if (keys.has("a") || keys.has("arrowleft")) ax -= 1;
    if (keys.has("d") || keys.has("arrowright")) ax += 1;
    if (keys.has("w") || keys.has("arrowup")) ay -= 1;
    if (keys.has("s") || keys.has("arrowdown")) ay += 1;

    const len = Math.hypot(ax, ay) || 1;
    ax /= len; ay /= len;

    const moving = (ax !== 0 || ay !== 0);

    if (moving) {
      if (Math.abs(ax) > Math.abs(ay)) playerSprite.dir = ax > 0 ? "right" : "left";
      else playerSprite.dir = ay > 0 ? "down" : "up";

      playerSprite.time += dt;
      const frameDur = 1 / playerSprite.fps;
      if (playerSprite.time >= frameDur) {
        playerSprite.time = 0;
        playerSprite.frame = (playerSprite.frame + 1) % playerSprite.frames;

      }
    } else {
      playerSprite.frame = 0;
      playerSprite.time = 0;
    }

    player.vx = ax * player.speed;
    player.vy = ay * player.speed;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if ((player.vx !== 0 || player.vy !== 0) && Math.random() < 0.18) {
      spawnSparkle(player.x, player.y + 10, 1);
    }

    player.x = clamp(player.x, 60, world.w - 60);
    player.y = clamp(player.y, 60, world.h - 60);
  }

  // ===========================
  // Main loop
  // ===========================
  let last = performance.now();
  function tick(now) {
    const dt = (now - last) / 1000;
    last = now;

    updateParticles(dt);
    updateMagic(dt);
    updateDecorations(dt);
    updateNPCHearts(dt);

    if (!overlayOpen) updateMovement(dt);

    cam.x = clamp(player.x - canvas.width / 2, 0, world.w - canvas.width);
    cam.y = clamp(player.y - canvas.height / 2, 0, world.h - canvas.height);

    drawWorld();
    drawPlayer();
    drawHUD();
    drawSparkles();
    drawNPCHearts();
    drawNPCMessage();

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ===========================
  // QUICK TUNING NOTES (no code changes needed elsewhere)
  // ===========================
  // If character is too big/small: change playerSprite.desiredHeightPx (70–95).
  // If too much shadow/feet: increase playerSprite.crop.bottom (100–160).
  // If head is getting cut: reduce playerSprite.crop.top (0–10).
  // If you want more space above head (sprite appears lower): increase footAnchor in drawPlayer() (0.80–0.90).
})();
