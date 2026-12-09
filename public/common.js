// =====================================================================
//  LIVE TEXT — shared by both versions of the display (sticks.js and laces.js).
//  The questions themselves live in prompt.js.
//
//  KEYS: f = full screen · n = add a test response · r = restart the pile
//        v = play or pause the film (same as the button, bottom right)
//
//  WHAT THIS FILE DOES
//    the question   shown top left; it is also a menu: click it to choose another question.
//                   The choice is kept in the address (?q=...), so a link opens on that question.
//    the QR code    top right; it opens the phone page on the same question.
//    privacy line   one line under the QR code saying what is not kept.
//    responses      each one carries a heart (♥) and, in very small type, its month and year.
//                   Six shades of grey show its age, white for the last five minutes.
//    always alive   a new response falls in every few seconds. Between falls, the whole pile
//                   breathes: every response rises and sinks a couple of pixels, each out of
//                   step with its neighbours. And a reading light moves from one resting
//                   response to the next: the rest of the pile dims a little, and the lit one
//                   keeps its own shade and comes to the front, for as long as it takes to
//                   read. A viewer reads them one at a time just by watching. The film sits in
//                   front of all this, so where it covers the pile, the light is hidden with it.
//    tipping point  when the pile gets high enough, the floor gives way and it all
//                   falls out of frame; then a new pile begins.
//
//  Physics by Matter.js (MIT licence), stored on this server in /lib.
// =====================================================================

// ---- frame ----
// The frame is always 1920 wide; its height matches the shape of the screen it's shown on
// (1080 on a 16:9 screen, 1200 on a 16:10 laptop), so there's no empty band at the bottom.
const W = 1920;
const frameHeight = () => constrain_(Math.round(1920 * window.innerHeight / window.innerWidth), 900, 1440);
let H = frameHeight();
function constrain_(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
const TOP_X = 96, TOP_Y = 48;

// ---- the centre window (for the film later; a test still for now) ----
// The film window is always 16:9. It sits below the question and QR code, and is as big as
// fits in the space left: worked out in setFilmWindow(), once the questions are measured.
let VIDEO_W = 1152, VIDEO_H = 648, VIDEO_Y = 392, VIDEO_X = TOP_X;
const FILM_BOTTOM = 16;              // space below the film window
const FILM_TOP_GAP = 24;             // space between the question area and the film window
const TEST_STILL = '/test-still.png';   // shown in the window until there's a film file
const FILM = '/film.mp4';               // put the film here, as public/film.mp4, to play it
let film = null, filmReady = false;
let showVideo = false;

// ---- colour ----
const FIELD_CENTRE = '#161616';
const FIELD_EDGE = '#000000';
const INK = 10;                    // text on a response: near black
// six shades of grey, by age: [younger than this many seconds, grey]
const SHADES = [
  [5 * 60,            255],        // last 5 minutes: white
  [60 * 60,           243],        // last hour
  [24 * 60 * 60,      231],        // last day
  [7 * 24 * 60 * 60,  219],        // last week
  [30 * 24 * 60 * 60, 207],        // last month
  [Infinity,          195]         // older
];
const BANK_SHADE = 195;            // your starting responses count as the oldest
const INVITE_SHADE = 95;           // the invitation shown when a question has no responses yet

// ---- type ----
const FONT = 'Helvetica Neue';
const HEART = '♥';
const DATE_SIZE = 12;              // the month and year on each response
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const INVITE_TEXT = 'Scan the code to add the first response.';

// ---- the rhythm ----
const DROP_EVERY = 4.5;            // seconds between new pieces falling in
const FILM_DROP_EVERY = 8;         // ...slower while the film is showing
const BREATH = 2.2;                // how far each response rises and sinks, in pixels
const BREATH_SPEED = 0.6;          // how fast it breathes (higher = quicker)
const LIGHT_BASE = 2.5;            // seconds the reading light rests on a response...
const LIGHT_PER_CHAR = 1 / 18;     // ...plus this much per character, so long ones get longer
const LIGHT_DIM = 0.68;            // how bright the rest of the pile stays while one is lit (1 = no change)
const LIGHT_EASE = 0.04;           // how gently the light moves (lower = softer)
const NEWEST_EVERY = 4;            // every this-many pieces, the newest falls again
const FALL_START = 236;            // pieces appear just under the question
const FADE_IN = 0.8;               // seconds for a piece to fade in as it begins to fall
const COLLAPSE_TIME = 3.5;         // seconds the floor stays open

// ---- physics feel ----
const GRAVITY = 0.55;              // lower = slower, floatier fall
const BOUNCE = 0.32;               // how much a piece bounces (0 none, 1 rubber)
const FRICTION = 0.55;

// ---- the question ----
const Q_MAX = 72, Q_MIN = 38;      // largest and smallest question size
const Q_SHRINK = 2;                // the questions are set this much smaller than the largest size that fits
const Q_LINES = 3;                 // most lines any question may take: 3 lets every question be bigger
const Q_LEADING = 1.12;
const Q_HOLD = 8;
const LINE_EACH = 0.3, RISE_TIME = 1.1, OUT_TIME = 1.1;
const HL_TIME = 0.9, HL_STAGGER = 0.5;
const INSPIRED_SIZE = 20;
const INSPIRED_PREFIX = 'Inspired by ';
const INSPIRED_ITALIC = false;     // titles in italics in the "Inspired by" lines; off, to match the words under the QR code
const CITE_ROWS = 2;               // most lines of "Inspired by" at once
const CITE_HOLD = 9;               // seconds each page of sources stays, when there's more than one

// ---- the QR code and privacy line ----
let QR_SIZE = 210;                  // the QR code, top right: set in questionSize() to the height of the
const QR_MATCH = '2026-11-big-tech'; // ...question and "inspired by" of this question, so the two line up
let HEADER_H = 280;                // the height of the question on screen with its "inspired by" (set for each question)
let TALLEST_H = 280;               // the tallest of all the questions with their "inspired by": the film window sits below it
const QR_GUTTER = 40;
const Q_GAP = 36;                  // space between the end of the question's lines and the QR code
const FILM_BTN = 76;               // the Play Film button: a heart like the ones on the responses, label underneath, bottom right
const RIGHT_MARGIN = 40;
// the words under the code are set like the "Inspired by" lines: same size, same grey, same spacing
const QR_LABEL_W = 260;            // the words under the code wrap to this width, set right-aligned to the code's right edge
const qrX = () => W - RIGHT_MARGIN - QR_SIZE;    // the QR code's left edge
const qrColX = () => W - RIGHT_MARGIN - max(QR_SIZE, QR_LABEL_W);   // the left edge of the code and its words together
const qrY = () => TOP_Y;                          // its top, level with the question

// the words under the QR code: their size and lines, and where the black plate ends
function qrText() {
  textFont(FONT); textStyle('normal');
  const ts = INSPIRED_SIZE, lh = INSPIRED_SIZE * 1.35;
  textSize(ts);
  const lines = QR_LABEL.flatMap(part => wrap(part, QR_LABEL_W));   // a fixed width, so the label's line count doesn't change as the code is sized
  return { ts, lines, lh, bottom: qrY() + QR_SIZE + 10 + lines.length * lh + lh * 0.4 + 6 };
}
const QR_LABEL = ['Scan to add yours.', 'Nothing about you is kept.'];   // each starts its own line
// (the privacy line is now part of QR_LABEL above)

// =====================================================================

const { Engine, Bodies, Body, Composite, Constraint } = Matter;
let engine, ground;
let start, Q, qSize, qLines = [], qBox, qStart = 0, qrGrid = null, still = null, menu;
let all = [], unseen = [], next = 0;
let items = [], dropCount = 0, nextDrop = 1, collapsing = 0;
let lit = null, litUntil = 0, lightTurn = 0;      // the reading light: which response, until when
let calm = false;

// lay everything out again for a new frame height: question size, QR code, film window
function relayout() {
  const h = frameHeight();
  if (h === H) { fitToScreen(); return; }
  H = h;
  resizeCanvas(W, H);
  fitToScreen();
  sharedSize = null;
  setupQuestion();
}

// show the frame as large as the window allows, keeping its shape
function fitToScreen() {
  const c = document.querySelector('canvas');
  if (!c) return;
  const w = Math.min(innerWidth, innerHeight * W / H);
  c.style.width = w + 'px';
  c.style.height = (w * H / W) + 'px';
}

function setup() {
  pixelDensity(1);
  createCanvas(W, H);
  fitToScreen();
  // a different screen shape (going full screen, say) needs a different frame. While the window
  // is still changing, the frame just scales; once it settles, everything is laid out again in
  // place, without reloading the page, so nothing jumps
  let wait;
  addEventListener('resize', () => {
    fitToScreen();
    clearTimeout(wait);
    wait = setTimeout(relayout, 400);
  });
  calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  loadImage(TEST_STILL, img => { still = img; }, () => {});

  // the film: loaded quietly in the background. If there's no film file yet, the still is used.
  film = document.createElement('video');
  film.src = FILM;
  film.loop = true;
  film.playsInline = true;
  film.preload = 'auto';
  film.addEventListener('canplay', () => { filmReady = true; });
  film.addEventListener('error', () => { filmReady = false; });

  engine = Engine.create();
  engine.gravity.y = calm ? GRAVITY * 0.4 : GRAVITY;
  const solid = { isStatic: true, collisionFilter: { category: 4, mask: 0xFFFF } };
  ground = Bodies.rectangle(W / 2, H + 40, W * 2, 100, solid);
  Composite.add(engine.world, [ground,
    Bodies.rectangle(-50, H / 2, 100, H * 3, solid), Bodies.rectangle(W + 50, H / 2, 100, H * 3, solid)]);

  makeMenu();

  start = millis();
  setQuestion(new URLSearchParams(location.search).get('q'), true);
  connect();
}

// ---- the questions ----
const plain = s => s.replace(/\*/g, '');

function setQuestion(id, first = false) {
  Q = QUESTIONS.find(q => q.id === id) || QUESTIONS[0];
  markMenu();
  setupQuestion();
  reportState();
  makeQR();
  qStart = now();
  document.getElementById('question-text').textContent = plain(Q.text);
  const u = new URL(location.href);
  u.searchParams.set('q', Q.id);
  history.replaceState(null, '', u);
  unseen = [];
  next = 0;
  if (!first) {                                     // the old responses go
    if (typeof drawScene === 'function') sceneReset();          // web.js
    else { openFloor(now()); nextDrop = now() + COLLAPSE_TIME + 0.6; }   // the old pile falls away
  }
}

// which question a response belongs to; responses saved before there were several questions
// belong to the first one
const questionOf = r => r.q || QUESTIONS[0].id;

// everything that can fall for the current question: its bank, then people's responses
function pool() {
  if (!Q.bankItems) {
    const d = Date.parse((Q.bankDate || '2026-11') + '-01T12:00:00');
    Q.bankItems = shuffle(Q.bank.map(text => ({ id: null, text, added: d, bank: true, q: Q.id })));
  }
  return [...Q.bankItems, ...all.filter(r => questionOf(r) === Q.id)];
}

// lay the question out in one or two lines (three only if it is very long),
// with *emphasized* words in bold
function setQFont(bold) { textFont(FONT); textStyle(bold ? 'bold' : 'normal'); }

// One size for every question, so switching questions doesn't change the type size:
// the largest size at which every question fits in two lines (worked out once).
let sharedSize = null;
// The question size and the QR code's size depend on each other: the QR code is as tall
// as the tallest question with its "inspired by" lines, and the QR code's size sets how
// much width the questions have. So both are worked out together, a few times over,
// until they settle.
function questionSize() {
  if (sharedSize) return sharedSize;
  const keep = Q;
  const fit = () => {
    sharedSize = Q_MIN;
    for (let size = Q_MAX; size >= Q_MIN; size -= 2) {
      if (QUESTIONS.every(q => { Q = q; return layoutLines(size).length <= Q_LINES; })) { sharedSize = size; break; }
    }
    sharedSize = max(Q_MIN, sharedSize - Q_SHRINK);   // a little under the largest that fits, so long questions breathe
  };
  // the QR code is as tall as the matching question's block; its size changes the width the
  // questions have, so the two are worked out together a few times until they settle
  const match = QUESTIONS.find(q => q.id === QR_MATCH) || QUESTIONS[0];
  for (let pass = 0; pass < 6; pass++) {
    fit();
    Q = match;
    // the code is sized so the last line of its label sits on the same line as the last
    // "Inspired by" line (or the question's last line, if it has none)
    const L = qrText().lines.length;
    const h = round(lastLineY(layoutLines(sharedSize).length, sharedSize) - 10 - INSPIRED_SIZE - (L - 1) * INSPIRED_SIZE * 1.35);
    if (abs(h - QR_SIZE) < 2) break;
    QR_SIZE = h;
  }
  fit();
  // the film window is one size for every question, so it never jumps while someone
  // changes questions mid-film: it fits under the tallest question
  TALLEST_H = max(...QUESTIONS.map(q => { Q = q; return blockHeight(layoutLines(sharedSize).length, sharedSize); }));
  Q = keep;
  setFilmWindow();
  return sharedSize;
}

// The biggest 16:9 film window that fits under the tallest question, the same for every
// question. Its left edge lines up with the question's words (not the menu arrow).
// Two ways to fit, and it takes the bigger:
//   just below the question, stopping short of the QR code on the right; or
//   below the QR code too, reaching all the way to the QR code's right edge.
function setFilmWindow() {
  const fits = (top, right) => {
    let h = H - FILM_BOTTOM - top, w = round(h * 16 / 9);
    if (w > right - TOP_X) { w = right - TOP_X; h = round(w * 9 / 16); }
    return { y: top, w, h };
  };
  const a = fits(TOP_Y + TALLEST_H + FILM_TOP_GAP, qrColX() - FILM_TOP_GAP);
  const b = fits(max(TOP_Y + TALLEST_H, qrText().bottom) + FILM_TOP_GAP, qrX() + QR_SIZE);
  const best = a.w >= b.w ? a : b;
  VIDEO_X = TOP_X; VIDEO_Y = best.y; VIDEO_W = best.w; VIDEO_H = best.h;
}

// where the question block's last line of words sits, measured down from the top: the last
// "Inspired by" line's baseline, as drawQuestion places it (or the question's own last line)
function lastLineY(lineCount, size) {
  const cite = Q.inspired.length ? max(...citationPages(Q, qRoom()).map(p => p.length)) : 0;
  const lastQ = size * 0.82 + (lineCount - 1) * size * Q_LEADING;
  return cite ? lastQ + size * 0.3 + INSPIRED_SIZE + 6 + (cite - 1) * INSPIRED_SIZE * 1.35 : lastQ;
}

// how tall a question is with its "inspired by" lines, in pixels
function blockHeight(lineCount, size) {
  const cite = Q.inspired.length ? max(...citationPages(Q, qRoom()).map(p => p.length)) : 0;
  return (lineCount - 1) * size * Q_LEADING + size + (cite ? 16 + INSPIRED_SIZE + (cite - 1) * INSPIRED_SIZE * 1.35 : 0);
}

// how wide the question and its "inspired by" lines can run: up to just before the QR code
function qRoom() { return qrColX() - Q_GAP - TOP_X; }

function setupQuestion() {
  qSize = questionSize();
  const lines = layoutLines(qSize);
  finishQuestion(lines);
}

// break the current question into lines at a given size
function layoutLines(size) {
  // each word remembers whether a space came before it, so "*Big Tech*?" keeps its "?" attached
  const words = [];
  let space = false;
  Q.text.split('*').forEach((part, i) => part.split(/(\s+)/).forEach(w => {
    if (!w) return;
    if (/^\s+$/.test(w)) { space = true; return; }
    words.push({ w, bold: i % 2 === 1, sp: space, seg: i });
    space = false;
  }));
  const room = qRoom();
  const lines = [[]];
  let x = 0;
  textSize(size);
  // an emphasized phrase ("Big Tech") stays together on one line, with any punctuation after it
  const runWidth = start => {
    let w = 0;
    for (let j = start; j < words.length; j++) {
      const u = words[j];
      if (j > start && !(u.seg === words[start].seg || !u.sp)) break;
      setQFont(false); if (j > start && u.sp) w += textWidth(' ');
      setQFont(u.bold); w += textWidth(u.w);
    }
    return w;
  };
  words.forEach((t, k) => {
      setQFont(false);
      const gap = t.sp && x > 0 ? textWidth(' ') : 0;
      const startsRun = t.bold && (k === 0 || words[k - 1].seg !== t.seg);
      const inRun = t.bold && !startsRun;
      const need = startsRun ? runWidth(k) : (setQFont(t.bold), textWidth(t.w));
      setQFont(t.bold);
      const ww = textWidth(t.w);
      if (!inRun && x + gap + need > room && lines[lines.length - 1].length && t.sp) { lines.push([]); x = 0; }
      lines[lines.length - 1].push(t);
      x += (x > 0 ? gap : 0) + ww;
  });
  return lines;
}

function finishQuestion(lines) {
  // join neighbouring words of the same weight into pieces, and note where each piece sits
  let order = 0, widest = 0;
  qLines = lines.map(line => {
    const pieces = [];
    line.forEach((t, j) => {
      const last = pieces[pieces.length - 1];
      const lead = j > 0 && t.sp ? ' ' : '';
      if (last && last.bold === t.bold) last.text += lead + t.w;
      else if (last && lead) { last.text += lead; pieces.push({ text: t.w, bold: t.bold }); }   // the space stays outside the bar
      else pieces.push({ text: t.w, bold: t.bold });
    });
    let x = TOP_X;
    pieces.forEach(p => {
      setQFont(p.bold); textSize(qSize);
      p.x = x;
      p.w = textWidth(p.text);
      p.barW = textWidth(p.text.trimEnd());       // the bar covers the words, not a trailing space
      p.order = p.bold ? order++ : -1;
      x += p.w;
    });
    // a bar also covers punctuation that follows its words directly, like the "?" in "Big Tech?"
    pieces.forEach((p, j) => {
      const q = pieces[j + 1];
      if (!p.bold || !q || /\s$/.test(p.text)) return;
      const punct = (q.text.match(/^[?!.,;:'"\u2019\u201d)]+/) || [''])[0];
      if (!punct) return;
      setQFont(false); textSize(qSize);
      p.barW += textWidth(punct);
    });
    widest = max(widest, x - TOP_X);
    return pieces;
  });
  qLines.emphasized = order;

  // centred against the QR code, with the "inspired by" line underneath
  const rowH = qSize * Q_LEADING;
  qLines.pages = Q.inspired.length ? citationPages(Q, qRoom()) : [];
  qLines.cite = qLines.pages.length ? qLines.pages.reduce((a, p) => (p.length > a.length ? p : a)) : [];   // the tallest page, for spacing
  const blockH = (qLines.length - 1) * rowH + qSize +
                 (qLines.cite.length ? 16 + INSPIRED_SIZE + (qLines.cite.length - 1) * INSPIRED_SIZE * 1.35 : 0);
  const top = TOP_Y;                                        // the question starts at the top, level with the QR code
  HEADER_H = blockH;
  qLines.first = top + qSize * 0.82;
  qLines.rowH = rowH;
  qLines.end = qLines[qLines.length - 1].reduce((x, p) => max(x, p.x + p.w), TOP_X);
  qBox = { x: TOP_X - qSize * 0.9, y: top - 8, w: widest + qSize * 0.9 + 12, h: blockH + 16 };
}

function drawQuestion(t) {
  const rowH = qLines.rowH, n = qLines.length;
  const set = (n - 1) * LINE_EACH + RISE_TIME;
  const barsIn = set + 0.3;
  const barsOut = barsIn + max(0, qLines.emphasized - 1) * HL_STAGGER + HL_TIME + Q_HOLD;
  const leaveAt = barsOut + qLines.emphasized * 0.12 + 0.8;
  const cycle = leaveAt + OUT_TIME + 0.6;
  const lt = calm ? barsIn + 10 : (t - qStart) % cycle;

  qLines.forEach((line, k) => {
    const y = qLines.first + k * rowH;
    const rise = easeOut((lt - k * LINE_EACH) / RISE_TIME);
    if (rise <= 0) return;
    const leave = calm ? 0 : easeIn((lt - leaveAt - k * 0.06) / OUT_TIME);
    const yy = y + (1 - rise) * rowH - leave * rowH;
    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(0, y - qSize * 0.95, W, rowH + qSize * 0.12);
    drawingContext.clip();
    const bars = [];
    line.forEach(p => {
      if (p.order < 0) return;
      const grow = easeOut((lt - barsIn - p.order * HL_STAGGER) / HL_TIME);
      const shrink = calm ? 0 : easeIn((lt - barsOut - p.order * 0.12) / 0.7);
      if (grow <= 0 || shrink >= 1) return;
      const pad = qSize * 0.12, x0 = p.x - pad, full = p.barW + 2 * pad;
      bars.push({ x: x0 + full * shrink, w: full * (grow - shrink), y: yy - qSize * 0.86, h: qSize * 1.08 });
    });
    fill(255);
    bars.forEach(b => rect(b.x, b.y, b.w, b.h));
    const drawWords = () => line.forEach(p => { setQFont(p.bold); textSize(qSize); text(p.text, p.x, yy); });
    drawWords();
    bars.forEach(b => {
      drawingContext.save();
      drawingContext.beginPath();
      drawingContext.rect(b.x, b.y, b.w, b.h);
      drawingContext.clip();
      fill(0);
      drawWords();
      drawingContext.restore();
    });
    drawingContext.restore();
  });

  // a round button with a down arrow, left of the question, so it reads as a menu.
  // Pointing at the question (or the menu being open) fills it white.
  {
    const cx = TOP_X - qSize * 0.55, cy = qLines.first - qSize * 0.3, r = qSize * 0.31, a = r * 0.42;
    const on = menuHover || !menuList.hidden || document.activeElement === menu;
    strokeWeight(2); stroke(on ? 255 : 190);
    if (on) fill(255); else noFill();
    circle(cx, cy, r * 2);
    stroke(on ? 0 : 230); strokeWeight(2.5); noFill(); strokeCap(ROUND); strokeJoin(ROUND);
    beginShape(); vertex(cx - a, cy - a * 0.45); vertex(cx, cy + a * 0.55); vertex(cx + a, cy - a * 0.45); endShape();
    noStroke();
  }

  if (Q.inspired.length) {
    // with more than one page of sources, each stays CITE_HOLD seconds and fades into the next
    const pages = qLines.pages, k = pages.length;
    const u = t % CITE_HOLD, page = pages[floor(t / CITE_HOLD) % k];
    const fade = k > 1 ? constrain(min(u, CITE_HOLD - u) / 0.7, 0, 1) : 1;
    textSize(INSPIRED_SIZE); fill(165, 255 * fade);
    let y = qLines.first + (n - 1) * rowH + qSize * 0.3 + INSPIRED_SIZE + 6;
    page.forEach(line => {
      let x = TOP_X;
      line.forEach(part => {
        textStyle(part.italic && INSPIRED_ITALIC ? 'italic' : 'normal');
        text(part.text, x, y);
        x += textWidth(part.text);
      });
      y += INSPIRED_SIZE * 1.35;
    });
    textStyle('normal');
  }
}

// ---- the question menu ----
// A button laid invisibly over the question, so clicking the question opens the list.
// The list is drawn by this page, not the browser, so it matches the screen: black, the
// same type, emphasized words in bold, and a white bar on the question you point at.
// Keyboard: Enter or the down arrow opens it; arrows move; Enter chooses; Escape closes.
let menuList, menuActive = 0, menuHover = false;

function makeMenu() {
  menu = document.createElement('button');
  menu.id = 'question-menu';
  menu.setAttribute('aria-haspopup', 'listbox');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Choose a question');
  menuList = document.createElement('div');
  menuList.id = 'question-list';
  menuList.setAttribute('role', 'listbox');
  menuList.setAttribute('aria-label', 'Questions');
  menuList.tabIndex = -1;
  menuList.hidden = true;
  QUESTIONS.forEach((q, i) => {
    const o = document.createElement('div');
    o.setAttribute('role', 'option');
    o.id = 'question-option-' + i;
    // the question's words, with *emphasized* ones in bold (built from text, never as code)
    q.text.split(/(\*[^*]+\*)/).forEach(part => {
      if (!part) return;
      if (part.startsWith('*')) { const b = document.createElement('b'); b.textContent = part.slice(1, -1); o.appendChild(b); }
      else o.appendChild(document.createTextNode(part));
    });
    o.addEventListener('mousemove', () => activate(i));
    o.addEventListener('click', () => choose(i));
    menuList.appendChild(o);
  });
  menu.addEventListener('click', () => (menuList.hidden ? openMenu() : closeMenu()));
  menu.addEventListener('mouseenter', () => { menuHover = true; });
  menu.addEventListener('mouseleave', () => { menuHover = false; });
  menu.addEventListener('keydown', e => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu(); }
  });
  menuList.addEventListener('keydown', e => {
    const n = QUESTIONS.length;
    if (e.key === 'ArrowDown') activate((menuActive + 1) % n);
    else if (e.key === 'ArrowUp') activate((menuActive - 1 + n) % n);
    else if (e.key === 'Home') activate(0);
    else if (e.key === 'End') activate(n - 1);
    else if (e.key === 'Enter' || e.key === ' ') choose(menuActive);
    else if (e.key === 'Escape' || e.key === 'Tab') { closeMenu(); if (e.key === 'Escape') menu.focus(); return; }
    else return;
    e.preventDefault();
  });
  document.addEventListener('mousedown', e => {
    if (!menuList.hidden && !menuList.contains(e.target) && e.target !== menu) closeMenu();
  });
  document.body.append(menu, menuList);
}

function markMenu() {
  [...menuList.children].forEach((o, i) => o.setAttribute('aria-selected', QUESTIONS[i].id === Q.id));
}

function activate(i) {
  menuActive = i;
  [...menuList.children].forEach((o, k) => o.classList.toggle('active', k === i));
  menuList.setAttribute('aria-activedescendant', 'question-option-' + i);
  menuList.children[i].scrollIntoView({ block: 'nearest' });
}

function openMenu() {
  menuList.hidden = false;
  menu.setAttribute('aria-expanded', 'true');
  activate(max(0, QUESTIONS.findIndex(q => q.id === Q.id)));
  menuList.focus();
}

function closeMenu() {
  menuList.hidden = true;
  menu.setAttribute('aria-expanded', 'false');
}

function choose(i) {
  closeMenu();
  menu.focus();
  if (QUESTIONS[i].id !== Q.id) setQuestion(QUESTIONS[i].id);
}

// keep the button exactly over the question, and the list just under it, whatever the window size
function placeMenu() {
  const r = document.querySelector('canvas').getBoundingClientRect(), s = r.width / W;
  const left = r.left + scrollX + qBox.x * s, top = r.top + scrollY + qBox.y * s;
  const css = `left:${left}px;top:${top}px;width:${qBox.w * s}px;height:${qBox.h * s}px;`;
  // the heart-shaped film button sits to the right of the QR code, centred on the code
  // Print Zine sits in the film button's place, bottom right, while the film is hidden
  const zineBtn = document.getElementById('print-zine');
  if (zineBtn && Q) {
    const zx = r.left + scrollX + (W - FILM_BTN - 24) * s, zy = r.top + scrollY + (H - 68 - 20) * s;
    const zcss = `left:${zx}px;top:${zy}px;width:${FILM_BTN * s}px;height:${68 * s}px;--s:${s};visibility:visible;`;
    if (zineBtn.dataset.place !== zcss) { zineBtn.dataset.place = zcss; zineBtn.style.cssText = zcss; }
    // the print file for the question on screen, dated today where the screen is
    const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const href = '/zine/print?q=' + encodeURIComponent(Q.id) + '&date=' + encodeURIComponent(today);
    if (zineBtn.getAttribute('href') !== href) zineBtn.setAttribute('href', href);
  }
  const film = document.getElementById('toggle-film');
  if (film) {
    // bottom right corner, away from the question and responses
    const fx = r.left + scrollX + (W - FILM_BTN - 24) * s, fy = r.top + scrollY + (H - 68 - 20) * s;
    const fcss = `left:${fx}px;top:${fy}px;width:${FILM_BTN * s}px;height:${68 * s}px;--s:${s};visibility:visible;`;
    if (film.dataset.place !== fcss) { film.dataset.place = fcss; film.style.cssText = fcss; }
  }
  if (menu.dataset.place !== css) {
    menu.dataset.place = css;
    menu.style.cssText = css;
    const listTop = top + qBox.h * s + 12 * s;
    menuList.style.cssText = `left:${r.left + scrollX + (TOP_X - 24) * s}px;top:${listTop}px;` +
      `width:${min(1400, W - TOP_X - 300) * s}px;max-height:${r.bottom + scrollY - listTop - 24 * s}px;font-size:${30 * s}px;`;
  }
}

// the "inspired by" lines, wrapped word by word so they fill the same width as the question
function wrapParts(parts, maxW) {
  const lines = [[]];
  textFont(FONT); textSize(INSPIRED_SIZE);
  let x = 0;
  parts.forEach(p => p.text.split(/(?<= )/).forEach(word => {
    textStyle(p.italic && INSPIRED_ITALIC ? 'italic' : 'normal');   // measured in the style it's drawn in
    const w = textWidth(word);
    if (x + w > maxW && x > 0) { lines.push([]); x = 0; word = word.replace(/^ +/, ''); }
    const line = lines[lines.length - 1], last = line[line.length - 1];
    if (last && last.italic === !!p.italic) last.text += word;      // join words of the same style
    else line.push({ text: word, italic: !!p.italic });
    x += w;
  }));
  textStyle('normal');
  return lines;
}

// one source: Name, Title (book, 2020)
function sourceParts(e) {
  if (e.quote) return [{ text: e.who + ', \u201c' + e.quote + '\u201d' }];
  const about = [e.kind, e.year].filter(Boolean).join(', ');
  if (!e.work) return [{ text: e.who + (about ? ' (' + about + ')' : '') }];
  const parts = [{ text: e.who + ', ' + (e.author ? 'in ' + e.author + '\u2019s ' : '') }, { text: e.work, italic: true }];
  if (about) parts.push({ text: ' (' + about + ')' });
  return parts;
}

// "Inspired by" never takes more than CITE_ROWS lines. When a question has more sources than
// fit, they're split into pages of whole sources, and the pages take turns on screen.
function citationPages(q, maxW) {
  const lay = list => wrapParts([{ text: INSPIRED_PREFIX }, ...list.flatMap((e, i) => (i ? [{ text: '; ' }] : []).concat(sourceParts(e)))], maxW);
  const pages = [];
  let cur = [];
  q.inspired.forEach(e => {
    if (cur.length && lay([...cur, e]).length > CITE_ROWS) { pages.push(cur); cur = []; }
    cur.push(e);
  });
  if (cur.length) pages.push(cur);
  return pages.map(lay);
}

// ---- the QR code: opens the phone page on the same question ----
function makeQR() {
  const code = qrcode(0, 'M');
  code.addData(location.origin + '/respond?q=' + encodeURIComponent(Q.id));
  code.make();
  const n = code.getModuleCount();
  qrGrid = [];
  for (let r = 0; r < n; r++) {
    qrGrid.push([]);
    for (let c = 0; c < n; c++) qrGrid[r].push(code.isDark(r, c));
  }
}

// the QR code on a black plate, so it scans cleanly. Underneath, in small type and wrapped
// to the width of the code itself: the invitation, then the privacy line.
function drawQR() {
  const x0 = qrX(), y0 = qrY();
  const n = qrGrid.length;
  const cell = QR_SIZE / n;                  // exact, so the code is exactly QR_SIZE tall
  const inset = 0;
  const quiet = 4 * cell;
  const left = x0 + inset, width = cell * n;                  // the code's left and right edges

  const { ts, lines, lh } = qrText();
  textSize(ts);
  const textTop = y0 + inset + width + 10;
  const plateBottom = y0 + inset + width + quiet;   // the black plate is just the code and its quiet border

  fill(0);
  rect(left - quiet, y0 + inset - quiet, width + 2 * quiet, plateBottom - (y0 + inset - quiet));
  fill(255);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (qrGrid[r][c]) rect(left + c * cell, y0 + inset + r * cell, cell + 0.5, cell + 0.5);   // a hair of overlap, so no seams

  let y = textTop + ts;
  fill(165);   // the same grey as the "Inspired by" lines
  textAlign(RIGHT);   // ending at the code's right edge, so a label wider than the code reaches left
  lines.forEach(l => { text(l, left + width, y); y += lh; });
  textAlign(LEFT);
}

// ---- talking to the server ----
function connect() {
  refresh(true);
  const stream = new EventSource('/api/stream');
  stream.addEventListener('approved', e => {
    const r = JSON.parse(e.data);
    if (!all.some(x => x.id === r.id)) addResponse(r);
  });
  stream.addEventListener('removed', e => removeResponse(JSON.parse(e.data).id));
  // a phone asks to change the screen (ignored if this screen was opened with ?locked)
  stream.addEventListener('control', e => {
    if (LOCKED) return;
    const d = JSON.parse(e.data);
    if (d.question && d.question !== Q.id && QUESTIONS.some(q => q.id === d.question)) setQuestion(d.question);
    // FILM: hidden until the film is finished
    // if (d.film === 'play' && !showVideo) toggleFilm();
    // if (d.film === 'pause' && showVideo) toggleFilm();
  });
  setInterval(() => refresh(false), 15000);       // a safety net, in case a message was missed
}

function refresh(first) {
  fetch('/api/responses')
    .then(r => r.json())
    .then(list => {
      const ids = new Set(list.map(r => r.id));
      all.filter(r => !ids.has(r.id)).forEach(r => removeResponse(r.id));
      list.forEach(r => {
        if (all.some(x => x.id === r.id)) return;
        if (first) all.push({ id: r.id, text: r.text, q: r.prompt_id, added: Date.parse(r.created) });
        else addResponse(r);
      });
      if (first) all = shuffle(all);
    })
    .catch(() => {});
}

// a new response: if it answers the question on screen, it falls in right away, as the newest
function addResponse(r) {
  const item = { id: r.id, text: r.text, q: r.prompt_id, added: Date.parse(r.created) || Date.now() };
  all.push(item);
  if (questionOf(item) !== Q.id) return;
  unseen.push(item);
  nextDrop = min(nextDrop, now() + 0.3);
  document.getElementById('latest-text').textContent = item.text;
}

function removeResponse(id) {
  all = all.filter(r => r.id !== id);
  unseen = unseen.filter(r => r.id !== id);
  items.filter(it => it.r.id === id && it.comp).forEach(it => Composite.remove(engine.world, it.comp, true));
  items = items.filter(it => it.r.id !== id);
}

function keyPressed() {
  if (menu.contains(document.activeElement) || !menuList.hidden) return;   // typing in the menu isn't a shortcut
  if (key === 'f') fullscreen(!fullscreen());
  if (key === 'n') addResponse({ id: 'test-' + millis(), text: '[test: a response added just now]', prompt_id: Q.id, created: new Date().toISOString() });
  if (key === 'r') { items.forEach(it => { if (it.comp) Composite.remove(engine.world, it.comp, true); }); items = []; next = 0; nextDrop = now() + 0.5; }
  // FILM: hidden until the film is finished
  // if (key === 'v') toggleFilm();
}

// Play Film: the film window appears and the film plays, with sound.
// Pause Film: the film pauses where it is and the window goes, so the whole pile shows again.
function toggleFilm() {
  showVideo = !showVideo;
  if (filmReady) {
    // browsers only let a page start sound after someone has clicked on it; if a phone starts
    // the film before anyone has, it plays without sound rather than not at all
    if (showVideo) film.play().catch(() => { film.muted = true; film.play().catch(() => {}); });
    else film.pause();
  }
  const b = document.getElementById('toggle-film');
  if (b) b.textContent = showVideo ? 'Pause Film' : 'Play Film';
  reportState();
}

// tell the server what this screen shows, so the phone page's buttons say the right thing
const LOCKED = new URLSearchParams(location.search).has('locked');
function reportState() {
  if (LOCKED || !Q) return;
  fetch('/api/screen-state', { method: 'POST', body: new URLSearchParams({ question: Q.id, playing: String(showVideo) }) }).catch(() => {});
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

function shadeFor(r) {
  if (r.invite) return INVITE_SHADE;
  if (r.bank) return BANK_SHADE;
  const age = (Date.now() - r.added) / 1000;
  return SHADES.find(([limit]) => age < limit)[1];
}

function monthOf(r) {
  if (r.invite) return '';
  const d = new Date(r.added);
  return MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}

const easeOut = u => 1 - pow(1 - constrain(u, 0, 1), 3);
const easeIn = u => pow(constrain(u, 0, 1), 2);
const now = () => (millis() - start) / 1000;

function latest() {
  return pool().filter(r => !r.bank).sort((a, b) => b.added - a.added)[0] || null;
}

// ---- choosing what falls next ----
function nextResponse() {
  if (unseen.length) return { r: unseen.shift(), isNewest: true };
  const p = pool();
  if (!p.length) {                                 // nothing yet: an invitation, one at a time
    return items.some(it => it.r.invite) ? null : { r: { id: null, text: INVITE_TEXT, invite: true }, isNewest: false };
  }
  const l = latest();
  if (l && dropCount % NEWEST_EVERY === 0 && !items.some(it => it.r === l)) return { r: l, isNewest: true };
  const showing = new Set(items.map(it => it.r));
  for (let tries = 0; tries < p.length; tries++) {
    const r = p[next % p.length];
    next++;
    if (!showing.has(r)) return { r, isNewest: r === l };
  }
  return null;
}

function drop() {
  const pick = nextResponse();
  if (!pick) return;
  dropCount++;
  const it = makeItem(pick);                       // defined in sticks.js or laces.js
  it.r = pick.r;
  it.isNewest = pick.isNewest;
  it.shade = shadeFor(pick.r);                    // the newest is shaded by its age like every other
  it.born = now();
  Composite.add(engine.world, it.comp);
  items.push(it);
}

// ---- the reading light: moves to the next resting response once this one has been read ----
function moveLight(t) {
  if (lit && t < litUntil && items.includes(lit)) return;
  const resting = items.filter(it => t - it.born > 3 && it !== lit && !it.r.invite);
  if (!resting.length) { lit = null; return; }
  lit = resting[lightTurn++ % resting.length];
  litUntil = t + LIGHT_BASE + lit.r.text.length * LIGHT_PER_CHAR;
}

// draw one response, breathing, and dimmed unless the reading light is on it
function drawLiving(it, t, spot) {
  it.glow = lerp(it.glow || 0, it === lit ? 1 : 0, LIGHT_EASE);
  if (it.phase === undefined) it.phase = random(TWO_PI);
  const base = it.shade;
  // everything but the lit response dims; the lit one keeps its own shade, so its age still shows
  it.shade = base * (1 - (1 - LIGHT_DIM) * spot * (1 - it.glow));
  push();
  if (!calm) translate(0, sin(t * BREATH_SPEED + it.phase) * BREATH);
  drawItem(it, constrain((t - it.born) / FADE_IN, 0, 1));
  pop();
  it.shade = base;
}

// ---- the tipping point ----
function openFloor(t) {
  Body.setPosition(ground, { x: W / 2, y: H + 2000 });
  items.forEach(it => it.bodies.forEach(b => {
    Body.setVelocity(b, { x: b.velocity.x + random(-0.5, 0.5), y: b.velocity.y });
    Body.setAngularVelocity(b, b.angularVelocity + random(-0.02, 0.02));
  }));
  collapsing = t + COLLAPSE_TIME;
}

function checkTipping(t) {
  if (collapsing) {
    if (t > collapsing) { Body.setPosition(ground, { x: W / 2, y: H + 40 }); collapsing = 0; nextDrop = min(nextDrop, t + 1); }
    return;
  }
  const settled = items.filter(it => t - it.born > 3 && it.bodies.every(b => b.speed < 0.4));
  const top = settled.length ? min(settled.flatMap(it => it.bodies.map(b => b.bounds.min.y))) : H;
  if (top < TIPPING_POINT || items.length >= MAX_ITEMS) openFloor(t);   // both set in sticks.js / laces.js
}

// ---- background and film ----
function drawField() {
  const ctx = drawingContext;
  const gr = ctx.createRadialGradient(W * 0.5, H * 0.5, 80, W * 0.5, H * 0.5, W * 0.62);
  gr.addColorStop(0, FIELD_CENTRE);
  gr.addColorStop(1, FIELD_EDGE);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);
}

function drawVideoWindow() {
  if (!showVideo) return;
  const x = VIDEO_X;
  if (filmReady && film.readyState >= 2) drawingContext.drawImage(film, x, VIDEO_Y, VIDEO_W, VIDEO_H);
  else if (still) image(still, x, VIDEO_Y, VIDEO_W, VIDEO_H);
}

function draw() {
  const t = now(), dt = min(deltaTime, 1000 / 30);
  textAlign(LEFT, BASELINE);
  noStroke();
  // web.js draws its own scene; sticks.js and laces.js use the falling pile below
  if (typeof drawScene === 'function') {
    drawField();
    drawScene(t);
    drawVideoWindow();
    drawQuestion(t);
    drawQR();
    placeMenu();
    return;
  }
  if (t >= nextDrop && !collapsing) { drop(); nextDrop = t + (showVideo ? FILM_DROP_EVERY : DROP_EVERY) * random(0.8, 1.2); }
  moveLight(t);
  Engine.update(engine, dt);
  if (typeof afterStep === 'function') afterStep();
  checkTipping(t);
  items = items.filter(it => {                     // forget pieces that have fallen out of frame
    if (min(it.bodies.map(b => b.position.y)) > H + 300) { Composite.remove(engine.world, it.comp, true); return false; }
    return true;
  });
  drawField();
  // the newest is drawn like any other; only the lit response comes to the front
  const spot = lit ? lit.glow || 0 : 0;
  [...items.filter(it => it !== lit), ...items.filter(it => it === lit)].forEach(it => drawLiving(it, t, spot));
  drawVideoWindow();
  drawQuestion(t);
  drawQR();
  placeMenu();
}
