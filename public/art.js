// =====================================================================
//  LIVE TEXT — the ART version: open with ?art (needs common.js and web.js, loaded first).
//
//  Black on white. The screen is drawn exactly as the web version draws it, and the whole
//  canvas is then turned negative by one line of CSS (filter: invert(1), in index.html).
//  So the responses arrive, stretch, fade and join up exactly as they do on the live
//  version, with the same type, sizes, timings and distortion. The only difference in
//  them is the colour: black on white instead of white on black.
//
//  What this file adds:
//    the CPT lockup in the middle of the screen: C, P and T in heavy smooth strokes, all
//    the same weight; the T's top bar, as thick as the other strokes, holding the question
//    menu (arrow at its far left) and the question, always on one row; the "Inspired by"
//    line in small type just under the bar; a heavy, smooth hand-drawn outline hugging
//    all of it, with the name stacked in capitals underneath; and, in the page's bottom
//    right corner, a small QR code with two short lines set to its width, and Print Zine
//    beside it.
//    The lockup is scaled to leave room above and below it, so responses always have
//    somewhere to land, around it, never on it.
//
//  Because the canvas is inverted, everything here is drawn in the opposite colour:
//  white here shows as black on screen.
// =====================================================================

const ART = {
  S: 46,          // stroke width of the letters, the T's bar and the outline
  R: 124,         // the C's outer radius (the letters are 2R tall)
  GAP: 34,        // space between letters
  SIZE: 20,       // the question's type size: set in questionSize() so the longest question fits on one row
  REF_W: 800,     // how long the row of sources under the bar runs: set in questionSize()
  OUT: 45,        // distance from a letter's edge to the middle of the outline
  QR: 140,        // QR code size: it sits in the page's bottom right corner, Print Zine beside it
  REF_SIZE: 17,   // the "Inspired by" line under the bar: one row; more sources take turns, as on the web version
  REF_ROWS: 1,
  LABEL_MAX: 16,  // the largest size for the two lines under the QR code
  NAME_SIZE: 34,  // the stacked name under the outline
  NAME: ['THE CORPORATION', 'FOR PUBLIC', 'TECHNOLOGY'],
  MARGIN: 40,     // the least space between the outline and the screen's sides
  ROOM: 190,      // the least space kept free above and below the lockup, for responses
  WOBBLE: 3       // how uneven the outline is, in pixels (a slow, gentle drift, not a jitter)
};

// the letters C and P, and the gap before the T: how far the T's bar starts from the C's left edge
function artLetterWidth() {
  const { S, R, GAP } = ART;
  return 2 * R + GAP + S + 36 + 0.8 * R + GAP;
}

// ---- where everything sits ----
// Positions are worked out in the lockup's own units (the C's left edge and the letters'
// top at 0), then the lockup is scaled by k and centred on the screen at ox, oy.
function artGeo() {
  const { S, R, GAP, OUT, QR, REF_SIZE, REF_ROWS } = ART;
  const CH = 2 * R;
  const Cx = R;
  const pStemL = 2 * R + GAP, pStemR = pStemL + S;
  const BH = 0.8 * CH, BR = BH / 2, ext = 36;
  const bowlCx = pStemR + ext, bowlRight = bowlCx + BR;
  const tx = bowlRight + GAP, stemL = tx + 40, stemR = stemL + S;
  const qs = ART.SIZE;
  const qx = tx + 20 + qs * 1.15;
  const barRight = tx + artBarLength();            // just long enough for the question showing
  // the bar is the T's top stroke: as thick as every other stroke, level with the letters' top
  const barTop = 0, barBottom = S;
  const refX = stemR + 16, refTop = barBottom + 10;
  const refBottom = refTop + REF_ROWS * REF_SIZE * 1.35;
  const baseline = CH;
  const lowest = baseline;
  const outTop = barTop - OUT - S / 2, outBottom = lowest + OUT + S / 2;
  const nameTop = outBottom + 30, nameH = ART.NAME.length * ART.NAME_SIZE;
  // the outline rounds the bar's end in a half circle, from above the bar to below its references
  const endCy = (barTop - OUT + refBottom + OUT) / 2, endR = (refBottom - barTop) / 2 + OUT;
  const rightEnd = Math.max(barRight, refX + artRefWidth());   // the bar or this question's sources, whichever runs further
  const left = -OUT - S / 2 - 10, right = rightEnd + endR + S / 2;
  const fullW = right - left, fullH = nameTop + nameH - outTop;
  // as large as fits, leaving room for responses above and below
  const k = Math.min(1, (H - 2 * ART.ROOM) / fullH, (W - 2 * ART.MARGIN) / fullW);
  const ox = (W - fullW * k) / 2 - left * k;
  const oy = (H - fullH * k) / 2 - outTop * k;
  return {
    k, ox, oy, S, R, CH, Cx, cy: R, pStemL, pStemR, BH, BR, bowlCx, bowlRight, tx, stemL, stemR,
    barTop, barBottom, barRight, refX, refTop, refBottom, baseline, lowest,
    nameTop, qs, qx, endCy, endR, rightEnd, left,
    // where common.js's question origin (TOP_X, TOP_Y) goes, so its one row sits centred in the bar
    qy: barTop + S / 2 - 0.5 * qs,
    // the lockup's area on screen, where responses never land
    zone: { x: ox + left * k - 10, y: oy + outTop * k - 10, w: fullW * k + 20, h: fullH * k + 20 }
  };
}

// the QR code and its two lines, in the page's bottom right corner, with Print Zine to its
// right (screen units, not scaled)
function artQRBox() {
  const h = QR_SIZE + 6 + 2 * ART.LABEL_MAX * 1.3;
  const x = W - ART.MARGIN - FILM_BTN - 24 - QR_SIZE, y = H - ART.MARGIN - h;
  return { x, y, w: QR_SIZE, h };
}

// draw in the lockup's own units
function artTransform(g) {
  const ctx = drawingContext;
  ctx.translate(g.ox, g.oy);
  ctx.scale(g.k, g.k);
}

// how wide the question may run: from just after the menu arrow to the end of the bar
// (no limit while the questions are being measured)
window.qRoom = function () {
  if (ART.measuring) return 100000;
  const g = artGeo();
  return g.barRight - 24 - g.qx;
};

// the width of a question set on one row at a given size, emphasized words in bold
function artQuestionWidth(q, size) {
  const keep = Q;
  Q = q;
  ART.measuring = true;
  const line = layoutLines(size).flat();
  ART.measuring = false;
  Q = keep;
  textSize(size);
  let w = 0;
  line.forEach((t, j) => {
    setQFont(false); if (j > 0 && t.sp) w += textWidth(' ');
    setQFont(t.bold); w += textWidth(t.w);
  });
  return w;
}

// the bar is as long as the question showing needs: from the T's left edge, past the menu
// arrow and the question, with a little room at the end (remembered for each question)
const artBarCache = {};
function artBarLength() {
  const key = Q.id + '@' + ART.SIZE;
  if (!(key in artBarCache)) artBarCache[key] = Math.ceil(artQuestionWidth(Q, ART.SIZE) + 20 + ART.SIZE * 1.15 + 30);
  return artBarCache[key];
}

// one size for every question: the largest that fits inside the bar's stroke and lets the
// longest question run on one row as far as the screen allows. Each question's bar is then
// just as long as that question needs, so shorter questions get shorter bars.
window.questionSize = function () {
  if (sharedSize) return sharedSize;
  const endR = (ART.S + 10 + ART.REF_SIZE * 1.35) / 2 + ART.OUT;   // as in artGeo()
  const maxBar = W - 2 * ART.MARGIN - (ART.OUT + ART.S / 2) - (endR + ART.S / 2) - artLetterWidth();
  const widest = size => Math.max(...QUESTIONS.map(q => artQuestionWidth(q, size)));
  let size = 14;
  for (let s = Math.floor(ART.S * 0.62); s >= 14; s -= 1) {
    if (widest(s) + 20 + s * 1.15 + 30 <= maxBar) { size = s; break; }
  }
  sharedSize = size;
  ART.SIZE = size;
  for (const k in artBarCache) delete artBarCache[k];
  for (const k in artRefCache) delete artRefCache[k];
  // the row of sources: long enough for the longest single source, if the screen allows
  drawingContext.font = ART.REF_SIZE + 'px ' + WEB_FONT;
  const longest = Math.max(...QUESTIONS.flatMap(q => q.inspired.map(e => drawingContext.measureText(INSPIRED_PREFIX + artSourceText(e)).width)));
  ART.REF_W = Math.min(maxBar - 102, Math.ceil(longest) + 10);
  QR_SIZE = ART.QR;
  TALLEST_H = size * 1.2;
  setFilmWindow();
  return sharedSize;
};

// the field: black here, so white on screen
window.drawField = function () {
  drawingContext.fillStyle = '#000';
  drawingContext.fillRect(0, 0, W, H);
};

// ---- the outline: a smooth closed curve through points around the letters ----
function artOutlinePoints(g) {
  const o = ART.OUT, Rc = g.R + o + 10;   // a little extra room round the C, which the smoothing takes back
  const onC = deg => [g.Cx + Rc * Math.cos(deg * Math.PI / 180), g.cy + Rc * Math.sin(deg * Math.PI / 180)];
  const pts = [
    onC(180), onC(210), onC(240), onC(270),            // around the C's left and top
    [g.pStemL + 10, -o],                               // over the P
    [g.tx + 40, g.barTop - o],
    [g.rightEnd, g.barTop - o],                        // along the top of the bar
    ...[-60, -30, 0, 30, 60].map(a => [g.rightEnd + g.endR * Math.cos(a * Math.PI / 180), g.endCy + g.endR * Math.sin(a * Math.PI / 180)]),   // round its end
    [g.rightEnd, g.refBottom + o],                     // back in under the bar and its sources
    [g.stemR + o, g.refBottom + o],
    [g.stemR + o + 6, g.baseline - 20],                // down the T's stem
    [g.stemR + o * 0.9, g.baseline + o * 0.9],         // round its lower corner
    [g.stemL + g.S / 2, g.baseline + o + 6],           // under the stem
    [g.stemL - o * 0.6, g.baseline + o * 0.5],
    [(g.pStemR + g.stemL) / 2, g.BH + o * 1.2],        // a gentle dip toward the P's bowl
    [g.pStemR + o * 0.6, g.baseline + o * 0.5],
    [g.pStemL + g.S / 2, g.baseline + o],              // under the P's stem
    onC(90), onC(120), onC(150)                        // around the C's bottom
  ];
  // 1. points every 24 units along the path, so no stretch is longer than another
  const even = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(d / 24));
    for (let j = 0; j < n; j++) even.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]);
  });
  // 2. smoothed: each point moved toward the average of its neighbours, several times over,
  //    which rounds the corners without pulling the line in onto the letters
  let cur = even;
  const n = cur.length, reach = 2;
  for (let pass = 0; pass < 3; pass++) {
    cur = cur.map((_, i) => {
      let x = 0, y = 0;
      for (let d = -reach; d <= reach; d++) { const q = cur[(i + d + n) % n]; x += q[0]; y += q[1]; }
      return [x / (2 * reach + 1), y / (2 * reach + 1)];
    });
  }
  // 3. a slow, gentle unevenness, the same every frame, so it still reads as drawn by hand
  //    (whole cycles round the loop, so the line meets itself without a kink)
  return cur.map(([x, y], i) => {
    const a = 2 * Math.PI * i / n;
    return [x + ART.WOBBLE * Math.sin(7 * a), y + ART.WOBBLE * Math.cos(5 * a)];
  });
}

function artCurve(ctx, pts) {
  // Catmull-Rom through the points, as Bézier curves, closed
  const n = pts.length, p = i => pts[(i + n) % n];
  ctx.moveTo(p(0)[0], p(0)[1]);
  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
                      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  ctx.closePath();
}

// ---- the letters, the outline and the name (the bar itself is drawn in drawQuestion below) ----
function drawLockup(g) {
  const ctx = drawingContext, { S, R } = g;
  const outline = artOutlinePoints(g);
  ctx.save();
  artTransform(g);
  ctx.font = '500 ' + ART.NAME_SIZE + 'px ' + WEB_FONT;
  const nameW = Math.max(...ART.NAME.map(l => ctx.measureText(l).width));
  // inside the outline, and behind the name, the field is laid again first, so the faint
  // threads between responses pass behind the lockup instead of across it
  ctx.fillStyle = '#000';
  ctx.beginPath();
  artCurve(ctx, outline);
  ctx.fill();
  ctx.fillRect(6, g.nameTop - 8, nameW + 20, ART.NAME.length * ART.NAME_SIZE + 16);
  ctx.fillStyle = '#fff';
  // C: a thick ring, open on the right
  ctx.beginPath();
  const a0 = 42 * Math.PI / 180, a1 = 318 * Math.PI / 180;
  ctx.arc(g.Cx, g.cy, R, a0, a1, false);
  ctx.arc(g.Cx, g.cy, R - S, a1, a0, true);
  ctx.closePath();
  ctx.fill();
  // P: stem and bowl, with the bowl's hole cut out
  ctx.beginPath();
  ctx.moveTo(g.pStemL, 0);
  ctx.lineTo(g.bowlCx, 0);
  ctx.arc(g.bowlCx, g.BR, g.BR, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(g.pStemR, g.BH);
  ctx.lineTo(g.pStemR, g.CH);
  ctx.lineTo(g.pStemL, g.CH);
  ctx.closePath();
  ctx.moveTo(g.pStemR, S);
  ctx.lineTo(g.bowlCx, S);
  ctx.arc(g.bowlCx, g.BR, g.BR - S, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(g.pStemR, g.BH - S);
  ctx.closePath();
  ctx.fill('evenodd');
  // T's stem (its bar is drawn with the question)
  ctx.fillRect(g.stemL, g.barBottom - 1, S, g.CH - g.barBottom + 1);
  // the outline
  ctx.beginPath();
  artCurve(ctx, outline);
  ctx.lineWidth = S;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  // the name, stacked in capitals under the outline
  ctx.textBaseline = 'alphabetic';
  ART.NAME.forEach((line, i) => ctx.fillText(line, 16, g.nameTop + ART.NAME_SIZE * 0.82 + i * ART.NAME_SIZE));
  ctx.restore();
}

// ---- "Inspired by", in small black type on one row just under the question ----
// The sources are grouped into rows that fit, and the rows take turns on the same timing
// as the web version's pages (CITE_HOLD), fading into each other.
function artSourceText(e) { return sourceParts(e).map(p => p.text).join(''); }

const artRefCache = {};
function artRefPages() {
  if (artRefCache[Q.id]) return artRefCache[Q.id];
  const ctx = drawingContext;
  ctx.font = ART.REF_SIZE + 'px ' + WEB_FONT;
  const fits = s => ctx.measureText(s).width <= ART.REF_W;
  const pages = [];
  let page = '';
  Q.inspired.forEach(e => {
    const s = artSourceText(e);
    const tryPage = page ? page + '; ' + s : INSPIRED_PREFIX + s;
    if (!page || fits(tryPage)) page = tryPage;
    else { pages.push(page); page = INSPIRED_PREFIX + s; }
  });
  if (page) pages.push(page);
  // a source too long for the row is shortened, never wrapped
  return (artRefCache[Q.id] = pages.map(p => {
    if (fits(p)) return p;
    while (p.length > 1 && !fits(p + '\u2026')) p = p.slice(0, -1);
    return p.trimEnd() + '\u2026';
  }));
}

// how far this question's longest row of sources runs (0 if it has none)
function artRefWidth() {
  if (!Q || !Q.inspired.length) return 0;
  const ctx = drawingContext;
  ctx.font = ART.REF_SIZE + 'px ' + WEB_FONT;
  return Math.max(...artRefPages().map(p => ctx.measureText(p).width));
}

function drawReferences(g, t) {
  if (!Q.inspired.length) return;
  const pages = artRefPages();
  const k = pages.length, u = t % CITE_HOLD, page = pages[floor(t / CITE_HOLD) % k];
  const fade = k > 1 ? constrain(min(u, CITE_HOLD - u) / 0.7, 0, 1) : 1;
  const ctx = drawingContext;
  ctx.save();
  artTransform(g);
  ctx.fillStyle = `rgba(255,255,255,${fade})`;
  ctx.textBaseline = 'alphabetic';
  ctx.font = ART.REF_SIZE + 'px ' + WEB_FONT;
  ctx.fillText(page, g.refX, g.refTop + ART.REF_SIZE);
  ctx.restore();
}

// ---- the question, moved into the T's bar ----
// common.js draws the question (and its menu arrow) at TOP_X, TOP_Y in white on black. Here
// it's drawn shifted into the bar, clipped to the bar (so the web version's own "Inspired by"
// lines, which it draws under the question, don't show: they're drawn under the bar instead),
// then the bar's rectangle is turned negative, so the bar shows black on screen with the
// question white on it, its key phrases on white bars, as on the web version.
const drawQuestionWeb = window.drawQuestion;
window.drawQuestion = function (t) {
  const g = artGeo();
  drawLockup(g);
  const ctx = drawingContext;
  ctx.save();
  artTransform(g);
  ctx.beginPath();
  // clipped a little inside the bar's bottom edge, so no sliver of the web version's lower lines shows under it
  ctx.rect(g.tx, g.barTop, g.barRight - g.tx, g.barBottom - g.barTop - 3);
  ctx.clip();
  ctx.translate(g.qx - TOP_X, g.qy - TOP_Y);
  drawQuestionWeb(t);
  ctx.restore();
  ctx.save();
  artTransform(g);
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#fff';
  ctx.fillRect(g.tx, g.barTop, g.barRight - g.tx, g.barBottom - g.barTop);
  // where the stem meets the bar, the two overlap; the colour flip above turns that overlap
  // into a thin pale line, so the join is painted over once more, solid
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillRect(g.stemL, g.barBottom - 4, g.S, 8);
  ctx.restore();
  drawReferences(g, t);
};

// ---- the QR code, in the page's bottom right corner ----
// The web version's code is drawn here, clipped to the code itself (the white around it is the page); the two
// lines under it are set again, small, each spread to exactly the code's width.
const drawQRWeb = window.drawQR;
window.drawQR = function () {
  const b = artQRBox();
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, QR_SIZE, QR_SIZE);
  ctx.clip();
  ctx.translate(b.x - qrX(), b.y - qrY());
  drawQRWeb();
  ctx.restore();
  // the two lines, justified to the code's width
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  const lines = QR_LABEL.slice(0, 2);
  let size = ART.LABEL_MAX;
  ctx.font = size + 'px ' + WEB_FONT;
  const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
  if (widest > QR_SIZE) { size = Math.floor(size * QR_SIZE / widest * 10) / 10; ctx.font = size + 'px ' + WEB_FONT; }
  lines.forEach((line, i) => {
    const words = line.split(' ');
    const ink = words.reduce((w, word) => w + ctx.measureText(word).width, 0);
    const space = words.length > 1 ? (QR_SIZE - ink) / (words.length - 1) : 0;
    let x = b.x;
    const y = b.y + QR_SIZE + 4 + size + i * size * 1.25;
    words.forEach(word => { ctx.fillText(word, x, y); x += ctx.measureText(word).width + space; });
  });
  ctx.restore();
};

// ---- the invisible menu button and its list, moved to where the question now is ----
const placeMenuWeb = window.placeMenu;
window.placeMenu = function () {
  const g = artGeo();
  const keep = qBox;
  qBox = { x: g.ox + g.tx * g.k, y: g.oy + g.barTop * g.k, w: (g.barRight - g.tx) * g.k, h: (g.barBottom - g.barTop) * g.k };
  placeMenuWeb();
  qBox = keep;
  const r = document.querySelector('canvas').getBoundingClientRect(), s = r.width / W;
  menuList.style.left = (r.left + scrollX + (g.ox + g.tx * g.k) * s) + 'px';
  menuList.style.width = ((g.barRight - g.tx) * g.k * s) + 'px';
  // the list's type the same size as the question in the bar
  menuList.style.fontSize = (ART.SIZE * g.k * s) + 'px';
  // Print Zine: just right of the QR code, level with the middle of the code
  const zine = document.getElementById('print-zine');
  if (zine) {
    const b = artQRBox();
    const x = b.x + b.w + 24, y = b.y + QR_SIZE / 2 - 34;
    zine.style.left = (r.left + scrollX + x * s) + 'px';
    zine.style.top = (r.top + scrollY + y * s) + 'px';
  }
};

// ---- sharp type on every screen ----
// The page is drawn 1920 pixels wide and then stretched to the window. On a high-density
// screen (a Mac's, say) that stretching blurs the small type. Here the canvas keeps as many
// pixels as the screen actually shows, so every letter is drawn at full sharpness.
const fitToScreenWeb = window.fitToScreen;
window.fitToScreen = function () {
  fitToScreenWeb();
  const c = document.querySelector('canvas');
  if (!c) return;
  const d = Math.min(3, Math.max(1, parseFloat(c.style.width) * (window.devicePixelRatio || 1) / W));
  if (Math.abs(pixelDensity() - d) > 0.01) {
    pixelDensity(d);
    fitToScreenWeb();    // p5 resets the canvas's on-screen size when its density changes, so fit it again
  }
};

// ---- where the next response lands: anywhere on screen, around the lockup, never on it ----
window.place = function (w, h) {
  const g = artGeo();
  const taken = items.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h + DATE_SIZE + 10 }));
  const area = { left: 30, right: W - 30, top: 24, bottom: H - 24 };
  const spots = [];
  for (let k = 0; k < 160; k++) {
    const c = { x: random(area.left, area.right - w), y: random(area.top, area.bottom - h), w, h };
    if (overlaps(c, g.zone, 16) || overlaps(c, artQRBox(), 20) || overlaps(c, BUTTON_ZONE) || taken.some(o => overlaps(c, o, GAP))) continue;
    if (showVideo && overlaps(c, FILM_ZONE, 10)) continue;
    const cx = c.x + w / 2, cy = c.y + h / 2;
    c.gap = taken.length ? min(...taken.map(o => dist(cx, cy, o.x + o.w / 2, o.y + o.h / 2))) : 1;
    spots.push(c);
  }
  if (!spots.length) return null;
  const roomiest = max(...spots.map(c => c.gap));
  return random(spots.filter(c => c.gap >= roomiest * SPREAD));
};

// ---- the faint threads between responses, a little stronger ----
// On white, the web version's threads (1 pixel, 13% grey) read as a mistake rather than a
// line. Here they're drawn the same way, through the same points, a little thicker and darker.
const ART_THREAD = { width: 1.6, alpha: 0.34 };
window.drawThreads = function (t) {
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
  ctx.lineWidth = ART_THREAD.width;
  ctx.strokeStyle = `rgba(255,255,255,${ART_THREAD.alpha})`;
  ctx.stroke();
};
