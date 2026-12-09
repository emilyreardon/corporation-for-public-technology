// =====================================================================
//  LIVE TEXT — the display.
//  The words themselves live in prompt.js. This file is how they move.
//
//  KEYS: f = full screen · n = add a test response · r = restart
//        v = show or hide the test still (same as the button, bottom right)
//
//  THE IDEA: pick-up sticks
//    Each response is a wide, light bar, like a stick. It drops in from above, bounces,
//    and settles at an angle on the others. The pile grows, small act by small act,
//    until it reaches a tipping point: the floor gives way, the whole stack topples
//    out of the bottom of the frame, and a new pile begins. Many small acts, adding up
//    until something gives.
//
//    The newest response drops first, in white and larger, and comes back often.
//    With the film showing, sticks fall at the sides of it and out from under it,
//    so they stay visible.
//
//  Physics by Matter.js (MIT licence), stored on this server in /lib.
// =====================================================================

// ---- the centre window (for the film later; a test still for now) ----
const VIDEO_W = 1152, VIDEO_H = 648;
const VIDEO_Y = 236;
const TEST_STILL = '/test-still.png';
let showVideo = false;

// ---- colour ----
const FIELD_CENTRE = '#161616';
const FIELD_EDGE = '#000000';
const NEW_FOR = 5 * 60;           // seconds a response stays white
const NEWEST_GREY = 225;          // just after 5 minutes
const OLDEST_GREY = 150;          // the bank, and a month or older
const OLDEST_AGE = 30 * 24 * 60 * 60;
const INK = 10;                   // the text on each stick: near black

// ---- the sticks ----
const FONT = 'Helvetica Neue';
const STICK_SIZE = 24;            // type size on a stick
const NEWEST_SIZE = 32;           // type size on the newest
const STICK_MAX_W = 620;          // widest a stick gets with no film (narrower with the film on)
const PAD_X = 18, PAD_Y = 12;     // space inside each stick around its text
const LEADING = 1.2;
const BULLET = 0.28;

// ---- the rhythm ----
const DROP_EVERY = 4.5;           // seconds between sticks
const NEWEST_EVERY = 4;           // every this-many sticks, the newest drops again
const FALL_START = 230;           // sticks appear just under the question
const FADE_IN = 0.8;              // seconds for a stick to fade in as it begins to fall
const TIPPING_POINT = 360;        // when the pile's top reaches this height, the floor gives way
const MAX_STICKS = 45;            // or when this many have piled up
const COLLAPSE_TIME = 3.5;        // seconds the floor stays open

// ---- physics feel ----
const GRAVITY = 0.55;             // lower = slower, floatier fall
const BOUNCE = 0.32;              // how much a stick bounces (0 none, 1 rubber)
const FRICTION = 0.55;
const TILT = 0.18;                // largest starting tilt, in radians (about 10 degrees)
const MAX_TILT = 0.44;            // sticks never tip further than this (about 25 degrees), so all stay readable

// ---- the question ----
const Q_MAX = 72;
const Q_HOLD = 8;
const LINE_EACH = 0.3, RISE_TIME = 1.1, OUT_TIME = 1.1;
const HL_TIME = 0.9, HL_STAGGER = 0.5;

// ---- the QR code ----
const QR_SIZE = 150;
const QR_GUTTER = 40;
const QR_LABEL = 'Scan to add yours';

// ---- frame ----
const W = 1920, H = 1080;
const TOP_X = 96, TOP_Y = 48;

// =====================================================================

const { Engine, Bodies, Body, Composite } = Matter;
let engine, ground, walls = [];
let start, qSize, qLines, qrGrid = null, still = null;
let responses = [], unseen = [], next = 0;
let sticks = [], dropCount = 0, nextDrop = 1, collapsing = 0;
let calm = false;

function setup() {
  pixelDensity(1);
  createCanvas(W, H);
  calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  loadImage(TEST_STILL, img => { still = img; }, () => {});

  setupQuestion();
  document.getElementById('question-text').textContent = QUESTION.join(' ').replace(/\*/g, '');

  const code = qrcode(0, 'M');
  code.addData(location.origin + '/respond');
  code.make();
  const n = code.getModuleCount();
  qrGrid = [];
  for (let r = 0; r < n; r++) {
    qrGrid.push([]);
    for (let c = 0; c < n; c++) qrGrid[r].push(code.isDark(r, c));
  }

  engine = Engine.create();
  engine.gravity.y = calm ? GRAVITY * 0.4 : GRAVITY;
  ground = Bodies.rectangle(W / 2, H + 40, W * 2, 100, { isStatic: true });
  walls = [Bodies.rectangle(-50, H / 2, 100, H * 3, { isStatic: true }),
           Bodies.rectangle(W + 50, H / 2, 100, H * 3, { isStatic: true })];
  Composite.add(engine.world, [ground, ...walls]);

  responses = BANK.map(text => ({ id: null, text, added: null }));
  start = millis();
  connect();
}
// ---- the question ----
function setQFont(bold) { textFont(FONT); textStyle(bold ? 'bold' : 'normal'); }

function setupQuestion() {
  const pieces = QUESTION.map(line =>
    line.split('*').map((text, i) => ({ text, bold: i % 2 === 1 })).filter(p => p.text.length)
  );
  const widthAt = (line, size) => line.reduce((sum, p) => { setQFont(p.bold); textSize(size); return sum + textWidth(p.text); }, 0);
  const room = W - 2 * TOP_X - QR_SIZE - QR_GUTTER;
  qSize = min(Q_MAX, floor(100 * room / max(pieces.map(l => widthAt(l, 100)))));
  let order = 0;
  qLines = pieces.map(line => {
    let x = TOP_X;
    return line.map(p => {
      setQFont(p.bold); textSize(qSize);
      const piece = { ...p, x, w: textWidth(p.text), order: p.bold ? order++ : -1 };
      x += piece.w;
      return piece;
    });
  });
  qLines.emphasized = order;
}

// ---- talking to the server ----
function connect() {
  refresh(true);
  const stream = new EventSource('/api/stream');
  stream.addEventListener('approved', e => {
    const r = JSON.parse(e.data);
    if (!responses.some(x => x.id === r.id)) addResponse(r.text, r.id, Date.parse(r.created));
  });
  stream.addEventListener('removed', e => removeResponse(JSON.parse(e.data).id));
  setInterval(() => refresh(false), 15000);
}

function refresh(first) {
  fetch('/api/responses')
    .then(r => r.json())
    .then(list => {
      const ids = new Set(list.map(r => r.id));
      responses.filter(r => r.id !== null && !ids.has(r.id)).forEach(r => removeResponse(r.id));
      list.forEach(r => {
        if (responses.some(x => x.id === r.id)) return;
        if (first) responses.push({ id: r.id, text: r.text, added: Date.parse(r.created) });
        else addResponse(r.text, r.id, Date.parse(r.created));
      });
      if (first) responses = shuffle(responses);
    })
    .catch(() => {});
}

// a new response drops right away, as the newest
function addResponse(text, id = null, added = Date.now()) {
  const r = { id, text, added };
  responses.push(r);
  unseen.push(r);
  nextDrop = min(nextDrop, now() + 0.3);
  document.getElementById('latest-text').textContent = text;
}

function removeResponse(id) {
  responses = responses.filter(r => r.id !== id);
  unseen = unseen.filter(r => r.id !== id);
  sticks.filter(s => s.r.id === id).forEach(s => Composite.remove(engine.world, s.body));
  sticks = sticks.filter(s => s.r.id !== id);
}

function keyPressed() {
  if (key === 'f') fullscreen(!fullscreen());
  if (key === 'n') addResponse('[test: a response added just now]');
  if (key === 'r') { sticks.forEach(s => Composite.remove(engine.world, s.body)); sticks = []; next = 0; nextDrop = now() + 0.5; }
  if (key === 'v') toggleStill();
}

function toggleStill() {
  showVideo = !showVideo;
  const b = document.getElementById('toggle-still');
  if (b) b.textContent = showVideo ? 'Hide film still' : 'Show film still';
}

// ---- helpers ----
function wrap(sentence, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of sentence.split(' ')) {
    const tryLine = line ? line + ' ' + word : word;
    if (textWidth(tryLine) > maxWidth && line) { lines.push(line); line = word; }
    else line = tryLine;
  }
  if (line) lines.push(line);
  return lines;
}

function greyFor(added) {
  if (added === null) return OLDEST_GREY;
  const age = (Date.now() - added) / 1000;
  if (age < NEW_FOR) return 255;
  const u = Math.log(age / NEW_FOR) / Math.log(OLDEST_AGE / NEW_FOR);
  return round(lerp(NEWEST_GREY, OLDEST_GREY, constrain(u, 0, 1)));
}

const easeOut = u => 1 - pow(1 - constrain(u, 0, 1), 3);
const easeIn = u => pow(constrain(u, 0, 1), 2);
const now = () => (millis() - start) / 1000;

function latest() {
  return responses.filter(r => r.added !== null).sort((a, b) => b.added - a.added)[0] || null;
}

// ---- choosing the next stick ----
function nextResponse() {
  if (unseen.length) return { r: unseen.shift(), isNewest: true };
  const l = latest();
  if (l && dropCount % NEWEST_EVERY === 0 && !sticks.some(s => s.r === l)) return { r: l, isNewest: true };
  if (!responses.length) return null;
  const showing = new Set(sticks.map(s => s.r));
  for (let tries = 0; tries < responses.length; tries++) {
    const r = responses[next % responses.length];
    next++;
    if (!showing.has(r)) return { r, isNewest: r === l };
  }
  return null;
}

// ---- making and dropping a stick ----
function dropStick() {
  const pick = nextResponse();
  if (!pick) return;
  dropCount++;
  const { r, isNewest } = pick;
  const size = isNewest ? NEWEST_SIZE : STICK_SIZE;
  textFont(FONT); textStyle('normal'); textSize(size);

  // with the film on, ordinary sticks fall in the side spaces; the newest falls out from under the film
  const gutter = (W - VIDEO_W) / 2;
  let maxW, x, y = FALL_START;
  if (showVideo && !isNewest) {
    maxW = gutter - 36;
    const left = random() < 0.5;
    x = left ? gutter / 2 : W - gutter / 2;
  } else {
    maxW = isNewest ? 900 : STICK_MAX_W;
    x = random(maxW / 2 + 30, W - maxW / 2 - 30);
    if (showVideo) y = VIDEO_Y + VIDEO_H - 10;
  }

  const textW = maxW - 2 * PAD_X - size * 0.8;
  let lines = wrap(r.text, textW);
  if (lines.length === 1) maxW = textWidth(lines[0]) + 2 * PAD_X + size * 0.8;
  const w = min(maxW, max(...lines.map(l => textWidth(l))) + 2 * PAD_X + size * 0.8);
  const h = (lines.length - 1) * size * LEADING + size * 1.05 + 2 * PAD_Y;
  x = constrain(x, w / 2 + 10, W - w / 2 - 10);

  const body = Bodies.rectangle(x, y + h / 2, w, h, {
    restitution: BOUNCE, friction: FRICTION, frictionStatic: 0.9, density: 0.0012,
    angle: random(-TILT, TILT), chamfer: { radius: 2 }
  });
  Body.setAngularVelocity(body, random(-0.01, 0.01));
  Composite.add(engine.world, body);
  sticks.push({ r, body, w, h, size, lines, isNewest, grey: isNewest ? 255 : greyFor(r.added), born: now() });
}

// ---- the tipping point ----
// when the pile gets high enough, the ground drops away and everything topples out of frame
function checkTipping(t) {
  if (collapsing) {
    if (t > collapsing) {
      Body.setPosition(ground, { x: W / 2, y: H + 40 });
      collapsing = 0;
      nextDrop = t + 1;
    }
    return;
  }
  const settled = sticks.filter(s => s.body.speed < 0.3 && t - s.born > 2);
  const topOfPile = settled.length ? min(settled.map(s => s.body.bounds.min.y)) : H;
  if (topOfPile < TIPPING_POINT || sticks.length >= MAX_STICKS) {
    Body.setPosition(ground, { x: W / 2, y: H + 2000 });
    sticks.forEach(s => Body.setAngularVelocity(s.body, random(-0.03, 0.03)));   // a little topple
    collapsing = t + COLLAPSE_TIME;
  }
}

function drawSticks(t) {
  sticks = sticks.filter(s => {
    if (s.body.position.y > H + 400) { Composite.remove(engine.world, s.body); return false; }
    return true;
  });
  // the newest is drawn last, so nothing ever covers it
  [...sticks.filter(s => !s.isNewest), ...sticks.filter(s => s.isNewest)].forEach(s => {
    const a = constrain((t - s.born) / FADE_IN, 0, 1);
    push();
    translate(s.body.position.x, s.body.position.y);
    rotate(s.body.angle);
    fill(s.grey, 255 * a);
    rect(-s.w / 2, -s.h / 2, s.w, s.h);
    fill(INK, 255 * a);
    circle(-s.w / 2 + PAD_X + s.size * 0.22, -s.h / 2 + PAD_Y + s.size * 0.5, s.size * BULLET);
    textFont(FONT); textStyle('normal'); textSize(s.size);
    s.lines.forEach((ln, i) =>
      text(ln, -s.w / 2 + PAD_X + s.size * 0.8, -s.h / 2 + PAD_Y + s.size * 0.86 + i * s.size * LEADING));
    if (s.isNewest) {
      textSize(13); fill(200, 200 * a);
      text('NEWEST', -s.w / 2 + PAD_X, -s.h / 2 - 6 + 0);
    }
    pop();
  });
}

// ---- the question, on a slow loop ----
function drawQuestion(t) {
  const rowH = qSize * LEADING, top = TOP_Y + QR_SIZE / 2 + qSize * 0.36;
  const set = (qLines.length - 1) * LINE_EACH + RISE_TIME;
  const barsIn = set + 0.3;
  const barsOut = barsIn + (qLines.emphasized - 1) * HL_STAGGER + HL_TIME + Q_HOLD;
  const leaveAt = barsOut + qLines.emphasized * 0.12 + 0.8;
  const cycle = leaveAt + OUT_TIME + 0.6;
  const lt = calm ? barsIn + 10 : t % cycle;

  qLines.forEach((line, k) => {
    const y = top + k * rowH;
    const rise = easeOut((lt - k * LINE_EACH) / RISE_TIME);
    if (rise <= 0) return;
    const leave = calm ? 0 : easeIn((lt - leaveAt - k * 0.06) / OUT_TIME);
    const yy = y + (1 - rise) * rowH - leave * rowH;
    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(0, y - qSize * 0.95, W, rowH);
    drawingContext.clip();
    const bars = [];
    line.forEach(p => {
      if (p.order < 0) return;
      const grow = easeOut((lt - barsIn - p.order * HL_STAGGER) / HL_TIME);
      const shrink = calm ? 0 : easeIn((lt - barsOut - p.order * 0.12) / 0.7);
      if (grow <= 0 || shrink >= 1) return;
      const pad = qSize * 0.12, x0 = p.x - pad, full = p.w + 2 * pad;
      bars.push({ x: x0 + full * shrink, w: full * (grow - shrink), y: yy - qSize * 0.86, h: qSize * 1.08 });
    });
    fill(255);
    bars.forEach(bb => rect(bb.x, bb.y, bb.w, bb.h));
    const drawWords = () => line.forEach(p => { setQFont(p.bold); textSize(qSize); text(p.text, p.x, yy); });
    drawWords();
    bars.forEach(bb => {
      drawingContext.save();
      drawingContext.beginPath();
      drawingContext.rect(bb.x, bb.y, bb.w, bb.h);
      drawingContext.clip();
      fill(0);
      drawWords();
      drawingContext.restore();
    });
    drawingContext.restore();
  });
}

// the QR code on a black plate, so it scans cleanly
function drawQR() {
  const x0 = W - TOP_X - QR_SIZE, y0 = TOP_Y;
  const n = qrGrid.length;
  const cell = floor(QR_SIZE / n);
  const inset = floor((QR_SIZE - cell * n) / 2);
  const quiet = 4 * cell;
  fill(0);
  rect(x0 + inset - quiet, y0 + inset - quiet, cell * n + 2 * quiet, cell * n + 2 * quiet + 30);
  fill(255);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (qrGrid[r][c]) rect(x0 + inset + c * cell, y0 + inset + r * cell, cell, cell);
  textFont(FONT); textStyle('normal'); textSize(18); fill(200);
  text(QR_LABEL, x0 + inset, y0 + QR_SIZE + 24);
}

function drawField() {
  const ctx = drawingContext;
  const gr = ctx.createRadialGradient(W * 0.5, H * 0.5, 80, W * 0.5, H * 0.5, W * 0.62);
  gr.addColorStop(0, FIELD_CENTRE);
  gr.addColorStop(1, FIELD_EDGE);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);
}

function drawVideoWindow() {
  if (!showVideo || !still) return;
  image(still, (W - VIDEO_W) / 2, VIDEO_Y, VIDEO_W, VIDEO_H);
}

function draw() {
  const t = now(), dt = min(deltaTime, 1000 / 30);
  textAlign(LEFT, BASELINE);
  noStroke();
  if (t >= nextDrop && !collapsing) { dropStick(); nextDrop = t + DROP_EVERY * random(0.8, 1.2); }
  Engine.update(engine, dt);
  sticks.forEach(s => {           // keep every stick readable: no standing on end
    const a = s.body.angle;
    if (abs(a) > MAX_TILT) { Body.setAngle(s.body, Math.sign(a) * MAX_TILT); Body.setAngularVelocity(s.body, 0); }
  });
  checkTipping(t);
  drawField();
  drawSticks(t);
  drawVideoWindow();
  drawQuestion(t);
  drawQR();
}
