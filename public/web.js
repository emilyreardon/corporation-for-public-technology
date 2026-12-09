// =====================================================================
//  LIVE TEXT — the WEB version (needs common.js, loaded first). The default version.
//  After Posterkraft's sound-driven type systems.
//
//  The letters themselves form the movement. Each letter can stretch: its middle is pulled
//  out into a long slab, the way extruded type smears, then the letter draws back together.
//  A response arrives as stretched slabs that contract, letter by letter, into readable
//  words. Letters on a first line stretch up, on a last line down, at the start or end of
//  a line out to the side, so each block has a direction.
//
//  Three to five responses are on screen at a time, each in its own scattered spot, never
//  overlapping. Responses outside the film's window stay readable, with a letter or two
//  stretching now and then. One that lands where the film plays keeps stretching: that busy
//  part sits under the film. While the film plays, new responses land outside it.
//  Every response uses the same type and size, arrives white and fades slowly to grey.
//
//  The web: a faint thread joins each response to its nearest neighbours, and every few
//  seconds two responses that share an idea are joined by a brighter line, from the shared
//  word in one to the same word in the other.
// =====================================================================

const WEB_FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SQUEEZE = 0.88;               // letters slightly narrowed, like a condensed face
const TYPE_SIZE = 30;               // every response, everywhere, uses this size
const ON_SCREEN = [3, 5];           // how many responses are on screen at once (fewest, most)
const BLOCK_W = [340, 500];         // how wide a response's lines run, in pixels (narrowest, widest)
const FILM_BLOCK_W = [190, 222];    // ...narrower while the film plays, so responses fit in the space beside it
const GAP = 60;                     // the least space between two responses
const SPREAD = 0.55;                // how spread out responses are: 1 = always as far apart as possible (a fixed-looking layout), lower = more varied
const EDGE_LIFE = [22, 32];         // seconds a response stays outside the film's window (shortest, longest)
const CENTRE_LIFE = [12, 18];       // ...and inside it
const ARRIVE = 3.2;                 // seconds for a response's letters to draw together as it arrives
const LEAVE = 1.8;                  // seconds for it to fade away
const FILL_EVERY = 2.5;             // seconds between new responses appearing
const FADE_TO = 120;                // how grey a response fades to (255 = stays white)
const FADE_TIME = 36;               // seconds to fade from white to that grey: the same pace for every response

const ARRIVE_STRETCH = [180, 460]; // how far letters are stretched as a response arrives (shortest, longest)
const ARRIVE_GATHER = 1.6;          // seconds for each arriving letter to draw together
const MID_STRETCH = [90, 300];      // how far a letter stretches in the middle
const MID_EVERY = [0.5, 1.4];       // seconds between letters starting to stretch, per response in the middle
const EDGE_STRETCH = [30, 80];      // how far a letter stretches at the edges
const EDGE_EVERY = [8, 15];         // seconds between stretches, per response at the edges
const STRETCH_OUT = 1.1;            // seconds for a letter to stretch out...
const STRETCH_HOLD = 0.4;           // ...stay stretched...
const STRETCH_BACK = 1.6;           // ...and draw back together
const SLANT = 0.55;                 // how far up-and-down slabs lean (0 = straight)
const ROOM = { get top() { return TOP_Y + HEADER_H + 10; }, get bottom() { return H - 10; }, left: 8, right: 1912 };   // slabs stop at these edges: below the question, inside the frame

const LINK_EVERY = 7;               // seconds between calling out a connection
const LINK_GROW = 1.8, LINK_HOLD = 6, LINK_FADE = 1.6;
const WEB_ALPHA = 34;               // how visible the faint threads are (0 to 255)
const NEIGHBOURS = 2;               // faint threads from each response

// where responses can land in the frame: below the question, clear of the QR code
// (worked out when needed, because the QR code's size is only known once the questions are measured)
const AREA = { get top() { return TOP_Y + HEADER_H + 30; }, get bottom() { return H - 30; }, left: 30, right: 1890 };
const QR_ZONE = { get x() { return qrColX() - 30; }, y: 0, get w() { return W - qrColX() + 30; }, get h() { return qrText().bottom + 20; } };   // the QR code and its words
const BUTTON_ZONE = { x: W - 140, get y() { return H - 120; }, w: 140, h: 120 };   // the Play Film heart, bottom right
const FILM_ZONE = { get x() { return VIDEO_X; }, get y() { return VIDEO_Y; }, get w() { return VIDEO_W; }, get h() { return VIDEO_H; } };
const overlaps = (a, b, gap = 0) => a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;

// ---- the ideas and actions that connect responses ----
// Two responses are joined by a line when they share one of these ideas, even in different
// words: "Quit GitHub" and "Breaking up with Gmail" are both leaving. Brand names and topic
// words (tech, Amazon, Google, phone...) are left out on purpose: the lines are about what
// people do and believe, not which company they mention. Add words to any list, or add a
// new idea with its own list.
const IDEAS = {
  leaving:    'quit quitting leave leaving left delete deleting deleted cancel canceling cancelling cancelled break breaking broke unsubscribe unsubscribed contact boycott boycotting stop stopped stopping drop dropped dropping',
  switching:  'switch switched switching swap swapped swapping move moved moving trade trading traded replace replaced replacing alternative alternatives instead migrate migrated',
  refusing:   'refuse refusing refused avoid avoiding avoided reject rejecting rejected off saying opt',
  repairing:  'fix fixing fixed repair repairing repaired mend mending secondhand thrift thrifting reuse reusing refurbished',
  sharing:    'share shares sharing shared library libraries borrow borrowing borrowed lend lending public commons mutual together neighbor neighbors neighborhood community collective',
  learning:   'learn learning learned teach teaching taught talk talking read reading study studying',
  local:      'local cash corner independent shop store',
  privacy:    'privacy private secure security encrypt encrypted encryption surveillance tracking tracked data',
  organizing: 'organize organizing organized demand demands protest protesting vote voting union strike petition',
  making:     'make making build building built host hosting create creating grow growing'
};
const IDEA_OF = {};
Object.entries(IDEAS).forEach(([idea, words]) => words.split(' ').forEach(w => { IDEA_OF[w] = idea; }));

let nextFill = 0, link = null, linkAt = 4, lastLink = '', target = 4;
const glyphCache = {};

// ---- one response, laid out as a block ----
function webFont(size, bold = false) { return (bold ? 'bold ' : '') + size + 'px ' + WEB_FONT; }

// which idea a word belongs to, if any ('' if none)
function keyOf(word) {
  const k = word.toLowerCase().replace(/[^a-z]/g, '');
  return IDEA_OF[k] || '';
}

// each letter drawn once, in white, on its own small canvas. To stretch it, the canvas is
// cut through the letter's middle, the two halves are pulled apart, and the one-pixel
// line at the cut is drawn long to fill the gap: that is the slab.
function glyph(ch, size) {
  const id = ch + size;
  if (glyphCache[id]) return glyphCache[id];
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = webFont(size);
  const cw = g.measureText(ch).width, pad = ceil(size * 0.3);
  c.width = ceil(cw + 2 * pad); c.height = ceil(size * 1.6);
  const base = round(size * 1.2);
  g.font = webFont(size); g.fillStyle = '#fff'; g.fillText(ch, pad, base);
  return (glyphCache[id] = { c, pad, base, cw, cutX: round(pad + cw / 2), cutY: round(base - size * 0.36) });
}

function layout(text, size, maxW) {
  const ctx = drawingContext;
  ctx.font = webFont(size);
  const words = text.split(' '), lines = [];
  let line = [];
  const widthOf = ws => ctx.measureText(ws.join(' ')).width * SQUEEZE;
  words.forEach(w => {
    if (line.length && widthOf([...line, w]) > maxW) { lines.push(line); line = [w]; }
    else line.push(w);
  });
  if (line.length) lines.push(line);
  return lines;
}

function makeBlock(pick, t) {
  const r = pick.r, text = (r.invite ? '' : HEART + ' ') + r.text;
  const size = TYPE_SIZE, lead = s => s * 1.15;
  const lines = layout(text, size, random(...(showVideo ? FILM_BLOCK_W : BLOCK_W)));
  const ctx = drawingContext;
  ctx.font = webFont(size);
  const space = ctx.measureText(' ').width, words = [], chars = [];
  const lastLine = lines.length - 1, oneDown = random() < 0.5;
  lines.forEach((ln, li) => {
    let x = 0;
    const y = size + li * lead(size), lineChars = [];
    ln.forEach(w => {
      const ww = ctx.measureText(w).width;
      words.push({ text: w, key: keyOf(w), x, y, w: ww, size });
      let cx = x;
      for (const ch of w) {
        const cw = ctx.measureText(ch).width;
        const c = { ch, x: cx, y, wi: words.length - 1, g: glyph(ch, size), ev: null, a0: random(...ARRIVE_STRETCH) };
        chars.push(c); lineChars.push(c);
        cx += cw;
      }
      x += ww + space;
    });
    // which way each letter stretches: up on a first line, down on a last line,
    // out to the side at the start and end of a line. Letters in middle lines stretch only a little.
    lineChars.forEach((c, k) => {
      if (k === 0) { c.axis = 'x'; c.sign = -1; c.room = 1; }
      else if (k === lineChars.length - 1) { c.axis = 'x'; c.sign = 1; c.room = 1; }
      else if (lastLine === 0) { c.axis = 'y'; c.sign = oneDown ? 1 : -1; c.room = 1; }
      else if (li === 0) { c.axis = 'y'; c.sign = -1; c.room = 1; }
      else if (li === lastLine) { c.axis = 'y'; c.sign = 1; c.room = 1; }
      else { c.axis = 'y'; c.sign = 1; c.room = 0.25; }
    });
  });
  // arriving, the letters draw together in a wave from the first letter to the last
  chars.forEach((c, i) => { c.delay = (i / max(1, chars.length - 1)) * 1.2 + random(0, 0.25); });
  const maxX = max(...words.map(w => w.x + w.w)) * SQUEEZE;
  const h = lines.length * lead(size);
  const spot = place(maxX, h + DATE_SIZE + 10);
  if (!spot) return null;
  // a response whose middle lands in the film's window is one of the busy ones
  const mid = { x: spot.x + maxX / 2, y: spot.y + h / 2 };
  const slot = { c: mid.x > FILM_ZONE.x && mid.x < FILM_ZONE.x + FILM_ZONE.w && mid.y > FILM_ZONE.y && mid.y < FILM_ZONE.y + FILM_ZONE.h };
  return {
    r, slot, size, words, chars, bodies: [],
    keys: new Set(words.map(w => w.key).filter(k => k)),
    x: spot.x, y: spot.y,
    w: maxX, h, born: t, life: random(...(slot.c ? CENTRE_LIFE : EDGE_LIFE)), leaving: 0,
    slant: random([-1, 1]) * random(0.3, 1) * SLANT,
    nextEvent: t + ARRIVE + random(...(slot.c ? MID_EVERY : EDGE_EVERY)),
    shade: r.invite ? INVITE_SHADE : 255, date: monthOf(r)
  };
}

// ---- where the next response lands ----
// try many spots that fit and overlap nothing. Always taking the spot farthest from the
// others made responses land in the same corners and edges, which read as a grid, so the
// choice is random among the roomy ones. While the film plays, only spots outside it.
function place(w, h) {
  const taken = items.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h + DATE_SIZE + 10 }));
  const spots = [];
  for (let k = 0; k < 120; k++) {
    const c = { x: random(AREA.left, AREA.right - w), y: random(AREA.top, AREA.bottom - h), w, h };
    if (overlaps(c, QR_ZONE) || overlaps(c, BUTTON_ZONE) || taken.some(o => overlaps(c, o, GAP))) continue;
    if (showVideo && overlaps(c, FILM_ZONE, 10)) continue;
    const cx = c.x + w / 2, cy = c.y + h / 2;
    c.gap = taken.length ? min(...taken.map(o => dist(cx, cy, o.x + o.w / 2, o.y + o.h / 2))) : 1;
    spots.push(c);
  }
  if (!spots.length) return null;
  const roomiest = max(...spots.map(c => c.gap));
  return random(spots.filter(c => c.gap >= roomiest * SPREAD));
}

function fillSlots(t) {
  // the "add the first response" invitation goes as soon as there is a real response
  if (pool().length) items.forEach(b => { if (b.r.invite && !b.leaving) b.leaving = t; });
  const staying = items.filter(b => !b.leaving);
  // a new response appears right away: if the screen is full, the oldest one makes room
  if (unseen.length && staying.length >= target && !items.some(b => b.leaving)) {
    staying.sort((a, b) => a.born - b.born)[0].leaving = t;
  }
  if (t < nextFill || staying.length >= target) return;
  nextFill = t + FILL_EVERY * random(0.8, 1.2);
  const pick = nextResponse();
  if (!pick) return;
  const block = makeBlock(pick, t);
  if (!block) { if (pick.isNewest) unseen.unshift(pick.r); return; }   // no room yet: try again shortly
  dropCount++;
  items.push(block);
  target = floor(random(ON_SCREEN[0], ON_SCREEN[1] + 1));   // the next count to aim for: 3, 4 or 5
}

// called by common.js when the question changes: every response fades away together
function sceneReset() {
  const t = now();
  items.forEach(b => { if (!b.leaving) b.leaving = t; });
  link = null;
  nextFill = t + LEAVE;
}

// ---- the stretching ----
// start a letter stretching. At the edges, only letters with room to stretch (the start or
// end of a line, or the first or last line), so the words around them stay clear.
function startStretch(b, t) {
  const pool = b.chars.filter(c => !c.ev && c.ch !== ' ' && (b.slot.c || c.room === 1));
  if (!pool.length) return;
  const c = random(pool), range = b.slot.c ? MID_STRETCH : EDGE_STRETCH;
  c.ev = { t, amp: random(...range) * c.room };
  // at the edges, a neighbour or two sometimes goes with it, so it reads as a gesture
  if (!b.slot.c) {
    const i = b.chars.indexOf(c);
    [b.chars[i - 1], b.chars[i + 1]].forEach(n => {
      if (n && !n.ev && n.axis === c.axis && n.room === 1 && random() < 0.5) n.ev = { t: t + 0.12, amp: c.ev.amp * random(0.6, 1) };
    });
  }
}

// how far a letter is stretched right now, in pixels
function stretchOf(b, c, t) {
  if (calm || b.leaving) return 0;
  const age = t - b.born;
  if (age < ARRIVE) {                                     // arriving: slabs drawing together into letters
    if (c.room !== 1) return 0;                           // letters in middle lines arrive whole, so lines don't pile up
    return (1 - easeOut((age - c.delay) / ARRIVE_GATHER)) * c.a0;
  }
  if (!c.ev) return 0;
  const u = t - c.ev.t;
  const smooth = x => { x = constrain(x, 0, 1); return x * x * (3 - 2 * x); };
  if (u < 0) return 0;
  if (u < STRETCH_OUT) return smooth(u / STRETCH_OUT) * c.ev.amp;
  if (u < STRETCH_OUT + STRETCH_HOLD) return c.ev.amp;
  if (u < STRETCH_OUT + STRETCH_HOLD + STRETCH_BACK) return (1 - easeOut((u - STRETCH_OUT - STRETCH_HOLD) / STRETCH_BACK)) * c.ev.amp;
  c.ev = null;
  return 0;
}

// how far a letter can stretch before its slab would reach the question or leave the frame
function roomFor(b, c) {
  if (c.axis === 'x') return max(0, c.sign < 0 ? (b.x + c.x * SQUEEZE - ROOM.left) / SQUEEZE
                                               : (ROOM.right - b.x - (c.x + c.g.cw) * SQUEEZE) / SQUEEZE);
  return max(0, c.sign < 0 ? b.y + c.y - b.size - ROOM.top : ROOM.bottom - (b.y + c.y));
}

// draw one letter, stretched by e pixels along its own direction
function drawLetter(ctx, c, e, slant) {
  const g = c.g, ox = c.x - g.pad, oy = c.y - g.base, W = g.c.width, H = g.c.height;
  if (e < 0.5) { ctx.drawImage(g.c, ox, oy); return; }
  if (c.axis === 'x') {
    const shift = c.sign < 0 ? -e : 0;                   // stretching left moves the first half out
    ctx.drawImage(g.c, 0, 0, g.cutX, H, ox + shift, oy, g.cutX, H);
    ctx.drawImage(g.c, g.cutX, 0, 1, H, ox + shift + g.cutX, oy, e, H);
    ctx.drawImage(g.c, g.cutX, 0, W - g.cutX, H, ox + shift + g.cutX + e, oy, W - g.cutX, H);
    return;
  }
  // up or down: the slab leans, so the moved half of the letter shifts sideways
  const k = slant, lean = k * e;
  if (c.sign > 0) {
    ctx.drawImage(g.c, 0, 0, W, g.cutY, ox, oy, W, g.cutY);
    ctx.save(); ctx.translate(ox, oy + g.cutY); ctx.transform(1, 0, k, 1, 0, 0);
    ctx.drawImage(g.c, 0, g.cutY, W, 1, 0, 0, W, e); ctx.restore();
    ctx.drawImage(g.c, 0, g.cutY, W, H - g.cutY, ox + lean, oy + g.cutY + e, W, H - g.cutY);
  } else {
    ctx.drawImage(g.c, 0, g.cutY, W, H - g.cutY, ox, oy + g.cutY, W, H - g.cutY);
    ctx.save(); ctx.translate(ox, oy + g.cutY); ctx.transform(1, 0, k, 1, 0, 0);
    ctx.drawImage(g.c, 0, g.cutY, W, 1, 0, -e, W, e); ctx.restore();
    ctx.drawImage(g.c, 0, 0, W, g.cutY, ox - lean, oy - e, W, g.cutY);
  }
}

function drawBlock(b, t) {
  const ctx = drawingContext;
  if (!b.leaving && t > b.nextEvent) {
    startStretch(b, t);
    b.nextEvent = t + random(...(b.slot.c ? MID_EVERY : EDGE_EVERY));
  }
  // white on arrival, fading slowly to grey over its stay
  const sh = b.r.invite ? b.shade : lerp(255, FADE_TO, constrain((t - b.born) / FADE_TIME, 0, 1));
  const fade = b.leaving ? 1 - constrain((t - b.leaving) / LEAVE, 0, 1) : constrain((t - b.born) / 0.3, 0, 1);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(SQUEEZE, 1);

  // the letters: white glyphs, dimmed to the response's shade of grey
  ctx.globalAlpha = (sh / 255) * fade;
  b.chars.forEach(c => drawLetter(ctx, c, min(stretchOf(b, c, t), roomFor(b, c)), b.slant));
  ctx.globalAlpha = 1;
  // month and year, very small, under the last line
  if (b.date) {
    ctx.font = webFont(DATE_SIZE, false);
    ctx.fillStyle = `rgba(${round(sh)},${round(sh)},${round(sh)},${0.65 * fade})`;
    ctx.fillText(b.date, 0, b.h + DATE_SIZE + 6);
  }
  ctx.restore();
}

// ---- the web ----
function centreOf(b) { return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }
function edgeToward(b, p) {          // the point on a block's edge facing another point
  return { x: constrain(p.x, b.x - 8, b.x + b.w + 8), y: constrain(p.y, b.y - 8, b.y + b.h + 8) };
}

function drawThreads(t) {
  const ctx = drawingContext, live = items.filter(b => !b.leaving && t - b.born > ARRIVE);
  const seen = new Set();
  ctx.beginPath();
  live.forEach(a => {
    const ca = centreOf(a);
    live.filter(b => b !== a)
      .sort((p, q) => dist(ca.x, ca.y, ...Object.values(centreOf(p))) - dist(ca.x, ca.y, ...Object.values(centreOf(q))))
      .slice(0, NEIGHBOURS)
      .forEach(b => {
        const id = [items.indexOf(a), items.indexOf(b)].sort().join('-');
        if (seen.has(id)) return;
        seen.add(id);
        const p = edgeToward(a, centreOf(b)), q = edgeToward(b, ca);
        ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
      });
  });
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(255,255,255,${WEB_ALPHA / 255})`;
  ctx.stroke();
}

// where a connecting line meets a word: just under its middle
function wordAt(b, w) {
  return { x: b.x + (w.x + w.w / 2) * SQUEEZE, y: b.y + w.y + 7 };
}

function chooseLink(t) {
  const visible = b => !b.leaving && t - b.born > ARRIVE && (!showVideo || !b.slot.c);
  const live = items.filter(visible), pairs = [];
  live.forEach((a, i) => live.slice(i + 1).forEach(b => {
    [...a.keys].filter(k => b.keys.has(k)).forEach(k => pairs.push({ a, b, k }));
  }));
  if (!pairs.length) return;
  const fresh = pairs.filter(p => p.a.r.text + p.b.r.text + p.k !== lastLink);
  const p = random(fresh.length ? fresh : pairs);
  lastLink = p.a.r.text + p.b.r.text + p.k;
  link = { a: p.a, b: p.b, wa: p.a.words.find(w => w.key === p.k), wb: p.b.words.find(w => w.key === p.k), t };
}

function drawLink(t) {
  if (!link) {
    if (t > linkAt) { chooseLink(t); linkAt = t + LINK_EVERY; }
    return;
  }
  const u = t - link.t;
  const hidden = showVideo && (link.a.slot.c || link.b.slot.c);   // the film now covers one end
  if (hidden || u > LINK_GROW + LINK_HOLD + LINK_FADE || !items.includes(link.a) || !items.includes(link.b) || link.a.leaving || link.b.leaving) {
    link = null; linkAt = t + 1.5; return;
  }
  const p = wordAt(link.a, link.wa), q = wordAt(link.b, link.wb);
  const grow = easeOut(u / LINK_GROW), out = 1 - constrain((u - LINK_GROW - LINK_HOLD) / LINK_FADE, 0, 1);
  const ctx = drawingContext;
  ctx.strokeStyle = `rgba(255,255,255,${0.85 * out})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(lerp(p.x, q.x, grow), lerp(p.y, q.y, grow)); ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${out})`;
  ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, TWO_PI); ctx.fill();
  if (grow > 0.98) { ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, TWO_PI); ctx.fill(); }
}

// ---- each frame (called by common.js in place of the falling pile) ----
// a letter should always be stretching somewhere you can see: if none is, start one
function keepMoving(t) {
  const visible = items.filter(b => !b.leaving && !(showVideo && b.slot.c));
  // count a stretch as "moving" until shortly before it ends, so the next one overlaps it
  const ending = STRETCH_OUT + STRETCH_HOLD + STRETCH_BACK - 0.8;
  const moving = visible.some(b => t - b.born < ARRIVE - 0.8 || b.chars.some(c => c.ev && t - c.ev.t < ending));
  if (!moving && visible.length) startStretch(random(visible), t);
}

function drawScene(t) {
  fillSlots(t);
  keepMoving(t);
  items.forEach(b => { if (!b.leaving && t - b.born > b.life) b.leaving = t; });
  items = items.filter(b => !(b.leaving && t - b.leaving > LEAVE));
  drawThreads(t);
  // links are drawn under the words, so a line passes behind the type it joins
  drawLink(t);
  items.filter(b => b.slot.c).forEach(b => drawBlock(b, t));
  items.filter(b => !b.slot.c).forEach(b => drawBlock(b, t));
}
